# API - Test Cases

**Automation:** `tests/api/api.spec.ts`  |  Run: `npm run test:api`

## Scope and notes
- Endpoints come from `test-data/api.ts`. With an empty list all cases are skipped and the report should say "API: not tested".
- Read-only: only GET requests. `API_BASE_URL` and `API_TOKEN` are in `.env`.
- Secured endpoints without a token in `.env` are only checked for refused access.
- Manual, on a test system only: create, update and delete, access to data of another user, duplicate requests, rate limit.

## A. API

| ID | Type | Title | Priority | Preconditions | Steps | Expected result |
| --- | --- | --- | --- | --- | --- | --- |
| TC_API_01 | API | Call every endpoint and check the status code and JSON content type | High | Endpoints are listed | 1. Send GET to every endpoint. | Every answer has the expected status and is JSON. |
| TC_API_02 | API | Check required fields exist with the right type | High | Fields are listed | 1. Send GET to every endpoint. 2. Read the listed fields. | Every field exists with the listed type. |
| TC_API_05 | API | Ask for a record that does not exist and check the answer is 404 | Medium | A missing record path is listed | 1. Send GET with an unknown ID. | The answer is 404. |
| TC_API_06 | API | Send invalid input and check it is rejected with a 4xx error | Medium | An invalid input path is listed | 1. Send GET with a wrong value. | The answer is a 4xx error, not 200 or 500. |

## B. Security and performance

| ID | Type | Title | Priority | Preconditions | Steps | Expected result |
| --- | --- | --- | --- | --- | --- | --- |
| TC_API_03 | Security | Call secured endpoints without a token and check access is refused | High | Secured endpoints are listed | 1. Send GET without a token. | The answer is 401 or 403. |
| TC_API_04 | Security | Call secured endpoints with a wrong token and check access is refused | High | Secured endpoints are listed | 1. Send GET with a wrong token. | The answer is 401 or 403. |
| TC_API_07 | Security | Check error answers do not show stack traces or database errors | Medium | Error paths are listed | 1. Send GET to the error paths. 2. Read the answers. | No internal details are shown. |
| TC_API_08 | Performance | Check every endpoint answers within its time limit | Medium | Endpoints are listed | 1. Send GET to every endpoint once. | Every answer comes within the limit. |
