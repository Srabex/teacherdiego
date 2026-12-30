// Libro digital que sube Diego (29 dic 2026, idea de Diego): en panel → Contenido, cada nivel tiene
// "📕 Libro digital" con botón para subir su PDF. Si subió uno, ese es el que ven los alumnos; si no, el que viene
// en el código (worker/manuales/*.js, con nombre al pie). "Regresar al de fábrica" borra lo subido.
// El PDF se guarda en D1 en partes de 900 KB (D1 no acepta filas de más de ~2 MB).
// El subido no lleva el nombre al pie (eso necesita preparar-manual.py); el libro digital sí le pone la marca de agua.
import { json, Publico, iso } from "./util.js";
import { NIVELES_CONTENIDO } from "./db.js";

const PARTE = 900_000;
const MAX = 15_000_000;
const cache = {}; // nivel → { subido, bytes }

/** Niveles con libro subido por Diego: { nivel: { archivo, tamano, subido } }. */
export async function manualesSubidos(env) {
  const { results } = await env.DB.prepare("SELECT nivel, archivo, tamano, subido FROM manuales_subidos").all();
  return Object.fromEntries(results.map((x) => [x.nivel, { archivo: x.archivo, tamano: x.tamano, subido: x.subido }]));
}

/** Bytes del PDF que subió Diego para ese nivel, o null. Se guarda en memoria mientras no cambie. */
export async function pdfSubido(env, nivel) {
  const m = await env.DB.prepare("SELECT subido, partes FROM manuales_subidos WHERE nivel = ?").bind(nivel).first();
  if (!m) return null;
  if (cache[nivel]?.subido === m.subido) return cache[nivel].bytes;
  const { results } = await env.DB.prepare("SELECT datos FROM manual_partes WHERE nivel = ? ORDER BY n").bind(nivel).all();
  if (results.length !== m.partes) return null;
  const trozos = results.map((x) => new Uint8Array(x.datos));
  const bytes = new Uint8Array(trozos.reduce((s, t) => s + t.length, 0));
  let p = 0;
  for (const t of trozos) { bytes.set(t, p); p += t.length; }
  cache[nivel] = { subido: m.subido, bytes };
  return bytes;
}

/** Panel: POST /api/admin/manual/:nivel (multipart, campo "pdf") y DELETE para regresar al de fábrica. */
export async function rutasManualAdmin(request, env, url) {
  const mm = /^\/api\/admin\/manual\/([a-z_]+)$/.exec(url.pathname);
  if (!mm) return null;
  const nivel = mm[1];
  if (!NIVELES_CONTENIDO.includes(nivel)) throw new Publico("Ese nivel no existe.", 404);
  if (request.method === "DELETE") {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM manual_partes WHERE nivel = ?").bind(nivel),
      env.DB.prepare("DELETE FROM manuales_subidos WHERE nivel = ?").bind(nivel),
    ]);
    delete cache[nivel];
    return json({ ok: true });
  }
  if (request.method !== "POST") return null;
  if (Number(request.headers.get("Content-Length") || 0) > MAX + 100_000) throw new Publico("El PDF pesa demasiado (máx. 15 MB).");
  let f;
  try { f = await request.formData(); } catch { throw new Publico("Datos inválidos."); }
  const pdf = f.get("pdf");
  if (!pdf || typeof pdf === "string" || !pdf.size) throw new Publico("Elige el PDF del manual.");
  if (pdf.size > MAX) throw new Publico("El PDF pesa demasiado (máx. 15 MB).");
  const bytes = new Uint8Array(await pdf.arrayBuffer());
  if (String.fromCharCode(...bytes.slice(0, 5)) !== "%PDF-") throw new Publico("Ese archivo no es un PDF. Expórtalo como PDF y vuelve a intentar.");
  const partes = [];
  for (let i = 0; i < bytes.length; i += PARTE) partes.push(bytes.slice(i, i + PARTE));
  const subido = iso();
  const archivo = String(pdf.name || "manual.pdf").slice(0, 120);
  await env.DB.prepare("DELETE FROM manual_partes WHERE nivel = ?").bind(nivel).run();
  // Una parte por llamada: un lote con varias de 900 KB puede pasarse del límite de D1.
  for (const [n, d] of partes.entries()) {
    await env.DB.prepare("INSERT INTO manual_partes (nivel, n, datos) VALUES (?, ?, ?)").bind(nivel, n, d).run();
  }
  await env.DB.prepare(`INSERT INTO manuales_subidos (nivel, archivo, tamano, partes, subido) VALUES (?1, ?2, ?3, ?4, ?5)
    ON CONFLICT(nivel) DO UPDATE SET archivo = ?2, tamano = ?3, partes = ?4, subido = ?5`)
    .bind(nivel, archivo, bytes.length, partes.length, subido).run();
  delete cache[nivel];
  return json({ ok: true, subido, archivo, tamano: bytes.length });
}
