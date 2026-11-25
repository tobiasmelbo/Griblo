from griblo import Griblo, level

OPPOSITE: dict[str, str] = {"up": "down", "down": "up", "left": "right", "right": "left"}

griblo = Griblo()
came_from = ""

while level.gold_left() > 0:
    for direction in ["up", "down", "left", "right"]:
        if direction != came_from and griblo.look(direction) != "wall":
            griblo.move(direction)
            came_from = OPPOSITE[direction]
            break
