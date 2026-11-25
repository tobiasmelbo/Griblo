"""guard.py - the night watch. They walk a fixed route and they never blink."""
from ._core import call
from .entity import Entity


class Guard(Entity):
    """A guard. You can look at one, but you can't boss one around."""

    def __init__(self, guard_id: str) -> None:
        super().__init__(guard_id)
        self.name: str = call("guard_name", guard_id)

    def vision(self) -> int:
        """How many steps away (up/down + left/right) the guard can see.
        Walls block the view."""
        return call("guard_vision", self._id)

    def next_position(self) -> tuple[int, int]:
        """Where the guard will be after the next tick."""
        return tuple(call("guard_next", self._id))

    def can_see(self, square: tuple[int, int]) -> bool:
        """Can the guard see this (x, y) square right now?"""
        x, y = square
        return call("guard_sees", self._id, x, y, False)

    def would_see(self, square: tuple[int, int]) -> bool:
        """Will the guard see this (x, y) square after the next tick?"""
        x, y = square
        return call("guard_sees", self._id, x, y, True)
