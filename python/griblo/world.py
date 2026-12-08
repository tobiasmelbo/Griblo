"""world.py - the level itself."""
from ._core import call
from .guard import Guard
from .hilbert import Hilbert


class Level:
    """The place Griblo is in. Asking it things is always free."""

    def guards(self) -> list[Guard]:
        """All the guards in the level, as Guard objects."""
        return [Guard(guard_id) for guard_id in call("guards")]

    def hilbert(self) -> Hilbert | None:
        """Hilbert the Hat-Thief, or None if he isn't here (or is caught)."""
        return Hilbert() if call("has_hilbert") else None

    def gold_left(self) -> int:
        """How many pouches of gold are still lying around."""
        return call("gold_left")

    def width(self) -> int:
        """How many squares wide the level is."""
        return call("size")[0]

    def height(self) -> int:
        """How many squares tall the level is."""
        return call("size")[1]

    def what_is(self, square: tuple[int, int]) -> str:
        """What is on any (x, y) square? The same answers as look()."""
        x, y = square
        return call("what_is", x, y)

    def fireballs(self) -> list[tuple[int, int]]:
        """Where every fireball is right now."""
        return [(x, y) for x, y in call("fireballs")]

    def will_hit(self, square: tuple[int, int]) -> bool:
        """Will a fireball hit Griblo if he steps onto this (x, y) square now?

        Fireballs fly one square per tick until they hit something, then they
        are gone. True if a fireball is on the square right now (Griblo would
        walk into it), or if one will fly onto it during the next tick.
        """
        x, y = square
        return call("will_hit", x, y)


level: Level = Level()
