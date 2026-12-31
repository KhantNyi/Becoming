# Becoming

A responsive personal dashboard built with Next.js App Router, React and TypeScript. You can use it with a browser-local profile or sign in to a private Firebase account.

## Start locally

Use Node 24.12 or later in the Node 24 series. Run `npm ci` and `npm run dev`, then open [Becoming](http://127.0.0.1:4173). To run a production build, stop the development server, run `npm run build` and then `npm start`. Both servers bind to this computer only.

Keep the same browser profile and address as your previous installation. The local profile uses the existing `becoming` IndexedDB database. On first use it can also import the original `becoming.v1` local storage snapshot. Clearing site data removes your local history.

## Accounts and import

Use the profile icon in the header to create an email and password account. **Copy device data** copies your current local goals, logs, preferences, notes and photos to that account once. **Start fresh** uses the default trackers and no history. Signing out reopens the separate local profile, which remains accessible to anyone using this browser profile. Signing in again opens the account data. Changes to one profile do not transfer to the other automatically.

## Using the dashboard

- Tap a Home tile to log a goal. Open **Goals** to see every illustration, including paused goals. Tap one to explore its milestones, calendar, weekly graph and history. Select a date to review or backfill a log. Tap an entry to edit its note.
- **Notes** opens Memories. Save text, photos or both. A memory can have up to eight images of 15 MB each, subject to browser storage. Its date is the local day the note was created. It stays the same after edits. **On this day** shows earlier years with the same month and day.
- Select **Edit** to reorder trackers, hide sections, or disable animations. Choose **Add tracker** for a preset or a custom goal.
- Weeks begin on Monday. Daily goals with a target of one accept a single log per local calendar day. Open-ended goals show a weekly count. There is no streak or missed-day penalty.
- In-app reminders appear on Home after the chosen local time. They work while the page is open. Bookmark a thought to save it in Notes.
- Each saved goal log waters one shared Monstera. Tap it on Home or Progress for the breakdown and to preview its six stages at 0, 1, 5, 15, 40 and 100 drops. Earlier manual waterings still count. Undoing or deleting logs also removes their drops. Rest days and pauses have no penalty.
- Each tracker has four illustrated milestones based on its schedule. For a weekly goal with a target of one, the stages are 0, 3, 8 and 12 logs. Changing the schedule after logging preserves the original thresholds. Tap any milestone to preview it without changing the log count. Custom trackers can use any of the sixteen illustrations.

## Firebase

The [Becoming project](https://console.firebase.google.com/project/becoming-9f43c2/overview) uses Firebase Authentication with email and password, and the default Firestore database in Bangkok (`asia-southeast3`). This workspace's ignored `.env.local` contains the Firebase web app configuration. On another machine, copy `.env.example` to `.env.local`, fill in the four web SDK values from Firebase project settings, and restart or rebuild Next. Leave emulator mode off for production. Without the Firebase settings the app works locally. Never put admin credentials in browser variables.

- The client uses the Firebase web SDK. Firestore rules restrict each signed-in user to their own documents under `users/{uid}`. The settings document stores tracker order, watering history, preferences and a revision counter. Trackers, logs and notes each have individual documents.
- Account mode needs a connection. Reopen or reload to pick up other devices’ changes. Transactions reject stale updates so one session cannot silently overwrite a newer one. Refresh and retry on conflict.
- The app reads the account’s full non-image history at startup. Photo data loads when needed. An initial import writes the non-image data in one transaction, subject to Firestore request limits. A failed import leaves the local profile intact.
- Photos are split into 512 KiB documents under `users/{uid}/photos/{id}/chunks` to stay on the free plan. Interrupted uploads or failed cleanup can leave unreferenced chunks. A large image library can exhaust Firestore quotas. For a larger deployment, paginate history and move images to private object storage after deciding on billing.
- Rules live in `firestore.rules`. To deploy tested rules with a signed-in Firebase CLI, run `npx firebase-tools@16.0.1 deploy --only firestore:rules --project becoming-9f43c2`. This updates the live rules.

## Checks

Run `npm run typecheck` and `npm test`. With the local app running, `npm run test:browser` uses Playwright with installed Microsoft Edge in fresh contexts. Screenshots are written to `work/`.

To run the isolated account tests, install Java 21 or later, run `npm run emulators` and open a second PowerShell terminal. Run the following commands there.

```powershell
$env:NEXT_PUBLIC_FIREBASE_EMULATORS='1'
node node_modules/next/dist/bin/next dev --webpack -H 127.0.0.1 -p 4180
```

Run `npm run test:firebase` in a third terminal. It checks for the emulator notice before entering synthetic test credentials. It exercises local import, sign-in, account isolation, cross-device loading, stale write protection, photo deletion and undo. Auth and Firestore run on loopback ports 9099 and 8187 under `demo-becoming`. Close the emulator terminal sessions when finished. Keep the emulator flag unset for normal builds.

## Artwork

The [goal and Monstera artwork](public/assets/growth) uses WebP sprite sheets. See [the illustration prompts](docs/Artwork.md).

The built-in image generation tool created [the clay illustrations](public/assets/clay.png) and [the miniature scenes](public/assets/scenes.png). See [the clay prompt](Becoming-Mockups/Quick-Log/Artwork.md) and [the miniature prompt](Becoming-Mockups/Quick-Log/Scenes.md). Inter is bundled with its [license](public/assets/Inter-license.txt).