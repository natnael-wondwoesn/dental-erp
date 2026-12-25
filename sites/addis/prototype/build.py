# Inlines the logo and a placeholder photo so hero.html opens on its own (macOS): python3 build.py
import base64, pathlib, subprocess, tempfile

here = pathlib.Path(__file__).parent
assets = here / '../../../public/assets'
uri = lambda kind, p: f"data:image/{kind};base64,{base64.b64encode(p.read_bytes()).decode()}"
with tempfile.TemporaryDirectory() as tmp:
    photo = pathlib.Path(tmp) / 'photo.jpg'
    subprocess.run(['sips', '-Z', '1400', '-s', 'format', 'jpeg', '-s', 'formatOptions', '60',
                    str(assets / 'dentix-hero-ethiopia.png'), '--out', str(photo)], check=True, capture_output=True)
    page = (here / 'source.html').read_text()
    page = page.replace('/*LOGO*/', uri('png', assets / 'dr-addis-logo.png')).replace('/*PHOTO*/', uri('jpeg', photo))
(here / 'hero.html').write_text(page)
