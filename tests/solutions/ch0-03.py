from griblo import Griblo

griblo = Griblo()
griblo.name = "Wilbert"
while griblo.look("right") != "wall":
    griblo.move("right")
