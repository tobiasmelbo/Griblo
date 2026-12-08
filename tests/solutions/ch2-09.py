from collections import deque

from griblo import Griblo, level

STEPS: dict[str, tuple[int, int]] = {"up": (0, -1), "down": (0, 1), "left": (-1, 0), "right": (1, 0)}

griblo = Griblo()


def find_path(start: tuple[int, int], goal: tuple[int, int]) -> list[str]:
    """The directions to walk from start to goal, going around walls and holes."""
    came_from: dict[tuple[int, int], tuple[tuple[int, int], str] | None] = {start: None}
    queue: deque[tuple[int, int]] = deque([start])
    while queue:
        square = queue.popleft()
        if square == goal:
            break
        for direction, (dx, dy) in STEPS.items():
            neighbour = (square[0] + dx, square[1] + dy)
            if neighbour in came_from or level.what_is(neighbour) in ("wall", "hole"):
                continue
            came_from[neighbour] = (square, direction)
            queue.append(neighbour)

    path: list[str] = []
    square = goal
    while came_from[square] is not None:
        square, direction = came_from[square]
        path.append(direction)
    path.reverse()
    return path


def find(thing: str) -> list[tuple[int, int]]:
    found: list[tuple[int, int]] = []
    for y in range(level.height()):
        for x in range(level.width()):
            if level.what_is((x, y)) == thing:
                found.append((x, y))
    return found


while level.gold_left() > 0:
    here = griblo.position()
    paths = [find_path(here, pouch) for pouch in find("gold")]
    for direction in min(paths, key=len):
        griblo.move(direction)
