from griblo import Golem, Griblo

griblo = Griblo()
golem: Golem = griblo.summon("right")
for _ in range(5):
    golem.move("right")

for _ in range(5):
    griblo.move("right")
griblo.move("down")
