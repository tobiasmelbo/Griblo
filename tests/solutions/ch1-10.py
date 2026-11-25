from griblo import Golem, Griblo, Hilbert, level

STEPS: dict[str, tuple[int, int]] = {
    "up": (0, -1),
    "down": (0, 1),
    "left": (-1, 0),
    "right": (1, 0),
}

griblo = Griblo()
golem: Golem = griblo.summon("down")

for _ in range(5):
    golem.move("right")
golem.move("up")  # the crate fills the hole
golem.move("up")
golem.move("up")  # into the hall

hilbert: Hilbert = level.hilbert()
while level.hilbert() is not None:
    for direction, (dx, dy) in STEPS.items():
        if (golem.x() + dx, golem.y() + dy) == hilbert.position():
            golem.move(direction)
            break
    else:
        golem.wait()
