import json
import sys
from datetime import UTC, datetime
from typing import Any


def log(level: str, msg: str, **fields: Any) -> None:
    payload = {
        "service": "worker",
        "level": level,
        "msg": msg,
        "ts": datetime.now(UTC).isoformat(),
        **fields,
    }
    line = json.dumps(payload, ensure_ascii=False)
    stream = sys.stderr if level == "error" else sys.stdout
    print(line, file=stream)