from griblo import Golem, Griblo, level

LANES: list[int] = [3, 7, 11]

griblo = Griblo()
golems: list[Golem] = []

for lane in LANES:
    while griblo.x() < lane - 1:
        griblo.move("right")
    golem = griblo.summon("right")
    golem.move("up")
    golems.append(golem)

while griblo.look("right") != "wall":
    griblo.move("right")
print("Golems on duty:", len(golems))
