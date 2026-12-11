# Dr Addis Speciality Clinic — onboarding record

URL: https://addis.dental.clinic-cms.cc/login · slug `addis` · stack `/opt/clients/addis`
Tenant (hospital): `cmxjgnpm80001itya64deglzb` · Customer: `cmxjg4zan0000shtgfch21o2z`
Installation: `cmxjgf60b0001trrox3mdjjw7` · Provisioned on 0.1.81.
All 23 modules on, access until 2027-01-10 (30-day term, an assumption: no term was given), fee 0, hosted.
Accounts `admin@addis.clinic` (ADMIN) and `reception@addis.clinic` (RECEPTIONIST). Temporary passwords
are in the operator's private file, never in git; both accounts must change the password at first sign-in.

Hosted `/signup` is disabled, so the hospital row and both users were created directly in the clinic
database (plan PROFESSIONAL, unlimited, ET/ETB, Africa/Addis_Ababa).

Clinic-specific behaviour (all gated by a clinic name matching "Dr Addis", see `isDrAddisClinicName`):
its Dental Consult Form (printable `dr-addis-consult-form`, listed on the Forms page) and its Medical
Certificate (two copies per Letter sheet, replaces the standard certificate), both reproduced from the
clinic's Word documents with the clinic's own spellings. The procedure list (46 items, prices from the
clinic's price list) was loaded with `ops/platform-worker/import_dr_addis_procedures.cjs <hospital id>`;
it is idempotent. Three prices were typed with dots in the document (3.500.00, 3.000.00, 1.500.00) and
were read as 3,500, 3,000 and 1,500.

Open items: real clinic phone, email, address and opening hours (the site config holds the placeholders
`+251900000000` and `info@addis.test`); confirm the term and fee; control-site logo upload (the logo is
`public/assets/dr-addis-logo.jpg`); check both forms against a Word print; the clinic's logo image reads
"Dental Cente" as supplied.

- [x] `/api/ready` is 200; `SITE_ID=addis` in `.env`
- [x] Landing page shows the clinic name
- [x] Registered on the control site with all modules
- [x] `/owner/access`: database running; Load users lists both accounts
- [x] Approved release, owner-targets entry and reminder timer in place on the VPS
- [ ] Admin and reception sign in and change their passwords
- [ ] `/owner/releases` lists addis after the next release
