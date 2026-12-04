"""Tiny dev server for the prototype: serves design/prototype with caching turned off,
so edits show up on a normal refresh. Usage: python design/serve.py [port]"""
import http.server, os, sys, functools
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()
port = int(sys.argv[1]) if len(sys.argv) > 1 else 5173
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "prototype")
http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(H, directory=root)).serve_forever()
