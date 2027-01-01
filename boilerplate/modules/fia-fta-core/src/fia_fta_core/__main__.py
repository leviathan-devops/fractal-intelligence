"""Module entrypoint (`python3 -m fia_fta_core`)."""

from __future__ import annotations

import sys
from typing import Sequence

from .cli import main as _cli_main


def main(argv: Sequence[str] | None = None) -> int:
    return _cli_main(argv)


if __name__ == "__main__":
    sys.exit(main())
