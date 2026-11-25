from griblo import Golem, Griblo, level


class WalkingGolem(Golem):
    def __init__(self, direction: str) -> None:
        super().__init__(direction)

    def walk(self, direction: str, steps: int) -> None:
        for _ in range(steps):
            self.move(direction)


griblo = Griblo()

golem = WalkingGolem("down")
golem.walk("down", 1)
golem.walk("right", 6)
golem.walk("up", 1)  # the crate fills the hole


def is_safe(square: tuple[int, int]) -> bool:
    if level.will_burn(square):
        return False
    for guard in level.guards():
        if guard.would_see(square):
            return False
    return True


while griblo.look("right") != "wall":
    if is_safe((griblo.x() + 1, griblo.y())):
        griblo.move("right")
    else:
        griblo.wait()
