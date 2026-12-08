from griblo import Golem, Griblo, level


class WalkingGolem(Golem):
    def __init__(self, direction: str) -> None:
        super().__init__(direction)

    def walk(self, direction: str, steps: int) -> None:
        for _ in range(steps):
            self.move(direction)


griblo = Griblo()
golem = WalkingGolem("down")

# First box: push it right until it is under the hole, then up twice.
golem.walk("down", 1)
golem.walk("right", 2)
golem.walk("down", 1)
golem.walk("right", 1)
golem.walk("up", 2)

# Second box: the same trick.
golem.walk("down", 1)
golem.walk("right", 2)
golem.walk("down", 1)
golem.walk("right", 1)
golem.walk("up", 2)

while griblo.look("right") != "wall":
    griblo.move("right")
