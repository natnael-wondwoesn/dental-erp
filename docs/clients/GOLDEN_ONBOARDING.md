# Golden Speciality Dental Clinic — onboarding and acceptance checklist

URL: https://golden.dental.clinic-cms.cc/login · slug `golden` · stack `/opt/clients/golden`
Tenant: `cmx79n2oe000112pbjf0394jw` · Customer: `cmx798eo80000i20qntnwl563`
Installation: `cmx7998or0002i20qd8pyrxt4` · Provisioned on 0.1.68.
Modules on (12): core, patients, appointments, clinical, billing, braces, finance, inventory,
staff, reports, forms, hms. Off: insurance, lab, imaging, crm, communications, portal, video, ai,
sterilization, devices, data_import. Access until 2027-01-02 (30-day evaluation, an assumption: no
term was given), fee 0, hosted. Admin `admin@golden.test` (placeholder; the temporary password is in
the operator's private file, never in git; the account must change it at first sign-in).

Open items: real admin email, real contact person and email, Amharic name, address and opening
hours, doctors, hero image and the clinic's own services text (the site config holds the card's
name, tagline and two phones; Amharic fields are English; the email is a placeholder), commercial
term and fee, the NCoD codes the clinic reports (starter list available on the HMS page).

Golden-only features render only when the clinic name contains "Golden" (`hooks/use-golden-clinic.ts`).
The HMS module is a global module any clinic can be given on the control site.

Legend: [x] verified (test, deploy check or browser) · [ ] needs a person to click through on Golden.

## A. Platform setup

- [x] `/api/ready` is 200 on golden.dental.clinic-cms.cc; app and database containers healthy
- [x] Landing page shows Golden's name and tagline (browser)
- [x] Registered on the control site; 12 modules saved (policy revision 2)
- [x] `/owner/access`: database status "running"; Load users lists the admin (browser)
- [x] `SITE_ID=golden` is set in the running container
- [x] Approved release `0.1.68`, owner-targets entry and the reminder timer are in place on the VPS
- [ ] `/owner/releases` lists golden after the next release (added to the rollout by this change)
- [ ] Admin signs in, changes the password, sidebar shows the 12 modules including HMS Report

## B. Examination card (assessment)

- [ ] Patient profile shows Assessments and Follow-up Notes sections; New Assessment opens the card
- [ ] Card is blank (nothing ticked), date shown is today, patient details and doctor name are filled
- [ ] Layout and wording match the clinic's paper card
- [ ] Save creates a record; the list shows it with its own date; View opens it read-only
- [ ] A second save for the same patient adds a second record and leaves the first unchanged
- [ ] Diseases ticked under "Diagnosis for the Ministry (HMS) report" appear on the HMS report

## C. Follow-up notes

- [ ] Add Follow-up Note shows patient name, today's date and the related appointment
- [ ] Both text boxes and the drawn signature are required to save
- [ ] The note appears in the list, newest first, with its signature; earlier notes are unchanged

## D. HMS report

- [ ] `/hms` shows the Ethiopian period 21st-to-20th and both tables
- [ ] "Add from the standard list" adds Golden's paper lines; typing a line by hand also works
- [ ] "Record a diagnosis" counts on the report; counts match a hand tally for a test patient
- [ ] Patients without age or sex are listed in the warning, not counted
- [ ] CSV download opens in Excel
- [ ] Registering a patient without age or without Male/Female is refused (HMS clinics only)

## E. Known limits (not defects)

- Quarterly report, PDF export and woreda/zonal submission are not built.
- The home page shows the shared "20K+ smiles cared for" line for every clinic.
