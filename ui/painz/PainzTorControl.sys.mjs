/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The circuit panel's view of tor (milestone 3.9). It talks to the tor that Painz started, over tor's control port on
// 127.0.0.1, authenticated with the cookie file in the Painz profile. It only reads: which relays a site's circuit uses
// and the country of each. It sends nothing to the network that tor would not send anyway.
//
// Each site gets its own circuit because the Tor window gives each site its own SOCKS user name (PainzTor.siteFor), and
// tor isolates circuits by SOCKS user name. So a circuit's SOCKS_USERNAME is the site it serves.

// One reply line set from GETINFO circuit-status, parsed. Pure, so it has unit tests.
// A line looks like: 12 BUILT $FP~nick,$FP~nick,$FP~nick BUILD_FLAGS=NEED_CAPACITY PURPOSE=GENERAL SOCKS_USERNAME="a.org"
export function parseCircuitStatus(text) {
  const out = [];
  for (const raw of String(text || "").split(/\r?\n/)) {
    const line = raw.trim();
    const m = line.match(/^(\d+) ([A-Z]+)(?: (\$[^ ]+))?(.*)$/);
    if (!m) {
      continue;
    }
    const path = (m[3] || "").split(",").filter(Boolean).map(hop => {
      const h = hop.match(/^\$([0-9A-F]{40})(?:[~=]([A-Za-z0-9]{1,19}))?$/);
      return h ? { fp: h[1], nick: h[2] || "" } : null;
    }).filter(Boolean);
    const kv = {};
    for (const p of m[4].matchAll(/([A-Z_]+)=("(?:[^"\\]|\\.)*"|[^ ]+)/g)) {
      kv[p[1]] = p[2].startsWith('"') ? p[2].slice(1, -1).replace(/\\(.)/g, "$1") : p[2];
    }
    out.push({ id: m[1], status: m[2], path, purpose: kv.PURPOSE || "", username: kv.SOCKS_USERNAME || "", password: kv.SOCKS_PASSWORD || "" });
  }
  return out;
}

// The circuit a site uses now: the newest built circuit with that site's user name that carries its traffic. Since tor
// 0.4.8 that is often a Conflux circuit (two linked circuits for one connection, purpose CONFLUX_LINKED), not GENERAL.
const SITE_PURPOSES = new Set(["GENERAL", "CONFLUX_LINKED"]);
// With `pass` (the SOCKS password Painz uses for the site now) the circuit it had before "New circuit" does not count: tor's
// list is not in order of use, so that one could come last.
export function circuitFor(circuits, site, pass = null) {
  const mine = circuits.filter(c => c.status === "BUILT" && SITE_PURPOSES.has(c.purpose) && c.username === site && (pass === null || c.password === pass) && c.path.length);
  return mine.length ? mine[mine.length - 1] : null;
}

// The address of a relay from its "ns/id/<fp>" entry: the r line is "r nick identity digest date time IP orport dirport".
export function relayAddress(nsText) {
  const r = String(nsText || "").split(/\r?\n/).find(l => /^r /.test(l.trim()));
  const f = r ? r.trim().split(/\s+/) : [];
  return f.length >= 7 && /^[0-9.]+$/.test(f[6]) ? f[6] : "";
}

// "ip-to-country/1.2.3.4=de" gives "de". Tor answers "??" when it does not know.
export function countryCode(text) {
  const m = String(text || "").match(/ip-to-country\/[^=\s]+=([a-z?]{2})/i);
  return m && /^[a-z]{2}$/i.test(m[1]) ? m[1].toLowerCase() : "";
}

// The port tor wrote with ControlPortWriteToFile: "PORT=127.0.0.1:41254".
export function controlPortFrom(text) {
  const m = String(text || "").match(/PORT=127\.0\.0\.1:(\d{1,5})/);
  return m ? Number(m[1]) : null;
}

// Splits what tor sent into finished replies. A reply ends with a "NNN " line; "NNN+" starts a data block ending in ".".
// Returns the finished replies and the raw text not used yet (the start of a reply that is still arriving).
export function splitReplies(buffer) {
  const replies = [];
  let cur = [];
  let inData = false;
  let pos = 0;
  let start = 0;
  for (;;) {
    const i = buffer.indexOf("\r\n", pos);
    if (i < 0) {
      break;
    }
    const line = buffer.slice(pos, i);
    pos = i + 2;
    if (inData) {
      if (line === ".") {
        inData = false;
      } else {
        cur.push(line.startsWith("..") ? line.slice(1) : line);
      }
      continue;
    }
    cur.push(line);
    if (/^\d{3}\+/.test(line)) {
      inData = true;
    } else if (/^\d{3} /.test(line)) {
      replies.push({ code: Number(line.slice(0, 3)), lines: cur });
      cur = [];
      start = pos;
    }
  }
  return { replies, rest: buffer.slice(start) };
}

