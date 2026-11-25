from griblo import Golem, Griblo, level

STEPS: dict[str, tuple[int, int]] = {"up": (0, -1), "down": (0, 1), "left": (-1, 0), "right": (1, 0)}

griblo = Griblo()


def sneak(direction: str) -> None:
    dx, dy = STEPS[direction]
    while level.will_burn((griblo.x() + dx, griblo.y() + dy)):
        griblo.wait()
    griblo.move(direction)


shield: Golem = griblo.summon("right")
for _ in range(6):
    shield.move("right")  # golems don't mind fire

for _ in range(6):
    sneak("right")
sneak("down")
sneak("down")
