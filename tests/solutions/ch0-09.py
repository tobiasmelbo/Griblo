from griblo import Griblo, level

griblo = Griblo()


def is_safe(square: tuple[int, int]) -> bool:
    for guard in level.guards():
        if guard.would_see(square):
            return False
    return True


while griblo.look("right") != "wall":
    next_square = (griblo.x() + 1, griblo.y())
    if is_safe(next_square):
        griblo.move("right")
    else:
        griblo.wait()
