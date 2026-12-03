"""Local web server for the Avatar Lab that tells the browser not to keep old
copies of the lab's files, so updates show up without pressing Ctrl+F5.
Usage (from the repo root): py tools/avatar-lab/serve.py 8181
"""
import http.server
import sys


class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8181
http.server.ThreadingHTTPServer(('', port), NoCache).serve_forever()
