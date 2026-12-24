# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/match_photo_test.py. A made-up town and a made-up photo: the camera is found again, and each dot names the right building."""
import sys, pathlib; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "tools")]
import numpy as np
from shapely.geometry import box
from match_photo import corners, fit, project, seen

size, true = (2048, 1365), np.array([-300., -40., 60., 8., 1700., -3.])
town = [dict(at=(x, y), front=0, top=h, shapes=[(box(x - 10, y - 8, x + 10, y + 8), 0, h)]) for x, y, h in [(0, 0, 40), (60, 70, 55), (90, -60, 30), (200, 30, 80), (320, -90, 70), (400, 140, 95)]]
known = []
for b in town: u, v, _ = project(true, size, corners(b["shapes"][0][0], b["top"])); known.append((corners(b["shapes"][0][0], b["top"]), u.min(), u.max(), v.mean()))
known[1] = (*known[1][:3], np.nan); known[4] = (known[4][0], np.nan, *known[4][2:])          # hidden edges are left out

cam, miss = fit([-250, -80, 45, 14, 1500, 0], size, known)
assert np.nanmax(np.abs(miss)) < 2, miss
assert np.hypot(*(cam[:2] - true[:2])) < 8 and abs(cam[3] - true[3]) < .5, cam
for b in town:
    u, v, _ = project(true, size, [(*b["at"], b["top"] - 3)]); hits = seen(cam, size, (u[0], v[0]), town); assert b["at"] in [h[1]["at"] for h in hits], (b["at"], hits)
near = seen(true, size, [float(q[0]) for q in project(true, size, [(0, 0, 30)])[:2]], town); assert near[0][1]["at"] == (0, 0) and 280 < near[0][0] < 295, near
assert seen(true, size, (1024, 5), town) == []                                             # the sky

# two buildings mixed up: it says so and doesn't settle for it
mixed = [(known[3][0], *known[0][1:]), (known[0][0], *known[3][1:]), *known[1:3], *known[4:]]
assert np.nanmax(np.abs(fit([-250, -80, 45, 14, 1500, 0], size, mixed)[1])) > 8
print("ok: the camera is found, every dot names its building, and a mix-up is noticed")
