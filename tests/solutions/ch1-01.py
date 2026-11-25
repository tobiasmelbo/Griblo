from griblo import Golem, Griblo

griblo = Griblo()
golem: Golem = griblo.summon("right")
golem.move("right")
golem.move("down")

while griblo.look("right") != "wall":
    griblo.move("right")
