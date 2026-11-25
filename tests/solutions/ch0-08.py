from griblo import Griblo, Guard, level

griblo = Griblo()
guard: Guard = level.guards()[0]

while griblo.look("right") != "wall":
    next_square = (griblo.x() + 1, griblo.y())
    if guard.would_see(next_square):
        griblo.wait()
    else:
        griblo.move("right")
