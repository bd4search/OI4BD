// SHA-256 for private HTTP mobile origins where WebCrypto is unavailable.
// Operates on one bounded upload chunk, not the entire file. Tested against node:crypto.
const primes: number[] = [];
for (let n = 2; primes.length < 64; n++) if (!primes.some(p => n % p === 0)) primes.push(n);
const fraction = (n: number) => (n % 1 * 0x100000000) >>> 0;
const K = primes.map(n => fraction(Math.cbrt(n)));
const initial = primes.slice(0, 8).map(n => fraction(Math.sqrt(n)));
const rotate = (x: number, n: number) => (x >>> n) | (x << (32 - n));
export function sha256(bytes: Uint8Array) {
  const data = new Uint8Array(Math.ceil((bytes.length + 9) / 64) * 64); data.set(bytes); data[bytes.length] = 128;
  const view = new DataView(data.buffer); view.setUint32(data.length - 8, Math.floor(bytes.length / 0x20000000)); view.setUint32(data.length - 4, bytes.length * 8);
  const H = [...initial], w = new Uint32Array(64);
  for (let offset = 0; offset < data.length; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4);
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15], b = w[i - 2];
      w[i] = (w[i - 16] + (rotate(a, 7) ^ rotate(a, 18) ^ (a >>> 3)) + w[i - 7] + (rotate(b, 17) ^ rotate(b, 19) ^ (b >>> 10))) >>> 0;
    }
    let [a,b,c,d,e,f,g,h] = H;
    for (let i = 0; i < 64; i++) {
      const t = (h + (rotate(e,6) ^ rotate(e,11) ^ rotate(e,25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0;
      const u = ((rotate(a,2) ^ rotate(a,13) ^ rotate(a,22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      h=g; g=f; f=e; e=(d+t)>>>0; d=c; c=b; b=a; a=(t+u)>>>0;
    }
    [a,b,c,d,e,f,g,h].forEach((v,i) => { H[i] = (H[i] + v) >>> 0; });
  }
  return H.map(n => n.toString(16).padStart(8, '0')).join('');
}
