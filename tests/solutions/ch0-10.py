from griblo import Griblo, level

STEPS: dict[str, tuple[int, int]] = {
    "up": (0, -1),
    "down": (0, 1),
    "left": (-1, 0),
    "right": (1, 0),
}


class SneakyGriblo(Griblo):
    def __init__(self) -> None:
        super().__init__()

    def is_safe(self, square: tuple[int, int]) -> bool:
        for guard in level.guards():
            if guard.would_see(square):
                return False
        return True

    def sneak(self, direction: str) -> None:
        dx, dy = STEPS[direction]
        square = (self.x() + dx, self.y() + dy)
        while not self.is_safe(square):
            self.wait()
        self.move(direction)


griblo = SneakyGriblo()
route = ["right"] * 3 + ["down", "up"] + ["right"] * 7 + ["down"] * 5
for direction in route:
    griblo.sneak(direction)
