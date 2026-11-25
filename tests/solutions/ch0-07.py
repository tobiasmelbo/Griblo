from griblo import Griblo


class CarefulGriblo(Griblo):
    def __init__(self) -> None:
        super().__init__()

    def move(self, direction: str) -> None:
        if self.look(direction) not in ("wall", "hole"):
            super().move(direction)


griblo = CarefulGriblo()

for row in range(5):
    side = "right" if row % 2 == 0 else "left"
    for _ in range(6):
        griblo.move(side)
    griblo.move("down")
