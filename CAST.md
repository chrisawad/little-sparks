# Cast integration for Little Sparks

## Little Sparks receiver

The React and TypeScript controller and the standalone TV receiver import [@chrisawad/cast v1.0.0](https://github.com/chrisawad/cast/tree/0ad9ddf2549a0306fc26c1e29870d4c92d132a8b) at `0ad9ddf2549a0306fc26c1e29870d4c92d132a8b`. Vite builds the web app and esbuild compiles the receiver into a classic script. No real receiver ID is checked in.

- The local library lives at `../cast`. Use its [README](https://github.com/chrisawad/cast/blob/v1.0.0/README.md) for the API. Import the installed dependency, never a sibling folder or files under another game's node_modules.
- For a working integration example, inspect the local Doodle Dash checkout at `../Doodle-Dash`. Its `src/cast.ts` adapts app data, `src/receiver.js` renders it, `public/receiver.html` loads the Cast SDK and `vite.config.ts` bundles a standalone receiver. The Pages site may still use older code.
- The phone owns the round. The shared receiver, same-browser preview and optional Wi-Fi preview all use [the same renderer](src/screen.ts). The TV has no deck or parent controls. The static game and direct Cast integration require no game backend. See [the home instructions](README.md#play-at-home) for the optional local relay.

## Message design

[The controller](src/controller.ts) sends a complete `{type: 'view', version: 1, roundId, revision, view}` whenever the puzzle changes, including each ten-frame tap. A new card advances the round ID and starts at revision zero. [The receiver gate](src/display.ts) drops older rounds, older revisions, duplicates, invalid shapes and unexpected fields. The optional phone chime only plays after a deliberate local action.

| View | Data needed by the TV | Keep on the phone |
| --- | --- | --- |
| Picture before reveal | Opaque local image ID | Word, alternate names, parent prompt and future cards |
| Word before reveal | Printed word and optional highlighted spelling group | Image ID, answer audio and adult prompts |
| Card after reveal | Image ID and matching word | Parent's evaluation and practice queue |
| Make the Number | Target, ten cell states and visible feedback | Hints that have not been requested |
| Add It Up | Starting group, signed change and added diamonds or crossed-out dots | Draft answers, private guesses, total until reveal and parent guidance |

The picture allowlist contains `p01` through `p60`. The receiver replaces the old DOM on every accepted change, so a delayed image cannot replace a new card. A reading hint sends only the start and end offsets of a sound group. Occupied cells use a bit mask in row order. The first frame uses bits 0–9 and the second uses bits 10–19. In addition, the locked prefix is implied by the starting number. For subtraction, a negative `plus` indicates how many to take away. The `added` mask marks crossed-out positions within the starting group. The preview and receiver compute visual elements from the public message alone.

## Connections

- **Phone only.** Opening a game never opens the picker. The current game, sound, volume, channel and Cast session use `little-sparks.tab.v1`. Local preferences use `little-sparks.sound.v1`, `little-sparks.volume.v1` and `little-sparks.board-side.v1`. The offline cache uses a separate `little-sparks:` prefix.
- **Browser fallback.** If the [Cast web sender](https://developers.google.com/cast/docs/web_sender) is unavailable or the picker returns without a TV, choose **Use TV browser**. The phone creates a private room or keeps the current room. The [TV page](https://chrisawad.github.io/little-sparks/tv.html) joins as a read-only viewer using a code or QR link. One phone and a compatible second browser are enough. The [receiver](https://chrisawad.github.io/little-sparks/receiver.html) is reserved for Google Cast.
- **Developer preview.** On loopback with no receiver ID, a random per-tab identifier joins the controller and `tv.html` on a Little Sparks BroadcastChannel.
- **Two devices on Wi-Fi.** The optional [home preview](scripts/home.mjs) serves the built controller under a random per-process path on the selected private IP. The QR screen is at `127.0.0.1:4188` on the computer. A local WebSocket carries validated public snapshots only. The first controller holds the connection until it disconnects. If a phone vanishes from Wi-Fi without closing its connection, the TV clears the card after a missed connection check, within about 24 seconds. Use a trusted network. Neither preview needs a Google receiver ID.
- **Direct Cast.** On a secure page with `VITE_CAST_APP_ID`, the controller loads one shared sender when the Cast panel opens. A saved session reconnects on startup. It observes [the framework’s Cast state](https://developers.google.com/cast/docs/reference/web_sender/cast.framework#CastState) independently of the SDK load. On first use, **Choose TV** opens the native picker directly from a user gesture. Once the sender is ready, **Cast** opens the picker in one tap when a device is available or discovery information is missing. When the framework reports no devices, the panel stays open, listens for changes and offers **Choose TV** for a manual search. The game rechecks on wake. **Reset Cast** saves before detaching and reloading. A failed save leaves the active game intact.
- **Receiver.** `receiver.html` loads the [Web Receiver framework](https://developers.google.com/cast/docs/web_receiver/basic) before the deferred `receiver.js` bundle. Both ends use `urn:x-cast:com.chrisawad.littlesparks.display`. The shared library handles pairing and transport. Disconnect clears the display immediately, including the previous sequence number.

## Google Cast console

In the [Cast Developer Console](https://cast.google.com/publish/), open the existing **Little Sparks** registration. The phone and TV load different pages.

| Field | Little Sparks value |
| --- | --- |
| Sender Details → Web → Website URL | `https://chrisawad.github.io/little-sparks/` |
| Custom Receiver → Receiver Application URL | `https://chrisawad.github.io/little-sparks/receiver.html` |
| Native Android, Android TV and iOS details | Leave blank. The installed game runs as a web app. |
| Audio-only devices | Leave unchecked. Players need to see the puzzle. |

Google asks for [sender information before publication](https://developers.google.com/cast/docs/registration). A GitHub Pages deployment only updates the website. Publishing the receiver separately allows compatible Cast devices worldwide to use it. Appearance in Google's app directory is a separate choice. If the console asks for an icon, use the [512 × 512 game icon](public/icon-512.png).

## Private Chromecast test

1. Use [the Little Sparks game](https://chrisawad.github.io/little-sparks/) and its dedicated [receiver page](https://chrisawad.github.io/little-sparks/receiver.html). Keep its path and registration independent of Doodle Dash.
2. The dedicated Custom Web Receiver is in private testing. Use a [registered test Chromecast](https://developers.google.com/cast/docs/registration#devices) in the same Google Cast developer account. Android TV uses the **Cast software serial number**. After the console shows **Ready for Testing**, restart the Chromecast or TV itself. Connect the phone and TV to the same Wi-Fi.
3. Pages reads the repository Actions variable `CAST_APP_ID` at build time. Re-run the Pages workflow after any change. A configured build verifies that the phone bundle contains that ID. For a local build, copy `.env.example` to `.env.local` and set `VITE_CAST_APP_ID`. Verify the receiver document, script, fonts and pictures are reachable by the device.
4. In Chrome on Android, start a game and tap **Cast** → **Choose TV**. If there is no TV, open **TV missing from the list?** and compare the displayed app ID with the Little Sparks Custom Receiver entry in the console. Other applications can be published or registered differently. Keep device serials private.
5. Choose the registered TV. Test all activities, sleep and wake, phone refresh, a second sender, explicit disconnect and reconnect. Check that a remote child’s prediction stays private until the adult reveals it. Select **Connected** → **Stop casting** and confirm the phone keeps the current card and counters.

## Acceptance checks

`npm test` covers the pure game logic. `npm run test:browser` uses isolated builds with a blank ID and a test-only ID. The fake SDKs in [tests](tests/) exercise the installed shared sender and receiver through their public APIs. A passing simulation leaves the physical device checks above open.

- In **Read It**, tap either letter of **sh** in **fish** on the phone. Both letters should highlight on the TV. Tap beside the word to clear the final highlight. The picture stays hidden until the parent taps **Show picture**. In each game, check that the TV continues to show new cards past card three and after the first shuffle. Only the parent’s **Finish** action ends normal play.
- Use a fake sender and receiver bridge in Chromium with the production bundles. Verify no word leaks before a picture reveal and no picture, filename, sound cue or accessible answer leaks during the reading attempt. Test slow loads, moving on early, switching modes and replaying a card.
- Check all 1,024 ten-frame arrangements. Toggle one cell per tap and undo it. Check zero, ten, retries and correct counts by tapping outside the boxes. Cycle through row splits and return to the child’s exact layout. Confirm phone and TV agree throughout.
- Check sums within ten, exactly ten, a full ten plus three and eight plus three. Try taking three from eleven and from three. Enter the number first and the markers first. Verify that the controller completes the card as soon as both are correct. Test **Mixed** through the next shuffle.
- Test no devices, a newly visible TV, cancel, retry and Back from the TV browser. Make sure the room code disappears from the viewer address and the game survives a canceled selection.
- Test unsupported browsers, an unavailable TV, picker cancellation, wake, refresh, stale sessions, returning to the same mid-round state, a second phone, explicit stop and an offline phone-only round.
- Check narrow and short landscape phones, reduced motion, large type, muted audio and TV legibility at 720p and 1080p. Capture both phone and TV screenshots for Chris when there is a working interface. Report a simulated connection and a physical Chromecast test separately.
