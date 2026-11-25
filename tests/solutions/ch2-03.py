from griblo import Griblo, level

griblo = Griblo()


def distance(a: tuple[int, int], b: tuple[int, int]) -> int:
    return abs(a[0] - b[0]) + abs(a[1] - b[1])


def walk_to(target: tuple[int, int]) -> None:
    while griblo.x() < target[0]:
        griblo.move("right")
    while griblo.x() > target[0]:
        griblo.move("left")
    while griblo.y() < target[1]:
        griblo.move("down")
    while griblo.y() > target[1]:
        griblo.move("up")


pouches: list[tuple[int, int]] = []
exit_square = (0, 0)
for y in range(level.height()):
    for x in range(level.width()):
        thing = level.what_is((x, y))
        if thing == "gold":
            pouches.append((x, y))
        elif thing == "exit":
            exit_square = (x, y)

while pouches:
    here = griblo.position()
    nearest = min(pouches, key=lambda p: distance(here, p))
    walk_to(nearest)
    pouches.remove(nearest)

walk_to(exit_square)
