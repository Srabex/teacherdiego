// Banco de preguntas para exámenes finales y de diagnóstico (1 ene 2027, Diego: "que la base de datos tenga el doble y
// las mezcle cada vez, para que no se las aprendan de memoria, como hice con los juegos").
// En el texto de la lección, la línea `@ preguntas 36` dice cuántas se muestran por intento. Cada vez que el alumno
// abre el examen se sortean esas N del banco, repartidas parejo entre los temas (## secciones), en orden revuelto y
// con las opciones revueltas. El sorteo se guarda (tabla `sorteos`) para calificar exactamente lo que vio; si recarga
// la página antes de calificar ve el mismo examen, y después de calificar el siguiente intento es otro sorteo.
import { iso } from "./util.js";

const VIGENCIA_MS = 3 * 3600_000;
const esPregunta = (b) => b.t === "opcion" || b.t === "huecos" || b.t === "abierta";

function revolver(a) {
  const x = [...a];
  for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; }
  return x;
}

export const cuantasMostrar = (bloques) => bloques.find((b) => b.t === "sorteo")?.n || 0;

/** Elige `n` preguntas repartidas entre secciones. Regresa { ids, ordenes } (ordenes: id → orden de opciones). */
export function sortear(bloques, n) {
  const grupos = [];
  let actual = null;
  for (const b of bloques) {
    if (b.t === "h2" || b.t === "h1") { actual = null; continue; }
    if (!esPregunta(b)) continue;
    if (!actual) { actual = []; grupos.push(actual); }
    actual.push(b);
  }
  const total = grupos.reduce((s, g) => s + g.length, 0);
  const elegidas = [];
  if (total <= n) elegidas.push(...grupos.flat());
  else {
    // Reparto parejo: cada tema da floor(n/g); lo que sobra (o lo que un tema chico no alcanza) va a temas al azar.
    const cupo = grupos.map(() => Math.floor(n / grupos.length));
    let falta = n - cupo.reduce((s, c) => s + c, 0);
    grupos.forEach((g, i) => { if (cupo[i] > g.length) { falta += cupo[i] - g.length; cupo[i] = g.length; } });
    while (falta > 0) {
      const libres = grupos.map((g, i) => i).filter((i) => cupo[i] < grupos[i].length);
      if (!libres.length) break;
      cupo[libres[Math.floor(Math.random() * libres.length)]]++; falta--;
    }
    grupos.forEach((g, i) => elegidas.push(...revolver(g).slice(0, cupo[i])));
  }
  const orden = revolver(elegidas);
  const ordenes = {};
  for (const b of orden) if (b.t === "opcion") ordenes[b.id] = revolver(b.ops.map((_, i) => i));
  return { ids: orden.map((b) => b.id), ordenes };
}

/** Lo que ve el alumno: la intro del examen (antes del primer tema) y las preguntas sorteadas. */
export function vistaSorteo(bloques, { ids, ordenes }) {
  const intro = [];
  for (const b of bloques) { if (b.t === "h2" || esPregunta(b)) break; if (b.t !== "sorteo") intro.push(b); }
  const porId = new Map(bloques.filter(esPregunta).map((b) => [b.id, b]));
  return [...intro, ...ids.map((id) => porId.get(id)).filter(Boolean).map((b) => (ordenes[b.id] ? { ...b, orden: ordenes[b.id] } : b))];
}

export async function sorteoDe(env, alumnoId, leccion, bloques) {
  const n = cuantasMostrar(bloques);
  if (!n) return null;
  const ya = await env.DB.prepare("SELECT ids, ordenes, creado, texto_de FROM sorteos WHERE alumno_id = ? AND leccion_id = ?").bind(alumnoId, leccion.id).first();
  if (ya && Date.now() - Date.parse(ya.creado) < VIGENCIA_MS && ya.texto_de === (leccion.actualizado || "")) {
    return { ids: JSON.parse(ya.ids), ordenes: JSON.parse(ya.ordenes || "{}") };
  }
  const s = sortear(bloques, n);
  await env.DB.prepare(`INSERT INTO sorteos (alumno_id, leccion_id, ids, ordenes, creado, texto_de) VALUES (?1, ?2, ?3, ?4, ?5, ?6)
    ON CONFLICT(alumno_id, leccion_id) DO UPDATE SET ids = ?3, ordenes = ?4, creado = ?5, texto_de = ?6`)
    .bind(alumnoId, leccion.id, JSON.stringify(s.ids), JSON.stringify(s.ordenes), iso(), leccion.actualizado || "").run();
  return s;
}

