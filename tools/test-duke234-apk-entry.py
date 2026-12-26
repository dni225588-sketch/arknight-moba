"""Read only the verified APK and serve its game files to a simulated touch viewport on loopback."""
from pathlib import Path
from urllib.parse import urlsplit, unquote
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
import hashlib, time, json, subprocess, threading, zipfile, mimetypes
root = Path(__file__).resolve().parents[1]
def read(f): return json.loads(f.read_text(encoding='utf-8-sig'))
c = read(root/'docs/project-state.json')['candidate']
assert c['version']=='2.1.1' and c['preview'] and c['status']=='frozen'
d = root/'reports/duke234'/c['tag']/'package'
proof = read(d/'android-proof.json')
assert proof['passed']
apk = Path(proof['artifact']['path'])
with apk.open('rb') as f:
    assert hashlib.file_digest(f, 'sha256').hexdigest()==proof['artifact']['sha256']
out = d/'apk-assets'/str(time.time_ns()//1000000)
out.mkdir(parents=True)
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def do_GET(self):
        name = unquote(urlsplit(self.path).path).lstrip('/')
        try:
            data = z.read('assets/game/'+name)
        except KeyError:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-Type', {'.js':'text/javascript','.svg':'image/svg+xml','.html':'text/html; charset=utf-8','.wasm':'application/wasm'}.get(Path(name).suffix,mimetypes.guess_type(name)[0] or 'application/octet-stream'))
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        try: self.wfile.write(data)
        except (ConnectionResetError, BrokenPipeError, ConnectionAbortedError): pass
class Host(ThreadingHTTPServer):
    request_queue_size=64
with zipfile.ZipFile(apk) as z, Host(('127.0.0.1',0), Handler) as server:
    thread=threading.Thread(target=server.serve_forever,daemon=True)
    thread.start()
    try:
        subprocess.run(['node','tools/test-duke234-packaged-entry.cjs',str(server.server_port),str(out),'mobile'],cwd=root,check=True)
    finally:
        server.shutdown()
        thread.join()
