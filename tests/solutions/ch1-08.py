from griblo import Griblo, Guard, level

griblo = Griblo()
guard: Guard = level.guards()[0]


def is_safe(square: tuple[int, int]) -> bool:
    return not level.will_hit(square) and not guard.would_see(square)


while griblo.look("right") != "wall":
    next_square = (griblo.x() + 1, griblo.y())
    if is_safe(next_square):
        griblo.move("right")
    else:
        griblo.wait()
