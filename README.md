# QA_Testing

QA skills for Claude Code: test a web app (URL) or an Android app (APK) as a Senior QA engineer.

- `skills/sr-qa`: master skill (QA lead) - product brief, requirement review, risk, strategy, test design techniques, triage, sign-off, routing, learnings.
- `skills/web-qa`: website automation framework (Playwright, TypeScript, Page Object Model).
- `skills/android-qa`: Android testing (functional, UI, ads, security, performance, Play policy).
- `agents/qa-skill-coach.md`: agent that scores the skills (`skills/sr-qa/MATURITY.md`), finds gaps after each run and improves them.
  It leads three sub-agents: `qa-evidence-reviewer` (reads finished runs), `qa-policy-watcher` (checks official policy pages)
  and `qa-skill-verifier` (independent check of changes).
- `GUIDELINES.md`: QA guidelines.
- Job description of every skill and agent, and who decides what: `skills/sr-qa/references/team-roles.md`.

## Install
```
git clone https://github.com/allahditasqa/QA_Testing
cd QA_Testing
node install.js
```
Then use `/sr-qa`, `/web-qa <URL>` or `/android-qa <APK or package>` in Claude Code. After a project: "QA skills ka review karo" (runs `qa-skill-coach`).

Give only a URL or APK and you first get a checklist of test types; only the ones you choose are tested. "Poori testing" runs all.

Ask for one thing and only that is done: "sirf login screen test karo", "ye 3 requirements check karo", "is bug ko retest karo", "requirements review karo".

## How it tests
Product brief and critical journeys -> requirement review -> risk score -> technique and cases -> smoke, High risk, regression -> triage -> report with
user impact and remaining risk -> the product owner decides. The process is in `skills/sr-qa/references/workflow.md`.

## Updates
`sr-qa` checks for a new version when it starts and tells you. To update:
```
git checkout main && git pull && node install.js
```
You can also click **Watch** on GitHub to get notifications.

## Branches
`qa_testing` -> `development` -> `release` -> `main`. Work starts on `qa_testing`; no branch is skipped. Run `node scripts/verify.js` before
each push. Users install from `main`.

Test only apps you own or have permission to test.
