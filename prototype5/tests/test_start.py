import os
import signal
import socket
import subprocess
import sys
import tempfile
import time
import unittest
import urllib.request
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]


class StartTests(unittest.TestCase):
    def test_npm_start_serves_prototype5_and_opens_its_url(self):
        with tempfile.TemporaryDirectory() as directory:
            marker = Path(directory) / "url"
            browser = Path(directory) / "browser"
            browser.write_text('#!/bin/sh\nprintf "%s" "$1" > "$BROWSER_CAPTURE"\n')
            browser.chmod(0o755)
            env = dict(os.environ, BROWSER=str(browser), BROWSER_CAPTURE=str(marker))
            process = subprocess.Popen(
                ["npm", "start", "--", "--port", "0"], cwd=ROOT, env=env,
                stdout=subprocess.PIPE, stderr=subprocess.PIPE, start_new_session=True,
            )
            try:
                deadline = time.monotonic() + 10
                while not marker.exists() and process.poll() is None and time.monotonic() < deadline:
                    time.sleep(0.05)
                self.assertTrue(marker.exists(), "npm start did not open the explorer URL")
                url = marker.read_text()
                self.assertRegex(url, r"^http://127\.0\.0\.1:\d+/prototype5/ui/$")
                with urllib.request.urlopen(url, timeout=5) as response:
                    self.assertIn(b"Plate Appearance to OPS", response.read())
                with urllib.request.urlopen(url + "../generated/graph.json", timeout=5) as response:
                    self.assertIn(b'"SacrificeHits"', response.read())
            finally:
                if process.poll() is None:
                    os.killpg(process.pid, signal.SIGTERM)
                process.communicate(timeout=5)

    def test_occupied_port_fails_without_opening_a_browser(self):
        with tempfile.TemporaryDirectory() as directory, socket.socket() as occupied:
            marker = Path(directory) / "url"
            browser = Path(directory) / "browser"
            browser.write_text('#!/bin/sh\nprintf "%s" "$1" > "$BROWSER_CAPTURE"\n')
            browser.chmod(0o755)
            occupied.bind(("127.0.0.1", 0))
            occupied.listen()
            port = occupied.getsockname()[1]
            env = dict(os.environ, BROWSER=str(browser), BROWSER_CAPTURE=str(marker))
            result = subprocess.run(
                ["npm", "start", "--", "--port", str(port)], cwd=ROOT, env=env,
                capture_output=True, text=True, timeout=10,
            )
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("address already in use", result.stderr.lower())
            self.assertFalse(marker.exists())

    def test_prototype4_server_remains_independently_runnable(self):
        self.assert_earlier_server_runnable("prototype4")

    def test_prototype3_server_remains_independently_runnable(self):
        self.assert_earlier_server_runnable("prototype3")

    def assert_earlier_server_runnable(self, prototype):
        with tempfile.TemporaryDirectory() as directory:
            marker = Path(directory) / "url"
            browser = Path(directory) / "browser"
            browser.write_text('#!/bin/sh\nprintf "%s" "$1" > "$BROWSER_CAPTURE"\n')
            browser.chmod(0o755)
            env = dict(os.environ, BROWSER=str(browser), BROWSER_CAPTURE=str(marker))
            process = subprocess.Popen(
                [sys.executable, str(ROOT / prototype / "scripts/serve.py"), "--port", "0"],
                cwd=ROOT, env=env, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                start_new_session=True,
            )
            try:
                deadline = time.monotonic() + 10
                while not marker.exists() and process.poll() is None and time.monotonic() < deadline:
                    time.sleep(0.05)
                self.assertTrue(marker.exists(), f"{prototype} server did not open the explorer URL")
                url = marker.read_text()
                self.assertRegex(url, rf"^http://127\.0\.0\.1:\d+/{prototype}/ui/$")
                with urllib.request.urlopen(url, timeout=5) as response:
                    self.assertIn(b"Plate Appearance to OPS", response.read())
            finally:
                if process.poll() is None:
                    os.killpg(process.pid, signal.SIGTERM)
                process.communicate(timeout=5)


if __name__ == "__main__":
    unittest.main()
