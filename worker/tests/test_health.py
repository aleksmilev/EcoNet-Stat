def test_health_cmd_parser():
    from econet_worker.cli import build_parser

    parser = build_parser()
    args = parser.parse_args(["health"])
    assert args.command == "health"