/** Al calificar: solo cuentan las preguntas que le tocaron. Regresa los bloques a calificar. */
export async function bloquesACalificar(env, alumnoId, leccionId, bloques) {
  if (!cuantasMostrar(bloques)) return bloques;
  const ya = await env.DB.prepare("SELECT ids FROM sorteos WHERE alumno_id = ? AND leccion_id = ?").bind(alumnoId, leccionId).first();
  await env.DB.prepare("DELETE FROM sorteos WHERE alumno_id = ? AND leccion_id = ?").bind(alumnoId, leccionId).run();
  if (!ya) return bloques;
  const ids = new Set(JSON.parse(ya.ids));
  return bloques.filter((b) => !esPregunta(b) || ids.has(b.id));
}

/**
 * Carga UNA vez (1 ene 2027): convierte los exámenes finales y de diagnóstico de Básico, Intermedio, Avanzado y
 * Vocabulario en banco de preguntas. El banco = todas las preguntas de opción y completar de los exámenes de cada tema
 * (como están HOY en la base, con lo que Diego haya cambiado) + las que ya tenía el examen. Se muestran las mismas
 * que antes (36, 48 o 32) con `@ preguntas N`. Si un examen ya tiene `@ preguntas`, no se toca.
 */
export async function ampliarBancos(env) {
  if (env.SIN_CONTENIDO_BASICO) return;
  const ap = await env.DB.prepare("INSERT OR IGNORE INTO meta (clave, valor) VALUES ('banco_examenes_v1', ?)").bind(iso()).run();
  if (!(ap?.meta?.changes ?? ap?.changes)) return;
  const { results: examenes } = await env.DB.prepare(`SELECT l.id, l.texto, mo.nivel FROM lecciones l JOIN modulos mo ON mo.id = l.modulo_id
    WHERE l.tipo = 'examen' AND mo.nivel IN ('basico','intermedio','avanzado','vocabulario')
      AND (mo.titulo LIKE 'Examen final%' OR mo.titulo LIKE 'Examen de diagnóstico%') AND mo.titulo NOT LIKE '%(anterior)%'`).all();
  for (const ex of examenes) {
    const texto = String(ex.texto || "");
    if (/^@\s*preguntas/im.test(texto)) continue;
    const lineas = texto.replace(/\r/g, "").split("\n");
    const esQ = (l) => /^[?_]\s/.test(l.trim());
    const n = lineas.filter(esQ).length;
    if (!n) continue;
    const { results: temas } = await env.DB.prepare(`SELECT mo.titulo, l.texto FROM lecciones l JOIN modulos mo ON mo.id = l.modulo_id
      WHERE l.tipo = 'examen' AND mo.nivel = ? AND mo.publicado = 1 AND mo.titulo NOT LIKE 'Examen%' AND mo.titulo NOT LIKE '%(anterior)%'
      ORDER BY mo.orden, mo.id`).bind(ex.nivel).all();
    // Secciones del examen actual (para no perder preguntas que Diego haya puesto a mano).
    const actuales = new Map();
    let sec = "";
    for (const l of lineas) { const t = l.trim(); if (t.startsWith("## ")) sec = t.slice(3).trim(); else if (esQ(t)) (actuales.get(sec) || actuales.set(sec, []).get(sec)).push(t); }
    const vistas = new Set();
    const secciones = [];
    for (const t of temas) {
      const propias = String(t.texto || "").replace(/\r/g, "").split("\n").map((l) => l.trim()).filter(esQ);
      const delExamen = [...actuales.entries()].find(([k]) => k && (k === t.titulo || t.titulo.endsWith(k) || k.endsWith(t.titulo.replace(/^Tema \d+ · /, ""))))?.[1] || [];
      const todas = [...delExamen, ...propias].filter((q) => !vistas.has(q) && vistas.add(q));
      if (todas.length) secciones.push([t.titulo, todas]);
    }
    const sueltas = [...actuales.values()].flat().filter((q) => !vistas.has(q) && vistas.add(q));
    if (sueltas.length) secciones.push(["Repaso", sueltas]);
    const banco = secciones.reduce((s, [, q]) => s + q.length, 0);
    if (banco <= n) continue;
    const intro = [];
    for (const l of lineas) { const t = l.trim(); if (t.startsWith("## ") || esQ(t)) break; intro.push(l); }
    while (intro.length && !intro[intro.length - 1].trim()) intro.pop();
    const nuevo = [...intro, "", `@ preguntas ${n}`,
      `! Cada vez que entras te tocan ${n} preguntas distintas de un banco de ${banco}, revueltas.`,
      ...secciones.flatMap(([t, q]) => ["", `## ${t}`, ...q])].join("\n");
    await env.DB.prepare("UPDATE lecciones SET texto = ?, actualizado = ? WHERE id = ?").bind(nuevo, iso(), ex.id).run();
  }
}
