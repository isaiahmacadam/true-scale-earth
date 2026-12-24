# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Rasterise polygons to a mask over the city extent (row 0 = south). A cell counts when its middle, or a touch of its rim, is inside."""
import numpy as np, shapely
from PIL import Image, ImageDraw
from common import *


def burn(geoms, res, values=None, dtype=bool, base=None):
    w, h = int((X1 - X0) / res), int((Y1 - Y0) / res)
    im = Image.new("F" if values is not None else "L", (w, h), 0)
    if base is not None:
        im = Image.fromarray(base)
    d = ImageDraw.Draw(im)
    ox, oy = X0 - OX, Y0 - OY
    for n, g in enumerate(geoms):
        val = 1 if values is None else float(values[n])
        for p in shapely.get_parts(g):
            if p.geom_type == "GeometryCollection":
                continue
            if p.geom_type != "Polygon" or p.is_empty:
                continue
            q = lambda r: [((x - ox) / res, (y - oy) / res) for x, y in np.asarray(r.coords)[:, :2]]
            if not p.interiors:
                d.polygon(q(p.exterior), fill=val)
            else:                                   # holes: draw through a mask
                a = np.asarray(p.exterior.coords)
                m = Image.new("1", (w, h), 0); dm = ImageDraw.Draw(m)
                dm.polygon(q(p.exterior), fill=1)
                for r in p.interiors:
                    dm.polygon(q(r), fill=0); dm.line(q(r), fill=1)          # the rim belongs to the polygon here too, or every hole would grow by a cell
                im.paste(val, mask=m)
                d = ImageDraw.Draw(im)
    a = np.asarray(im)
    return a.astype(bool) if values is None else a
