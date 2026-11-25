from griblo import Golem, Griblo, level


class WalkingGolem(Golem):
    def __init__(self, direction: str) -> None:
        super().__init__(direction)

    def walk(self, direction: str, steps: int) -> None:
        for _ in range(steps):
            self.move(direction)


griblo = Griblo()
golem = WalkingGolem("down")
golem.walk("right", 4)
golem.walk("up", 1)  # first crate into the hole
golem.walk("down", 1)
golem.walk("right", 4)
golem.walk("up", 1)  # second crate in front of the launcher

STEPS: dict[str, tuple[int, int]] = {"up": (0, -1), "down": (0, 1), "left": (-1, 0), "right": (1, 0)}


def sneak(direction: str) -> None:
    dx, dy = STEPS[direction]
    while level.will_burn((griblo.x() + dx, griblo.y() + dy)):
        griblo.wait()
    griblo.move(direction)


sneak("up")
while griblo.look("right") != "wall":
    sneak("right")
