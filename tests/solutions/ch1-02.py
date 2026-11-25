from griblo import Golem, Griblo

griblo = Griblo()
golem: Golem = griblo.summon("down")
golem.move("down")
for _ in range(5):
    golem.move("right")
golem.move("up")

while griblo.look("right") != "wall":
    griblo.move("right")
