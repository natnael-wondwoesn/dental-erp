# Melody Special Dental Clinic — onboarding record

URL: https://melody.dental.clinic-cms.cc/login · slug `melody` · stack `/opt/clients/melody`
Tenant (hospital): `cmxfs34df00019tr9iwwc8y0w` · Customer: `cmxfrva7n003ouu1ir1pg3lbt`
Installation: `cmxfrvqpk003quu1izj1r4zni` · Provisioned on 0.1.76.
Modules: core, patients, appointments, clinical, forms, billing, finance, staff, reports, inventory, hms
(the clinic's requested list; applied immediately; finance is the reading of "Owner Dashboard & Analytics"),
access until 2027-01-08 (30-day term, an assumption: no term was given), fee 0, hosted.
Accounts `admin@melody.clinic` (ADMIN) and `reception@melody.clinic` (RECEPTIONIST, phone
+251922007800). Temporary passwords are in the operator's private file, never in git; both accounts
must change the password at first sign-in.

Hosted `/signup` is disabled, so the hospital row and both users were created directly in the clinic
database (plan PROFESSIONAL, unlimited, ET/ETB, Africa/Addis_Ababa).

Clinic-specific behaviour (all gated by a clinic name containing "melody"): its own medical certificate
and prescription layouts, consent form with the clinic logo and +251 922 007 800, laboratory order and
cash sales attachment hidden on the Forms page, and the Abiy Examination Card on treatments with the
dental chart after it. The procedure list (36 items, prices from the clinic's price list photo) was
loaded with `ops/platform-worker/import_melody_procedures.cjs <hospital id>`; it is idempotent.

Open items: real contact email, opening hours, taglines and services text (the site config holds
placeholders, email `info@melody.test`); control-site logo upload (the logo files are
`public/assets/melody-logo.jpg` and `melody-logo-bw.png`); confirm the term and fee; check the price
list against the photo (it was read from a skewed picture; Card 600 and X-ray 1,000 are the least
certain). Typos on the printed forms were corrected on the prescription paper (Address, Patient's,
Dispenser's).

- [x] `/api/ready` is 200; `SITE_ID=melody` in the running container
- [x] Landing page shows the clinic name
- [x] Registered on the control site with the modules above
- [x] `/owner/access`: database running; Load users lists both accounts
- [x] Approved release, owner-targets entry and reminder timer in place on the VPS
- [ ] Admin and reception sign in and change their passwords
- [ ] `/owner/releases` lists melody after the next release
