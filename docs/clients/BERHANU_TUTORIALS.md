# Dr Berhanu Belta clinic - staff video tutorials

Site: https://drberhanubelta.dental.clinic-cms.cc  
Videos are in `artifacts/berhanu-tutorials/` (each as `.mp4` plus a smaller `.gif`).
Each video is a captioned slideshow of real screens (title card, numbered steps with
the clicked area outlined in orange, end card). About 25-40 seconds each.

Sign in with your clinic account at `/login` (email or mobile number + password).
The first step of every tutorial assumes you are signed in.

## Status

| # | Video | Status |
| - | ----- | ------ |
| 1 | Login and dashboard | Steps below only (no video: login needs a password) |
| 2 | Register a new patient | Done |
| 3 | Book an appointment | Done |
| 4 | Treatment and dental chart | Done |
| 5 | Invoice and payment | Done |
| 6 | Prescription | Done |
| 7 | Forms and printables (overview) | Re-recorded after deploy (treatment sheet card no longer exists) |
| 8 | Lab work orders | Done (overview only) |
| 9 | Inventory and stock | Done (overview only) |
| 10 | Staff management | Done (overview only) |
| 11 | Communications and settings | Done (overview only) |
| 12 | Public booking page | Done (overview only; nothing submitted) |
| 13 | Daily queue and waitlist | Done (overview) |
| 14 | Receipts | Done (overview) |
| 15 | Reports and analytics | Done (overview) |
| 16 | CRM | Done (overview) |
| 17 | Finance overview | Done (overview) |
| 18 | Sterilization | Done (overview) |
| 19 | Devices and video consultations | Done (overview) |
| 20 | AI assistant | Done (overview; nothing asked) |
| 21 | Drug catalog | Done (overview) |
| 22 | Outstanding balances | Done |
| 23 | Clinical assessment and dental chart (patient page) | Re-recorded at full size (nothing saved) |
| 24 | Payment plans and insurance claims | Re-recorded at full size |
| 25 | Settings pages (clinic, appointments, billing, procedures) | Re-recorded at full size |
| 26 | Add an inventory item | Re-recorded at full size (form only, nothing submitted) |
| 27 | Patient medical history | Done (nothing saved) |
| 28 | Lab orders from start to finish | Done (form only, nothing submitted) |
| 29 | Guidance notices and cash sales attachment | Done |
| 30 | Medical certificates and form templates | Done (nothing submitted) |

## 1. Login and dashboard (steps only)

1. Open the clinic address in your browser and click **Staff sign in** (top right of the public page), or go straight to `/login`.
2. Enter your email or mobile number and your password, then click **Sign in**.
3. The **Dashboard** shows tiles for Patients, Appointments, Clinical care, Billing, Laboratory, Finance, Inventory, Staff, Reports, CRM, Communications, Forms, Sterilization, Devices, Video consultations and AI tools. Use the left menu for daily work.
4. Top bar: search box (press `/`), **New appointment**, language switch (English / Amharic), notifications, your profile.

## 2. Register a new patient - `02-register-patient.mp4`

Teaches: adding a patient record before anything else can be booked or billed.

1. Left menu **Patients** > **Register patient**.
2. Fill First name and Last name (required), age or date of birth, gender, blood group.
3. Fill Phone (required); alternate phone and email are optional.
4. Scroll down for national ID, occupation, emergency contact (optional).
5. Click **Create Patient**.
6. The patient profile opens with a Patient ID (PAT...), balance box, recall box, **Dental chart**, **Medical history** and **Edit patient** buttons.

## 3. Book an appointment - `03-book-appointment.mp4`

1. Click **New appointment** (top bar) or Appointments > New Appointment.
2. Pick the patient from the list or search by name, phone or ID.
3. Choose the Doctor, then the Date and Duration. Free slots appear; grey slots are taken. Click a slot.
4. Choose Appointment Type, Priority, Chair, and type the Chief Complaint. (Virtual Visit creates a video consultation.)
5. Click **Book Appointment**.
6. The Appointments list shows it. Use List / Calendar and the status filter to find visits.

