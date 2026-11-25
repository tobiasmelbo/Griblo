from griblo import Griblo, level

griblo = Griblo()

while griblo.look("right") != "wall":
    next_square = (griblo.x() + 1, griblo.y())
    if level.will_burn(next_square):
        griblo.wait()
    else:
        griblo.move("right")
