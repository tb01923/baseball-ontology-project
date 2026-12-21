"""Serve the repository and open the graph explorer in Chrome."""

import os
import subprocess
import sys
import webbrowser
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler


PORT = 8000
URL = f"http://localhost:{PORT}/src/ui/graph-explorer.html"


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        print(format % args)


def open_chrome(url):
    if sys.platform == "darwin":
        subprocess.Popen(["open", "-a", "Google Chrome", url])
    else:
        webbrowser.open(url)


def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    os.chdir(root)

    server = ThreadingHTTPServer(("127.0.0.1", PORT), QuietHandler)
    print(f"Serving {root}")
    print(URL)

    open_chrome(URL)

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
