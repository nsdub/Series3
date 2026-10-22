# Releasing

How a build gets from this repository to the App Store and Google Play. Everything here runs
from the command line on a Mac; the steps marked **(you)** need a person signed in to the store
consoles.

## Versions

- `VERSION` is the version people see (Settings, both stores). Semver: x.y.0 for content or
  features, x.y.z for a fix.
- `BUILD` is the store build number. Both stores refuse a number they have seen, so it goes up by
  one for every upload, on either platform.
- Android reads both files in `android/app/build.gradle`. iOS takes them on the `xcodebuild`
  command line below.

Bump them together in a commit titled `Release x.y.z (BUILD)`.

## Before any release

```bash
npm ci
npm run lint && npm run typecheck && npm run validate:content && npm test
npm run sync          # build the web app and copy it into ios/ and android/
```

## Android

Needs JDK 21 and the Android SDK:

```bash
export JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home
export ANDROID_HOME=/opt/homebrew/share/android-commandlinetools
(cd android && ./gradlew bundleRelease)
```

The bundle is `android/app/build/outputs/bundle/release/app-release.aab`, signed with the upload
key in `~/.config/series3/` (`upload-keystore.jks` and `key.properties`, linked from
`android/key.properties`). **Back both files up in a password manager.** A lost upload key can be
reset through Play support, but it takes days. Play App Signing holds the real signing key.

First release only **(you)**: in Play Console (Citrus Industries Ltd), create the app
"Series 3 Exam Prep", package `app.series3examprep`, free; and under Users and permissions give
`play-publisher@three-seconds.iam.gserviceaccount.com` release access to it.

Then:

```bash
scripts/play.py listing          # text, contact details, icon, feature graphic
scripts/play.py screenshots      # docs/store/screenshots/play
scripts/play.py bundle           # upload and release to the internal track
```

Fill the App content forms (ads, target audience, content rating, data safety) from
[store/play-listing.md](store/play-listing.md) and [store/data-disclosures.md](store/data-disclosures.md),
then promote the internal release to production in Play Console. An app that has never been
published accepts only a draft production release through the API (`scripts/play.py release
BUILD production` creates it); send it for review from Play Console.

## iOS

Needs Xcode and an Apple Developer team. Not yet possible: Citrus Industries Ltd has no Apple
Developer account as of 2026-10-22.

Once it has one **(you)**:

1. Enrol Citrus Industries Ltd in the Apple Developer Program (organisation, D-U-N-S number,
   US$99 a year).
2. In App Store Connect, create the app: name "Series 3 Exam Prep", bundle ID
   `app.series3examprep` (register it under Identifiers first), SKU `series3examprep`, primary
   language English (U.S.).
3. Create an App Store Connect API key (Users and Access → Integrations → Team Keys, role App
   Manager), save the `.p8` to `~/.config/series3/`, and note the Key ID and Issuer ID.

Then a build and upload:

```bash
cd ios/App
xcodebuild -project App.xcodeproj -scheme App -configuration Release \
  -archivePath build/App.xcarchive -destination 'generic/platform=iOS' \
  DEVELOPMENT_TEAM=<team id> MARKETING_VERSION=$(cat ../../VERSION) \
  CURRENT_PROJECT_VERSION=$(cat ../../BUILD) \
  -allowProvisioningUpdates -authenticationKeyPath ~/.config/series3/AuthKey_<key id>.p8 \
  -authenticationKeyID <key id> -authenticationKeyIssuerID <issuer id> archive
xcodebuild -exportArchive -archivePath build/App.xcarchive -exportPath build/export \
  -exportOptionsPlist ExportOptions.plist -allowProvisioningUpdates \
  -authenticationKeyPath ~/.config/series3/AuthKey_<key id>.p8 \
  -authenticationKeyID <key id> -authenticationKeyIssuerID <issuer id>
```

`ExportOptions.plist` (method `app-store-connect`, destination `upload`) uploads the build
straight to App Store Connect, where it appears in TestFlight. Fill the listing from
[store/app-store-listing.md](store/app-store-listing.md), the privacy answers from
[store/data-disclosures.md](store/data-disclosures.md), attach the build and submit for review.

## The server

Merging to `main` deploys the Vercel project `series3`, which serves the sync endpoint the apps
call, the privacy and support pages (`public/privacy/`, `public/support/`) and, until the apps are
live, the browser version. Its `sw.js` retires the old installable web app's service worker.
