# Check the edge where two regions meet

- State: wait
- Size: medium
- Reach: everywhere
- 3D: no
- After: nothing
- Files: `pipeline/check_edges.py`, `tests/region_edges_test.py`

Two regions made by different people meet in one street or field. Their map systems, height systems and scans may differ, so a small step or gap can open along the whole edge, and a wheel feels 5 cm.

Write a check that takes two cities, brings both to the same position and height, and walks along their common edge.

This opens when a second region touches the first one.

## Done when

- [ ] `python pipeline/check_edges.py <city> <city>` lists every gap, every step above 5 cm on a street or path and above 30 cm on open ground, and every street that ends at the edge while the other side goes on.
- [ ] It says when the two heights are measured from different systems, and by how much that moves them.
- [ ] `tests/region_edges_test.py` finds a gap, a step and a cut street that were put into two small made-up regions, and nothing where they fit.
- [ ] The table in `docs/ONE_WORLD.md` names the check.
