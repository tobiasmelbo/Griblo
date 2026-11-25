from griblo import Griblo

griblo = Griblo()
while griblo.look("right") != "wall":
    griblo.move("right")
while griblo.look("down") != "wall":
    griblo.move("down")
while griblo.look("left") != "wall":
    griblo.move("left")
