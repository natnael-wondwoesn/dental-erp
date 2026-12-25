# Inlines the shared fonts and the clinic logo so hero.html opens on its own: python3 build.py
import base64, pathlib, re

here = pathlib.Path(__file__).parent
b64 = lambda p: base64.b64encode((here / p).read_bytes()).decode()
css = re.sub(
    r"url\(['\"]?(?:\./)?fonts/([^'\")]+)['\"]?\)",
    lambda m: f"url(data:font/woff2;base64,{b64('../../_shared/fonts/' + m[1])})",
    (here / '../../_shared/fonts.css').read_text(),
)
page = (here / 'source.html').read_text().replace('/*FONTS*/', css)
page = page.replace('/*LOGO*/', 'data:image/png;base64,' + b64('../../../public/assets/dr-addis-logo.png'))
(here / 'hero.html').write_text(page)
