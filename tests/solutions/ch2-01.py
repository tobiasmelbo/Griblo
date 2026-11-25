from griblo import Golem, Griblo, level

griblo = Griblo()
griblo.name = "Banker"


def is_safe(square: tuple[int, int]) -> bool:
    for guard in level.guards():
        if guard.would_see(square):
            return False
    return True


while griblo.look("right") != "wall":
    if is_safe((griblo.x() + 1, griblo.y())):
        griblo.move("right")
    else:
        griblo.wait()
