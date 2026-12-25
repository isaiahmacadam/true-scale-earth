# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""What a tree looks like from its species: a shape the game can draw, a leaf tint, and how wide it grows.
(Shape 6, an old conifer with a bare lower trunk, comes from its height in a forest: see shore.py.)

Shapes: 0 broad dome, 1 tall conifer, 2 upright column, 3 small spreading (cherry, magnolia), 4 tall and open
(plane, elm, ash), 5 dense cone (cedar, cypress). Add 8 for dark red leaves, 16 when the species is on record.

`year` says how it goes through the year, by the numbers of YEARS. The game holds the dates and colours: src/life/season.js."""
YEARS = ("evergreen", "linden", "maple with yellow flowers", "red maple", "orange", "beech", "plum blossom", "early cherry", "late cherry", "white blossom", "magnolia", "dogwood", "needles that fall", "katsura", "hornbeam", "oak", "plane", "horse chestnut", "birch", "ash", "elm", "late into leaf", "willow", "alder and cottonwood", "crabapple", "hawthorn and rowan", "ginkgo and tulip tree", "sweetgum and tupelo", "red oak", "small maple", "redbud", "white in early summer", "maple red in spring", "cedar", "pine", "blue needles", "yew")
CONE = "THUJA CHAMAECYPARIS CUPRESSUS JUNIPERUS TAXUS CUPRESSOCYPARIS CALOCEDRUS CRYPTOMERIA TSUGA CALLITROPSIS XANTHOCYPARIS THUJOPSIS PLATYCLADUS AUSTROCEDRUS ATHROTAXIS FITZROYA TORREYA CEPHALOTAXUS".split()
FIR = "PSEUDOTSUGA ABIES PICEA PINUS CEDRUS LARIX SEQUOIA SEQUOIADENDRON METASEQUOIA ARAUCARIA TAXODIUM SCIADOPITYS CUNNINGHAMIA TAIWANIA GLYPTOSTROBUS PSEUDOLARIX WOLLEMIA PODOCARPUS CONIFEROUS".split()      # the last one stands for a conifer that nobody has named
SMALL = "PRUNUS MALUS MAGNOLIA CORNUS CRATAEGUS STYRAX PARROTIA SYRINGA AMELANCHIER CERCIS SORBUS LABURNUM COTINUS RHUS ILEX ARBUTUS HAMAMELIS STEWARTIA OXYDENDRUM LAGERSTROEMIA".split()
OPEN = "PLATANUS ULMUS GLEDITSIA LIRIODENDRON FRAXINUS BETULA ROBINIA JUGLANS PTEROCARYA ZELKOVA SALIX GYMNOCLADUS AILANTHUS CATALPA".split()
SLIM = ("FASTIG", "COLUMN", "BOWHALL", "ARMSTRONG", "PYRAMID", "SPIRE", "DAWYCK", "SENTINEL", "KARPICK", "TOWER", "FRANS", "AMANOGAWA", "GREEN GABLE", "RUBY VASE", "VANESSA", "ERECT", "UPRIGHT", "CHANTICLEER", "ARISTOCRAT")
# Dark red or purple leaves all summer. Not here: kinds that are red only in spring (Schwedler), only in fall (Red Rage, Crimson Spire) or only on the underside of a leaf (purple sycamore maple).
RED = ("ATROPUR", "ATROPUNICEA", "CRIMSON KING", "CRIMSON SENTRY", "CRIMSON SUNSET", "NIGRA", "BLOODGOOD", "PURPUREA", "ROYAL RED", "ROYALTY", "PISSARDII", "THUNDERCLOUD", "PURPLE HAZE", "RIVERSII", "DAWYCKII PURPLE", "PURPLE FOUNTAIN", "RED OBELISK", "ROHANII", "SPAETHIANA")
WIDTH = {0: .30, 1: .15, 2: .14, 3: .42, 4: .31, 5: .16, 7: .36}      # crown radius as a share of the height
STOUT = {0: .42, 1: .30, 2: .19, 3: .50, 4: .38, 5: .30, 7: .50}      # and no wider than this

WEEPS = ("PENDULA", "PENDULUM", "SHIDARE", "CHRYSOCOMA", "TRISTIS", "YOUNGII", "CAMPERDOWN", "SNOFOZAM")      # kinds whose twigs hang down like a curtain


def names(genus, species, cultivar):
    """The three names as the lists here have them. A cross is written "X CUPRESSOCYPARIS" or "CUPRESSOCYPARIS   X", and of some trees the list only says that they are conifers."""
    g, s, c = (" ".join((v or "").upper().split()) for v in (genus, species, cultivar)); g = " ".join(w for w in g.split() if w != "X")
    return "CONIFEROUS" if g == "UNIDENTIFIED" and "CONIFER" in s else g, s, c


def weeps(genus, species, cultivar):
    """Whether a leafy tree is a weeping one. The silver birch is Betula pendula and only droops a little: there the cultivar decides."""
    g, s, c = names(genus, species, cultivar)
    return g not in CONE + FIR and (g == "SALIX" and ("BABYLONICA" in s or "VITELLINA" in c) or any(w in c for w in WEEPS))


def look(genus, species, cultivar):
    g, s, c = names(genus, species, cultivar)
    k = 7 if weeps(genus, species, cultivar) else 5 if g in CONE else 1 if g in FIR else 2 if g == "POPULUS" and "NIGRA" in s or any(s in c for s in SLIM) or g == "CARPINUS" else 3 if g in SMALL else 4 if g in OPEN else 0
    red = k in (0, 2, 3, 7) and any(s in c for s in RED) and "PSEUDOPLATANUS" not in s
    return k + 8 * bool(red) + 16


YEAR = {
    1: "TILIA LABURNUM",
    3: "PARROTIA RHUS COTINUS OXYDENDRUM EUONYMUS",
    4: "ZELKOVA CELTIS LAGERSTROEMIA HAMAMELIS",
    5: "FAGUS",
    9: "PYRUS AMELANCHIER",
    10: "MAGNOLIA",
    11: "CORNUS",
    12: "LARIX METASEQUOIA TAXODIUM PSEUDOLARIX GLYPTOSTROBUS",
    13: "CERCIDIPHYLLUM",
    14: "CARPINUS OSTRYA",
    15: "QUERCUS CASTANEA",
    16: "PLATANUS",
    17: "AESCULUS",
    18: "BETULA CORYLUS",
    19: "FRAXINUS",
    20: "ULMUS",
    21: "ROBINIA GLEDITSIA CATALPA GYMNOCLADUS AILANTHUS JUGLANS PTEROCARYA KOELREUTERIA CLADRASTIS PAULOWNIA HIBISCUS ALBIZIA",
    22: "SALIX",
    23: "ALNUS POPULUS",
    24: "MALUS",
    25: "CRATAEGUS SORBUS",
    26: "GINKGO LIRIODENDRON",
    27: "LIQUIDAMBAR NYSSA",
    30: "CERCIS",
    31: "STYRAX SYRINGA STEWARTIA DAVIDIA",
}
YEAR = {g: k for k, names in YEAR.items() for g in names.split()}
RED_FALL = "RUBRUM FREEMANII COCCINEA PALUSTRIS RUBRA".split()      # maples and oaks that turn red
SMALL_MAPLE = "PALMATUM GINNALA GRISEUM CIRCINATUM TRUNCATUM JAPONICUM CAPILLIPES DAVIDII".split()


BLUE = ("PUNGENS", "CONCOLOR", "ATLANTICA", "GLAUCA", "BLUE", "KOSTER", "HOOPSII", "PROCERA")      # conifers with blue-grey needles, by species or cultivar


def year(genus, species, cultivar):
    g, s, c = names(genus, species, cultivar)
    if g in CONE + FIR and g not in YEAR: return 35 if any(k in s or k in c for k in BLUE) else 36 if g == "TAXUS" else 34 if g in ("PINUS", "SCIADOPITYS") else 0 if g in ("PSEUDOTSUGA", "ABIES", "PICEA", "CEDRUS", "ARAUCARIA", "CONIFEROUS") else 33
    if g in ("ILEX", "ARBUTUS", "LAURUS", "PHOTINIA") or s in ("LUSITANICA", "LAUROCERASUS") or g == "MAGNOLIA" and s == "GRANDIFLORA": return 0
    if g == "PRUNUS":
        if s == "CERASIFERA" or "BLIRE" in s: return 6
        if any(k in s for k in ("YEDOENSIS", "SARGENTII", "SUBHIRTELLA", "INCISA")) or "ACCOLADE" in c: return 7
        return 8 if s == "SERRULATA" and not any(k in c for k in ("UKON", "SHIROTAE")) else 9
    if g == "QUERCUS" and any(k in s for k in RED_FALL): return 28
    if g == "CORNUS" and "KOUSA" in s: return 31
    if g in YEAR: return YEAR[g]
    if g == "ACER": return 32 if "SCHWEDLER" in c else 3 if any(k in s for k in RED_FALL) else 29 if any(k in s for k in SMALL_MAPLE) else 4 if "SACCHARUM" in s else 2
    return 1


SMALL_MIX = ((0.177, 6), (0.384, 8), (0.439, 7), (0.515, 9), (0.591, 10), (0.662, 24), (0.758, 25), (0.839, 31), (0.889, 3), (0.917, 11), (1, 29))
LARGE_MIX = ((0.195, 2), (0.344, 3), (0.414, 14), (0.477, 5), (0.548, 1), (0.629, 19), (0.666, 15), (0.721, 28), (0.758, 20), (0.782, 16), (0.811, 17), (0.838, 13), (0.858, 18), (0.882, 23), (0.928, 21), (0.965, 27), (0.984, 26), (0.989, 22), (1, 4))
WOODS_MIX = ((.48, 2), (.88, 23), (1, 29))      # bigleaf maple, red alder and vine maple grow by themselves here


def guess_year(shape, dice, woods=False):
    """For a tree nobody has named, in about the mix of the city's own street trees (public-trees, counted December 2026), or of the woods."""
    if shape in (1, 5): return 0
    return next(k for top, k in (WOODS_MIX if woods else SMALL_MIX if shape == 3 else LARGE_MIX) if dice <= top)


def natural(trees):
    """Rows x, y, height, kind, radius. The scan knows the height, the kind is a guess: a broad crown taller than any maple
    in the province is a conifer, and a conifer lower than 8 m has no old bare trunk yet. Limits: tools/classes.json."""
    t = trees.copy(); kind = t[:, 3].astype(int); shape = kind & 7; tall = (shape == 0) & (t[:, 2] > 48.8); young = (shape == 6) & (t[:, 2] < 8)
    t[tall, 3] = (kind[tall] & 0xF8) | 1; t[young, 3] = (kind[young] & ~7) | 1; return t


LOWEST = 2.12                                              # m: nobody builds a house that one can't stand up in, and a door is 2.03 m high


def upright(front, prisms):
    """The scan catches the edge of some small roofs only. A building lower than its own door gets the height of one."""
    top = max((p[3] for p in prisms), default=front + LOWEST)
    return [(o, inn, z0, front + LOWEST if z1 == top else z1) for o, inn, z0, z1 in prisms] if top < front + LOWEST - .02 else prisms
