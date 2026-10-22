# Google Play listing

Paste-ready text for Play Console → Grow → Store presence → Main store listing. The limits are
Play's. The full description is the App Store one ([app-store-listing.md](app-store-listing.md)).

## App name (30)

Series 3 Exam Prep

## Short description (80)

1,020 Series 3 practice questions, an estimated score and full timed mock exams.

## Full description (4000)

The App Store description, unchanged.

## Category and tags

- App or game: App. Category: Education.
- Tags: Education, Test preparation, Finance.

## Contact details

- Email: CONTACT_EMAIL (see site/README.md)
- Website: https://series3.vercel.app/support/
- Privacy policy: https://series3.vercel.app/privacy/

## App content answers

- **Ads:** No ads.
- **App access:** All functionality is available without special access. There is no login.
- **Target audience:** 18 and over (people preparing for a professional licensing exam). Not
  directed at children.
- **Content rating (IARC questionnaire):** Education/reference. No violence, sexual content,
  profanity, drugs, gambling or user-generated content. No sharing between users. Shares no
  location.
- **Data safety:** the answers in [data-disclosures.md](data-disclosures.md).
- **Advertising ID:** not used; the app declares no `AD_ID` permission.
- **Financial features:** none. The app teaches about futures; it does not trade, hold funds or
  give advice. Answer **No** to every financial-features question.
- **Government apps, health, news:** none.

## Graphics

- Icon (512 × 512): `assets/play-icon-512.png`, drawn by `npm run icons`.
- Feature graphic (1024 × 500): `docs/store/screenshots/play/feature-graphic.png`.
- Phone screenshots (1080 × 2160): `docs/store/screenshots/play/01…05`.

## Releases

Upload the signed bundle (`android/app/build/outputs/bundle/release/app-release.aab`) to Internal
testing first, then promote to Production. See [../release.md](../release.md).
