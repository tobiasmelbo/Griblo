"""errors.py - the many ways things go wrong for a goblin."""


class GribloError(Exception):
    """Something went wrong in Griblo's world."""


class ProtectedError(GribloError, AttributeError):
    """You touched a _protected attribute from outside its class family."""


class PrivateError(GribloError, AttributeError):
    """You touched a __private attribute from outside the class that owns it."""


class GameOver(BaseException):
    """The level is over (won or lost). Raised to stop your script."""
