# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""The pieces of one building from level to level (04_buildings.py), and a check that none of them stands above everything that the scan saw there."""
import numpy as np, shapely
from shapely.geometry import Polygon


def apart(region, tall, wx, wy):
    """Which pieces of a building go on up to the next level, and which end here? Asked piece by piece: a tower and the trees on the low roof beside it
    were once taken together, the tower was 86% of the area, and so the trees became pillars of 91 m. -> pieces that go up, pieces that end"""
    up, low = [], []
    for g in region:
        on = shapely.contains_xy(g, wx, wy); (up if not on.any() or tall[on].mean() > .5 else low).append(g)
    return (up, low) if up else (region, [])


def excess(ring, holes, top, front, look):
    """Metres by which a piece stands above the highest tenth of what the scan saw inside its outline, 0 when most of it is right.
    look(polygon) gives the scanned heights in it."""
    p = Polygon(ring, holes).buffer(0); q = p.buffer(-.5); z = look(q if q.area > 4 else p)
    if len(z) < 16 or top - np.median(z) < .35 * (top - front): return 0.
    return max(0., float(top - np.percentile(z, 90)))


def leaves(p, look, share, roof, rise):
    """Is a low part on a roof really the trees that grow there? A crown is rough and lets part of the light through, so most pulses come back with
    several echoes. A room, a screen or a tank has a top. look(polygon): scanned heights, share(polygon): how much of the scan came back in several
    echoes, roof: height of the roof it stands on, rise: its own height. Above 35 m hardly any trees grow and the same signs mean machines: measured on
    7,081 parts, 4% look like this on roofs below 30 m and 0.4% above. A thin wall round machines is as rough, but nothing of it is left 1.5 m further in."""
    if roof > 35 or rise > 9 or p.buffer(-1.5).is_empty: return False
    q = p.buffer(-.7); q = q if q.area > 4 else p; z = look(q)
    return len(z) >= 16 and float((np.abs(z - np.median(z)) < .5).mean()) < .5 and share(q) > .6
