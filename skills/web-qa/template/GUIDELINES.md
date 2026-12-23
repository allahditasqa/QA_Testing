# {{SITE_NAME}} - Guidelines & Learnings

Living notebook. Jab bhi koi nayi cheez seekho (site ka behavior, locator trick, bug, Playwright gotcha), yahan likho. Naye entries upar.
Format: **Date | Area | Learning | Action / Rule**.

## Entries

| Date | Area | Learning | Action / Rule |
| ---- | ---- | -------- | ------------- |
| {{DATE}} | Framework | Project web-qa skill se bana. Pehle ke projects (pichle projects) ke learnings neeche "Carried-over lessons" mein hain | Ye sab pehle se mante hue chalo, site par confirm karo |

## Carried-over lessons (pichle projects se, har site par check karo)
- `locator.fill()` se kai sites par email validation/JS events nahi chalte; `pressSequentially` chalta hai. Lambi value (1000 chars) `fill()` se.
- Galat logins par lockout ho sakta hai (429, 15 min). Default mein max 3 galat attempts; extra security tests opt-in (`(Opt-in)` title mein).
- Zyada parallel logins/requests se server slow ya down ho sakta hai: `workers: 2`.
- Counts page load par pehle 0 hote hain: `expect.poll` se wait karo, hardcoded counts mat rakho, relations check karo.
- Button names substring match karte hain ("Light" vs "Lighten Image"): `getByRole(..., { name, exact: true })`.
- `--reporter=list` flag dene se custom report nahi banti (config reporters override).
- Reports mein app ke screenshots hote hain (internal data): reports/evidence kabhi commit nahi; repo private.
- Windows par bash heredoc/quoting kabhi fail hoti hai: files Write tool se banao.
- Bina login protected URL kholne par aksar `/login` par redirect hota hai.
- Tez crawl (baghair waqfe) par site IP block kar sakti hai (403, phir robot check): crawl ka default waqfa 1.5 s kam mat karo, block ho to ruko, dobara dobara hit mat karo.
- SPA par `npm run crawl` khali map (sirf Home) de sakta hai: `test-data/site-map.json` haath se likho, warna site-health sirf Home check karega.
- File upload ke baad list/result thodi der baad bharta hai: `expect.poll` se wait karo, foran read karke "not contain" assert mat karo (false pass).
- Negative tests (4xx/5xx, offline) browser console mein "Failed to load resource" banate hain: un spec files mein `test.use({ allowPageErrors: true })`.
- Output file ka sach download karke kholo (pdf-lib/JSZip): UI ka message kafi nahi (jaise redaction ka text file mein reh jana).
- Editors mein change ke foran baad Save race kar sakta hai: change ke baad UI settle hone do (thumbnails load + chhota wait), aur is race ko defect/observation likho.

## Locator rules
1. Pehle `getByRole`, `getByLabel`, `getByPlaceholder`; CSS/XPath last resort.
2. Locators sirf `pages/` mein.

## Pitfalls checklist (naya test likhne se pehle)
- [ ] Test independent hai (kisi doosre par depend nahi)?
- [ ] Credentials chahiye to `test.skip(!ENV.hasCredentials, ...)`?
- [ ] `waitForTimeout` ki jagah auto-wait / `expect`?
- [ ] Test read-only hai (live site)?
- [ ] Naya learning is file mein likha?
