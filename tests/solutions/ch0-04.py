from griblo import Griblo


class WalkingGriblo(Griblo):
    def __init__(self) -> None:
        super().__init__()

    def walk(self, direction: str, steps: int) -> None:
        for _ in range(steps):
            self.move(direction)


griblo = WalkingGriblo()
griblo.walk("right", 4)
griblo.walk("down", 2)
griblo.walk("right", 5)
griblo.walk("down", 2)
griblo.walk("left", 9)
