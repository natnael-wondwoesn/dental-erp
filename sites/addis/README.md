# Dr Addis website

Static site in English (`/`) and Amharic (`/am/`). Build: `node sites/addis/build.mjs` (output in
`dist/`). Publish with the `Deploy landing site` workflow (`site=addis`, `slug=draddis`), after the
one-time steps in `ops/landing/README.md`.

- All wording is in `content.json`. Empty values (email, address, hours, map, doctor bio and photo)
  are left out of the pages until the clinic gives them.
- Booking and the Telegram bot name come from the clinic app (`site.apiBase`). Booking needs the
  `appointments` and `portal` modules and a doctor account for the clinic.
- `assets/mouth.js` draws the 3D mouth from code: no model file, no third-party licence.

## Before publishing

- Replace `assets/hero-*.jpg`, a placeholder made from `public/assets/dentix-hero-ethiopia.png`,
  with the clinic's own photo and set `site.placeholderPhoto` to `false`.
- Amharic pages still load Noto Serif Ethiopic from Google Fonts. Playfair Display and Be Vietnam
  Pro (both SIL Open Font License) are in `assets/fonts/`. They depart from the Inter and Poppins
  rule in `sites/README.md`: the owner asked for a different font here.
- Have the clinic approve the Amharic text, and set its working hours in the clinic app (without
  them, booking offers 09:00 to 21:00).
