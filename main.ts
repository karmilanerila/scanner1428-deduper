import { readFileSync, writeFileSync, readdirSync } from "node:fs";

let inPath = process.argv[2];
let outPath = process.argv[3];
if (!inPath) {
  const name = readdirSync("/input")[0];
  inPath = "/input/" + name;
  outPath = "/output/" + name.replace(/\.in$/, ".out");
}
let buf = readFileSync(inPath);
if (buf.length > 0 && buf[buf.length - 1] !== 10) buf = Buffer.concat([buf, Buffer.from([10])]);

let cap = 1024;
while (cap < buf.length / 4 && cap < 2097152) cap *= 2;
let th = new Int32Array(cap);
let ts = new Int32Array(cap);
let tl = new Int32Array(cap);
let mask = cap - 1;
let used = 0;

let kcap = 1048576;
let ks = new Int32Array(kcap);
let ke = new Int32Array(kcap);
let n = 0;
let outSize = 0;
let end = buf.length;

while (end > 0) {
  let i = end - 2;
  let h = 2166136261;
  let L = 0;
  while (i >= 0 && buf[i] !== 10) {
    h = Math.imul(h ^ buf[i], 16777619);
    L++;
    i--;
  }
  const start = i + 1;
  h ^= L;
  if (used * 10 > cap * 7) {
    const oh = th, os = ts, ol = tl, ocap = cap;
    cap *= 2;
    th = new Int32Array(cap); ts = new Int32Array(cap); tl = new Int32Array(cap);
    mask = cap - 1;
    for (let j = 0; j < ocap; j++) {
      if (ol[j] !== 0) {
        let idx = (oh[j] >>> 0) & mask;
        while (tl[idx] !== 0) idx = (idx + 1) & mask;
        th[idx] = oh[j]; ts[idx] = os[j]; tl[idx] = ol[j];
      }
    }
  }
  let idx = (h >>> 0) & mask;
  let fresh = false;
  for (;;) {
    if (tl[idx] === 0) {
      th[idx] = h; ts[idx] = start; tl[idx] = L + 1; used++; fresh = true; break;
    }
    if (th[idx] === h && tl[idx] === L + 1) {
      let eq = true;
      const os = ts[idx];
      for (let j = 0; j < L; j++) {
        if (buf[os + j] !== buf[start + j]) { eq = false; break; }
      }
      if (eq) break;
    }
    idx = (idx + 1) & mask;
  }
  if (fresh) {
    if (n === kcap) {
      kcap *= 2;
      const a = new Int32Array(kcap); a.set(ks); ks = a;
      const b = new Int32Array(kcap); b.set(ke); ke = b;
    }
    ks[n] = start; ke[n] = end; n++; outSize += end - start;
  }
  end = start;
}

const out = Buffer.allocUnsafe(outSize);
let pos = 0;
let i = n - 1;
while (i >= 0) {
  let s = ks[i];
  const e = ke[i];
  while (i > 0 && ke[i - 1] === s) { i--; s = ks[i]; }
  buf.copy(out, pos, s, e);
  pos += e - s;
  i--;
}
writeFileSync(outPath, out);
