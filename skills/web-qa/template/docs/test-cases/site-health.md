# Site Health - Test Cases

**Automation:** `tests/site-health/site-health.spec.ts`  |  **Report:** `reports/site-health/site-health test <DD-MM-YYYY>_<HH-mm>.html` (all reports: `reports/index.html`)

## Overview
Basic quality checks that run on every page listed in `test-data/site-map.json`. The list is made by `npm run crawl`. Each case checks all pages in the list and reports which page has a problem.

## Scope and notes
- All cases are read-only (GET requests only). Safe for a live site.
- Pages that need login run only when `TEST_EMAIL` and `TEST_PASSWORD` are set in `.env`.
- Links that look risky (logout, delete, remove, unsubscribe) are never opened.
- Third-party noise (analytics, favicon) is ignored. Change the list in `test-data/site.ts`.

## A. Page health

| ID | Type | Title | Priority | Preconditions | Steps | Expected result |
| --- | --- | --- | --- | --- | --- | --- |
| TC_SITEHEALTH_01 | Stability | Open every page in the site map and check it loads with a status below 400 and a page title | High | Site map is ready | 1. Open each page in the site map. | Every page answers with a status below 400 and has a non-empty title. |
| TC_SITEHEALTH_02 | Stability | Open every page and check there are no JavaScript errors in the browser console | Medium | Site map is ready | 1. Open each page. 2. Read the browser console. | No console errors and no uncaught errors. |
| TC_SITEHEALTH_03 | Stability | Open every page and check no network request fails or returns status 400 or above | High | Site map is ready | 1. Open each page. 2. Watch all network requests. | No request fails and none returns 400 or above. |
| TC_SITEHEALTH_04 | UI | Open every page and check every image on the page loads | Medium | Site map is ready | 1. Open each page. 2. Scroll to the bottom. | Every image has loaded and none is broken. |

## B. Responsive

| ID | Type | Title | Priority | Preconditions | Steps | Expected result |
| --- | --- | --- | --- | --- | --- | --- |
| TC_SITEHEALTH_05 | Compatibility | Open every page on a mobile (375 px wide) screen and check the page does not scroll sideways | Medium | Site map is ready | 1. Set the screen to 375 px wide. 2. Open each page. | The page content is not wider than the screen. |
| TC_SITEHEALTH_06 | Compatibility | Open every page on a tablet (768 px wide) screen and check the page does not scroll sideways | Low | Site map is ready | 1. Set the screen to 768 px wide. 2. Open each page. | The page content is not wider than the screen. |

## C. Links and accessibility

| ID | Type | Title | Priority | Preconditions | Steps | Expected result |
| --- | --- | --- | --- | --- | --- | --- |
| TC_SITEHEALTH_07 | Functional | Collect the internal links from every page and check each one answers with a status below 400 | High | Site map is ready | 1. Open each page. 2. Collect the internal links. 3. Request each link. | No internal link returns 400 or above. |
| TC_SITEHEALTH_08 | Accessibility | Open every page and check basic accessibility: page language, image alt text, form field labels and a main heading | Low | Site map is ready | 1. Open each page. 2. Check lang, image alt, field labels and h1. | The page has a language, images have alt, fields have labels and there is an h1. |

## Summary

| Group | Cases | Automated |
| --- | --- | --- |
| A. Page health | 4 | 4 |
| B. Responsive | 2 | 2 |
| C. Links and accessibility | 2 | 2 |
