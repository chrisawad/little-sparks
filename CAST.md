# Cast integration for Little Sparks

## Little Sparks receiver

The React and TypeScript controller and the standalone TV receiver import [@chrisawad/cast v1.0.0](https://github.com/chrisawad/cast/tree/0ad9ddf2549a0306fc26c1e29870d4c92d132a8b) at `0ad9ddf2549a0306fc26c1e29870d4c92d132a8b`. Vite builds the web app and esbuild compiles the receiver into a classic script. No real receiver ID is checked in.

- [The build](vite.config.ts) applies two sleep settings to Little Sparks only. The pinned library exposes neither as an option. A failed resume probe reports a disconnected phone so it can retry without ending the receiver. The receiver allows ten minutes to rejoin after its last sender disconnects. Keep the matching sender and receiver tests when changing versions.
- The local library lives at `../cast`. Use its [README](https://github.com/chrisawad/cast/blob/v1.0.0/README.md) for the API. Import the installed dependency, never a sibling folder or files under another game's node_modules.
- For a working integration example, inspect the local Doodle Dash checkout at `../Doodle-Dash`. Its `src/cast.ts` adapts app data, `src/receiver.js` renders it, `public/receiver.html` loads the Cast SDK and `vite.config.ts` bundles a standalone receiver. The Pages site may still use older code.
- The phone owns the round. The shared receiver, same-browser preview and optional Wi-Fi preview all use [the same renderer](src/screen.ts). The TV has no deck or parent controls. The static game and direct Cast integration require no game backend. See [the home instructions](README.md#play-at-home) for the optional local relay.

## Message design

[The controller](src/controller.ts) sends a complete `{type: 'view', version: 1, roundId, revision, view}` whenever the puzzle changes, including taps and drag updates. A new card advances the round ID and starts at revision zero. [The receiver gate](src/display.ts) drops older rounds, older revisions, duplicates, invalid shapes and unexpected fields. The optional phone chime only plays after a deliberate local action.

| View | Data needed by the TV | Keep on the phone |
| --- | --- | --- |
| Name It | Image ID, plus the word only when visible | Hidden word, alternate names, parent prompt and future cards |
| ABC | One letter, image ID and the word only when shown | Hidden word, letter prompts and upcoming examples |
| Number Blocks | Count from 1–10, or 1–12 with the dice flag. When `hideNumber` is true, draw only the objects and omit the count from their labels | Adult counting prompts and card order |
| Read It before reveal | Printed word and optional highlighted spelling group | Image ID, answer audio and adult prompts |
| Read It after reveal | Image ID and matching word | Parent's evaluation and practice queue |
| Make the Number | Target, ten cell states and visible feedback | Hints that have not been requested |
| Add It Up | Starting group, signed change and added diamonds or crossed-out dots | Draft answers, private guesses, total until reveal and parent guidance |

The picture allowlist contains `p01` through `p184`. The receiver replaces the old DOM on every accepted change, so a delayed image cannot replace a new card. In Read It, the TV shows the printed word and a dotted row of sound groups. A reading hint sends only the start and end offsets of the group to highlight. The final highlight covers the whole word for blending. Occupied cells use a bit mask in row order. The first frame uses bits 0–9 and the second uses bits 10–19. In addition, the locked prefix is implied by the starting number. For subtraction, a negative `plus` indicates how many to take away. The `added` mask marks crossed-out positions within the starting group. The preview and receiver compute visual elements from the public message alone.

## Connections

- **Phone only.** Opening a game never opens the picker. The current game, sound, music, sound effects, volume, channel and Cast session use `little-sparks.tab.v1`. Local preferences use `little-sparks.sound.v1`, `little-sparks.music.v1`, `little-sparks.effects.v1`, `little-sparks.volume.v1`, `little-sparks.kids-mode.v1` and `little-sparks.board-side.v1`. The offline cache uses a separate `little-sparks:` prefix.
- **Browser fallback.** If the [Cast web sender](https://developers.google.com/cast/docs/web_sender) is unavailable or the picker returns without a TV, choose **Use TV browser**. The phone creates a private room or keeps the current room. The [TV page](https://chrisawad.github.io/little-sparks/tv.html) joins as a read-only viewer using a code or QR link. One phone and a compatible second browser are enough. The [receiver](https://chrisawad.github.io/little-sparks/receiver.html) is reserved for Google Cast.
- **Developer preview.** On loopback with no receiver ID, a random per-tab identifier joins the controller and `tv.html` on a Little Sparks BroadcastChannel.
- **Two devices on Wi-Fi.** The optional [home preview](scripts/home.mjs) serves the built controller under a random per-process path on the selected private IP. The QR screen is at `127.0.0.1:4188` on the computer. A local WebSocket carries validated public snapshots only. The first controller holds the connection until it disconnects. If a phone vanishes from Wi-Fi without closing its connection, the TV clears the card after a missed connection check, within about 24 seconds. Use a trusted network. Neither preview needs a Google receiver ID.
- **Direct Cast.** On a secure page with `VITE_CAST_APP_ID`, the controller loads one shared sender when the Cast panel opens. A saved session reconnects on startup. It observes [the framework’s Cast state](https://developers.google.com/cast/docs/reference/web_sender/cast.framework#CastState) independently of the SDK load. On first use, **Choose TV** opens the native picker directly from a user gesture. Once the sender is ready, **Cast** opens the picker in one tap when a device is available or discovery information is missing. When the framework reports no devices, the panel stays open, listens for changes and offers **Choose TV** for a manual search. The game rechecks on wake. **Reset Cast** saves before detaching and reloading. A failed save leaves the active game intact.
- **Receiver.** `receiver.html` loads the [Web Receiver framework](https://developers.google.com/cast/docs/web_receiver/basic) before the deferred `receiver.js` bundle. Both ends use `urn:x-cast:com.chrisawad.littlesparks.display`. The shared library handles pairing and transport. Disconnect clears the display immediately, including the previous sequence number.
- **Board delivery.** After pairing, the controller asks which round, revision and type of board the receiver rendered. Only a matching reply confirms the board. On a missed reply the phone resends the latest board twice. **Retry TV** offers **Send board again** without restarting the card. A receiver already open from an older release can still accept the original view format. Stop casting and reconnect to load the new receiver.
- **Game audio.** The 48-second theme starts on the menu as soon as the browser allows playback. **Music** and **Sound effects** are separate switches. The master mute and volume apply to both. Direct Cast silences the phone as soon as a session starts. The phone sends the settings immediately and repeats them when the receiver first confirms audio support. Resending the board never repeats a chime. A browser viewer stays silent.
- **After phone sleep.** A visible sender renews TV sound every five seconds. Without a renewal the receiver stops playing sound after 15 seconds and keeps the last board. If the sender actually disconnects, the TV immediately goes quiet, clears the board and waits up to ten minutes for a new handshake. On return the phone tries to rejoin the saved session and resends the current board and sound settings. It stays quiet during recovery. **Choose TV** opens a new selection if Chrome has lost the session. After about 18 seconds of unsuccessful retries, the phone forgets the stale ID and can play sound again. Choose a TV or tap **Play here** to dismiss the notice.

## Google Cast console

In the [Cast Developer Console](https://cast.google.com/publish/), open the existing **Little Sparks** registration. The phone and TV load different pages.

| Field | Little Sparks value |
| --- | --- |
| Sender Details → Chrome → Website URL | `https://chrisawad.github.io/little-sparks/` |
| Custom Receiver → Receiver Application URL | `https://chrisawad.github.io/little-sparks/receiver.html` |
| Native Android, Android TV and iOS details | Leave blank. The installed game runs as a web app. |
| Audio-only devices | Leave unchecked. Players need to see the puzzle. |
| Listing Details | Yes, Games - Educational, all countries, Little Sparks, [512 × 512 game icon](public/icon-512.png) |

The console confirmed **Published** on 20 December 2026. [Publishing the receiver](https://developers.google.com/cast/docs/registration#publish) makes it available to compatible Cast devices worldwide. The directory listing is enabled. GitHub Pages deployments update the game and receiver code at the existing URLs.

## Chromecast checks at home

1. Use [the Little Sparks game](https://chrisawad.github.io/little-sparks/) and its dedicated [receiver page](https://chrisawad.github.io/little-sparks/receiver.html). Keep its path and registration independent of Doodle Dash.
2. Wake your TV or smart display and connect it to the same Wi-Fi as your phone. The published receiver works without device registration.
3. Pages reads the repository Actions variable `CAST_APP_ID` at build time. Re-run the Pages workflow after any change. A configured build verifies that the phone bundle contains that ID. For a local build, copy `.env.example` to `.env.local` and set `VITE_CAST_APP_ID`. Verify the receiver document, script, fonts and pictures are reachable by the device.
4. In Chrome on Android, start a game and tap **Cast**. Tap **Choose TV** if prompted. If only speakers appear, open **TV missing from the list?**. Try **Reset Cast** and reopen **Cast**. Check that **Use TV browser** is available as a fallback.
5. Choose the TV. Try all activities, sleep and wake, phone refresh, a second sender, explicit disconnect and reconnect. Verify that wrong guesses and player symbols stay off the TV. A correct number from any player should immediately show the completed equation and counters. Select **Connected** → **Stop casting** and confirm the phone keeps the current card and counters.

## Acceptance checks

`npm test` covers the pure game logic. `npm run test:browser` uses isolated builds with a blank ID and a test-only ID. The fake SDKs in [tests](tests/) exercise the installed shared sender and receiver through their public APIs. A passing simulation leaves the physical device checks above open.

- In **Read It**, tap either letter of **sh** in **fish**. Both letters should highlight on the TV. Tap beside the word or on the hint to highlight the whole word for blending. The next tap starts over at **f**. The hint, picture icon and next arrow stay on the phone. Only the main phone reveals the illustration. Confirm every game continues past card three and after the first shuffle.
- Use a fake sender and receiver bridge in Chromium with the production bundles. Check that Name It starts with both the picture and word. Tap once on the main phone and check for one chime and a new picture. Turn off **Show word with picture**. Verify that the TV gets only the image ID. Tap to reveal the word and hear one chime, then tap again to advance silently. In Read It, verify that no picture, filename, sound cue or accessible answer leaks during the reading attempt. Test slow loads, moving on early, switching modes and replaying a card. Drop the first board, then three consecutive updates. Verify automatic recovery and the manual resend, including late replies for an earlier card.
- Check all 1,024 ten-frame arrangements. Tap to toggle a cell. Drag across a row and back again. Check that existing dots remain and Undo removes only the most recent dot. Check zero, ten, retries and correct counts with the checkmark and by tapping outside the boxes. Keep the child’s dots until they request equal rows. Check four as two over two and six as three over three. Confirm the phone and TV agree, with no comparison for odd numbers or matching rows.
- Check sums within ten, exactly ten, a full ten plus three and eight plus three. Try taking three from eleven and from three. Check that all ten number keys appear immediately in grown-up mode and Kids mode, including after reconnecting a TV. Drag to add diamonds or cross out dots, including across both frames. A partial guess stays off the TV. Check that a correct number completes the card with no markers, some markers or all of them in place. Test **Mixed** through the next shuffle.
- In **Kids mode**, a linked TV stays a spectator. Use the main phone to reveal, check and move on. Switch views with the child and grown-up icons without losing work. Join a child and check that Kids mode stays available. A correct number from the child solves the card even with no markers placed. Only the main phone can advance.
- Test no devices, a newly visible TV, cancel, retry and Back from the TV browser. Make sure the room code disappears from the viewer address and the game survives a canceled selection.
- Test unsupported browsers, an unavailable TV, picker cancellation, wake, refresh, stale sessions, returning to the same mid-round state, a second phone, explicit stop and an offline phone-only round.
- Check narrow and short landscape phones, reduced motion, large type, muted audio and TV legibility at 720p and 1080p. Capture both phone and TV screenshots for Chris when there is a working interface. Report a simulated connection and a physical Chromecast test separately.
- Cast from the menu and confirm the music plays from the TV alone. Open a game, check a correct answer and resend the board. Check each audio switch separately, then mute both. Background the sender for at least 15 seconds, reopen it and check that only one device plays. Repeat after a four-minute disconnect. Confirm the current card returns and an initial missed probe does not end the TV session. After an expired session, use **Choose TV** and check that the current card returns. Stop casting and confirm the phone keeps the saved settings.
