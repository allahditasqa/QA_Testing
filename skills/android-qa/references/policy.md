# Google Play policy checklist

Policies change: before a release, confirm the dates in the Play Console Policy deadlines page
(support.google.com/googleplay/android-developer/table/12921780) and say which items were checked on screen
and which need Play Console access (ask the user; mark those "Not verified").

## Technical
- Dates, sources and 2027 changes: `references/policies.md` of the `sr-qa` skill (PLAY rows). Cite the row ID.
- New apps and updates target API 36 (from 31-08-2026).
- 16 KB page size support for apps with native libraries (updates blocked without it from 01-02-2027).
- Memory limits and R8 / DEX optimization (from 15-02-2027).
- Foreground services have a declared, allowed type.

## Privacy and data
- Privacy policy link works, in the app and on the store, and names this app and company.
- Data safety form matches what the app and its SDKs collect (needs Play Console).
- Prominent disclosure and consent before collecting sensitive data in unexpected ways.
- Accounts: delete account inside the app and by a web link; data is deleted, not only deactivated.

## Permissions
- Only permissions the core features need. SMS, call log, all files access, QUERY_ALL_PACKAGES, background location,
  photo/video, contacts, accessibility service, install packages: core use and often a declaration.
- Use the system photo picker / contact picker when broad access is not needed.

## Ads
- No unexpected full screen ads: not at launch before content, on exit, on every tap or during a task.
- Full screen ads can be closed within 15 seconds (rewarded opt-in excepted).
- No ads outside the app, on the lock screen, or looking like system notifications or app buttons.
- Child-directed or mixed audience apps follow the Families rules.

## Payments and subscriptions
- Digital goods use Play Billing. Price, period, trial end and renewal are clear before purchase; easy close button.
- Cancel / manage subscription is easy to find. Restore purchases works.

## Store listing and content
- Name, icon, screenshots and description match the app; no fake features, ratings or "#1" claims.
- No other brand's name, logo or content without permission; no impersonation.
- No forced or pre-filled rating prompts, no rewards for ratings.
- Content rating fits; user generated or AI content has report and block options.
- Audience with children: Families policy, no restricted ads SDKs.
