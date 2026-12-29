# Economy, shop and loot (TC_ECO_, TC_LOOT_)

Money of players: decide with numbers. Tools: `scripts/economy-check.js`, templates in `docs/economy/`. Everything on a test build with sandbox purchases.

## 1. Map it first
One row per currency and valuable item: sources (level, daily, ad, purchase, gift), sinks (upgrade, booster, revive, gacha), cap, soft or bought, where stored (phone or server), what happens above the cap.
A source without a limit and a sink that can become impossible are findings for the designer. No table from the owner: build it from play, mark "Assumed".

## 2. Rules that always hold
1. New balance = old balance + change. On every screen the same number, after restart too.
2. Never below 0, never above the cap without the written rule, never `NaN`, never a changed sign.
3. One event gives one reward: double tap, back, kill, retry, two devices, network back.
4. Take and give happen together: no payment without the item, no item without the payment.
5. Bought currency does not expire (GAME-02). Bought and free currency are told apart, and which is spent first is written.
6. The price on the button is the price in the store dialog and the amount booked.

**Ledger method:** note every change during a session in `docs/economy/ledger.csv` (event, currency, change, balance on the screen), then `economy-check.js ledger`. It finds jumps, double events and negative
values that the eye misses. With a debug log or server export: use that as the source, and the screen as the check.

## 3. Conditions worth a case
| Area | Cases |
|---|---|
| Spend | Balance = price, price - 1, 0; two purchases at once from two screens; confirm for expensive items; undo if offered |
| Earn | At the cap, one below; reward screen killed before, during and after the counter runs; multiplier (x2 ad) on a changed reward |
| Upgrade | Cost and effect of level 1, 2, a middle one, last; upgrade x10 with money for 7; maximum level button |
| Energy, timers | Full, 0, refill while closed, refill at the cap, speed up with 1 second left, buy while running |
| Gift, trade, code | To self, twice, expired, wrong, to a blocked player, daily limit |
| Bundles, offers | Contents = text, one-time offer not twice, discount against the true normal price, first purchase bonus once |
| Rounding | Percent bonuses on 1, 3, 7; large numbers above 2,147,483,647 and above 9 thousand million million (limit of exact numbers in many engines) |
| Clock | Phone clock one day forward, collect, then back: no free reward, no reward blocked for ever. Ask first, restore automatic time |
| Refund | Sandbox refund: item or balance taken back by the rule, never an account that cannot play |

## 4. Purchases in games (with `subscriptions.md` of `sr-qa`)
Consumable (coins): delivered once, kill between payment and delivery, delivered at the next start, bought twice in a row, pending payment (cash), cancelled, declined, offline, other account logged in between.
Permanent (remove ads, characters): restore on a new phone. Starter packs, season pass, subscription: end and renewal. Deliver after the server checked the receipt: ask, "Not verified" without access.

## 5. Loot boxes, gacha, random rewards
1. **Text:** odds are shown before the purchase, near the button, for each type of item (GAME-01, GAME-02), add up to 100%, are the same in every language, and change when the banner changes.
2. **Numbers:** `economy-check.js sample 1` tells how many draws are needed. Rare items need thousands: use a debug command or a simulation by the developer with the **real** drop code. Draws by
   hand prove only big mistakes. Say how many draws were counted.
3. **Test:** write `odds.csv` (and `draws.csv` in order), run `economy-check.js odds`. "DOES NOT FIT" = with the published odds such a result comes in fewer than 1 of 100 tests: repeat with new draws before logging it.
   "too few draws" is not a pass.
4. **Pity:** counter visible or not, resets only when the item came, per banner, survives restart, update and account change; draw N-1, N, N+1. Is the published rate with or without pity? Ask.
5. **Fair:** same odds for paying and not paying players, new and old, or it is written. Different odds by player: a question for the owner and their lawyer, not a QA verdict.
6. Animation tells the truth: no "almost won" that was never possible, if the owner wants the honest version. Note it, the owner decides.

## 6. Cheating (only own test server and asked for)
Speed by the clock, edited save, replayed reward request, two phones at once, network cut at the moment of loss. Question for each: does the **server** decide? A value decided on the phone can be changed
by players. Report the risk with the place, not a cheat recipe. Deeper: `pentest/SKILL.md` of `android-qa`, with written authorization.

## 7. What QA does not decide
If prices are fair, if the balance is fun, if random rewards are legal in a country. Give numbers: time to earn an item, cost to finish by paying, draws until an item at 50% and 90% (1% odds: 69 and 230 draws).