## 4. Treatment and dental chart - `04-treatment-and-dental-chart.mp4`

1. Left menu **Assessment & Treatment** > New Treatment.
2. Pick the patient.
3. Choose the Doctor and the Procedure (grouped by type). Duration and price fill in; edit the Treatment Cost if needed.
4. Click each affected tooth on the Dental Chart (blue frame = selected). Colours show tooth status.
5. Add clinical notes and materials used; tick Follow-up if needed.
6. Click **Create Treatment**. The record is created as **Planned**; use **Start Treatment** when work begins and **Print Treatment** for paper.

## 5. Invoice and payment - `05-invoice-and-payment.mp4`

1. Left menu **Billing** > **New Invoice**.
2. Search and click the patient. Tick any unbilled treatments, or use **Add Custom Item** (description, quantity, unit price).
3. Totals show subtotal, 15% VAT and total. Click **Create & Send Invoice** (status Pending) or **Save as Draft** (a draft cannot take payments).
4. On the invoice click **Record Payment**. Check the amount (partial payments allowed), choose the method (Cash, Card, Telebirr, Bank Transfer, Cheque, Other), add a transaction ID for Telebirr/bank, click **Record Payment**.
5. Status becomes **Paid**. **Print** gives a copy. Receipts: Billing > Receipts. All payments: Billing > Payments.

## 6. Prescription - `06-prescription.mp4`

1. Left menu **Prescriptions** > New Prescription.
2. Pick the patient; type the Diagnosis.
3. Type or pick the medication from the catalog.
4. Type Dosage, Frequency and Duration yourself - the grey text is an example only; leaving them empty gives the error "Add at least one medication with dosage, frequency, and duration".
5. **Add Another Medication** for more drugs; click **Create Prescription**.
6. The printable prescription paper opens: **Print**, **Email patient**, or **Delete**.

## 7. Forms and printables - `07-forms-and-printables.mp4`

1. Left menu **Forms**.
2. Cards: Patient guidance notices (orthodontic, before-treatment, Amharic), Patient treatment consent, Dental laboratory order, Cash sales attachment, Medical certificates (**Prepare medical certificate**), Prescription paper.
3. Click a card button; it opens in a new browser tab (allow pop-ups).
4. Click **Print form** (top right) and print on A4. Sign and fill the blanks by hand.

## 8. Lab work orders - `08-lab-orders.mp4`

1. Open **Lab**. Tiles count orders by status (Overdue, Due soon, Sent to Lab, In Progress, Ready, Delivered).
2. Filter by status, vendor, work type, priority or deadline, or search by order number. Overdue orders show a red date.
3. **New Lab Order** sends work to a laboratory; **Manage Vendors** keeps the lab list. The printable lab order is under Forms (video 7).

## 9. Inventory and stock - `09-inventory.mp4`

1. Open **Inventory**. Each item shows stock, minimum level, price and Stock Status (Sufficient / Low Stock).
2. Search, filter by category/type/status, or tick **Show only low stock items**.
3. **New Item** adds a product; Suppliers, Transactions, Reports and AI Forecast are at the top; the ... menu updates a row.

## 10. Staff management - `10-staff.mp4`

1. Open **Staff**: employee ID, name, contact, role and specialization.
2. Search, filter by role and Active/Inactive; ... menu edits a row.
3. **Attendance** and **Leaves** record working days and leave; **Export** downloads the list.

## 11. Communications and settings - `11-communications-and-settings.mp4`

1. **Communications**: tabs SMS, Email, Templates, Surveys. For SMS enter the 10-digit number and message, then **Send SMS**; history is on the right. Only message real patients.
2. **Settings**: Setup Guide, Clinic Information, Appointment Settings (hours, slots, holidays), Billing Settings (tax, invoice format), Communication Settings, Procedure Settings (prices), and more below.

