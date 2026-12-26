# GEM HR workspace

The full GEM shell uses the existing GEM login. Every HR request is checked using the existing GEM session. HR roles are independent of Operations permissions. An unlinked user sees an access message. Only standalone HR pages use separate local credentials. See GEM_SSO.md in the sibling HR backend for migration 19 and administrator-managed account linking.

## Single sign-on before deployment

From gem-app run `python -B tests/start_sso.py "C:\path\to\mariadb\bin"` with the sibling backend requirements installed. Open http://127.0.0.1:5083/ and sign in once using hr_admin and the temporary GEM password from the console. Choose GEM Human Resources in the workspace menu. Other accounts include payroll_admin, employee, hr_admin_review and payroll_admin_review. The unlinked account is an Operations admin with no HR access.

This launcher uses the real GEM sign-in page and navigation with a local identity fixture, an informational Operations landing page and the real HR backend. It does not call the live Operations service. Ctrl+C stops the server. The test HR database and its local DB credentials persist under %LOCALAPPDATA%\GEM-HR-SSO\local-v1. Keep this directory private and use synthetic records only. A new test sign-in password is generated on each start. The standalone HR test on 5082 remains disposable.

Run `python -B tests/hr_sso.py "C:\path\to\mariadb\bin"` with Playwright Chromium to test sign-in, navigation, access denial, logout and database persistence using a temporary profile.

## Connect your local GEM development server

Use a trusted local Operations server on 127.0.0.1 port 5000 with test data only. Run `python -B tests/start_sso.py "C:\path\to\mariadb\bin" --local-gem`. This mode forwards login to the local server and uses an independent persistent HR sandbox under %LOCALAPPDATA%\GEM-HR-SSO\operations-v1. Login can change the GEM relogin flag. Logout ends only the local 30-minute bridge session. The original Operations token can remain valid until expiry. The existing Operations logout handler has destructive side effects and is never invoked by this bridge.

1. Sign in at http://127.0.0.1:5084/ using a GEM administrator from your test database.
2. Open http://127.0.0.1:5084/hr/hr-access.html in a second tab. Use CRISTAL, sandbox_operator and the independent temporary password from the console.
3. Select a sample employee, verify the numeric GEM ID and choose the required roles. System administrator has full test access including account management. HR administrator is for HR duties. Enter a test review reference and confirm.
4. Sign out of the operator tab. Refresh GEM and select HR. Subsequent access uses the existing GEM session. Self-edits require another administrator. Existing roles persist on unlink.
5. In deployment, route same-origin GET /api/users to the trusted GEM directory with its access controls. Follow the backend GEM_SSO.md prerequisites. Never deploy the sandbox operator, local bridge or test database.

Run `python -B tests/hr_access.py "C:\path\to\mariadb\bin"` with Playwright Chromium and sibling GEM_Representative_App and Zen-Hr-backend checkouts to test the real GEM routes with synthetic SQLite data and disposable HR MariaDB.

## Assign standard access in bulk

Apply backend migration 20 after 19. The sandbox launcher applies it at startup. In HR user management choose **Set up employee access in bulk**. Review suggested unique work email matches against authoritative records, or paste two columns from Excel with no header (employment number including leading zeros, permanent GEM user ID). Select the verified matches, enter the review reference and confirm. Existing accounts stay unchanged. Leave uncertain identities unchecked. Keep batches to 500 or fewer.

New automatic links get employee self-service. Only a non-admin GEM manager with an eligible HR team receives team access. Explicit role changes override defaults until an administrator restores automatic roles. A GEM administrator receives no elevated HR permissions by default. Sidebar grants refresh on focus, workspace menu opening and every minute in HR. HR APIs enforce authorization independently. For single new links leave all roles unchecked to use the automatic policy.

## Deployment contract

Serve the frontend over HTTPS. Route the same-origin prefix `/zenhr/api/` to the custom Zen HR Flask service at `/api/`, preserving the remaining path, query string, Authorization header, method, multipart boundaries and response status. For example, `/zenhr/api/auth/me` reaches `/api/auth/me`. Keep this route separate from GEM Operations and from any SPA fallback. Disable response caching and request body logging for this route. Allow enough upload space for two 10 MiB workbooks plus multipart overhead. The prefix lives in `hr/api.js`. No production domain or device credentials are bundled.

A static server alone cannot authenticate. Verify a staging HR account first. Confirm access denial with an employee account and check employee scope with a manager. The backend remains authoritative for every action.

## Connected screens

The route maps in `hr/live.js` and `hr/workspace.js` cover 64 entry pages. Apply backend migrations 18 and 19 before using the expanded workspace. They share views where the service exposes the same records. Report pages here show source data, without ZenHR's custom export layouts.

