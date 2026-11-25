from griblo import Griblo, Hilbert, level

griblo = Griblo()
hilbert: Hilbert = level.hilbert()


def is_safe(square: tuple[int, int]) -> bool:
    return not level.will_burn(square) and not hilbert.would_see(square)


while griblo.look("right") != "wall":
    next_square = (griblo.x() + 1, griblo.y())
    if is_safe(next_square):
        griblo.move("right")
    else:
        griblo.wait()
