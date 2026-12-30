// Libro digital que sube Diego (29 dic 2026, idea de Diego): en panel → Contenido, cada nivel tiene
// "📕 Libro digital" con botón para subir su PDF. Si subió uno, ese es el que ven los alumnos; si no, el que viene
// en el código (worker/manuales/*.js, con nombre al pie). "Regresar al de fábrica" borra lo subido.
// El PDF se guarda en D1 en partes de 900 KB (D1 no acepta filas de más de ~2 MB).
// El subido no lleva el nombre al pie (eso necesita preparar-manual.py); el libro digital sí le pone la marca de agua.
import { json, Publico, iso } from "./util.js";
import { Buffer } from "node:buffer";
import { NIVELES_CONTENIDO, NOMBRE_NIVEL } from "./db.js";
import { enviarCorreo } from "./correo.js";
import { manualPdf } from "./manual-pdf.js";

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
  const antes = await pdfSubido(env, nivel).catch(() => null) || manualPdf(nivel, "-", "-");
  const antesInfo = await env.DB.prepare("SELECT archivo, subido FROM manuales_subidos WHERE nivel = ?").bind(nivel).first();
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
  const aviso = await avisarSebas(env, { nivel, archivo, bytes, antes, antesInfo }).catch(() => null);
  return json({ ok: true, subido, archivo, tamano: bytes.length, aviso: !!aviso?.ok });
}

/** Hojas de un PDF (aprox.: cuenta los objetos /Type /Page; si el PDF los comprime, regresa null). */
export function hojasPdf(bytes) {
  if (!bytes) return null;
  const n = (Buffer.from(bytes).toString("latin1").match(/\/Type\s*\/Page(?![s\w])/g) || []).length;
  return n || null;
}

/** 29 dic 2026 (Sebas): cada que Diego sube un manual, correo a Asesor Sebas con el PDF adjunto (var AVISO_MANUALES). */
async function avisarSebas(env, { nivel, archivo, bytes, antes, antesInfo }) {
  const para = env.AVISO_MANUALES || "hola@asesorsebas.com";
  const hn = hojasPdf(bytes), ha = hojasPdf(antes);
  const nombre = NOMBRE_NIVEL[nivel] || nivel;
  const mb = (n) => `${(n / 1e6).toFixed(1)} MB`;
  const hora = new Date().toLocaleString("es-MX", { timeZone: "America/Mexico_City", dateStyle: "medium", timeStyle: "short" });
  const filas = [
    ["Nivel", nombre],
    ["Archivo", archivo],
    ["Subido", `${hora} (hora del centro)`],
    ["Hojas", hn ? `${hn}${ha ? ` (antes ${ha}${hn === ha ? ", igual" : hn > ha ? `, +${hn - ha}` : `, ${hn - ha}`})` : ""}` : "—"],
    ["Peso", `${mb(bytes.length)}${antes ? ` (antes ${mb(antes.length)})` : ""}`],
    ["Versión anterior", antesInfo ? `${antesInfo.archivo} (subida por Diego)` : "la que cargó Asesor Sebas"],
  ];
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;color:#13233F">
    <h2 style="margin:0 0 8px">📕 Diego subió un manual nuevo · ${esc(nombre)}</h2>
    <p style="margin:0 0 14px">Los alumnos ya lo ven en su libro digital. Las actividades y exámenes <b>no cambiaron</b>: si el manual trae ejercicios nuevos, pásale este PDF a Claude en el chat de Teacher Diego para revisar si hay que actualizarlos.</p>
    <table style="border-collapse:collapse;width:100%">${filas.map(([k, v]) => `<tr><td style="padding:6px 8px;border-bottom:1px solid #eee;color:#666">${k}</td><td style="padding:6px 8px;border-bottom:1px solid #eee"><b>${esc(v)}</b></td></tr>`).join("")}</table>
    <p style="margin:14px 0 0;color:#666;font-size:13px">Va adjunto. Aviso automático de teacherdiego.com.</p></div>`;
  return enviarCorreo(env, {
    para, asunto: `📕 Diego subió un manual nuevo · ${nombre}`, html,
    adjuntos: [{ filename: archivo.replace(/[^\w .()-]/g, "_") || "manual.pdf", content: Buffer.from(bytes).toString("base64") }],
  });
}
