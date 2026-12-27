// Certificado de nivel (27 dic 2026, idea de Diego): al pasar el examen final con 80% o más, el alumno descarga su
// certificado en PDF (se dibuja en el navegador: public/s/certificado.js). El folio se puede verificar en
// teacherdiego.com/certificado/<folio>, así nadie puede inventarse uno.
import { json, Publico } from "./util.js";
import { NIVELES, NOMBRE_NIVEL } from "./db.js";

export const MINIMO = 80;
const LETRA = { basico: "B", intermedio: "I", avanzado: "A" };
const DE_LETRA = Object.fromEntries(Object.entries(LETRA).map(([k, v]) => [v, k]));
const pct = (i) => Math.round((100 * i.aciertos) / i.total);

/**
 * Estado del certificado del nivel. 27 dic 2026 (Diego, "candadito"): no basta el examen final; también hay que tener
 * 80%+ en el examen de CADA tema. Devuelve { ok, datos } o { ok: false, final, faltan: [temas] }.
 */
export async function estadoCertificado(env, alumno, nivel) {
  if (!NIVELES.includes(nivel)) return { ok: false, final: false, faltan: [] };
  const { results: temas } = await env.DB.prepare(
    `SELECT id, titulo FROM modulos WHERE nivel = ? AND publicado = 1 AND (gratis IS NULL OR gratis = 0)
     AND titulo NOT LIKE 'Examen%' AND titulo NOT LIKE 'Introducción%' AND titulo NOT LIKE '★%' ORDER BY orden, id`,
  ).bind(nivel).all();
  const { results: ints } = await env.DB.prepare(
    `SELECT i.id, i.aciertos, i.total, i.fecha, l.id AS leccion, mo.id AS modulo, mo.titulo AS tema FROM intentos i
     JOIN lecciones l ON l.id = i.leccion_id JOIN modulos mo ON mo.id = l.modulo_id
     WHERE i.alumno_id = ? AND mo.nivel = ? AND l.tipo = 'examen' AND i.total > 0 ORDER BY i.id`,
  ).bind(alumno.id, nivel).all();
  const { results: exTemas } = await env.DB.prepare(
    `SELECT l.id, l.modulo_id FROM lecciones l JOIN modulos mo ON mo.id = l.modulo_id
     WHERE mo.nivel = ? AND l.tipo = 'examen' AND l.publicado = 1`,
  ).bind(nivel).all();
  const pasado = (leccion) => ints.find((i) => i.leccion === leccion && pct(i) >= MINIMO);
  const limpio = (t) => String(t).replace(/^\s*tema\s*\d+\s*[·:.\-–]\s*/i, "").trim();
  // Examen final: cualquier examen del módulo "Examen final…"
  const finales = ints.filter((i) => /^Examen final/i.test(i.tema));
  const pasadosFinal = finales.filter((i) => pct(i) >= MINIMO);
  // Exámenes de cada tema (los temas sin examen no cuentan)
  const faltan = [], fechas = [];
  for (const t of temas) {
    const exs = exTemas.filter((e) => e.modulo_id === t.id);
    if (!exs.length) continue;
    for (const e of exs) { const p = pasado(e.id); if (p) fechas.push(p.fecha); else { faltan.push(String(t.titulo)); break; } }
  }
  if (!pasadosFinal.length || faltan.length) return { ok: false, final: pasadosFinal.length > 0, faltan };
  const primero = pasadosFinal[0], mejor = pasadosFinal.reduce((a, b) => (pct(b) > pct(a) ? b : a));
  fechas.push(primero.fecha);
  return { ok: true, datos: {
    nombre: alumno.nombre, nivel, nombre_nivel: NOMBRE_NIVEL[nivel], porcentaje: pct(mejor),
    fecha: fechas.map((f) => String(f).slice(0, 10)).sort().at(-1), folio: `TD-${LETRA[nivel]}${alumno.id}-${primero.id}`,
    temas: temas.map((t) => limpio(t.titulo)),
  } };
}

/** Si el alumno ya ganó el certificado del nivel, sus datos; si no, null. */
export async function datosCertificado(env, alumno, nivel) {
  const e = await estadoCertificado(env, alumno, nivel);
  return e.ok ? e.datos : null;
}

/** Alumno: GET /api/certificado/<nivel> */
export async function rutasCertificadoAlumno(request, env, r, pathname, m) {
  const mm = /^\/api\/certificado\/([a-z]+)$/.exec(pathname);
  if (!mm || m !== "GET") return null;
  const e = await estadoCertificado(env, r.a, mm[1]);
  // Sin certificado todavía: 200 con lo que le falta (el alumno ve su avance hacia el certificado).
  return json(e.ok ? { ok: true, ...e.datos } : { ok: false, final: e.final, faltan: e.faltan, minimo: MINIMO });
}

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Público: teacherdiego.com/certificado/<folio> → dice si el certificado es válido. */
export async function paginaVerificar(env, folio) {
  const mm = /^TD-([BIA])(\d+)-(\d+)$/i.exec(folio || "");
  let d = null;
  if (mm) {
    const a = await env.DB.prepare("SELECT id, nombre FROM alumnos WHERE id = ?").bind(mm[2]).first();
    if (a) { d = await datosCertificado(env, a, DE_LETRA[mm[1].toUpperCase()]); if (d && d.folio.toUpperCase() !== folio.toUpperCase()) d = null; }
  }
  const fecha = d ? new Date(`${d.fecha}T12:00:00`).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" }) : "";
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Verificar certificado · Teacher Diego</title><meta name="robots" content="noindex"><link rel="stylesheet" href="/s/estilos.css">
<style>body{background:#F6F2EA;font-family:Poppins,system-ui,sans-serif;color:#13233F;display:grid;place-items:center;min-height:100vh;margin:0;padding:20px}
.c{background:#fff;border-radius:22px;padding:32px;max-width:520px;text-align:center;box-shadow:0 10px 30px rgba(19,35,63,.08)}
h1{font-family:Lora,Georgia,serif;margin:.3em 0}.ok{color:#17804A}.no{color:#C8102E}.s{color:#5B6478}</style></head><body><div class="c">
<p class="s">TEACHER DIEGO · Verificación de certificado</p>
${d ? `<h1 class="ok">✓ Certificado válido</h1><p><b>${esc(d.nombre)}</b> concluyó satisfactoriamente el <b>Nivel ${esc(d.nombre_nivel)}</b> del método Teacher Diego.</p>
<p class="s">Folio ${esc(d.folio)} · ${esc(fecha)}</p>` : `<h1 class="no">No encontramos ese certificado</h1><p class="s">Revisa que el folio esté bien escrito (ej. TD-B12-345).</p>`}
<p><a href="/">teacherdiego.com</a></p></div></body></html>`;
  return new Response(html, { status: d ? 200 : 404, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
