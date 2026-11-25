from griblo import Golem, Griblo, level

STEPS: dict[str, tuple[int, int]] = {"up": (0, -1), "down": (0, 1), "left": (-1, 0), "right": (1, 0)}


class WalkingGolem(Golem):
    def __init__(self, direction: str) -> None:
        super().__init__(direction)

    def walk(self, direction: str, steps: int) -> None:
        for _ in range(steps):
            self.move(direction)


griblo = Griblo()


def sneak(direction: str) -> None:
    dx, dy = STEPS[direction]
    while level.will_burn((griblo.x() + dx, griblo.y() + dy)):
        griblo.wait()
    griblo.move(direction)


griblo.name = "Astral Banker"
sneak("right")  # through the door
sneak("right")
golem = WalkingGolem("down")
golem.walk("down", 1)
sneak("down")  # hide in the alcove the golem just left

golem.walk("right", 4)
golem.walk("up", 2)  # crate into the hole, then into the corridor
golem.walk("right", 4)  # park in front of the launcher

sneak("up")
while griblo.x() < 11:
    sneak("right")
while griblo.look("left") != "wall":
    sneak("left")
