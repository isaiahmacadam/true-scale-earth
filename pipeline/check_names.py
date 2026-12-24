# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Finds names that a step of the map build uses and nobody defines. Python only notices when it gets there, which can be half an hour into a build.
Lines get lost when two changes to the same function are joined."""
import ast, builtins, pathlib, symtable, sys

HERE = pathlib.Path(__file__).parent


def defined(table): return {s.get_name() for s in table.get_symbols() if s.is_assigned() or s.is_imported() or s.is_namespace()} | {n for t in table.get_children() for n in told(t)}
def told(table): return {s.get_name() for s in table.get_symbols() if s.is_declared_global() and s.is_assigned()} | {n for t in table.get_children() for n in told(t)}


def used(table, top=True):
    """Names that are looked up in the module itself, from every function inside it"""
    for s in table.get_symbols():
        if s.is_referenced() and (top or s.is_global()): yield s.get_name(), table.get_name()
    for t in table.get_children(): yield from used(t, False)


def names(file, seen=()):
    """What `from file import *` brings along"""
    if file in seen or not file.exists(): return set()
    text = file.read_text(); stars = [n.module for n in ast.walk(ast.parse(text)) if isinstance(n, ast.ImportFrom) and any(a.name == "*" for a in n.names)]
    return defined(symtable.symtable(text, str(file), "exec")) | {q for m in stars for q in names(HERE / f"{m}.py", (*seen, file))}


def missing(file): have = names(file) | set(dir(builtins)) | {"__file__", "__name__", "__doc__"}; return sorted({q for q in used(symtable.symtable(file.read_text(), str(file), "exec")) if q[0] not in have})


if __name__ == "__main__":
    wrong = [f"{f.name}: {n} in {where}" for f in sorted(HERE.glob("*.py")) for n, where in missing(f)]
    print("\n".join(wrong) or "every name is defined"); sys.exit(bool(wrong))
