"""golem.py - stone helpers, summoned with Griblo's staff."""
from typing import Literal

from ._core import call
from .entity import Entity


class Golem(Entity):
    """A golem made of stone.

    Spikes and fireballs can't hurt it, fireballs stop when they hit it, and it
    is strong enough to push crates. Guards can't see through it. Golems walk
    for free, but summoning one costs Griblo mana.
    """

    def __init__(self, direction: Literal["up", "down", "left", "right"]) -> None:
        """Summon a golem on the square next to Griblo, in that direction."""
        super().__init__(call("summon", direction))
        self.name: str = "Golem"

    def move(self, direction: Literal["up", "down", "left", "right"]) -> None:
        """Take one step. If a crate is in the way, push it. Free."""
        call("golem_move", self._id, direction)

    def look(self, direction: Literal["up", "down", "left", "right"]) -> str:
        """What is one step away from the golem? Looking is free."""
        return call("look", direction, self._id)

    def wait(self) -> None:
        """Stand still for one tick."""
        call("wait", self._id)

    def is_alive(self) -> bool:
        """False once the golem has fallen down a hole or been dismissed."""
        return call("golem_alive", self._id)

    def dismiss(self) -> None:
        """Send the golem back into the floor, so Griblo can summon another."""
        call("golem_dismiss", self._id)
