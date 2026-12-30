/* SHA-256 of a file of any size, read in pieces, inside the visitor's own browser. Runs as a worker so the page stays
   responsive. Nothing is uploaded: there is no network call in this file. Tested against Node's own SHA-256 in
   scripts/test-site.mjs. */
(function (root) {
  const K = new Uint32Array(64), H0 = new Uint32Array(8);
  // the constants are the first 32 bits of the fractional parts of cube and square roots of the first primes (FIPS 180-4)
  for (let n = 2, i = 0; i < 64; n++) {
    let prime = true;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
    if (!prime) continue;
    if (i < 8) H0[i] = (Math.sqrt(n) % 1) * 4294967296;
    K[i++] = (Math.cbrt(n) % 1) * 4294967296;
  }
  class Sha256 {
    constructor() { this.h = H0.slice(); this.w = new Uint32Array(64); this.buf = new Uint8Array(64); this.n = 0; this.len = 0; }
    block(b, o) {
      const w = this.w, h = this.h;
      for (let i = 0; i < 16; i++, o += 4) w[i] = b[o] << 24 | b[o + 1] << 16 | b[o + 2] << 8 | b[o + 3];
      for (let i = 16; i < 64; i++) {
        const x = w[i - 15], y = w[i - 2];
        w[i] = (w[i - 16] + w[i - 7] + ((x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ x >>> 3) + ((y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ y >>> 10)) | 0;
      }
      let a = h[0] | 0, c1 = h[1] | 0, c = h[2] | 0, d = h[3] | 0, e = h[4] | 0, f = h[5] | 0, g = h[6] | 0, k = h[7] | 0;
      for (let i = 0; i < 64; i++) {
        const t = (k + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + (g ^ e & (f ^ g)) + K[i] + w[i]) | 0;
        const u = (((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + (a & c1 | c & (a | c1))) | 0;
        k = g; g = f; f = e; e = (d + t) | 0; d = c; c = c1; c1 = a; a = (t + u) | 0;
      }
      h[0] += a; h[1] += c1; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += k;
    }
    update(b) {
      let i = 0; this.len += b.length;
      if (this.n) { while (this.n < 64 && i < b.length) this.buf[this.n++] = b[i++]; if (this.n < 64) return this; this.block(this.buf, 0); this.n = 0; }
      for (; i + 64 <= b.length; i += 64) this.block(b, i);
      while (i < b.length) this.buf[this.n++] = b[i++];
      return this;
    }
    hex() {
      const bits = this.len * 8, tail = new Uint8Array(this.n < 56 ? 64 : 128);
      tail.set(this.buf.subarray(0, this.n)); tail[this.n] = 128;
      new DataView(tail.buffer).setUint32(tail.length - 8, Math.floor(bits / 4294967296)); new DataView(tail.buffer).setUint32(tail.length - 4, bits >>> 0);
      for (let i = 0; i < tail.length; i += 64) this.block(tail, i);
      return [...this.h].map(x => x.toString(16).padStart(8, '0')).join('');
    }
  }
  root.Sha256 = Sha256;
  if (typeof WorkerGlobalScope !== 'undefined' && root instanceof WorkerGlobalScope) {
    root.onmessage = async e => {
      try {
        const file = e.data, s = new Sha256(), step = 4 * 1024 * 1024;
        for (let at = 0; at < file.size; at += step) {
          s.update(new Uint8Array(await file.slice(at, at + step).arrayBuffer()));
          root.postMessage({ done: Math.min(file.size, at + step), of: file.size });
        }
        root.postMessage({ hex: s.hex() });
      } catch (err) { root.postMessage({ error: String(err && err.message || err) }); }
    };
  }
})(globalThis);
