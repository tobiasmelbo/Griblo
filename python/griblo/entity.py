"""entity.py - the base class for everything that walks, waddles or patrols.

Attribute rules in Griblo's world. They are ENFORCED here:

    name      public     anyone may read or change it
    _name     protected  only the class and its subclasses may touch it
    __name    private    only the class that wrote it may touch it
"""
import sys
from typing import Any

from ._core import call
from .errors import PrivateError, ProtectedError


def _check_access(obj: object, name: str, verb: str) -> None:
    """Raise if the code that asked for obj.<name> isn't allowed to."""
    # Frame 0 is this function, 1 is __getattribute__/__setattr__, 2 is the asker.
    frame = sys._getframe(2)
    module = frame.f_globals.get("__name__", "")
    if module == "griblo" or module.startswith("griblo."):
        return  # the game's own code
    caller = frame.f_code.co_qualname.split(".")[0]
    cls = type(obj)
    for owner in cls.__mro__:
        prefix = "_" + owner.__name__.lstrip("_") + "__"
        if name.startswith(prefix) and len(name) > len(prefix):
            if caller != owner.__name__:
                raise PrivateError(
                    f"'{name[len(prefix) - 2:]}' is private to {owner.__name__}. "
                    f"Nobody else may {verb} it - not even subclasses."
                )
            return
    if caller not in {c.__name__ for c in cls.__mro__}:
        public = name.lstrip("_")
        public_attr = getattr(cls, public, None) if public else None
        call_parens = "()" if callable(public_attr) else ""
        hint = f" Try .{public}{call_parens} instead." if verb == "read" and public_attr is not None else ""
        raise ProtectedError(
            f"'{name}' is protected. Only {cls.__name__} and its subclasses "
            f"may {verb} it.{hint}"
        )


def _guarded(name: str) -> bool:
    return name[:1] == "_" and name[:2] != "__"


class Entity:
    """Something that has a place on the grid."""

    # Attributes only the game itself may set.
    _ENGINE_OWNED = frozenset({"_id"})

    def __init__(self, entity_id: str) -> None:
        object.__setattr__(self, "_id", entity_id)

    def __getattribute__(self, name: str) -> Any:
        if _guarded(name):
            _check_access(self, name, "read")
        return object.__getattribute__(self, name)

    def __setattr__(self, name: str, value: Any) -> None:
        if _guarded(name):
            _check_access(self, name, "change")
            if name in type(self)._ENGINE_OWNED:
                raise ProtectedError(
                    f"'{name}' belongs to the game itself. "
                    f"Not even {type(self).__name__} can change it."
                )
        object.__setattr__(self, name, value)

    def __delattr__(self, name: str) -> None:
        if _guarded(name):
            _check_access(self, name, "delete")
        object.__delattr__(self, name)

    def position(self) -> tuple[int, int]:
        """Where this entity stands, as an (x, y) pair. y grows downwards."""
        return tuple(call("position", self._id))

    def x(self) -> int:
        """Column, counting from 0 on the left."""
        return self.position()[0]

    def y(self) -> int:
        """Row, counting from 0 at the top."""
        return self.position()[1]

    def __repr__(self) -> str:
        return f"<{type(self).__name__} at {self.position()}>"
