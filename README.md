# Becoming

A responsive personal dashboard built with Next.js App Router, React and TypeScript. Sign in with a Firebase email and password account to save goals, logs, notes and photos permanently. Guest mode runs a temporary demo in memory.

## Start locally

Use Node 24.12 or later in the Node 24 series. Run `npm ci` and `npm run dev`, then open [Becoming](http://127.0.0.1:4173). To run a production build, stop the development server, run `npm run build` and then `npm start`. Both servers bind to this computer only.

Keep the same browser profile and address as your previous installation. The local profile uses the existing `becoming` IndexedDB database. On first use it can also import the original `becoming.v1` local storage snapshot. Clearing site data removes your local history.

## Guest mode

Select **Try as guest** on the welcome screen. The sample dashboard starts at four drops, so one log triggers the first celebration. Use **Preview growth** to choose a species and a stage, play or replay the animation, stop one drop before a milestone, or explore the full garden. Selecting stage one lets you start at zero. Changing scenarios replaces the sample logs and plants, keeping your temporary notes and goal settings.

Guest mode uses an in-memory repository. Exiting or refreshing clears all guest changes, including photo uploads. The browser theme preference is shared. Guests have no access to the previous device profile or any account records. Guest content never syncs to Firebase.

## Accounts and import

Sign in or select **Create an account**. On first sign-in, **Copy device data** imports a previous browser profile, including photos. **Personalize my dashboard** lets you choose starter goals, a name and a personal reminder. Reopen it from Account to change that reminder or add more goals without resetting your history. Guests can try it from Account too. **Start fresh** uses the default trackers and no history. The original device copy stays in the browser. After importing from a shared browser, clear that old site data if other users should not be able to import it. Use the profile icon to sign out and return to the sign-in screen.

## Using the dashboard

- Tap a Home tile to log a goal. Open **Goals** for illustrated previews. Each card shows up to two lines of your description, or an activity summary or upcoming milestone if left blank. Scheduled goals show progress toward your target. Open-ended goals show the last log date. Tap **…** to edit, **Log** to record an entry, or the card to see the full description, milestones, calendar, weekly graph and history. Select a date to review or backfill a log. Tap an entry to edit its note or measurement.
- In **Goals → Edit → Track by**, choose one tap, kilometres, miles, minutes, hours or a custom unit like pages. Measured goals take positive amounts with up to three decimal places. A session earns one drop regardless of its size. Previous entries keep their units. A measured target and its chart only sum matching units. One-tap targets count sessions across all units.
- Use **Start** on Home, Goals or a goal’s detail page to time a session. **Goals → Edit → Session timer** offers Off, Stopwatch, Countdown and Focus with five-minute breaks. Only working time counts. Minimize the timer to keep using all five tabs. Only one timer runs at a time. The optional ambient sound plays while the timer runs in the foreground.
- **Finish** lets you adjust minutes and seconds before saving. Walk and Run accept optional manual distance in km or miles. No GPS is used. A blank distance still records time and earns a drop without advancing a distance target. Add a photo or reflection to also save a dated copy in Memories. The copy is independent after saving. Undo removes both. Goal history and Progress show weekly and monthly charts. Distance totals use kilometres. A linked Vision shows lifetime totals when opened.
- Signed-in timers store timestamps in Firebase and catch up after a reload or screen lock. Changes need a connection. Countdown completion waits for review in the app. There are no background alerts. Unsaved review edits and photos do not survive reloads. Guest timers clear on refresh or exit.
- **Vision** is a private board. Choose **Add** to save a photo, a short thought, or both. Choose a size and optionally link to one goal. Use **Arrange board**, select two cards to swap, then press **Done**. Open a card to edit, visit the goal, pin it to Home or mark it achieved. One card can be pinned at a time. Guest mode includes a sample board. Signed-in boards start empty.
- **Mark achieved** moves a card into Memories under today's date and current plant. You can undo from the confirmation. Active visions use the same private note and photo storage and are excluded from weekly reviews, the timeline and garden albums.
- **Memories** holds text, photos or both. A memory can have up to eight images of 15 MB each, subject to browser storage. Its date is the local day the note was created. It stays the same after edits. **On this day** shows earlier years with the same month and day.
- Select **Edit** to reorder trackers, hide sections, or disable animations. Choose **Add tracker** for a preset or a custom goal.
- Weeks begin on Monday. Daily one-tap goals with a target of one accept a single log per local calendar day. Open-ended goals show a weekly count. There is no streak or missed-day penalty.
- **Progress → This week** summarizes activity through today, with a previous-week comparison over the same weekdays or an observation about goals logged together. Use the arrows to visit earlier weeks. **Write a reflection** adds a memory linked to the selected week, dated when you wrote it.
- In-app reminders appear on Home after the chosen local time. They work while the page is open. Bookmark a thought to save it in Memories.
- Night mode follows the device setting until you use the moon or sun in the header. Your choice is saved in this browser.
- Every goal log waters your current plant. Tap it for the breakdown and six growth stages at 0, 5, 30, 90, 180 and 270 drops. At three logs per day, full growth takes about 90 days. Each new stage opens a celebration with an undo option. Earlier manual waterings count. Previously mature Monsteras keep the original 100-drop threshold.
- Open **Progress → My garden** or tap the plant on Home to see your current plant and collection. Select a plant to explore its six growth stages, activity and log history. Choose from Monstera, orange tree, pink orchid and pine bonsai. When you switch, the old plant stays in your garden and extra drops carry over. Editing older cycles cannot remove collected plants. Deleting current logs removes their drops. Pauses are free.
- Select a mature plant to see its active days, goal totals, notes and photos. The album links to your original memories. Notes saved before this feature use their dates to infer which plant they belong to. New notes store the plant cycle, including when two cycles fall on the same day.
- Each tracker has four illustrated milestones based on its schedule. For a weekly goal with a target of one, the stages are 0, 3, 8 and 12 logs. Changing the schedule after logging preserves the original thresholds. Tap any milestone to preview it without changing the log count. Gym uses four full-body strength stages. **Add goal → Run** starts on a treadmill and progresses through an outdoor run, a road race and a marathon finish. With the default three runs per week, the four stages are reached at 0, 9, 24 and 36 logs. Dieting and Skincare start with one daily check-in. Language learning starts at three sessions a week. Self-improvement has a laptop that grows into a desk setup and no quota. You can edit these schedules and choose from all 21 illustrations for custom trackers.

## Install on mobile

Open the production site over HTTPS and choose **Install** on the welcome screen or **Install Becoming** in Account. On iPhone and iPad use Safari’s **Share → Add to Home Screen**. The production service worker caches the reconnect page only. Installation does not enable offline logging or account sync. Use a production build on localhost for installation tests.

## Firebase

The [Becoming project](https://console.firebase.google.com/project/becoming-9f43c2/overview) uses Firebase Authentication with email and password, and the default Firestore database in Bangkok (`asia-southeast3`). This workspace's ignored `.env.local` contains the Firebase web app configuration. On another machine, copy `.env.example` to `.env.local`, fill in the four web SDK values from Firebase project settings, and restart or rebuild Next. Leave emulator mode off for production. If Firebase configuration is missing, only guest mode is available. Use the emulators for offline development. Never put admin credentials in browser variables.

- The client uses the Firebase web SDK. Firestore rules restrict each signed-in user to their own documents under `users/{uid}`. The settings document stores tracker order, watering history, garden, preferences, active timer and a revision counter. Trackers, logs and notes each have individual documents.
- Account mode needs a connection. Reopen or reload to pick up other devices’ changes. Transactions reject stale updates so one session cannot silently overwrite a newer one. Refresh and retry on conflict.
- The app reads the account’s full non-image history at startup. Photo data loads when needed. An initial import writes the non-image data in one transaction, subject to Firestore request limits. A failed import leaves the local profile intact.
- Photos are split into 512 KiB documents under `users/{uid}/photos/{id}/chunks` to stay on the free plan. Interrupted uploads or failed cleanup can leave unreferenced chunks. A large image library can exhaust Firestore quotas. For a larger deployment, paginate history and move images to private object storage after deciding on billing.
- Rules live in `firestore.rules`. To deploy tested rules with a signed-in Firebase CLI, run `npx firebase-tools@16.0.1 deploy --only firestore:rules --project becoming-9f43c2`. This updates the live rules.

## Checks

Run `npm run typecheck` and `npm test`. Browser tests use Playwright with installed Microsoft Edge and the local Firebase emulators. Screenshots are written to `work/`.

To run the isolated account tests, install Java 21 or later, run `npm run emulators` and open a second PowerShell terminal. Run the following commands there.

```powershell
$env:NEXT_PUBLIC_FIREBASE_EMULATORS='1'
node node_modules/next/dist/bin/next dev --webpack -H 127.0.0.1 -p 4180
```

Run `npm run test:browser`, `npm run test:sessions`, `npm run test:personal` and `npm run test:firebase` in a third terminal. The test suite checks for the emulator notice before entering synthetic test credentials. It exercises vision board persistence, photo archiving, personalization, measured goals, weekly reflections, garden albums, local import, sign-in, account isolation, cross-device loading, stale write protection, photo deletion and undo. Auth and Firestore run on loopback ports 9099 and 8187 under `demo-becoming`. Close the emulator terminal sessions when finished. Keep the emulator flag unset for normal builds.

With a local production build running on port 4173, run `npm run test:install` to check the manifest, icons, browser installability, offline screen and recovery.

## Artwork

The [goal and garden artwork](public/assets/growth) uses WebP sprite sheets. See [the illustration prompts](docs/Artwork.md).

The built-in image generation tool created [the clay illustrations](public/assets/clay.png) and [the miniature scenes](public/assets/scenes.png). See [the clay prompt](Becoming-Mockups/Quick-Log/Artwork.md) and [the miniature prompt](Becoming-Mockups/Quick-Log/Scenes.md). Inter is bundled with its [license](public/assets/Inter-license.txt).