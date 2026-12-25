# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Facade styles. The number is what the game's facade shader switches on."""
import hashlib, random
from houses import age
STYLES = dict(condo=0, glassoffice=1, slab=2, brick=3, stucco=4, house=5, ribbon=6, shed=7, stone=8)
TRIM = [None, "white", "cream", "pale blue", "blue", "pink", "green", "brown", "ochre", "dark"]      # a second colour for concrete towers, in the order of TRIM in src/city/styles.js
PIERS = 1                                           # the same number for an apartment house: piers between bays of greenish glass, see st == 0 in src/core/materials.js
PALETTE = {
    "condo": ["#c8cbc8", "#d8d7d0", "#b9bfc0", "#cfcabd", "#aeb6b9", "#e2e0da"],
    "glassoffice": ["#7f98a3", "#6f8a90", "#8fa5a8", "#5d7079", "#9aa9ad", "#a7a89c"],
    "slab": ["#d9d2c4", "#e4e0d6", "#c6beb0", "#cdc3ae", "#dcd9d2", "#b8b2a6", "#d6c7b2", "#c9ccca"],
    "brick": ["#8f4a37", "#9c5a43", "#7b4032", "#a9684d", "#b08663", "#6e3b30", "#8a5a46", "#b7a083"],
    "stucco": ["#d8cfbd", "#cbb99f", "#e0dacd", "#b9a78e", "#c7c3b6", "#d3b99a", "#a8b0a6", "#c08f74"],
    "house": ["#5f7785", "#8b9a7c", "#c9b78e", "#7d4a43", "#d7d2c4", "#59665b", "#a9b7bd", "#83705c", "#47545e"],
    "ribbon": ["#bdb5a6", "#a79f92", "#cfc9bc", "#8d8579", "#c4bba9"],
    "shed": ["#b4b8b8", "#9aa3a5", "#c5c0b4", "#8a9196", "#a8a297"],
    "stone": ["#c2b59c", "#b5a78e", "#cfc5b0", "#a99c86"],
}
# Houses by age, see houses.py: painted wood until 1945, mostly dark and mid tones with pale trim; pale stucco until 1989; greys, white and a few dark ones since
HOMES = {1: ["#5f7785", "#7c8c74", "#c4b48e", "#7a4a40", "#d5d0c2", "#5c6a5c", "#a3b0b4", "#83705c", "#47545e", "#b9b5a4", "#8a8d86", "#d9cfb0", "#6b7f86", "#94826a", "#4f5d52", "#c9c3b5"],
         2: ["#dcd6c6", "#e3dfd4", "#d2c7ae", "#cfd0c6", "#d9c7b4", "#c4cbc0", "#e6e3da", "#cdc0a4", "#bfc6c4"], 3: ["#c9cac6", "#e2e1dc", "#a9acab", "#7e8586", "#b8b2a4", "#5b6468", "#d6d2c6", "#8f9a9c", "#4c5256", "#9a917f"]}
# The paint of window frames, corner boards and gables on old houses, must match src/city/styles.js. The first seven are for frames, a gable takes any
PAINTS = [None, "#e8d9bd", "#d6c49c", "#39493f", "#616669", "#738478", "#a98848", "#6b2f2b", "#5b4436", "#432722", "#8c7355", "#844c35"]
# A field house or a kiosk: brown and green stains, grey blocks, never a bright front
PARK = ["#75685a", "#867a69", "#66715f", "#8f9089", "#a59d8c", "#5d6a62", "#9b968a"]
# A guess must never be the most striking thing in the street. Outside the old brick districts it gets one of these: pale, grey, plain.
QUIET = {**PALETTE, "stucco": ["#d6d1c6", "#cdc8bd", "#dedad1", "#c7c5be", "#c9c4ba"], "slab": ["#d4d0c7", "#dcd9d2", "#c9c6bf", "#c9ccca", "#cfcbc1"], "ribbon": ["#bdb8ae", "#b3afa7", "#c8c5bd", "#a9a7a1"], "stone": ["#c4bdae", "#bab4a7", "#cbc5b8"]}


def pick(b, x, y):
    """Choose a facade for a building with no override, from its use, size and neighbourhood. Brick is only guessed where brick is the rule."""
    r = random.Random(int(hashlib.md5(b["id"].encode()).hexdigest()[:8], 16))
    h, a, cls, sub = b["top"], b["area"], b["cls"] or "", b["sub"] or ""
    old = (900 < x < 1900 and -560 < y < 160) or (-60 < x < 330 and -1150 < y < -700 and h < 30)
    westend = x < -330 and -650 < y < 900 and x + y < 350
    home = sub == "residential" or cls in ("apartments", "residential", "condominium") or bool(b.get("homes"))
    work = cls in ("office", "commercial", "bank", "hotel") or sub in ("commercial", "civic", "medical", "education")
    if b.get("home") == "park": return "house" if b["area"] > 45 else "shed", r.choice(PARK)
    if b.get("home") == "shed": s = "shed"
    elif cls in ("house", "detached", "terrace", "semidetached_house", "garage", "outbuilding", "shed") or b.get("gable") or b.get("home"): s = "house"
    elif sub in ("industrial", "agricultural") or cls in ("warehouse", "industrial", "hangar") or (h < 13 and a > 2500 and not home) or (b.get("yard") and not home and not work): s = "shed"
    elif sub == "religious": s = "stone"
    elif old and h < 38: s = r.choices(["brick", "stone", "stucco"], [7, 2, 1])[0]
    elif h > 42: s = (r.choices(["slab", "condo"], [6, 4])[0] if westend else "condo") if home else r.choices(["glassoffice", "ribbon", "condo", "stone"], [5, 3, 3 if not work else 0, 1])[0]
    elif h > 16: s = r.choices(["slab", "condo", "stucco"], [7, 2, 2] if westend else [4, 5, 1])[0] if home or westend else r.choices(["ribbon", "stone", "glassoffice"], [5, 3, 3])[0]
    elif b.get("homes") and h < 9 and a < 160: s = "house" if a >= 15 else "shed"            # nobody lives on less than 15 m²: a garden shed or a small garage
    elif home and 1968 <= (b.get("year") or 0) < 1996: s = r.choices(["stucco", "slab"], [9, 1])[0]            # low homes of those years: pale stucco nearly everywhere, seldom bare concrete
    else: s = r.choices(["stucco", "slab", "ribbon"], [3, 4, 0 if home or h < 8 else 3])[0]
    if s == "house" and age(b.get("year")): return s, r.choice(b["paints"] if b.get("paints") and r.random() < .65 else HOMES[age(b["year"])])
    return s, r.choice((PALETTE if old else QUIET)[s])
