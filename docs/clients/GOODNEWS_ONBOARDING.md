# Good News Dental Clinic — onboarding record

URL: https://goodnews.dental.clinic-cms.cc/login · slug `goodnews` · stack `/opt/clients/goodnews`
Tenant: `cmx8ufopj0000512ompm8g538` · Customer: `cmx8uahuj00008ng60gbz70hx`
Installation: `cmx8uamg500028ng6bjdjk8y7` · Provisioned on 0.1.71.
All modules on, access until 2027-01-03 (30-day evaluation, an assumption: no term was given),
fee 0, hosted. Accounts `admin@goodnews.test` (ADMIN) and `reception@goodnews.test`
(RECEPTIONIST): placeholders. Temporary passwords are in the operator's private file, never in
git; both accounts must change the password at first sign-in.

Open items: real admin and reception emails, contact person, phone, address, opening hours,
Amharic name and taglines, hero image and services text (the site config holds placeholders),
logo upload on the control site (the logo file is in `public/assets/goodnews-logo.jpg`), term and fee.

Hosted `/signup` is disabled, so the hospital row and both users were created directly in the
clinic database (plan PROFESSIONAL, unlimited, ET/ETB, Africa/Addis_Ababa).

- [x] `/api/ready` is 200; `SITE_ID=goodnews` in the running container
- [x] Landing page shows the clinic name
- [x] Registered on the control site with all modules
- [x] `/owner/access`: database running; Load users lists both accounts
- [x] Approved release, owner-targets entry and reminder timer in place on the VPS
- [ ] Admin and reception sign in and change their passwords
- [ ] `/owner/releases` lists goodnews after the next release
