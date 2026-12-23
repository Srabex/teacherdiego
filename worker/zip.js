// .zip sin compresión (los comprobantes ya vienen en JPG/PDF), hecho a mano para no meter librerías (23 dic 2026).
const TABLA = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export function crc32(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = TABLA[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

/** archivos: [{ nombre, datos: Uint8Array }] → Uint8Array del .zip */
export function armarZip(archivos) {
  const enc = new TextEncoder(), partes = [], centro = [];
  let pos = 0;
  for (const a of archivos) {
    const nom = enc.encode(a.nombre), d = a.datos, crc = crc32(d);
    const loc = new DataView(new ArrayBuffer(30));
    loc.setUint32(0, 0x04034b50, true); loc.setUint16(4, 20, true); loc.setUint16(6, 0x0800, true); // UTF-8
    loc.setUint32(14, crc, true); loc.setUint32(18, d.length, true); loc.setUint32(22, d.length, true); loc.setUint16(26, nom.length, true);
    partes.push(new Uint8Array(loc.buffer), nom, d);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true); cen.setUint16(8, 0x0800, true);
    cen.setUint32(16, crc, true); cen.setUint32(20, d.length, true); cen.setUint32(24, d.length, true); cen.setUint16(28, nom.length, true); cen.setUint32(42, pos, true);
    centro.push(new Uint8Array(cen.buffer), nom);
    pos += 30 + nom.length + d.length;
  }
  const tamCentro = centro.reduce((t, x) => t + x.length, 0);
  const fin = new DataView(new ArrayBuffer(22));
  fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, archivos.length, true); fin.setUint16(10, archivos.length, true);
  fin.setUint32(12, tamCentro, true); fin.setUint32(16, pos, true);
  const todo = [...partes, ...centro, new Uint8Array(fin.buffer)];
  const out = new Uint8Array(todo.reduce((t, x) => t + x.length, 0));
  let o = 0; for (const x of todo) { out.set(x, o); o += x.length; }
  return out;
}
