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


def find(thing: str) -> list[tuple[int, int]]:
    """Every square with that thing on it."""
    found: list[tuple[int, int]] = []
    for y in range(level.height()):
        for x in range(level.width()):
            if level.what_is((x, y)) == thing:
                found.append((x, y))
    return found


while level.gold_left() > 0:
    here = griblo.position()
    pouches = find("gold")
    potions = find("potion")
    nearest = min(pouches, key=lambda p: distance(here, p))

    # Enough mana to get the pouch AND reach a potion afterwards?
    needed = distance(here, nearest)
    if potions and len(pouches) > 1:
        needed += min(distance(nearest, p) for p in potions)

    if potions and griblo.mana() < needed:
        walk_to(min(potions, key=lambda p: distance(here, p)))
    else:
        walk_to(nearest)
