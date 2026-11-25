"""griblo.py - Griblo, the greediest goblin wizard in all the land."""
from typing import Literal

from ._core import call
from .entity import Entity
from .golem import Golem


class Griblo(Entity):
    """The goblin wizard himself. Moving costs mana, looking is free."""

    _ENGINE_OWNED = Entity._ENGINE_OWNED | {"_mana"}
    _id = "griblo"  # there is only one Griblo

    def __init__(self) -> None:
        super().__init__("griblo")
        self.name: str = "Griblo"  # public: anyone may read or change it

    # ------------------------------------------------------------ knowing

    def _mana(self) -> int:
        """Protected: asks the game how much mana is left."""
        return call("mana")

    def mana(self) -> int:
        """How much mana Griblo has left. Every step costs 1."""
        return self._mana()

    def gold(self) -> int:
        """How many pouches of gold Griblo is carrying."""
        return call("gold")

    def look(self, direction: Literal["up", "down", "left", "right"]) -> str:
        """What is one step away in that direction: "up", "down", "left" or "right"?

        The answer is "floor", "wall", "hole", "gold", "potion", "door",
        "exit" or "guard". Looking is free.
        """
        return call("look", direction)

    # ------------------------------------------------------------ doing

    def move(self, direction: Literal["up", "down", "left", "right"]) -> None:
        """Take one step: "up", "down", "left" or "right". Costs 1 mana."""
        call("move", direction, str(self.name))

    def summon(self, direction: Literal["up", "down", "left", "right"]) -> Golem:
        """Summon a golem next to Griblo with his staff. Costs mana.
        Same as writing Golem(direction)."""
        return Golem(direction)

    def wait(self) -> None:
        """Stand still for one tick. Free, but the guards keep moving."""
        call("wait")
