# GEM HR workspace

Open the HR workspace in the existing GEM shell. The HR login uses company code, username and password issued by the custom HR service. The parent document keeps the HR bearer token in memory across iframe navigation. Reloading the shell requires another login. Signing out of HR calls the backend logout endpoint. GEM logout also clears the in-memory HR session and attempts revocation. Use HR sign-out first to wait for revocation.

## Deployment contract

Serve the frontend over HTTPS. Route the same-origin prefix `/zenhr/api/` to the custom Zen HR Flask service at `/api/`, preserving the remaining path, query string, Authorization header, method, multipart boundaries and response status. For example, `/zenhr/api/auth/me` reaches `/api/auth/me`. Keep this route separate from GEM Operations and from any SPA fallback. Disable response caching and request body logging for this route. Allow enough upload space for two 10 MiB workbooks plus multipart overhead. The prefix lives in `hr/api.js`. No production domain or device credentials are bundled.

A static server alone cannot authenticate. Verify a staging HR account first. Confirm access denial with an employee account and check employee scope with a manager. The backend remains authoritative for every action.

## Connected screens

The route map in `hr/live.js` identifies 29 entry pages. They share views where the service exposes the same records. Report pages here show source data, without ZenHR's custom export layouts.

- Dashboard summaries use the linked employee, current browser date and permitted queues. Use the date range filter for other workdays. Enter dates and times in company local time.
- Employee directory, profile, attendance, clock actions, corrections, schedules, assignment, holidays, leave requests and decisions, balances, ledger, overtime and entries. Employee ID means the internal numeric ID shown in the directory. Employment number and terminal PIN remain separate text identifiers.
- Financial requests, assigned decisions, loans, payslips and breakdowns, salary packages, periods, adjustments and attendance deduction queue. The period ID comes from Payroll periods. Requests needing attachments require an existing employee-owned attachment ID. Payroll calculation, final approval and payment have no controls here.
- Workbook previews for employees, salary packages and historical April 2026 attendance plus payroll. No import commit from this interface.
- Remaining pages have a bilingual sample-data banner. They retain Adel's prototypes. Do not enter real information there. Some technical fields and backend errors use English.

## ZKTeco pilot

1. A user with `attendance.manage` registers a device by serial, label and branch. Save the one-time key in the approved secret store before closing the dialog. Rotation revokes the old key.
2. Configure the branch relay and terminal separately using the backend DEVICE_INTEGRATION.md instructions. Terminal traffic uses its own device endpoint. Never put a gateway key in frontend files.
3. Check contact and upload times. Map PINs as strings with inclusive validity dates. Preserve leading zeros and allow for overnight check-outs.
4. Check the punch inbox. Preview a workday by employee ID and shift start date. Compare event IDs, shift, times and calculated minutes. Apply only after review. If records change, close and obtain a fresh preview. HR cannot apply their own attendance.
5. Check the resulting day in Attendance, test retry deduplication and verify payroll locks on staging before switching off any existing attendance feed.

## Offline checks

Run `node --check hr/api.js`, `node --check hr/live.js` and `python tests/hr_smoke.py` with Python Playwright and Chromium or Edge. The browser test uses a minimal iframe shell, synthetic responses and no company records. Live backend, hosting and physical device verification are separate deployment checks.
