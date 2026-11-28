from econet_worker.registry.paths import repo_root
from econet_worker.registry.validate import validate_registries


def test_repo_root_resolves() -> None:
    root = repo_root()
    assert (root / "config").is_dir() or (root / "compose.yaml").is_file()
    assert (root / "config" / "sectors" / "presentation_sectors.json").is_file()


def test_validate_registries_ok() -> None:
    result = validate_registries()
    assert result.ok, result.errors


def test_cli_registry_validate_invocation() -> None:
    from econet_worker.cli import build_parser

    parser = build_parser()
    args = parser.parse_args(["registry", "validate"])
    assert args.command == "registry"
    assert args.registry_command == "validate"