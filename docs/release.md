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

Signing is automatic under the Citrus Industries Ltd. team (7M48C3WL5U), which is signed into Xcode
on the release Mac. The app record is "Series 3 Exam Prep" in App Store Connect (Apple ID
6826995722); 1.0.1 (build 2) was submitted for review on 2026-10-25.

```bash
cd ios/App
xcodebuild -project App.xcodeproj -scheme App -configuration Release \
  -archivePath build/App.xcarchive -destination 'generic/platform=iOS' \
  DEVELOPMENT_TEAM=7M48C3WL5U CODE_SIGN_STYLE=Automatic \
  MARKETING_VERSION=$(cat ../../VERSION) CURRENT_PROJECT_VERSION=$(cat ../../BUILD) \
  -allowProvisioningUpdates archive
cp ExportOptions.plist build/ExportUpload.plist
/usr/libexec/PlistBuddy -c "Add :teamID string 7M48C3WL5U" build/ExportUpload.plist
xcodebuild -exportArchive -archivePath build/App.xcarchive -exportPath build/upload \
  -exportOptionsPlist build/ExportUpload.plist -allowProvisioningUpdates
```

The export uploads straight to App Store Connect. Then, in App Store Connect: set the version
number to match `VERSION`, attach the build, and Add for Review, then Submit. iPhone screenshots for
the default slot must be 1206 × 2622 (the iPhone 17 Pro simulator); the 1320 × 2868 set in
`docs/store/screenshots/ios/` is rejected there.

## The server

Merging to `main` deploys the Vercel project `series3`, which serves the sync endpoint the apps
call, the privacy and support pages (`public/privacy/`, `public/support/`) and, until the apps are
live, the browser version. Its `sw.js` retires the old installable web app's service worker.
