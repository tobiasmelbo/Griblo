from griblo import Golem, Griblo

griblo = Griblo()

first: Golem = griblo.summon("right")
first.move("right")
first.move("right")
first.move("up")

for _ in range(6):
    griblo.move("right")
second: Golem = griblo.summon("right")
second.move("up")

while griblo.look("right") != "wall":
    griblo.move("right")
