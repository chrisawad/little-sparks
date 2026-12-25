# Family rooms

[Play at home](README.md#add-a-childs-phone-or-tablet) · [Join a private room](https://chrisawad.github.io/little-sparks/join.html) · [TV setup](CAST.md)

One grown-up can invite up to seven additional devices. Each child gets a symbol and can play immediately. Everyone shares one board. Each child has a private number pad and the grown-up sees the guesses by symbol. Rooms work with or without a TV. No public matchmaking or account is involved.

## Which code to scan

| Where you see it | Who scans | What opens |
| --- | --- | --- |
| Family room on the grown-up’s phone | Each participating child | Child screen with a six-character room code |
| **Cast** → **Use TV browser** on the grown-up’s phone | A tablet acting as a display | The [read-only TV page](https://chrisawad.github.io/little-sparks/tv.html). A TV browser can enter the code instead. |
| Optional local developer preview | Grown-up only | Test controller for the local preview |
| Screenshot gallery | Nobody | Examples from finished test sessions |

Tap **Back to game** on the parent phone to keep playing. Everyone can join in. If the phone lacks a built-in share menu, **Share invite** lets you copy the child link. Keep both links in the family. Anyone with the room code can request a seat. Local HTTP is intended for a trusted home network.

## Playing together

| Activity | Each child | Grown-up |
| --- | --- | --- |
| Name It | Point, name the picture or try a sound | Tap once to advance. Turn off **Show word with picture** in Settings to reveal the word with one tap and advance with the next |
| Read It | Tap a letter, tap beside the word for the next sound, or ask for help | Hold the board or tap **Picture** to reveal the picture. Tap the board again for the next word. |
| ABC | Find both forms of the letter and name the picture | Tap to reveal the word and tap again to advance. Enable **Show ABC words** for one-tap play |
| Number Blocks | Count the cubes or dice dots and say the number | Tap to reveal the number on every screen, then tap again to advance. Enable **Show number right away** for one-tap play |
| Make the Number | Tap or drag to add dots. Tap a dot to remove it. Check the count and try matching rows when offered | Help count, show equal rows or choose the next card |
| Add It Up | Tap or drag to add diamonds or cross out dots. Enter a number at any time | See each child’s guess and choose when to go to the next card |

Dragging leaves earlier marks in place. Tap a single mark to undo it. Help and Undo appear beside the child’s symbol when available.

In **Add It Up**, a correct number on any device immediately fills in missing diamonds or crosses and shows the result on every screen. A wrong guess keeps the counters in place. For a spoken guess, the grown-up taps **Answered aloud** and the bottom-right checkmark. The blue arrow in that same corner advances the card.

The gear changes which side the board occupies beside the keys. Back closes settings first. Back from the game asks before leaving. Choose **Stay** to keep playing.

**Kids mode** is the default on the main phone. Switch modes beside Settings, even while hosting. Your device remembers your choice across games. In either mode, the host controls **Name It** word visibility, reveals **Read It** pictures and chooses when to move on. Switch to grown-up mode for prompts and guesses.

If a child’s connection drops, everyone else can keep playing. Reopen the same tab to reclaim a symbol. If the parent refreshes, the game and room resume from tab storage when available. After waking a device, allow a moment to reconnect before tapping **Try again**. Ending the room clears child screens and browser displays. The parent’s card and any direct Chromecast connection continue. The last child explicitly leaving also ends the room.

Choose **Update now** on each device when offered. If an old child tab still asks who goes first, close it and scan a new invite from the updated host. The new invite opens [the latest child page](https://chrisawad.github.io/little-sparks/join.html).

## Implementation

Little Sparks pins [@chrisawad/multiplayer v1.2.0](https://github.com/chrisawad/Tic-Tac-Toe/tree/2bbcbc818d911da6bfd7590dccb96f2b6455c509/src/multiplayer) at the same revision used by Doodle Dash. Only the installed package is imported. The family namespace is `little-sparks-family`. Room metadata lives in tab storage under `little-sparks.family.v1.`. The Cast session and the private game live separately in the controller.

- [The parent adapter](src/family/parent.ts) applies requests to the current game. [Rules](src/family/rules.ts) validate the sending seat, room, card and sequence. [Allowed moves](src/family/moves.ts) depend on the current activity and stage. Old actions cannot carry over to another card. Counter requests include the intended position and state so two children making the same change together keep that change. The host checks each number and shares the solved board after a correct guess.
- Each reader sends a letter position or a request for the next sound. The parent’s deck maps that position to a whole sound group. For example, both **c** and **k** select **ck** in **duck**. The TV and other children follow the highlight through the whole-word blend. None of these taps reveals a picture or changes cards.
- For an incorrect count or completed guess, only the device that submitted it gives a brief retry cue. A child’s phone waits for the host to check its move. Reconnecting or seeing someone else’s change does not trigger a shake or vibration.
- [The child page](play.html) has its own bundle. The published invite opens `join.html` and checks `player-version.txt` independently of the installed parent game. The host receives all guesses. Children receive their own, and the TV receives none. Ending a room clears the display and closes connections.
- On the [Wi-Fi preview](scripts/home.mjs) and loopback Vite previews, [the local connection](src/family/local.ts) uses the package’s `hostFor`, `startRoom` and response validators. [The computer](scripts/rooms.mjs) forwards ordered messages between sockets, so WebRTC support over HTTP and internet signaling are unnecessary. The Wi-Fi child URL is independent of the randomly generated TV controller URL.
- On a hosted secure origin, [the connection module](src/family/connection.ts) loads the package’s `createGroupMultiplayer` and PeerJS when someone creates, joins or resumes a room. It uses PeerJS defaults for signaling and connectivity. No custom relay or external accounts have been configured. Networks that restrict WebRTC may block a connection.
- The [browser display](src/family/tv.ts) uses a viewer seat. It shows the public puzzle without player symbols, entered predictions or the grown-up’s controls. With no child devices connected, use **TV linked** → **End TV room** to stop. The display removes the invitation from the address bar and keeps the active room code in tab storage for refresh. Back returns to the code form and clears that saved code without disconnecting the children.

## Verification

Run `npm test` and `npm run test:browser`. The browser suite includes a real WebRTC data channel with loopback signaling, two child screens, and simulated Google Cast SDKs. The Wi-Fi tests use the actual local room and TV servers. Tests also check for hidden answer leaks, simultaneous input, lost connections, private guesses, finished rooms, invalid codes, narrow layouts and keyboard access.

For the physical playtest, use two child devices. In **Name It**, check that all screens show the word by default and one tap advances. Turn off **Show word with picture** on the host. Check that the current picture stays in place, the word disappears everywhere, and only the host can reveal it or move on. In **Make the Number**, drag across three boxes in the top row on one device and three in the bottom row on the other. Check six on the parent phone. Pick **11 − 3**, drag across two dots and enter **7** on one child device. The TV should still show a question mark. Enter **8** on the other child device. All screens should immediately show the third cross and the correct equation. Check both guesses on the grown-up’s phone, then tap the blue arrow to advance.
