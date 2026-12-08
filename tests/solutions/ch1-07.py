from griblo import Golem, Griblo, level

OPPOSITE: dict[str, str] = {"up": "down", "down": "up", "left": "right", "right": "left"}
HOLE: tuple[int, int] = (7, 1)


class AutoGolem(Golem):
    """A golem that can follow a corridor all by itself."""

    def __init__(self, direction: str) -> None:
        super().__init__(direction)
        self.came_from: str = OPPOSITE[direction]

    def step_along(self) -> None:
        """Take one step along the corridor, without turning back."""
        for direction in ["up", "down", "left", "right"]:
            if direction != self.came_from and self.look(direction) != "wall":
                self.move(direction)
                self.came_from = OPPOSITE[direction]
                return


griblo = Griblo()
golem = AutoGolem("down")
while level.what_is(HOLE) == "hole":
    golem.step_along()

while griblo.look("right") != "wall":
    griblo.move("right")
