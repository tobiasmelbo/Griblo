from griblo import Griblo, level

CLOCKWISE: list[str] = ["up", "right", "down", "left"]

griblo = Griblo()
facing = 1  # start facing right

while level.gold_left() > 0:
    # Right hand on the wall: try right, straight on, left, and back.
    for turn in [1, 0, 3, 2]:
        direction = CLOCKWISE[(facing + turn) % 4]
        if griblo.look(direction) != "wall":
            griblo.move(direction)
            facing = (facing + turn) % 4
            break
