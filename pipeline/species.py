# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""What a tree looks like from its species: a shape the game can draw, a leaf tint, and how wide it grows.
(Shape 6, an old conifer with a bare lower trunk, comes from its height in a forest: see shore.py.)

Shapes: 0 broad dome, 1 tall conifer, 2 upright column, 3 small spreading (cherry, magnolia), 4 tall and open
(plane, elm, ash), 5 dense cone (cedar, cypress). Add 8 for dark red leaves, 16 when the species is on record.

`year` says how it goes through the year, by the numbers of YEARS. The game holds the dates and colours: src/life/season.js."""
YEARS = ("evergreen", "soft yellow", "yellow", "red", "orange", "brown", "plum blossom", "early cherry", "late cherry", "white blossom", "magnolia", "dogwood", "needles that fall")
CONE = "THUJA CHAMAECYPARIS CUPRESSUS JUNIPERUS TAXUS CUPRESSOCYPARIS X CUPRESSOCYPARIS CALOCEDRUS CRYPTOMERIA TSUGA".split()
FIR = "PSEUDOTSUGA ABIES PICEA PINUS CEDRUS LARIX SEQUOIA SEQUOIADENDRON METASEQUOIA ARAUCARIA TAXODIUM SCIADOPITYS".split()
SMALL = "PRUNUS MALUS MAGNOLIA CORNUS CRATAEGUS STYRAX PARROTIA SYRINGA AMELANCHIER CERCIS SORBUS LABURNUM COTINUS RHUS ILEX ARBUTUS HAMAMELIS STEWARTIA OXYDENDRUM LAGERSTROEMIA".split()
OPEN = "PLATANUS ULMUS GLEDITSIA LIRIODENDRON FRAXINUS BETULA ROBINIA JUGLANS PTEROCARYA ZELKOVA SALIX GYMNOCLADUS AILANTHUS CATALPA".split()
SLIM = ("FASTIG", "COLUMN", "BOWHALL", "ARMSTRONG", "PYRAMID", "SPIRE", "DAWYCK", "SENTINEL", "KARPICK", "TOWER", "FRANS", "AMANOGAWA", "GREEN GABLE", "RUBY VASE", "VANESSA", "ERECT", "UPRIGHT", "CHANTICLEER", "ARISTOCRAT")
RED = ("ATROPUR", "CRIMSON", "NIGRA", "BLOODGOOD", "SCHWEDLER", "PURPUREA", "ROYAL RED", "RED RAGE", "BLIREIANA", "PISSARDII", "THUNDERCLOUD", "RIVERSII", "DAWYCKII PURPLE")
WIDTH = {0: .30, 1: .15, 2: .14, 3: .42, 4: .31, 5: .16}      # crown radius as a share of the height


def look(genus, species, cultivar):
    g, c = (genus or "").upper().strip(), (cultivar or "").upper()
    k = 5 if g in CONE else 1 if g in FIR else 2 if g == "POPULUS" and "NIGRA" in (species or "").upper() or any(s in c for s in SLIM) or g == "CARPINUS" else 3 if g in SMALL else 4 if g in OPEN else 0
    red = k in (0, 2, 3) and any(s in c for s in RED) and not (g in ("PINUS", "PICEA")) or (g == "PRUNUS" and "CERASIFERA" in (species or "").upper())
    return k + 8 * bool(red) + 16


YEAR = {
    1: "TILIA ALNUS CATALPA ROBINIA SALIX JUGLANS PTEROCARYA GYMNOCLADUS AILANTHUS SYRINGA LABURNUM STEWARTIA",
    2: "GINKGO ULMUS FRAXINUS BETULA LIRIODENDRON POPULUS GLEDITSIA CELTIS KOELREUTERIA",
    3: "LIQUIDAMBAR NYSSA PARROTIA RHUS COTINUS OXYDENDRUM EUONYMUS",
    4: "CERCIDIPHYLLUM ZELKOVA SORBUS CERCIS HAMAMELIS LAGERSTROEMIA",
    5: "FAGUS CARPINUS QUERCUS PLATANUS AESCULUS CASTANEA OSTRYA",
    9: "PYRUS AMELANCHIER MALUS",
    10: "MAGNOLIA",
    11: "CORNUS CRATAEGUS STYRAX",
    12: "LARIX METASEQUOIA TAXODIUM PSEUDOLARIX",
}
YEAR = {g: k for k, names in YEAR.items() for g in names.split()}
RED_FALL = "RUBRUM FREEMANII PALMATUM GINNALA GRISEUM COCCINEA PALUSTRIS RUBRA CIRCINATUM TRUNCATUM JAPONICUM".split()      # maples and oaks that turn red


def year(genus, species, cultivar):
    g, s, c = ((v or "").upper().strip() for v in (genus, species, cultivar))
    if g in CONE or g in ("ILEX", "ARBUTUS", "LAURUS", "PHOTINIA") or s in ("LUSITANICA", "LAUROCERASUS") or g == "MAGNOLIA" and s == "GRANDIFLORA": return 0
    if g == "PRUNUS":
        if s == "CERASIFERA" or "BLIREIANA" in s: return 6
        if any(k in s for k in ("YEDOENSIS", "SARGENTII", "SUBHIRTELLA", "INCISA")) or "ACCOLADE" in c: return 7
        return 8 if s == "SERRULATA" and not any(k in c for k in ("UKON", "SHIROTAE")) else 9
    if g in YEAR and not (g == "QUERCUS" and any(k in s for k in RED_FALL)): return YEAR[g]
    if g in FIR: return 0
    if g in ("ACER", "QUERCUS"): return 3 if any(k in s for k in RED_FALL) else 4 if "SACCHARUM" in s else 2
    return 1


def guess_year(shape, dice):
    """For a tree nobody has named, in about the mix of the city's own street trees."""
    if shape in (1, 5): return 0
    mix = ((.22, 6), (.36, 7), (.62, 8), (.74, 9), (.84, 11), (.9, 10), (1, 3)) if shape == 3 else ((.34, 2), (.58, 3), (.66, 4), (.86, 5), (1, 1))
    return next(k for top, k in mix if dice <= top)
