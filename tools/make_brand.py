"""Génère icônes, image de partage et visuels Play Store (rendu navigateur). Usage : python tools/make_brand.py"""
import asyncio, base64
from pathlib import Path
from playwright.async_api import async_playwright
ROOT = Path(__file__).resolve().parent.parent
ST, PS = ROOT / "static", ROOT / "play-store" / "graphics"
PS.mkdir(parents=True, exist_ok=True)
def img(name): return "data:image/svg+xml;base64," + base64.b64encode((ST / "img" / name).read_bytes()).decode()
FONT = "font-family:'Arial Black',Arial,sans-serif;font-weight:900"
def mark(size, radius, pad=0):
    return f'<div style="width:{size}px;height:{size}px;background:#6c4cf1;border-radius:{radius}px;display:grid;place-items:center;overflow:hidden"><div style="{FONT};font-size:{size*(0.56-pad)}px;color:#fff;line-height:1;letter-spacing:-.04em">P</div></div>'
SVG_FAVICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#6c4cf1"/><text x="32" y="46" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="40" fill="#fff">P</text></svg>'
SHOTS = [("og.png", 1200, 630, f'''<body style="margin:0;width:1200px;height:630px;background:#f6f5fb;display:flex;align-items:center;gap:56px;padding:0 80px;box-sizing:border-box;font-family:Arial,sans-serif;color:#1c1b2e">
<div style="flex:1"><div style="display:flex;align-items:center;gap:18px;margin-bottom:28px">{mark(72,20)}<div style="{FONT};font-size:48px;letter-spacing:-.03em">Prénomix</div></div>
<div style="{FONT};font-size:64px;line-height:1.02;letter-spacing:-.03em">Le prénom qui lui ressemble, à deux.</div>
<div style="font-size:28px;color:#55536d;margin-top:22px">17 000 prénoms · origine · fête · numérologie</div></div>
<div style="display:flex"><img src="{img("bebe-fille-1.svg")}" width="250" style="border-radius:50%;border:8px solid #fff"><img src="{img("bebe-garcon-1.svg")}" width="250" style="border-radius:50%;border:8px solid #fff;margin-left:-60px"></div></body>'''),
]
async def main():
    (ST / "favicon.svg").write_text(SVG_FAVICON, encoding="utf-8")
    async with async_playwright() as p:
        b = await p.chromium.launch()
        async def shot(path, w, h, html, omit=False):
            pg = await b.new_page(viewport={"width": w, "height": h}); await pg.set_content(html); await pg.wait_for_timeout(200)
            await pg.screenshot(path=str(path), omit_background=omit); await pg.close()
        for name, w, h, html in SHOTS: await shot(ST / name, w, h, html)
        await shot(ST / "icon-192.png", 192, 192, f'<body style="margin:0">{mark(192, 0)}</body>')
        await shot(ST / "icon-512.png", 512, 512, f'<body style="margin:0">{mark(512, 0)}</body>')
        await shot(ST / "icon-maskable-512.png", 512, 512, f'<body style="margin:0">{mark(512, 0, 0.16)}</body>')
        await shot(ST / "apple-touch-icon.png", 180, 180, f'<body style="margin:0">{mark(180, 0)}</body>')
        await shot(PS / "icone-512.png", 512, 512, f'<body style="margin:0">{mark(512, 112)}</body>', omit=True)
        await shot(PS / "image-de-presentation-1024x500.png", 1024, 500, f'''<body style="margin:0;width:1024px;height:500px;background:#6c4cf1;display:flex;align-items:center;gap:30px;padding:0 70px;box-sizing:border-box;font-family:Arial,sans-serif;color:#fff">
<div style="flex:1"><div style="{FONT};font-size:56px;letter-spacing:-.03em">Prénomix</div><div style="{FONT};font-size:40px;line-height:1.05;margin-top:14px">Trouvez le prénom, à deux.</div><div style="font-size:22px;margin-top:16px;opacity:.9">Swipe, match, quiz, numérologie</div></div>
<div style="display:flex"><img src="{img("bebe-fille-2.svg")}" width="200" style="border-radius:50%;border:6px solid #fff"><img src="{img("bebe-garcon-2.svg")}" width="200" style="border-radius:50%;border:6px solid #fff;margin-left:-40px"><img src="{img("bebe-mixte-2.svg")}" width="200" style="border-radius:50%;border:6px solid #fff;margin-left:-40px"></div></body>''')
        await b.close()
asyncio.run(main())
print("visuels générés")
