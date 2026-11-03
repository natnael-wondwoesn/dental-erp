# btFana v0.1.65: browser verification report

Checked in the Claude browser pane on https://btfana.dental.clinic-cms.cc as the clinic admin (ADMIN role), on 2026-12-01 after the v0.1.65 rollout. Screenshots are in this folder.

## Deployment
- Release workflow for v0.1.65: success, including the "Deploy to all sites" job.
- `/api/ready`: btFana 200, control 200, Berhanu 200, Abiy 301 (redirect, same as before).
- Per-site version numbers on the control site's Releases page: NOT re-checked (the pane was not signed in to the control site).

## Spec items checked

| # | Spec item | Result | Evidence |
|---|-----------|--------|----------|
| 1 | Patient list columns: Patient ID, Patient Name, Contact, Gender, Age; no Actions column | PASS | 01 |
| 2 | Clicking a patient name opens the profile (Today Visits, Appointments, All Patients) | PASS (checked all three earlier in the session, All Patients again here) | 01 |
| 3 | New patient form: no Date of Birth, Blood Group, Alternate Phone, Email, City, Region, Postal Code; no Emergency Contact card; Contact card has only Phone and Address | PASS | 02, 03 |
| 4 | Details page: no Birthday, Street address, City, ZIP code | PASS (shows Gender, Phone number, Member status, Registered date, Patient ID) | 04 |
| 5 | Toolbar cleanup: no Dental chart, Orthodontics, Medical history, Search records, Edit patient, Send message | PASS | 04 |
| 6 | Single top-right button "New Assessment" | PASS | 04 |
| 7 | Clinical Assessment screen: Patient Name and Doctor read-only and pre-filled, Procedure dropdown, Treatment Cost, Vital signs and Others multi-line boxes | PASS | 05, 07 |
| 8 | Procedure dropdown with catalogue procedures and base prices | PARTIAL: btFana's procedure catalogue is empty, so only "Other (type the procedure)" is offered; cost is typed by hand. Needs btFana's procedure list and prices. | 06 |
| 9 | Save adds a new record with treatment ID, date and time, patient, doctor, procedure, cost, vital signs, notes; confirmation message | PASS (POST returned 201; "Assessment saved for Test Patient." shown) | 07, 10 |
| 10 | History table columns Treatment (ID and date), Patient (name and phone), Procedure, Doctor, Cost, Actions; no Teeth or Status | PASS | 08, 11 |
| 11 | View opens a read-only record (date, doctor, procedure, cost, vital signs, notes) | PASS (0 editable fields, only Close) | 09 |
| 12 | Repeat visit: New Assessment opens blank, saving adds a second record and keeps the first | PASS (TRT202612010002 above TRT202612010001, newest first, first record unchanged) | 10, 11 |
| 13 | No edit or delete of saved records | PASS (PUT, PATCH, DELETE on a record return 404; PUT or DELETE on the list return 405; record unchanged afterwards) | |
| 14 | Removed modules not shown (Orthodontics, Assessment & Treatment, Prescriptions, Drug Catalog, Lab, CRM, Communications, Sterilization, Devices); Forms kept | PASS (sidebar shows Dashboard, Patients, Appointments, Forms, Billing, Accounting & Finance, Inventory, Staff, Reports, Settings; treatments, prescriptions, medications, lab-orders and braces APIs return 403) | 12 |
| 15 | Schedule Appointment card, collapsed by default with a checkbox, in place of the recall card | PASS | 13 |

## Problems found
1. **Layout overflow on narrow screens (fix in PR 107).** The patient details page was wider than the screen (column 668px in a 624px viewport), so cards were clipped at the right edge. Cause: the wide history table forced the grid column open. Visible in screenshots 08 and 13.
2. **Empty procedure catalogue** (item 8 above): needs btFana's real procedure list and prices.
3. **Timestamps** in the history show the browser's timezone, not the clinic's. Correct for staff in Addis Ababa; shown as UTC in this test pane (05:24 AM = 08:24 in Addis Ababa).

## Test data left on btFana
- Patient PAT202600001 "Test Patient" and a second patient "Natnael Test" (not created by this check).
- Two test assessments TRT202612010001 and TRT202612010002 on PAT202600001.
- These are test records; clear them before real use.

## Follow-up: v0.1.66 (layout fix) verified
- Release v0.1.66: workflow and "Deploy to all sites" job succeeded; btFana, control and Berhanu return 200, Abiy 301 as before.
- On btFana's patient details page the document width equals the viewport (624px of 624px) and no element outside a scroll area extends past the right edge. The history table scrolls sideways inside its own card.
- Evidence: 14 (history table fits the screen with margins on both sides) and 15 (Add charge, Medical history and Add files are fully visible; compare with 13).
