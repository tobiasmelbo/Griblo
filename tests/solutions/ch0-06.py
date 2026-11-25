from griblo import Griblo

griblo = Griblo()

# Fetch the potion first.
griblo.move("down")
griblo.move("down")
griblo.move("up")
griblo.move("up")
print("Mana:", griblo.mana())

while griblo.look("right") != "wall":
    griblo.move("right")
