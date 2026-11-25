"""Runs the player's code. Lives outside the griblo package and is never shown."""
import builtins
import importlib
import json
import os
import sys
import traceback

PLAYER_DIR = "/home/pyodide/player"
LINE_BUDGET = 300_000

_REAL_IMPORT = builtins.__import__
_BLOCKED = {
    "js",
    "pyodide",
    "pyodide_js",
    "_pyodide",
    "ctypes",
    "micropip",
    "importlib",
    "_griblo_bridge",
    "_griblo_runner",
    "_griblo_complete",
}


class OutOfSteps(BaseException):
    pass


def _from_player(globals_):
    return str((globals_ or {}).get("__file__") or "").startswith(PLAYER_DIR)


def _guarded_import(name, globals=None, locals=None, fromlist=(), level=0):
    if level == 0 and _from_player(globals):
        root = name.split(".")[0]
        if root in _BLOCKED or name == "griblo._core" or (name == "griblo" and "_core" in (fromlist or ())):
            raise ImportError(f"No module named '{name}' (Griblo's magic doesn't reach that far)")
    return _REAL_IMPORT(name, globals, locals, fromlist, level)


def _purge():
    """Forget everything from the last run so each run starts fresh."""
    for name, mod in list(sys.modules.items()):
        path = str(getattr(mod, "__file__", None) or "")
        if name == "griblo" or name.startswith("griblo.") or path.startswith(PLAYER_DIR):
            del sys.modules[name]
    importlib.invalidate_caches()


def _player_location(exc):
    frames = [f for f in traceback.extract_tb(exc.__traceback__) if f.filename.startswith(PLAYER_DIR)]
    if not frames:
        return None, None
    return os.path.basename(frames[-1].filename), frames[-1].lineno


def run():
    _purge()
    if PLAYER_DIR not in sys.path:
        sys.path.insert(0, PLAYER_DIR)

    from griblo.errors import GameOver, GribloError, PrivateError, ProtectedError

    path = PLAYER_DIR + "/main.py"
    with open(path, encoding="utf-8") as fh:
        source = fh.read()

    error = None
    steps = [0]

    def local_trace(frame, event, arg):
        if event == "line":
            steps[0] += 1
            if steps[0] > LINE_BUDGET:
                raise OutOfSteps()
        return local_trace

    def global_trace(frame, event, arg):
        return local_trace if frame.f_code.co_filename.startswith(PLAYER_DIR) else None

    namespace = {"__name__": "__main__", "__file__": path, "__builtins__": builtins}
    builtins.__import__ = _guarded_import
    try:
        code = compile(source, path, "exec")
        sys.settrace(global_trace)
        exec(code, namespace)
    except (GameOver, SystemExit):
        pass
    except OutOfSteps:
        error = {
            "kind": "timeout",
            "type": "TooMuchThinking",
            "message": "Your code ran for too long. Is there an endless loop?",
        }
    except SyntaxError as exc:
        error = {
            "kind": "syntax",
            "type": type(exc).__name__,
            "message": exc.msg,
            "file": os.path.basename(exc.filename or "main.py"),
            "line": exc.lineno,
        }
    except BaseException as exc:  # noqa: BLE001 - every player error is reported
        kind = "python"
        if isinstance(exc, ProtectedError):
            kind = "protected"
        elif isinstance(exc, PrivateError):
            kind = "private"
        elif isinstance(exc, GribloError):
            kind = "griblo"
        file, line = _player_location(exc)
        error = {"kind": kind, "type": type(exc).__name__, "message": str(exc), "file": file, "line": line}
    finally:
        sys.settrace(None)
        builtins.__import__ = _REAL_IMPORT

    return json.dumps({"error": error})
