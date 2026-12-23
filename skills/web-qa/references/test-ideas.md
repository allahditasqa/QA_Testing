# Test ideas checklist (module chunne aur cases likhne ke liye)

Jo site par applicable ho wahi lo. Har case: ek cheez check, simple English, data title mein. Live site par sab read-only.

## Auth (login / logout / session)
- Login page elements visible (email, password, Sign in); Show-password toggle
- Valid login -> app page; invalid password / unknown email -> error message (max 3 galat attempts)
- Empty submit, malformed email, spaces, bohot lamba input (boundary)
- Protected URL bina login -> login par redirect
- Logout -> session khatam, back button se protected page nahi khulta
- Reload par session rehta hai; password field masked; injection text (`' OR 1=1 --`, `<script>`) safely handle
- (Opt-in) lockout / rate limit

## Navigation and layout
- Header/menu ke sab links sahi page kholte hain; active item highlight
- Logo home par le jata hai; footer links; breadcrumbs; back/forward
- 404 page (galat URL) friendly dikhta hai
- Keyboard: Tab order, Enter/Space se buttons

## Forms (read-only: submit sirf test env mein)
- Required fields khali -> validation message; format (email, phone, date); min/max length
- Special characters, emoji, spaces; paste; autofill
- Error message field ke paas, text clear; success state
- Double-click submit (duplicate submit) -> sirf test env

## Search / filter / sort / pagination
- Search known term, no-result term, special chars, khali; case-insensitive
- Filter combine, reset/clear; sort order sahi; pagination next/prev/last; page size
- Count relations (All = sum of statuses), hardcoded counts nahi

## Lists / tables / cards
- Headers, empty state, loading state, row click -> detail page
- View toggle (cards/table), column sorting, long text truncation

## Detail / profile / settings (read-only)
- Fields dikhte hain, edit mode sirf test env; theme/language preference persist

## Persistence and state
- Reload, doosra tab, nayi session mein choice (theme, language, filters) yaad rehti hai?
- Browser back after action

## Theme (light / dark / system)
- Har main page dono themes mein; toggle aur browser `colorScheme` dono; reload par choice yaad rahe
- Contrast, dialogs, forms, error states, images/logos dark mein; full list `sr-qa` skill ki `references/theme.md`

## Responsive and compatibility
- Mobile 375, tablet 768, desktop 1440: menu collapse, no sideways scroll, tap targets
- (Manual) Safari/Firefox, real devices

## Non-functional basics
- Load time (page 3-5 sec ke andar), console errors, failed requests (site-health mein)
- HTTPS, mixed content, cookies Secure/HttpOnly, security headers (observation ke taur par)
- Accessibility: lang, alt, labels, h1, contrast (manual), keyboard

## E-commerce / payments / uploads (sirf test env + user ki permission)
- Cart add/remove, quantity, coupon, checkout test card (provider ka test mode), order confirmation
- File upload: allowed/blocked types, size limit, 0-byte aur corrupt file (saaf error aaye, endless loading nahi)
- Live site par kabhi payment/order nahi

## Test design techniques
Ye file batati hai **kya** test ho sakta hai; **kitna aur kaise** risk aur technique se aata hai: `sr-qa` skill, `references/test-design.md`.
| Module | Pehli technique |
|---|---|
| Auth, session | State transition, decision table (role x page), error guessing |
| Forms | Equivalence partitioning, boundary values |
| Search, filter, sort | Metamorphic (sakht filter = zyada results nahi), pairwise for filters |
| Cart, coupon, fee | Decision table, boundary values, scenario |
| Lists, profile, admin | CRUD har role ke liye |
| Browser x device x language | Pairwise |

## Usability (main task, naye user ki nazar se)
Kitne steps, kahan rukna ya andaza lagana para, error se wapsi, dark patterns. `sr-qa` skill, `references/product-quality.md` section 4.

## Localization (agar ek se zyada language ho)
Switch aur reload ke baad yaad, `lang` / `dir`, untranslated text ya keys, lambe alfaz, RTL, date / number / currency / plural, fallback.
Poori list: `sr-qa` skill, `references/test-types.md`.

## Ads
Placements, no-fill and ad blocker, layout shift, consent, ads.txt, responsive slots, no accidental clicks.
Full list: `sr-qa` skill, `references/ads-apps.md`.
