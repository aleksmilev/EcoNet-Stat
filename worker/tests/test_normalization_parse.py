import pytest

from econet_worker.normalization.parse_number import ParseNumberError, parse_numeric_text
from econet_worker.normalization.units import convert_value, known_unit_ids, resolve_unit_id


def test_parse_bg_thousands() -> None:
    assert parse_numeric_text("1 250,50", "bg") == 1250.5


def test_parse_en_decimal() -> None:
    assert parse_numeric_text("0.1644", "en") == 0.1644


def test_parse_en_thousands() -> None:
    assert parse_numeric_text("1,250.50", "en") == 1250.5


def test_reject_ambiguous_locale() -> None:
    with pytest.raises(ParseNumberError):
        parse_numeric_text("1,234,56", "en")


def test_eur_per_kwh_to_mwh() -> None:
    units = known_unit_ids()
    from_id = resolve_unit_id("EUR/kWh", units)
    assert convert_value(0.1644, from_id, "EUR_per_MWh") == pytest.approx(164.4)