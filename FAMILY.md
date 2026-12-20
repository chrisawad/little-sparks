# Family rooms

[Play at home](README.md#add-a-childs-phone-or-tablet) · [Join a private room](https://chrisawad.github.io/little-sparks/play.html) · [TV setup](CAST.md)

One grown-up can invite up to seven additional devices. The parent plays normally until they select a child. Each child gets a symbol instead of a profile. The parent can switch turns mid-card, take over, change games, or finish the room. The room works independently of casting. No public matchmaking or account is involved.

## Which code to scan

| Where you see it | Who scans | What opens |
| --- | --- | --- |
| Family room on the grown-up’s phone | Each participating child | Child screen with a six-character room code |
| **Cast** → **Use TV browser** on the grown-up’s phone | A tablet acting as a display | The [read-only TV page](https://chrisawad.github.io/little-sparks/tv.html). A TV browser can enter the code instead. |
| Optional local developer preview | Grown-up only | Test controller for the local preview |
| Screenshot gallery | Nobody | Examples from finished test sessions |

Use the parent phone to choose which symbol has the turn. The other children follow along. If the phone lacks a built-in share menu, **Share invite** lets you copy the child link. Keep both links in the family. Anyone with the room code can request a seat. Local HTTP is intended for a trusted home network.

## A child’s turn

| Activity | Selected child | Grown-up |
| --- | --- | --- |
| Name It | See the picture, point, make a sound or ask for help | Offer a choice or model the word. Tap the picture to reveal its name, then tap again to move on |
| Read It | Tap a letter to select a sound, tap beside the word to advance, or ask for help | Read along, select a sound or reveal the picture |
| Make the Number | Add and remove counters, undo, check, then try matching rows when offered | Help count, show equal rows or choose the next card |
| Add It Up | Tap **?** to enter a number before or after placing diamonds or crossing out dots. Completed guesses go to the grown-up automatically | Receive the guess privately, count on or back together and reveal the answer |

The child plays directly on the board. Help and Undo appear beside their symbol when available. A second panel appears only when the child opens the number pad. For a spoken guess in Add It Up, the grown-up taps **Answered aloud**. The gear changes which side the board occupies beside the keys. Back closes settings or the number pad first. Back from the game asks before leaving. Choose **Stay** to keep the same turn.

**Kids mode** is a preference on the main phone. One child can use the full board, including reveals and next cards, even with a TV watching. When another player joins, the host’s prompts and turn controls return. The child’s device still needs the host to reveal a picture or answer and to choose the next card. The mode shortcut beside Settings is available when the main phone has no joined players.

If a child’s connection drops, the parent takes over. A returning child can reclaim their symbol by reopening the same tab. Tap the symbol to hand back control. If the parent refreshes, the game and room resume from tab storage when available. The parent selects the next child. If a device was put to sleep, give it a moment to reconnect before tapping **Try again**. Ending the room clears child screens and browser displays. The parent’s card and any direct Chromecast connection continue. The last child explicitly leaving also ends the room.

## Implementation

Little Sparks pins [@chrisawad/multiplayer v1.2.0](https://github.com/chrisawad/Tic-Tac-Toe/tree/2bbcbc818d911da6bfd7590dccb96f2b6455c509/src/multiplayer) at the same revision used by Doodle Dash. Only the installed package is imported. The family namespace is `little-sparks-family`. Room metadata lives in tab storage under `little-sparks.family.v1.`. The Cast session and the private game live separately in the controller.

- [The parent adapter](src/family/parent.ts) applies requests to the current game. [Rules](src/family/rules.ts) validate the sending seat, turn, card and sequence. [Allowed moves](src/family/moves.ts) depend on the current activity and stage. Old actions cannot carry over to another card or a later turn. A child cannot select another player or reveal an answer.
- The active reader sends a letter position or a request for the next sound. The parent’s deck maps that position to a whole sound group. For example, both **c** and **k** select **ck** in **duck**. The TV and other children follow the highlight through the whole-word blend. None of these taps reveals a picture or changes cards.
- For an incorrect count or completed guess, only the device that submitted it gives a brief retry cue. A child’s phone waits for the host to check its move. Reconnecting or watching someone else’s turn does not trigger a shake or vibration.
- [The child page](play.html) has a separate entry bundle. It receives the display-safe card, symbols and its own permitted controls. Predictions go to the parent. Read-only children and the TV never receive the entered number. No guest handoff is allowed. The room state contains the seat list and no private game. Explicit end sends an empty display and closes connections instead of transferring the host seat.
- On the [Wi-Fi preview](scripts/home.mjs) and loopback Vite previews, [the local connection](src/family/local.ts) uses the package’s `hostFor`, `startRoom` and response validators. [The computer](scripts/rooms.mjs) forwards ordered messages between sockets, so WebRTC support over HTTP and internet signaling are unnecessary. The Wi-Fi child URL is independent of the randomly generated TV controller URL.
- On a hosted secure origin, [the connection module](src/family/connection.ts) loads the package’s `createGroupMultiplayer` and PeerJS when someone creates, joins or resumes a room. It uses PeerJS defaults for signaling and connectivity. No custom relay or external accounts have been configured. Networks that restrict WebRTC may block a connection.
- The [browser display](src/family/tv.ts) uses a viewer seat. It shows the public puzzle without turn symbols, entered predictions or the grown-up’s controls. With no child devices connected, use **TV linked** → **End TV room** to stop. The display removes the invitation from the address bar and keeps the active room code in tab storage for refresh. Back returns to the code form and clears that saved code without disconnecting the children.

## Verification

Run `npm test` and `npm run test:browser`. The browser suite includes a real WebRTC data channel with loopback signaling, two child screens, and simulated Google Cast SDKs. The Wi-Fi tests use the actual local room and TV servers. Tests also check for hidden answer leaks, inactive input, lost connections, role changes, finished rooms, invalid codes, narrow layouts and keyboard access.

For the physical playtest, try a ten-frame on a phone and a tablet. Place three dots, switch to the other symbol, and put three more in the bottom row. Check six on the parent phone. Pick **Cross 10**, predict aloud and switch devices again after filling the first frame. Confirm that neither the answer nor the parent’s prompt appears early.
