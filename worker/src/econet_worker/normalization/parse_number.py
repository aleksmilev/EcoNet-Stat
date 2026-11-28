from __future__ import annotations

import re
from typing import Literal

from econet_worker.validation.outcomes import QuarantineReason

_LOCALE_BG = Literal["bg"]
_LOCALE_EN = Literal["en"]


class ParseNumberError(Exception):
    def __init__(self, reason: QuarantineReason, detail: str) -> None:
        self.reason = reason
        self.detail = detail
        super().__init__(detail)


_SPACE_GROUP = re.compile(r"^\d{1,3}( \d{3})*(,\d+)?$")
_EN_GROUP = re.compile(r"^\d{1,3}(,\d{3})*(\.\d+)?$")
_SIMPLE = re.compile(r"^-?\d+(\.\d+)?$")


def parse_numeric_text(text: str, locale: _LOCALE_BG | _LOCALE_EN) -> float:
    raw = text.strip()
    if not raw:
        msg = "empty numeric text"
        raise ParseNumberError(QuarantineReason.INVALID, msg)

    if locale == "bg":
        if "." in raw and "," in raw:
            msg = "mixed separators in Bulgarian locale"
            raise ParseNumberError(QuarantineReason.AMBIGUOUS_LOCALE, msg)
        if not _SPACE_GROUP.match(raw) and not re.match(r"^-?\d+(,\d+)?$", raw):
            if _EN_GROUP.match(raw) and "," in raw and "." in raw:
                msg = "English-style separators with bg locale"
                raise ParseNumberError(QuarantineReason.AMBIGUOUS_LOCALE, msg)
            if not re.match(r"^-?\d+(,\d+)?$", raw) and not _SPACE_GROUP.match(raw):
                msg = f"unrecognized Bulgarian number shape: {raw!r}"
                raise ParseNumberError(QuarantineReason.AMBIGUOUS_LOCALE, msg)
        normalized = raw.replace(" ", "").replace(",", ".")
        return float(normalized)

    # English locale
    if "," in raw and "." in raw:
        if not _EN_GROUP.match(raw):
            msg = f"ambiguous EN number: {raw!r}"
            raise ParseNumberError(QuarantineReason.AMBIGUOUS_LOCALE, msg)
        normalized = raw.replace(",", "")
        return float(normalized)
    if "," in raw and "." not in raw:
        parts = raw.split(",")
        if len(parts) > 2:
            msg = f"ambiguous EN number: {raw!r}"
            raise ParseNumberError(QuarantineReason.AMBIGUOUS_LOCALE, msg)
        if len(parts) == 2 and len(parts[1]) != 3:
            msg = f"ambiguous EN number (comma not thousands): {raw!r}"
            raise ParseNumberError(QuarantineReason.AMBIGUOUS_LOCALE, msg)
        if len(parts) == 2 and len(parts[1]) == 3:
            normalized = raw.replace(",", "")
            return float(normalized)
    if _SIMPLE.match(raw):
        return float(raw)
    msg = f"unrecognized EN number: {raw!r}"
    raise ParseNumberError(QuarantineReason.AMBIGUOUS_LOCALE, msg)