# App Factory Studio

## PornRock module

An independent, English-language licensed-media CMS is available at `/pornrock`, with administration at `/pornrock/admin/login`. It includes private uploads, rights/consent record references, independent moderation, role-based admin access, an 18+ self-attestation gate, official API allowlisting, and an optional defensive URL denylist. It does not include scraping, adult media, active providers, or credentials.

See `docs/pornrock/OPERATIONS.md` for setup and production limits, `PROVIDER-API.md` for authorized integrations, `AGPL-COMPLIANCE.md` for the Hentai-Park license review, and `DENYLIST.md` for the MIT-licensed blocking snapshot. The age gate is not a substitute for legally required age assurance, and the local JSON/filesystem store is not a multi-instance production database.


Generate a complete Flutter app from an `app.yaml` build brief, with a RevenueCat
subscription paywall and an AdMob wrapper, and publish each app as a new GitHub
repository. Built for the daily app factory pipeline: one brief in, one shippable
codebase out.

## What it generates

For every brief, the studio produces a Flutter project that follows the factory
scaffold:

- `lib/core/` — config loaded from `assets/config/app.yaml`, theme, service locator
- `lib/features/<screen>/` — one screen per brief entry, with named routes
- `lib/paywall/` — paywall with product list, trial terms, restore, and required links
- `lib/ads/` — AdMob service wrapper (banner + rewarded), ATT/UMP reminders in README
- `lib/widgets/pro_gate.dart` — the gate that turns a screen into the paid path
- `test/config_test.dart`, `README.md`, `docs/store-checklist.md`

The generated code never calls store APIs itself; it only wires RevenueCat
(`purchases_flutter`) and AdMob (`google_mobile_ads`) and reads the brief. This
keeps every app consistent and auditable.

## Run locally

```sh
npm install
npm run dev
```

Open http://localhost:3000.

## Deploy to Vercel

1. Push this repository to GitHub.
2. In Vercel, choose **Add New → Project → Import** and pick the repository.
3. Framework preset is detected as Next.js. Click **Deploy**. No build settings
   are needed.
4. Optional: set the environment variable `GITHUB_TOKEN` (a fine-grained token
   with **Administration: read/write** and **Contents: read/write** permissions)
   in Vercel → Settings → Environment Variables. With it set, publishing does not
   require pasting a token in the browser.

## Brief format

See the sample brief loaded in the UI (`Load sample brief`). Required fields:
`name`, `slug`, `differentiation`, `bundleId.android`, `bundleId.ios`,
`screens[]`, `subscription.entitlement`, `subscription.products[]`.
Optional: `ads` (app IDs and units), `tagline`, `ahaMoment`, policy URLs.

Validation enforces the factory guardrails: kebab-case slug, at least one screen,
at least one subscription product, and a non-empty `differentiation` (the anti-4.3
rule). Policy warnings flag missing AdMob IDs and ungated screens.

## After publishing

Inside the generated repository:

```sh
flutter create . --org <bundle-root> --project-name <package_name>
flutter pub get
flutter analyze
flutter test
```

`flutter create .` materializes the `android/` and `ios/` folders around the
generated Dart code without touching it. Then follow the generated
`docs/store-checklist.md` before any store submission.
