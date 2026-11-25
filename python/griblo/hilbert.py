"""hilbert.py - Hilbert the Hat-Thief, who stole Griblo's hat and robe."""
from .guard import Guard


class Hilbert(Guard):
    """Hilbert moves and sees just like a guard - he IS a kind of Guard.

    If he sees Griblo, he runs off. Walk a golem into him to catch him.
    """

    def __init__(self) -> None:
        super().__init__("hilbert")
