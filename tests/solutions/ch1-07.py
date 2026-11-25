from griblo import Golem, Griblo, level

OPPOSITE: dict[str, str] = {"up": "down", "down": "up", "left": "right", "right": "left"}
HOLE: tuple[int, int] = (7, 1)

griblo = Griblo()


def step_along(walker: Griblo | Golem, came_from: str) -> str:
    """Take one step along a corridor. Returns where we came from."""
    for direction in ["up", "down", "left", "right"]:
        if direction != came_from and walker.look(direction) != "wall":
            walker.move(direction)
            return OPPOSITE[direction]
    return came_from


golem: Golem = griblo.summon("down")
came_from = "up"
while level.what_is(HOLE) == "hole":
    came_from = step_along(golem, came_from)

while griblo.look("right") != "wall":
    griblo.move("right")
