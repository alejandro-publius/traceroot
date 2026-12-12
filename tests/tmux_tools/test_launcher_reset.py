from unittest.mock import patch

import pytest

from tmux_tools import launcher


@pytest.mark.parametrize("session", ["traceroot", "traceroot-prod"])
def test_reset_targets_only_the_exact_tmux_session(session):
    with patch.object(launcher, "_run") as run:
        launcher._kill_tmux_session(session)

    run.assert_called_once_with(
        ["tmux", "-L", "development", "kill-session", "-t", f"={session}"],
        check=False,
        capture_output=True,
    )
