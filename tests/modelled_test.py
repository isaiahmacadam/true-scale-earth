# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""python tests/modelled_test.py: a line about a building that has a model by now is told apart from one that points at nothing."""
import sys
from pathlib import Path
sys.argv = sys.argv[:1]; sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "pipeline"))
from modelled import without

box = lambda x: [dict(o=[[x, 0], [x + 10, 0], [x + 10, 10], [x, 10]])]
B = [dict(id="a", name=None, prisms=box(0)), dict(id="b", name="Hall", prisms=box(20)), dict(id="c", name=None, prisms=box(40))]
marks = {"_help": "text", "a": {"model": "one"}, "Hall": {"model": "two"}, "c": {"style": "glass"}}
E = [dict(at=[x, 5]) for x in (5, 25, 45, 65)]
left, own = without(E, B, marks)
assert [e["at"][0] for e in own] == [5, 25], own
assert [e["at"][0] for e in left] == [45, 65], left
assert without([], B, marks) == ([], [])
print("good: lines of buildings with a model are told apart")
