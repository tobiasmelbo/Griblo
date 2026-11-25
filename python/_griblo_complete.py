"""Code completion for the editor, powered by Jedi. Never shown to the player."""
import json

import jedi

PLAYER_MAIN = "/home/pyodide/player/main.py"
_HIDDEN_MODULES = {
    "js",
    "pyodide",
    "pyodide_js",
    "_pyodide",
    "micropip",
    "_griblo_bridge",
    "_griblo_runner",
    "_griblo_complete",
}
_KINDS = {"function", "property", "class", "module", "keyword", "instance", "statement", "param", "path"}
_SIGNATURE_LIMIT = 60

_env = jedi.InterpreterEnvironment()
_last = []


def _visible(c, typed):
    name = c.name
    if c.type == "module" and name in _HIDDEN_MODULES:
        return False
    if name.startswith("__") and not typed.startswith("__"):
        return False
    if name.startswith("_") and not typed.startswith("_"):
        return False
    return True


def complete(source, line, column, typed=""):
    """Completions at (line, column), as JSON. line is 1-based, column 0-based.

    The editor asks at the start of the word being typed (so it can filter the
    list itself) and passes what has been typed so far in `typed`. _protected
    and __dunder names only show up once you start typing an underscore.
    """
    global _last
    try:
        found = jedi.Script(source, path=PLAYER_MAIN, environment=_env).complete(line, column)
    except Exception:  # noqa: BLE001 - half-typed code can confuse Jedi; just offer nothing
        found = []
    _last = [c for c in found if _visible(c, typed)]
    items = []
    for c in _last:
        detail = ""
        if c.type in ("function", "class") and len(_last) <= _SIGNATURE_LIMIT:
            try:
                sigs = c.get_signatures()
                if sigs:
                    detail = sigs[0].to_string()
            except Exception:  # noqa: BLE001
                pass
        items.append({"label": c.name, "type": c.type if c.type in _KINDS else "", "detail": detail})
    return json.dumps(items)


def doc(index):
    """Docstring for one of the last completions."""
    try:
        return _last[index].docstring()
    except Exception:  # noqa: BLE001
        return ""


def warm_up():
    complete("from griblo import Griblo, level\nGriblo().", 2, 9)
