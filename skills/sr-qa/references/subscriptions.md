# Subscription and in-app purchase testing

Needs the Premium Plan (what is free, what is premium, plans, prices, trial, offers).
Money: sandbox only (Play license tester, Apple sandbox / TestFlight, payment provider test mode). Never confirm a
real purchase; if the purchase sheet does not say it is a test, stop. The user confirms store dialogs.

## Common cases
| Area | Check |
|---|---|
| Paywall | When it shows, close button, all plans, localized price, period, trial length and renewal text, terms and privacy links |
| Buy | Each plan: success, user cancels, payment declined, pending, double tap, offline, app killed during purchase |
| Unlock | Premium features open at once; ads and ad requests stop; limits and credits follow the plan |
| Persist | Restart, offline, clear data, reinstall, second device, same store account |
| Restore | Restores an active plan; clear message when there is nothing to restore |
| Lifecycle | Trial to paid, renewal, cancel (stays premium until the end), expiry, resubscribe |
| Problems | Grace period, account hold, pause (Play), refund / revoke removes access |
| Change | Upgrade, downgrade and plan switch: right timing and price, no double charge |
| Offers | Trial and intro price only for eligible users; not offered again to old subscribers |
| Manage | Manage / cancel link opens the right store page and is easy to find |
| Security | Entitlement checked by the server or store, not only a local flag; changing device date does not extend it |
| Events | Purchase, trial, renewal and cancel events fire once with correct value and currency |

## Test clocks (confirm in the current store docs)
- Play license testers: renewals are accelerated (about 5 minutes for monthly, 30 for yearly) and stop after a few
  renewals; trial, grace period and account hold are shortened too. Test cards cover approve, decline and pending.
- Apple sandbox / TestFlight: renewal periods are accelerated and configurable per tester.
- Web (Stripe or similar): test cards and test clocks in test mode only.
