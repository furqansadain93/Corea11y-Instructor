"""Local web server for the Avatar Lab.
- Tells the browser not to keep old copies of the lab's files, so updates show
  up without pressing Ctrl+F5.
- Lets the lab's import page save sign bundles into library/signs/ (only that
  folder, only .json / .json.gz files, only from this computer).
Usage (from the repo root): py tools/avatar-lab/serve.py 8181
"""
import http.server
import os
import re
import urllib.parse
import sys

ALLOWED = re.compile(r'^/library/signs/[A-Za-z0-9_.@-]+\.(json|json\.gz)$')


class LabHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def do_PUT(self):
        target = urllib.parse.unquote(self.path)
        if self.client_address[0] not in ('127.0.0.1', '::1') or not ALLOWED.match(target) or '..' in target:
            self.send_error(403, 'Saving is only allowed into library/signs/')
            return
        length = int(self.headers.get('Content-Length', 0))
        data = self.rfile.read(length)
        path = os.path.join(os.getcwd(), target.lstrip('/').replace('/', os.sep))
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, 'wb') as f:
            f.write(data)
        self.send_response(201)
        self.end_headers()
        self.wfile.write(b'saved')


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8181
http.server.ThreadingHTTPServer(('', port), LabHandler).serve_forever()
