#!/usr/bin/env python3
"""Serve Prototype3 locally and open the explorer."""
import argparse
import functools
import sys
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8000, help="local port (default: 8000)")
    args = parser.parse_args()
    handler = functools.partial(SimpleHTTPRequestHandler, directory=str(ROOT))
    try:
        server = ThreadingHTTPServer(("127.0.0.1", args.port), handler)
    except OSError as error:
        print(f"Unable to start server: {error}", file=sys.stderr)
        return 1

    url = f"http://127.0.0.1:{server.server_address[1]}/prototype3/ui/"
    print(f"Serving Prototype3 at {url} (Ctrl+C to stop)", flush=True)
    try:
        try:
            opened = webbrowser.open(url)
        except webbrowser.Error as error:
            print(f"Unable to open browser: {error}. Open {url} manually.", file=sys.stderr)
        else:
            if not opened:
                print(f"Unable to open browser. Open {url} manually.", file=sys.stderr)
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