## 12. Public booking page - `12-public-booking-page.mp4`

1. Patients open the clinic website and click **Book appointment** (`/book`); staff click **Staff sign in**.
2. Patient enters name, phone, optional email (no account needed), then picks doctor, date and a free time.
3. Where the request shows up for staff was not tested (nothing was submitted); check Appointments.

## 13. Daily queue and waitlist - `13-queue-and-waitlist.mp4`

1. **Appointments > Queue**: tiles for Total, Waiting, In Progress, Upcoming, Completed, No Show, average wait; filter by doctor, **Refresh** to update.
2. Columns follow patients through the day: Waiting (checked in), In Progress, Upcoming.
3. **Waitlist**: **Add to Waitlist** for patients wanting an earlier slot; they are notified when a matching slot opens. Tabs Active / Notified / Booked / Cancelled.

## 14. Receipts - `14-receipts.mp4`

1. **Billing > Receipts**: number of receipts, collected and refunded totals.
2. Search by patient, invoice or payment number; filter by method.
3. Click the eye icon to open and print a receipt; **Export** saves the list.

## 15. Reports and analytics - `15-reports.mp4`

1. **Reports**: choose the period (e.g. This Month); **Export** downloads.
2. **Natural Language Report Builder**: type a question in plain words and click **Generate**; verify the answer.
3. Tabs: Patient, Clinical, Financial, Operational analytics.

## 16. CRM - `16-crm.mp4`

1. **CRM**: memberships, referral conversion, loyalty points, retention.
2. **Manage Plans**, **View Transactions**, **Track Referrals** open details.
3. **At-Risk Patients** (no visit for 6 months): **View Segments**.

## 17. Finance overview - `17-finance.mp4`

1. **Finance**: revenue collected this month, expenses, net cash flow, receivables.
2. Workspaces: Billing & receipts, Dentist commissions, Financial reports.

## 18. Sterilization - `18-sterilization.mp4`

1. **Sterilization**: instruments, logs, compliance reports.
2. Status tiles: Available, In Use, Sterilizing, Contaminated, Maintenance, Retired, Near Max Cycles.
3. Recent cycles list PASS/FAIL, cycle number and date.

## 19. Devices and video consultations - `19-devices-and-video-consults.mp4`

1. **Devices**: connected equipment status; **Register Device** adds one.
2. **Video Consults**: tele-dentistry visits by status. Create one by turning on **Virtual Visit** when booking (video 3).

## 20. AI assistant - `20-ai-assistant.mp4`

1. **AI Chat**: type or use the microphone; suggestions such as Daily summary, Register patient, Book appointment, Create invoice, Overdue invoices.
2. It can make mistakes: check results in the proper page before acting.

## 21. Drug catalog - `21-drug-catalog.mp4`

1. **Drug Catalog**: the clinic's medicine list (empty until items are added).
2. **Add Medication** builds it; items can be picked in New Prescription (video 6).

## 22. Outstanding balances - `22-outstanding-balances.mp4`

1. **Billing > Outstanding balances**: one line per patient who owes money; tiles for total outstanding, patients with a balance, open invoices.
2. Row: invoices (with overdue count), billed, paid, outstanding, oldest invoice. Search by patient, ID or phone.
3. Click the arrow on a row to see that patient's invoices.

## 23. Clinical assessment and dental chart - `23-clinical-assessment-chart.mp4`

1. Open a patient and click **Dental chart**. A red banner shows the patient and any medical alerts.
2. Section 1: chief complaint, history of present illness, medical and dental history. Section 2: clinical examination (blood pressure, heart rate, temperature, extra/intra-oral exam).
3. **Interactive Dental Chart**: click teeth to record conditions; counters show present teeth, caries, filled, missing. X-ray findings and radiograph upload follow.
4. **Save and prepare print** saves the assessment and gives a printable copy.

## 24. Payment plans and insurance claims - `24-payment-plans-and-insurance.mp4`

