from griblo import Golem, Griblo


class WalkingGolem(Golem):
    def __init__(self, direction: str) -> None:
        super().__init__(direction)

    def walk(self, direction: str, steps: int) -> None:
        for _ in range(steps):
            self.move(direction)


griblo = Griblo()
golem = WalkingGolem("down")
golem.walk("down", 1)
golem.walk("right", 4)
golem.walk("up", 1)
golem.walk("down", 1)
golem.walk("right", 4)
golem.walk("up", 1)

while griblo.look("right") != "wall":
    griblo.move("right")
