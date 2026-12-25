# Little Sparks

**[Play Little Sparks](https://littlesparks.chrisawad.com/)** on a phone or tablet. Tap any game to start. All six activities work on one device. No computer, TV, account or room setup is required.

[Teaching notes and sources](LEARNING.md) · [Cast and device tests](CAST.md) · [Family rooms](FAMILY.md) · [Pictures and fonts](ARTWORK.md)

## Play at home

Open the [game](https://chrisawad.github.io/little-sparks/) on the grown-up’s device. Tap a large picture to choose a game. Each set shows a picture, letter tile or miniature counting frame. Expand **Choose the first card** for a specific example. Reading choices keep the pictures hidden. The first load needs internet access. Once the game is cached you can use that same GitHub Pages address for offline play.

- **Cast** shares just the puzzle with a Chromecast. Open the game in Chrome on Android, tap **Cast** and, if prompted, **Choose TV**. Choose a TV or smart display on the same Wi-Fi. If you only see speakers, open **TV missing from the list?** for help. The phone shows **Connected** once the TV confirms the board. If it shows **Retry TV**, tap it and choose **Send board again**. Select **Connected** → **Stop casting** to keep playing on the phone with the same card. [The receiver](CAST.md) is published worldwide.
- **Cast** → **Use TV browser** appears when direct casting is unavailable or no TV was selected. On an iPhone or iPad, use this option to show the puzzle on a second screen. Open [littlesparks.chrisawad.com/tv](https://littlesparks.chrisawad.com/tv) in the TV’s browser, enter the six-character code from the phone and choose **Watch on TV**. The display needs a browser with WebRTC. A tablet can also scan the TV QR code. Your phone keeps the controls.
- **Family** lets you [invite children](#add-a-childs-phone-or-tablet) to join from other devices. This works independently of casting.

### Install, settings and updates

- Tap **Install** at the top left of the game menu and confirm the browser’s install prompt. On Android you can also choose **Add to Home screen** → **Install** in Chrome. On iPhone or iPad, open the game in Safari and choose **Share** → **Add to Home Screen**. Enable **Open as Web App** if offered, then tap **Add**.
- Open **Settings** at the top right. **Music** controls the tune and **Sound effects** controls the chimes. Both start on and the game remembers each switch. **Volume** starts at 100%. Tap the speaker to mute both or restore the last level without changing either switch. The music starts on the game menu or with your first tap if the browser requires one. When casting, the TV plays the sounds and the slider shows **TV**. Stop casting to bring sound back to the phone. Browser pairing keeps sound on the main phone. There’s no microphone or automatic speech grading.
- All six games start in **Kids mode** by default. Tap the grown-up beside Settings for prompts and family guesses. Tap the child to switch back on the same card. The gear also has this setting. Your device remembers the mode you choose across games. A child on the main phone can reveal pictures or answers and move on, even while hosting a family room or sharing the board with a TV.
- **Board in landscape** starts on the right. Choose **Left** to switch hands. Each device remembers its own preferences when browser storage is available. Narrow layouts keep the board above the controls. In landscape, **Repeat** and **Finish** stay with the grown-up prompts beside the board. The question mark in the game menu opens **How to play**.
- Use the system **Back** button or gesture to close panels, return to the set picker or go back to the game menu. It steps through screens. **Undo** changes a counter. **Games** goes straight to the menu.
- The game checks for releases when it opens, when you return, when the connection comes back and every two minutes while visible. When a new release finishes downloading, choose **Update now** to reload this tab with the current card, counters and answer, or **Later** to keep playing. The update button stays on the game menu. If the tab can’t save your round, finish the round first.
- If **Update now** stalls, the game retries automatically. Tap **Try again** to retry or **Later** to keep playing. For a device stuck on an older updater, open the [online recovery link](https://chrisawad.github.io/little-sparks/update.html) in the same browser and tap **Update now** if offered. Return to your original game tab and update there to resume your card. Leave your site data intact.
- After the first successful online load, the installed game can play all six activities offline. Connecting to a family room or TV needs a connection.

### Add a child’s phone or tablet

1. On the grown-up’s phone, select **Family** → **Create private room**. This also works during a card.
2. On each child’s device, scan the **QR code on the grown-up’s phone** and tap **Join room**. Children can also open [the child page](https://chrisawad.github.io/little-sparks/join.html) and enter the six-character code.
3. Tap **Back to game** and choose a card. Each child gets a symbol, such as **Star**, and can play right away. Everyone can tap letters in **Read It** or tap and drag across the shared ten-frames in **Make the Number** and **Add It Up**.
4. In **Add It Up**, each child’s guess appears beside their symbol on the grown-up’s phone. Other children see only their own guess. A correct number on any device completes the board for everyone. The host controls when words and pictures appear, advances cards and controls the TV. **Room** → **End room** → **End for everyone** disconnects the children and leaves the game on the parent’s phone.

The room supports the grown-up and up to seven child devices. No accounts or player names are needed. [How rooms work and recover](FAMILY.md)

### What’s public and what to keep private

Share the [game link](https://littlesparks.chrisawad.com/) freely. The site, code and artwork are public. The phone uses the receiver’s [application ID](https://developers.google.com/cast/docs/web_sender/integrate) to request a Cast session, so the ID is visible in the downloaded app.

Keep the room code, QR and invitation link within the family. Anyone with an active code can join and see the puzzle. If an unfamiliar symbol appears, end the room and start a new one. The phone saves the current game in the browser tab. [Family rooms](FAMILY.md#implementation) use an online connection service to link devices. [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) logs visitor IP addresses for security.

## Optional development previews

Use Node.js 24 and npm with Git subdirectory support (verified with npm 11.21.3). From the project folder, run `npm ci` on a fresh checkout, then `npm run build`. Keep the preview process running while playing. With dependencies installed, `node --run build` also works without npm on the command path.

### One phone and a computer

1. On the computer, find the current Wi-Fi IPv4 address. On Windows use `ipconfig` and look under Wi-Fi. Use the address of this computer in the next command. The address below is an example.

   ```sh
   node --run home -- 192.168.1.12
   ```

2. Open [the developer preview](http://127.0.0.1:4188/) on the computer to check layout and touch input.
3. Connect the grown-up’s phone to the same Wi-Fi and scan the QR code on the TV view. Keep this controller link on the grown-up’s device. It changes each time the process starts. The phone shows **TV linked** once connected. Pick a game and a set, or expand **Choose the first card** to try a specific example.
4. Tap **TV linked** and then **Disconnect TV** to hand control to another phone. Close the preview process with Ctrl+C when finished.

The Wi-Fi preview uses a local HTTP connection, so use it on a trusted home network. It serves the built game on the selected private address. Only the computer can open the join screen. It keeps the latest public puzzle in memory while a controller is connected. No account, external QR service, permanent server or Google Cast ID is needed for this preview.

To join the local Wi-Fi preview as a child, use `http://<computer Wi-Fi address>:4188/play/`.

### One screen or two browser tabs

Run `node --run preview -- --host 127.0.0.1 --port 4186 --strictPort` and open [Little Sparks](http://127.0.0.1:4186/). Play directly or select **TV preview** → **Open TV preview** and move the second tab to another screen. This mode links tabs within the same browser. To simulate a tablet on the same computer, select **Family** → **Create private room** → **Open child screen**. Tap **Join room** there, then **Back to game** in the parent tab.

The standard production game caches its local cards, fonts and screens after the first successful load on localhost or HTTPS. Refreshing the same tab restores the round when tab storage is available. Closing a tab can discard its round.

## What to try first

- **Name It** — Choose the dog. Everyone sees the picture and **dog** together from the start. Ask “What’s this?” and wait for a sound, word or gesture. **Give a choice** and **Model it** stay on the grown-up’s phone. Tap the picture once to move on. For picture-first play, turn off **Show word with picture** in Settings. Tap the picture to reveal its word, then tap again to move on. The host’s choice applies to the current picture and stays saved on that device.
- **Read It** — Pick a short vowel, a familiar spelling pattern or **All words** for a mix of 40 words. Try **fish**. Tap **s** or **h** to highlight **sh** together. Tap beside the word or choose **Next sound** to step through **f**, **i** and **sh**, then highlight **fish** as a whole to blend the sounds. Tap again to start at **f**. In Kids mode you can also tap a part in **f · i · sh**. On the main device, press and hold anywhere on the board for half a second or tap **Picture**. Lift your finger to keep the picture on screen. Tap the picture, the word or any open space on the board for the next word.
- **ABC** — Choose **A to Z**, **Mix it up**, or a starting letter. Find **Aa** beside the apple. Tap once to show **apple** with the first letter highlighted, then tap again for **Bb**. **Show ABC words** starts off in Settings. Turn it on to see the word from the start and advance with one tap. Name It keeps its own preference.
- **Number Blocks** — Choose **Number blocks** for 1–10 or **Dice faces** for 1–12. Count the cubes or dots and say the number aloud. Tap the board to check the numeral, then tap again for the next card. The number starts hidden. Turn on **Show number right away** in Settings to see both together and advance with one tap. This setting applies to both counting styles. Each number keeps its own cube color, even across two stacks. Try 8 as five blocks and three more, or six dots and two more.
- **Make the Number** — Choose 6. Drag across the top row to fill five boxes, then tap one below. Dragging back over dots leaves them in place. Tap a single dot to remove it. Tap the bottom-right checkmark or anywhere outside the boxes to check. Any arrangement with the right count works. A retry keeps the dots in place. Tap the purple crossing arrows when offered to see matching rows, like three over three.
- **Add It Up** — Choose **Addition**, **Subtraction** or **Mixed**. For **8 + 3**, drag across the two gaps in the first frame, then add a diamond in the second. For **11 − 3**, tap or drag across three dots to cross them out. Tap a diamond to remove it or a crossed dot to bring it back. Mixed sets alternate signs.
- Enter a number at any time. A correct answer on any keypad immediately fills missing diamonds or crosses and shows the completed equation. For answers of ten or more, the keypad waits for the second digit after 1. The grown-up chooses when to move on with the blue arrow.
- The two rows of number keys stay visible while answering in both grown-up and Kids modes, with or without a family room or TV. For a spoken answer, use **Answered aloud** and the bottom-right checkmark.
- If a number or frame check misses, the board gets a brief amber outline and a gentle shake. The device that answered can vibrate once. Reduced motion turns off the shake. Keep building from the same counters or try another number.

**Every game keeps going.** In the standard view, tap **Finish** for a recap. ABC and Number Blocks can cycle in order or shuffle. Each shuffled set shows every card once before repeating. Tap the board to advance Name It, ABC or Number Blocks. In Read It, tap anywhere on the board once the picture appears. The blue **Next card** arrow also works in Read It and both math games. **Skip** moves on without a reveal.

In **Name It**, choose **Animals**, **At home**, **Food**, **Things that go**, **Outside**, **Clothes**, **Playtime** or **Sea animals**. **All pictures** mixes all 180 cards. Open **Choose the first card** and type part of a word in **Find a picture** to jump to a favorite. Choosing a picture starts its topic.

**Again later** saves a picture or problem for optional review when you finish, even across shuffles. **Repeat** resets the current card. **Revisit** goes through saved cards once. **One more** gives you one extra turn. **Games** returns to the menu. Selecting a different group or set starts a new round.

## Develop and verify

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite on port 5186 |
| `npm run check` | Type-check the app and tests |
| `npm test` | Test all ten-frame layouts, arithmetic levels, card privacy, private room permissions, shared moves and validation |
| `npm run build` | Build the controller, child page, TV, classic Cast receiver and offline cache in `dist/` |
| `npm run build:pages` | Build the website, child screen, read-only TV page, dedicated Cast receiver and offline cache |
| `npx playwright install chromium` | Install the test browser if needed |
| `npm run test:browser` | Test isolated production builds in Chromium, including private rooms, WebRTC, the Wi-Fi preview and simulated Cast |

To use an existing compatible headless Chromium, set `CHROMIUM_PATH` to its executable. Tests build into `.browser-build/` and use loopback ports 4216–4220. They never change the Cast ID in `dist/` or contact a real TV.

## One card, two ways to play

Imagine a red ball. In **Name It**, the two-year-old sees the picture beside **ball** and hears a grown-up ask, “What’s this?” In **Read It**, the six-year-old sees the word first. After she reads it, the picture appears beside the word. The same collection can support both games, with different starting sets. Familiar objects and easy spellings are separate decisions.

| Activity | On the TV | On the phone |
| --- | --- | --- |
| **Name It** | The word appears with the picture by default. | The grown-up can offer choices or model the word. Tap once to advance, or turn off **Show word with picture** to reveal the word before advancing. |
| **Read It** | One lowercase word with generous spacing. After success, keep the word visible and show the matching picture. | The reader can tap a letter on the shared phone or any joined child’s screen. The adult can model the sounds, hold the board or tap **Picture** to reveal the illustration, or skip. |
| **Make the Number** | A target numeral above a ten-frame, always five columns by two rows. | Tap or drag to add dots. Tap to remove one. Check the count, then try matching rows if offered. |
| **Add It Up** | Starting dots and an amount to add or take away. A second frame holds quantities above ten. | Tap or drag to add diamonds or cross out dots. Enter the correct number to complete the card. |

## How a round could feel

**Name It** — A dog appears. Pause for a response. A bark, a point or “doggy” gives the adult a turn to say “Dog! The dog says woof.” Try “Can you find your toy dog?” The adult can revisit the picture later. A toddler never has to operate a menu or pronounce a word perfectly.

**Read It** — Show **fish** if the child knows **sh**. If she hesitates, highlight **f · i · sh** from left to right. Let her blend the sounds. When she gets it, hold the board or tap **Picture** and the fish appears beside the word. If she needs a model, read together and give her a turn. Try a short sentence such as “A fish can swim.” when all its patterns are familiar. Begin with easier words like **sun**, **map** and **cat**.

**Make the Number** — Show **6**. Both arrangements below count as six. Starting from five and one, tap the crossing arrows after checking to show three and three.

```text
   five and one          three and three

   ●  ●  ●  ●  ●          ●  ●  ●  ○  ○
   ●  ○  ○  ○  ○          ●  ●  ●  ○  ○
```

If the target is seven and six are filled, try “You have six. What would make seven?” Leave the six dots in place. An empty frame can be checked for zero. Never force a particular filling order.

**Add It Up** — Show the first frame below. Let the child try before offering help. Drag across three spaces to count on, or enter **9** to show the completed frame.

```text
     What is it?                  After reveal

    ● ● ● ● ●                   ● ● ● ● ●
    ● ○ ○ ○ ○  + 3 = ?          ● ◆ ◆ ◆ ○    6 + 3 = 9
```

Count on from six together. “Seven, eight, nine.” Later, a **full** ten-frame plus three should show **13** using a second frame for the extra three. For eight plus three, invite the child to fill the two spaces first and put the last counter in the second frame. Show **8 + 3 = 10 + 1 = 11**.

**Take Away** — Start with eleven. Tap the dot in the second frame and say “ten.” Cross out two more and count back together. The answer shows **11 − 3 = 10 − 2 = 8**. For an example that ends with zero, try **3 − 3**.

## Shared play

- Let the parent pick an activity and level, switch children freely, repeat a favorite or finish at any point. Keep all six games open-ended, with an optional review and a single extra turn after finishing.
- Keep adult prompts and private guesses off the TV. In **Read It**, wait for the grown-up to reveal the picture. No countdown, automatic grading of speech, streak penalty, leaderboard or sibling comparison. Feedback describes what worked. Help and retry stay available.
- Give each screen one clear focus. Aim for large touch targets, strong contrast, calm transitions and optional sound. Respect reduced motion and make all instructions usable without sound.
- Use familiar, unambiguous, original or properly licensed pictures. Keep word, alternative names, image, sound groups and difficulty tags separate. Give each image a stable local asset ID. The second player should get a fresh example if the first just revealed its answer.
- A fun optional handoff after reading **cat** is to let the younger child point to the cat and make its sound. The older child can then build a number of paw prints. Keep this cooperative turn optional and avoid revealing a reading answer early.
- The starting design is local and adult-led. No child accounts, recordings, analytics, ads or cloud profiles are needed. The first build can work on the phone with a local TV preview before Cast setup.

## Family playtest

Try one short set per activity. Notice when the children want help, whether the ten-frame is easy to tap, and whether they ask for another turn. Review the word groups against the phonics patterns the reader knows. Keep any observations with the family.
