"""_core.py - the thread that ties Griblo's world to the real one.

Every question and every action goes through call(). The game on the other
end checks the rules, so there's nothing to gain by poking around in here.
"""
import json
from typing import Any

import _griblo_bridge

from .errors import GameOver, GribloError

_send = _griblo_bridge.call


def call(verb: str, *args: object) -> Any:
    reply = json.loads(_send(verb, json.dumps(args)))
    if "over" in reply:
        raise GameOver(reply["over"], reply.get("reason"))
    if "error" in reply:
        raise GribloError(reply["error"])
    return reply.get("value")
