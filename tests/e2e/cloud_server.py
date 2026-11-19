"""Run the real Kozmo Cloud CLI for the website end-to-end test.

Usage: python3 cloud_server.py APP_REPO OUTBOX -- <cloud CLI arguments>

The service is unchanged except for its SMTP transport: reset emails are
written to OUTBOX (one message per line) instead of being sent, the same way
the Cloud tests capture them. Nothing is written inside APP_REPO.
"""

import json
import runpy
import sys
from pathlib import Path
from unittest.mock import patch


class CapturingSMTP:
    """Stands in for smtplib.SMTP in STARTTLS mode."""

    outbox = None

    def __init__(self, host, port, timeout=None, **_options):
        self.host = host

    def __enter__(self):
        return self

    def __exit__(self, *_exc):
        return False

    def starttls(self, context=None):
        return (220, b"ready")

    def login(self, *_credentials):
        return (235, b"ok")

    def send_message(self, message):
        record = {"to": message["To"], "subject": message["Subject"], "body": message.get_content()}
        with open(self.outbox, "a", encoding="utf-8") as output:
            output.write(json.dumps(record) + "\n")


def main():
    app, outbox, separator, *arguments = sys.argv[1:]
    if separator != "--":
        raise SystemExit(__doc__)
    sys.path.insert(0, str(Path(app).resolve()))
    sys.dont_write_bytecode = True
    CapturingSMTP.outbox = outbox
    import cloud.email_reset  # noqa: F401  (patched below)

    sys.argv = ["cloud", *arguments]
    with patch("cloud.email_reset.smtplib.SMTP", CapturingSMTP):
        runpy.run_module("cloud", run_name="__main__", alter_sys=True)


if __name__ == "__main__":
    main()
