"""Génère les illustrations de bébés (SVG) : 3 genres x 3 variantes, dans static/img/.
Usage : python tools/make_avatars.py"""
from pathlib import Path
OUT = Path(__file__).resolve().parent.parent / "static" / "img"

SKINS = [("#FFD9BE", "#F2B692"), ("#F1C09A", "#D99870"), ("#C98F69", "#A86F4D")]
EYE = "#2B2140"

THEMES = {
    "fille": dict(bg1="#FFE3EE", bg2="#FFB8D2", acc="#FF5C93", acc2="#D93578", cloth="#FF8DB5", hair=["#7B4A2E", "#2E2130", "#C9873A"]),
    "garcon": dict(bg1="#E3F0FF", bg2="#B5D6FF", acc="#3E86F0", acc2="#2A62C4", cloth="#6FA8FF", hair=["#3B2A20", "#8A5A33", "#222033"]),
    "mixte": dict(bg1="#DDF8EE", bg2="#B3EEDA", acc="#FFC531", acc2="#E0A010", cloth="#52D1A8", hair=["#C9873A", "#4B3226", "#7B4A2E"]),
}

def hair_front(kind, v, c, t):
    # mèches et accessoires (dessinés devant le visage)
    if kind == "fille":
        if v == 0:   # nœud + mèche
            return (f'<path d="M78 74c10-22 54-22 64 0-18-10-46-10-64 0z" fill="{c}"/>'
                    f'<path d="M110 44c-13 0-24-8-24-18 14 0 24 8 24 18zM110 44c13 0 24-8 24-18-14 0-24 8-24 18z" fill="{t["acc"]}"/>'
                    f'<circle cx="110" cy="44" r="7" fill="{t["acc2"]}"/>')
        if v == 1:   # couettes
            return (f'<path d="M76 78c8-26 60-26 68 0-20-12-48-12-68 0z" fill="{c}"/>'
                    f'<circle cx="68" cy="70" r="13" fill="{c}"/><circle cx="152" cy="70" r="13" fill="{c}"/>'
                    f'<circle cx="74" cy="62" r="5" fill="{t["acc"]}"/><circle cx="146" cy="62" r="5" fill="{t["acc"]}"/>')
        return (f'<path d="M76 84c0-30 68-30 68 0-10-14-24-18-34-18s-24 4-34 18z" fill="{c}"/>'
                f'<path d="M142 56l16-8-6 18z" fill="{t["acc"]}"/><circle cx="144" cy="58" r="5" fill="{t["acc2"]}"/>')
    if kind == "garcon":
        if v == 0:   # bonnet
            return (f'<path d="M72 82c0-44 76-44 76 0z" fill="{t["acc"]}"/><rect x="68" y="76" width="84" height="15" rx="7.5" fill="{t["acc2"]}"/>'
                    f'<circle cx="110" cy="40" r="9" fill="{t["acc2"]}"/>')
        if v == 1:   # mèche en l'air
            return (f'<path d="M78 80c6-26 58-26 64 0-16-9-48-9-64 0z" fill="{c}"/><path d="M104 54c-4-12 10-18 14-8-6-2-9 2-8 8z" fill="{c}"/>')
        return (f'<path d="M80 78c4-22 56-22 60 0-14-7-46-7-60 0z" fill="{c}"/>'
                f'<path d="M72 70a40 28 0 0 1 76 0" fill="none" stroke="{t["acc"]}" stroke-width="8" stroke-linecap="round"/>')
    # mixte
    if v == 0:       # étoile
        return (f'<path d="M80 80c6-24 54-24 60 0-14-8-46-8-60 0z" fill="{c}"/>'
                f'<path d="M110 36l5 11 12 1.5-9 8 2.5 12-10.5-6-10.5 6 2.5-12-9-8 12-1.5z" fill="{t["acc"]}"/>')
    if v == 1:       # bonnet pompon
        return (f'<path d="M72 82c0-40 76-40 76 0z" fill="{t["cloth"]}"/><rect x="68" y="76" width="84" height="15" rx="7.5" fill="#fff" opacity=".85"/>'
                f'<circle cx="110" cy="38" r="9" fill="{t["acc"]}"/>')
    return (f'<path d="M80 80c4-22 56-22 60 0-12-6-48-6-60 0z" fill="{c}"/><path d="M96 56c0-10 10-12 14-4 4-8 14-6 14 4" fill="none" stroke="{c}" stroke-width="6" stroke-linecap="round"/>')

def avatar(kind, v):
    t = THEMES[kind]; skin, shade = SKINS[v % 3]; hair = t["hair"][v % 3]; u = f"{kind[0]}{v}"
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220" role="img" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="bg{u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{t["bg1"]}"/><stop offset="1" stop-color="{t["bg2"]}"/></linearGradient>
<radialGradient id="fc{u}" cx=".38" cy=".3" r=".9"><stop offset="0" stop-color="{skin}"/><stop offset="1" stop-color="{shade}"/></radialGradient>
<clipPath id="cp{u}"><circle cx="110" cy="110" r="106"/></clipPath>
</defs>
<circle cx="110" cy="110" r="106" fill="url(#bg{u})"/>
<g clip-path="url(#cp{u})">
<circle cx="40" cy="44" r="26" fill="#fff" opacity=".35"/><circle cx="184" cy="170" r="34" fill="#fff" opacity=".28"/>
<path d="M30 230c4-44 36-62 80-62s76 18 80 62z" fill="{t["cloth"]}"/>
<path d="M88 172c6 10 38 10 44 0l4 14c-12 12-40 12-52 0z" fill="#fff" opacity=".9"/>
<path d="M92 176c6 7 30 7 36 0" fill="none" stroke="{t["acc"]}" stroke-width="3" stroke-linecap="round" opacity=".8"/>
</g>
<ellipse cx="68" cy="112" rx="10" ry="13" fill="{shade}"/><ellipse cx="152" cy="112" rx="10" ry="13" fill="{shade}"/>
<ellipse cx="110" cy="108" rx="46" ry="52" fill="url(#fc{u})"/>
{hair_front(kind, v, hair, t)}
<ellipse cx="91" cy="112" rx="5.6" ry="7.2" fill="{EYE}"/><ellipse cx="129" cy="112" rx="5.6" ry="7.2" fill="{EYE}"/>
<circle cx="93" cy="109" r="2.1" fill="#fff"/><circle cx="131" cy="109" r="2.1" fill="#fff"/>
<ellipse cx="80" cy="128" rx="9" ry="6" fill="#FF8FA3" opacity=".55"/><ellipse cx="140" cy="128" rx="9" ry="6" fill="#FF8FA3" opacity=".55"/>
<path d="M99 132q11 11 22 0" fill="none" stroke="{EYE}" stroke-width="3.6" stroke-linecap="round"/>
<ellipse cx="110" cy="123" rx="3.2" ry="2.4" fill="{shade}"/>
</svg>
'''

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for kind in THEMES:
        for v in range(3):
            (OUT / f"bebe-{kind}-{v+1}.svg").write_text(avatar(kind, v), encoding="utf-8")
    print("ok", len(list(OUT.glob("bebe-*.svg"))))
