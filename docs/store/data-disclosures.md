# Store data disclosures

Answers for the Google Play Data Safety form and the App Store privacy label. They must match the
privacy policy (`public/privacy/index.html`). If what the app sends off the phone changes, update
all three together.

## What leaves the phone

Nothing, unless the reader turns on sync. Then the progress document — answer counts and recent
results per question, flashcard verdicts, mock attempts, sections read and the exam date, with
timestamps — is sent to `https://series3.vercel.app/api/sync` over HTTPS and stored under the sync
code. No name, email, account, device identifier or advertising identifier is collected, and the
app has no analytics, crash reporting, ads or third-party SDKs that collect data.

## Google Play: Data Safety

- Does the app collect or share any of the required user data types? **Yes, collects** (only with
  sync on). Nothing is shared; Vercel stores it as a service provider.
- Is all user data encrypted in transit? **Yes.**
- Do you provide a way for users to request that their data be deleted? **Yes:** Settings →
  Delete synced copy from the server, or by email.
- Account creation: **No.**

| Play data type | Collected | Shared | Ephemeral | Required or optional | Purposes |
|---|---|---|---|---|---|
| App activity: App interactions (study progress) | Yes | No | No | Optional | App functionality |

Not collected: personal info, financial info, health and fitness, messages, photos and videos,
audio, files and docs, calendar, contacts, location, web browsing, app info and performance,
device or other IDs.

## App Store: App Privacy

Tracking: **No.**

| Apple data type | Collected | Linked to the user | Used for tracking | Purposes |
|---|---|---|---|---|
| Usage Data: Product Interaction (study progress, only with sync on) | Yes | No | No | App Functionality |

"Not linked": the sync code is random and the stored document holds nothing that identifies a
person.

Not collected: Contact Info, Health and Fitness, Financial Info, Location, Sensitive Info,
Contacts, User Content, Browsing History, Search History, Identifiers, Purchases, Diagnostics,
Other Data.
