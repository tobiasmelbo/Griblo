from griblo import Griblo, level

STEPS: dict[str, tuple[int, int]] = {"up": (0, -1), "down": (0, 1), "left": (-1, 0), "right": (1, 0)}

griblo = Griblo()


def sneak(direction: str) -> None:
    dx, dy = STEPS[direction]
    while level.will_burn((griblo.x() + dx, griblo.y() + dy)):
        griblo.wait()
    griblo.move(direction)


while griblo.x() < 8:
    sneak("right")
sneak("down")  # the potion
sneak("up")
while griblo.look("right") != "wall":
    sneak("right")
