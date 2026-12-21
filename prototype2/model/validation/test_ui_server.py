import importlib.util
import json
import queue
import threading
import unittest
from pathlib import Path
from unittest.mock import patch
from urllib.request import urlopen


ROOT = Path(__file__).resolve().parents[2]
SPEC = importlib.util.spec_from_file_location("serve_ui", ROOT / "scripts" / "serve-ui.py")
SERVER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(SERVER)


class UIServerTests(unittest.TestCase):
    def test_start_opens_home_and_both_explorers_are_served(self):
        package = json.loads((ROOT / "package.json").read_text())
        self.assertEqual(package["scripts"]["start"], "python3 scripts/serve-ui.py")
        self.assertEqual(SERVER.URL, "http://localhost:8000/src/ui/index.html")
        opened = queue.Queue()
        instances = queue.Queue()
        server_class = SERVER.ThreadingHTTPServer

        def create_server(*args, **kwargs):
            server = server_class(*args, **kwargs)
            instances.put(server)
            return server

        with patch.object(SERVER, "PORT", 0), patch.object(SERVER, "open_chrome", opened.put), \
                patch.object(SERVER, "ThreadingHTTPServer", create_server):
            thread = threading.Thread(target=SERVER.main, daemon=True)
            thread.start()
            server = instances.get(timeout=5)
            try:
                self.assertEqual(opened.get(timeout=5), SERVER.URL)
                base = f"http://127.0.0.1:{server.server_port}/src/ui/"
                with urlopen(base + "index.html", timeout=5) as response:
                    home = response.read().decode()
                for page in ("graph-explore-silver-bronze.html", "graph-explorer.html"):
                    self.assertIn(f'href="{page}"', home)
                    with urlopen(base + page, timeout=5) as response:
                        self.assertEqual(response.status, 200)
            finally:
                server.shutdown()
                thread.join(timeout=5)
                self.assertFalse(thread.is_alive())


if __name__ == "__main__":
    unittest.main()
