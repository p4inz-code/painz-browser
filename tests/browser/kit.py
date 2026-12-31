"""Shared by tor.py and features.py: starts a finished Painz under the test driver, collects results, writes the report."""
import http.server, json, pathlib, sys, threading, time

from selenium import webdriver
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.firefox.service import Service

app, gd, report_path = pathlib.Path(sys.argv[1]), sys.argv[2], pathlib.Path(sys.argv[3])
results = []


def rec(ok, name, detail=""):
    status = ok if isinstance(ok, str) else "pass" if ok else "fail"
    results.append((status, name, detail))
    print(f"{status.upper():7} {name} {detail}", flush=True)


def finish(title):
    counts = {s: sum(r[0] == s for r in results) for s in ("pass", "fail", "skip")}
    total = f"{counts['pass']} passed, {counts['fail']} failed, {counts['skip']} skipped"
    lines = [f"# {title}", ""] + [f"- {s}: {n}" + (f" ({d})" if d else "") for s, n, d in results] + ["", total, ""]
    report_path.write_text("\n".join(lines), encoding="utf-8")
    print(total)
    sys.exit(1 if counts["fail"] else 0)


class Painz:
    """One run of the browser on a profile that is kept, so a restart can be tested."""

    def __init__(self, profile, prefs=()):
        opts = Options()
        opts.binary_location = next((str(app / n) for n in ("painz", "firefox", "painz.exe", "firefox.exe") if (app / n).exists()), str(app / "firefox"))
        for a in ("--no-remote", "-profile", str(profile)):
            opts.add_argument(a)
        base = {"devtools.jsonview.enabled": False, "extensions.installDistroAddons": True, "network.dns.localDomains": "one.test,two.test",
                "painz.firstrun.done": True, "painz.update.autoCheck": False}
        for k, v in {**base, **dict(prefs)}.items():
            opts.set_preference(k, v)
        self.d = webdriver.Firefox(options=opts, service=Service(gd, service_args=["--allow-system-access"]))
        self.d.set_page_load_timeout(90)
        self.d.set_script_timeout(110)

    def js(self, code, *args):
        self.d.set_context("chrome")
        try:
            return self.d.execute_script("const win = Services.wm.getMostRecentWindow('navigator:browser');" + code, *args)
        finally:
            self.d.set_context("content")

    def wait(self, code, *args):
        """Runs an async function body in the browser and returns its result, or {'err': ...}."""
        self.d.set_context("chrome")
        try:
            return self.d.execute_async_script(
                "const cb = arguments[arguments.length - 1], win = Services.wm.getMostRecentWindow('navigator:browser'), a = [...arguments];"
                "(async () => {" + code + "})().then(r => cb(r === undefined ? null : r), e => cb({err: String(e)}));", *args)
        finally:
            self.d.set_context("content")

    def quit(self):
        self.d.quit()


class Site(http.server.BaseHTTPRequestHandler):
    """The local test site. Every page sets a cookie, and /file.bin is a download."""
    FILE = bytes(range(256)) * 400

    def do_GET(self):
        body, kind = b"<!doctype html><title>painz test</title><form><input name=q id=q></form>", "text/html"
        if self.path == "/file.bin":
            body, kind = self.FILE, "application/octet-stream"
        self.send_response(200)
        self.send_header("Set-Cookie", "painz_test=1; Path=/; Max-Age=9999")
        self.send_header("Content-Type", kind)
        if self.path == "/file.bin":
            self.send_header("Content-Disposition", 'attachment; filename="painz-file.bin"')
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *a): pass


def serve():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Site)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv.server_address[1]
