# QA_Testing

QA skills for Claude Code: test a web app (URL) or an Android app (APK) as a Senior QA engineer.

- `skills/sr-qa`: strategy, web and mobile checklists, learnings, update check.
- `skills/web-qa`: website automation framework (Playwright, TypeScript, Page Object Model).
- `GUIDELINES.md`: QA guidelines.

## Install
```
git clone https://github.com/allahditasqa/QA_Testing
cd QA_Testing
node install.js
```
Then use `/sr-qa` or `/web-qa <URL>` in Claude Code.

## Updates
`sr-qa` checks for a new version when it starts and tells you. To update:
```
git checkout main && git pull && node install.js
```
You can also click **Watch** on GitHub to get notifications.

## Branches
`qa_testing` -> `release` -> `main`. Run `node scripts/verify.js` before each push. Users install from `main`.

Test only apps you own or have permission to test.