- Some menu items are hidden for everyone. Their pages and code stay. The `parked` list in `hr/api.js` holds their names: delete a name to bring the item back, and raise the `api.js?v=` number in `index.html` so browsers load the change.
- Dashboard summaries use the linked employee, current browser date and permitted queues. Use the date range filter for other workdays. Enter dates and times in company local time.
- Employee directory, profile, attendance, clock actions, corrections, schedules, assignment, holidays, leave requests and decisions, balances, ledger, overtime and entries. Employee ID means the internal numeric ID shown in the directory. Employment number and terminal PIN remain separate text identifiers.
- Financial requests, assigned decisions, loans, payslips and breakdowns, salary packages, periods, adjustments and attendance deduction queue. The period ID comes from Payroll periods. Employees ask for a loan, an advance or an expense under My financial requests, which also opens from Salary Advances and Expenses for staff without company payroll access. Decisions are made in Approvals. Receipts cannot be uploaded yet. Payroll managers can create a period, start a draft, create and activate a versioned policy, snapshot it and calculate a draft with explicit employee IDs. Review a draft under Payroll runs. Final payroll approval and payment are disabled.
- Workbook previews for employees, salary packages and historical April 2026 attendance plus payroll. Review the preview before selecting Confirm import. Template imports reuse the preview SHA and file. The April route resends both original files and revalidates them.
- Additional screens cover headcount by status and provisional flag, terminated profiles, attendance summaries, daily and calendar-month worksheets, column selection for employees or attendance, financial requests, reimbursement rows, carryover ledger entries, deduction rules, device branches and pending queues. These are scoped views. Employee locations are limited to device branches. Pending queues show the first 20 items per group. Employee financial history is capped by the API at 100. Monthly attendance groups recorded days and does not calculate payroll or infer absence from missing records. No financial postings are created by reports.
- HR staff can add employees, edit names, create shifts, open balances, adjust balances and run company accrual or carryover. An effective-dated salary package creates a version. Advanced allocation and component fields take JSON. Some technical labels and backend messages remain in English.
- Workspace records are submitted under unique references and reviewed by a separate authorized person. Trips, flights, part-time hours, non-payroll entries, project budgets, allocations and reserves are planning or review records only. No money is posted. Use approved categories for text documents. Approved official letters appear under My letters. Templates, feedback and competency scores are text or numeric records. This version does not attach binary files, conduct feedback surveys, book travel or send letters.
- Settlement and insurance screens read existing values. The bank CSV contains only masked review data for the selected page. Official Form 2, bank-ready instructions and final settlement execution require separate specifications. Compensation comparison uses the entered benchmark. Timeline comparison lists planned dates and durations. None of these reports authorizes payments.

## ZKTeco pilot

1. A user with `attendance.manage` registers a device by serial, label and branch. Save the one-time key in the approved secret store before closing the dialog. Rotation revokes the old key.
2. Configure the branch relay and terminal separately using the backend DEVICE_INTEGRATION.md instructions. Terminal traffic uses its own device endpoint. Never put a gateway key in frontend files.
3. Check contact and upload times. Map PINs as strings with inclusive validity dates. Preserve leading zeros and allow for overnight check-outs.
4. Check the punch inbox. Preview a workday by employee ID and shift start date. Compare event IDs, shift, times and calculated minutes. Apply only after review. If records change, close and obtain a fresh preview. HR cannot apply their own attendance.
5. Check the resulting day in Attendance, test retry deduplication and verify payroll locks on staging before switching off any existing attendance feed.

## Offline checks

Run `node --check hr/api.js`, `node --check hr/live.js` and `python tests/hr_smoke.py` with Python Playwright and Chromium or Edge. The browser test uses a minimal iframe shell, synthetic responses and no company records. Live backend, hosting and physical device verification are separate deployment checks.

## Local integration before deployment

Keep this repository and Zen-Hr-backend in sibling folders. Use Python with the backend requirements installed and the Windows MariaDB 10.11 distribution. From gem-app run the following with the actual binary folder.

```powershell
python -B tests/local_hr.py --bin "C:\path\to\mariadb\bin"
```

Open http://127.0.0.1:5082/ and select company CRISTAL. Users are hr_admin, payroll_admin, employee, hr_admin_review and payroll_admin_review. Use the temporary password printed to the local console. Stop with Ctrl+C. Each run initializes a new loopback-only temporary MariaDB using the sibling fresh schema, creates five synthetic accounts and mounts the real Flask application at /zenhr. The standalone shell skips the independent Operations login. No real employee records are imported. Nothing survives a normal shutdown. Keep this server local and out of production. Serve only frontend assets from the deployment web root.

For the integration test install Python Playwright with Chromium or Edge. Run `python -B tests/hr_integration.py "C:\path\to\mariadb\bin"`. It starts an isolated service on random ports, visits the connected routes with role checks and exercises actual device registration and PIN mapping. It does not simulate a physical device or certify payroll.

Run `python -B tests/hr_contract.py "C:\path\to\mariadb\bin"` to verify role boundaries, review transitions, company isolation, duplicate rejection, the migration 18 upgrade, salary package setup, policy snapshots, draft calculation and report queries. Only the local launcher creates reviewer accounts and a second test tenant. Production accounts must be provisioned separately.