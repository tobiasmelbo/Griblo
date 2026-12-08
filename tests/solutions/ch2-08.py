from griblo import Golem, Griblo, level

LANE: int = 4  # the spike row, where nothing is ever in the golem's way


class SortingGolem(Golem):
    def __init__(self, direction: str) -> None:
        super().__init__(direction)

    def walk_to(self, x: int, y: int) -> None:
        """Down to the spike row, along it, then up."""
        while self.y() < LANE:
            self.move("down")
        while self.x() < x:
            self.move("right")
        while self.x() > x:
            self.move("left")
        while self.y() > y:
            self.move("up")

    def push_crate_to(self, crate: tuple[int, int], hole: tuple[int, int]) -> None:
        cx, cy = crate
        hx, hy = hole
        if cx < hx:
            self.walk_to(cx - 1, cy)
            for _ in range(hx - cx):
                self.move("right")
        elif cx > hx:
            self.walk_to(cx + 1, cy)
            for _ in range(cx - hx):
                self.move("left")
        self.walk_to(hx, cy + 1)  # right below the crate
        while level.what_is(hole) == "hole":
            self.move("up")


def find(thing: str) -> list[tuple[int, int]]:
    found: list[tuple[int, int]] = []
    for y in range(level.height()):
        for x in range(level.width()):
            if level.what_is((x, y)) == thing:
                found.append((x, y))
    return found


griblo = Griblo()
golem = SortingGolem("down")

crates = sorted(find("crate"))
holes = sorted(find("hole"))
for crate, hole in zip(crates, holes):
    golem.push_crate_to(crate, hole)

while griblo.look("right") != "wall":
    griblo.move("right")