1. **Billing > Payment Plans**: installment plans; tiles Active, Completed, Defaulted, Outstanding; **New Payment Plan**.
2. **Billing > Insurance**: claims with totals claimed/approved/settled; **Providers**, **Pre-Auth**, **New Claim**.

## 25. Settings pages - `25-settings-pages.mp4`

1. **Settings > Clinic Information**: logo, name, tagline, contacts.
2. **Appointment Settings**: slot duration, buffer, working hours, lunch break.
3. **Billing Settings**: VAT and extra tax rate; online payment is not configured, so record cash/bank/mobile-money payments in Billing.
4. **Procedures**: price list, on/off switch, **Add Procedure**.

## 26. Add an inventory item - `26-inventory-and-lab-create.mp4`

1. **Inventory > New Item**: item code and name, category, item type, unit of measurement, current stock.
2. Minimum stock, reorder point, maximum stock, unit price (ETB); save. Items below minimum show as Low Stock. (The lab order flow is now video 28.)

## 27. Patient medical history - `27-patient-medical-history.mp4`

1. Patient profile > **Medical history**. Tick applicable conditions (allergies, diabetes, hypertension, heart disease, bleeding disorder, asthma, hepatitis, HIV, epilepsy, pregnancy, tobacco...).
2. Type drug, food and material allergies and current medications.
3. **Patient records**: upload X-rays, consent forms, reports, photos (file, document type, description).
4. Click **Save history**.

## 28. Lab orders from start to finish - `28-lab-orders-full-flow.mp4`

1. **Lab** list: order number, patient, work type, vendor, dates, status, priority; overdue dates in red.
2. **New Lab Order**: pick the patient; lab vendor and work type; tooth numbers, shade, description.
3. Order date, expected delivery, estimated cost (required), notes; **Create Lab Order**. The paper lab order is under Forms.

## 29. Guidance notices and cash sales attachment - `29-guidance-notices-and-cash-sales.mp4`

1. **Forms > Open orthodontic guidance**: Amharic after-care for braces patients; **Print form**.
2. **Open before-treatment notice**: Amharic checklist of conditions to tell the dentist.
3. **Open and print attachment**: A5 cash sales attachment used with the fiscal receipt; fill by hand and sign.

## 30. Medical certificates and form templates - `30-medical-certificates-and-templates.mp4`

1. **Forms > Medical certificates**: list with patient, examined date, recommendation, status; eye icon opens/prints; **New certificate**.
2. **Prepare medical certificate**: patient (details and doctor credentials fill automatically), date examined, city, sub city, woreda.
3. Dental diagnosis, medical diagnosis, recommendation (required), leave dates; **Prepare certificate**.
4. **Settings > Forms**: templates (Dental Patient Chart, Medical Certificate); **New Template** for custom forms.

## Not recorded / known gaps

- Login video (needs a password; steps are in section 1).
- **Appointment Calendar view is broken, not just unrecorded**: re-checked after the latest deploy; clicking **Calendar** highlights the button but the list stays. The code (`app/(dashboard)/appointments/page.tsx`) sets `viewMode` to `'calendar'` but never renders a calendar for it. Needs a fix before a calendar video can be made.
- Staff: no "add staff" button or form on the Staff page (`/staff/new` is 404); staff accounts are created elsewhere.
- Other Settings pages (communications, security, import, integrations, AI, pricing, profile, subscription, system), insurance providers/pre-auth, new payment plan form, video consultation booking, custom form template builder.
- The "Patient treatment sheet" printable was on the Forms page before the latest deploy and is no longer there; video 7 was re-recorded without it.
- Videos 8-30 are read-only overviews or empty-form walkthroughs; the site showed demo data (DEMO-...) at the time of recording.

## How these were made

Screens were captured from the live site in the app browser and assembled into captioned videos with a small Python (Pillow) + ffmpeg script (not committed). Only a clearly fake patient ("Tutorial Sample", PAT202600003, phone 0911000999) was created.