// A short-lived control connection: open, authenticate, ask, close.
class Control {
  constructor(port) {
    const sts = Cc["@mozilla.org/network/socket-transport-service;1"].getService(Ci.nsISocketTransportService);
    this.transport = sts.createTransport([], "127.0.0.1", port, null, null);
    this.out = this.transport.openOutputStream(Ci.nsITransport.OPEN_BLOCKING, 0, 0);
    this.input = this.transport.openInputStream(0, 0, 0).QueryInterface(Ci.nsIAsyncInputStream);
    this.sis = Cc["@mozilla.org/scriptableinputstream;1"].createInstance(Ci.nsIScriptableInputStream);
    this.sis.init(this.input);
    this.buf = "";
    this.waiting = [];
    this.closed = false;
    this.listen();
  }

  listen() {
    this.input.asyncWait({
      onInputStreamReady: () => {
        try {
          const n = this.input.available();
          if (n) {
            this.buf += this.sis.readBytes(n);
          }
        } catch (e) {
          this.fail(e);
          return;
        }
        // Replies are taken whole; a partial one stays in the buffer for the next read.
        const got = splitReplies(this.buf);
        this.buf = got.rest;
        for (const r of got.replies) {
          this.waiting.shift()?.resolve(r);
        }
        if (!this.closed) {
          this.listen();
        }
      },
    }, 0, 0, Services.tm.currentThread);
  }

  fail(e) {
    this.closed = true;
    for (const w of this.waiting.splice(0)) {
      w.reject(e);
    }
  }

  // Every command has a time limit, so a silent or busy tor can never leave the panel waiting.
  send(cmd, timeoutMs = 5000) {
    const { setTimeout, clearTimeout } = ChromeUtils.importESModule("resource://gre/modules/Timer.sys.mjs");
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.fail(new Error("tor did not answer in time"));
        this.close();
      }, timeoutMs);
      this.waiting.push({ resolve: r => { clearTimeout(timer); resolve(r); }, reject: e => { clearTimeout(timer); reject(e); } });
      const line = cmd + "\r\n";
      this.out.write(line, line.length);
    });
  }

  close() {
    this.closed = true;
    try {
      this.transport.close(Cr.NS_OK);
    } catch (e) {}
  }
}

export const PainzTorControl = {
  // Reads the circuit the given site uses now. Returns { ok: true, hops: [{ role, nick, country }] } or { ok: false, error }.
  async circuitFor(site) {
    const { PainzTor, socksAuth } = ChromeUtils.importESModule("resource:///modules/painz/PainzTor.sys.mjs");
    if (!PainzTor.running) {
      return { ok: false, error: "PZ-TOR-05", message: "Tor is not running. Open a Tor window to start it." };
    }
    let ctl;
    try {
      const port = controlPortFrom(await IOUtils.readUTF8(PainzTor.controlPortFile()));
      const cookie = await IOUtils.read(PainzTor.cookieFile());
      if (!port || !cookie.length) {
        throw new Error("no control port");
      }
      ctl = new Control(port);
      const hex = Array.from(cookie, b => b.toString(16).padStart(2, "0")).join("");
      const auth = await ctl.send("AUTHENTICATE " + hex);
      if (auth.code !== 250) {
        throw new Error("authentication refused");
      }
      const status = await ctl.send("GETINFO circuit-status");
      const c = circuitFor(parseCircuitStatus(status.lines.join("\n").replace(/^250[+-]circuit-status=/m, "")), site, socksAuth(site, PainzTor.identity, PainzTor.siteRounds.get(site)).pass);
      if (!c) {
        return { ok: true, hops: [], note: "This site has no circuit yet. It gets one when it next loads." };
      }
      const roles = ["Guard", "Middle", "Exit"];
      const hops = [];
      for (const [i, hop] of c.path.entries()) {
        const ns = await ctl.send("GETINFO ns/id/" + hop.fp);
        const ip = ns.code === 250 ? relayAddress(ns.lines.join("\n")) : "";
        const cc = ip ? countryCode((await ctl.send("GETINFO ip-to-country/" + ip)).lines.join("\n")) : "";
        hops.push({ role: roles[i] || "Relay", nick: hop.nick, country: cc });
      }
      return { ok: true, hops };
    } catch (e) {
      return { ok: false, error: "PZ-TOR-06", message: "Painz could not read the circuit from tor. Nothing was changed." };
    } finally {
      ctl?.close();
    }
  },
};
