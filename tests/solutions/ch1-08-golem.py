# The hidden solution: shut the guard in at the far end of the ledge with a golem.
from griblo import Golem, Griblo, Guard, level

griblo = Griblo()
guard: Guard = level.guards()[0]

golem: Golem = griblo.summon("right")
golem.move("right")
golem.move("up")  # into the first gap
while guard.x() >= 3:
    golem.wait()
golem.move("up")  # onto the ledge, between the guard and the rest of it

while griblo.look("right") != "wall":
    next_square = (griblo.x() + 1, griblo.y())
    if level.will_hit(next_square):
        griblo.wait()
    else:
        griblo.move("right")
