// Actividades y exámenes desde el manual con Claude (29 dic 2026, decisión de Sebas: "que la plataforma lo haga sola").
// Diego sube su PDF (manual-subido.js) y en la misma tarjeta toca "✨ Actualizar actividades con el manual":
//   1) POST /api/admin/ia/temas   → Claude lee el PDF y devuelve la lista de temas (queda en meta ia_lista_<nivel>).
//   2) POST /api/admin/ia/tema    → por cada tema, Claude arma 3 actividades (las de la práctica, con la clave del
//      manual) + examen. Se valida con formato.js y se guarda como BORRADOR (tabla ia_borradores). El panel llama de
//      3 en 3 y enseña el avance; si Diego cierra, "Continuar" arma solo los que faltan.
//   3) Diego revisa y toca "Publicar" → POST /api/admin/ia/publicar: actualiza los temas EN SU LUGAR (mismos ids,
//      así no se pierden clases, intentos ni certificados), oculta lo que sobre y rehace examen final y diagnóstico.
// Necesita el Secret ANTHROPIC_API_KEY (consola de Anthropic). Modelo: var IA_MODELO (de fábrica claude-sonnet-5-5).
import { Buffer } from "node:buffer";
import { json, Publico, leerJson, iso } from "./util.js";
import { NIVELES_CONTENIDO } from "./db.js";
import { pdfSubido } from "./manual-subido.js";
import { manualPdf } from "./manual-pdf.js";
import { parsear } from "../public/s/formato.js";

const SISTEMA = `Eres el asistente de Teacher Diego, maestro de inglés en México. Conviertes su manual (PDF) en lecciones para su plataforma en línea. Escribe en español (instrucciones) e inglés (ejercicios), de tú, claro y sencillo.

FORMATO de cada lección (texto plano, una cosa por línea):
# Título
Texto normal de instrucción (puede llevar **negritas**)
? Pregunta con ___ donde va la respuesta | opción | *opción correcta | opción
_ Oración para completar con la respuesta entre corchetes: I [am] a teacher. Varias válidas: She [is|'s] happy.
> Pregunta abierta (el alumno escribe libre y Diego la revisa)

REGLAS
- Las 3 actividades son las de la página de PRÁCTICA de ese tema en el manual, en el mismo orden y con los mismos ejercicios. Las respuestas salen de la "Clave de respuestas" del manual: nunca las contradigas ni inventes otras.
- Si el ejercicio da opciones (subraya, elige, une con letra, banco de palabras), usa "?" con esas opciones y marca con * la correcta. Para "une con la letra" escribe en cada pregunta las opciones con su texto, no solo la letra.
- Si hay que escribir una palabra o frase con respuesta fija, usa "_" con la respuesta entre corchetes; agrega variantes válidas con | (contracciones y formas largas: won't|will not). Si el manual da el verbo entre paréntesis, ponlo al final del renglón: (study).
- Si la respuesta es libre ("Respuesta libre guiada", escribe sobre ti), usa ">" con la indicación de cada renglón.
- Primera línea de cada actividad: "# Actividad N · <título corto>"; segunda línea: la instrucción breve.
- El examen del tema: "# Examen · Tema N: <nombre>", luego 6 preguntas "?" (3 opciones, una sola correcta con *) y 2 de "_" sobre la teoría del tema. Que sean nuevas (no copies las actividades) y que se puedan contestar con lo que explica el manual.
- Cada "?" lleva exactamente una opción con *. Cada "_" lleva al menos un [ ].
- Responde SOLO con JSON válido, sin texto antes ni después.`;

const ok = (env) => !!env.ANTHROPIC_API_KEY;
const limpioTitulo = (s) => String(s || "").replace(/^\s*tema\s*\d+\s*[·.:\-–]\s*/i, "").trim().slice(0, 90);

async function pdfDelNivel(env, nivel) {
  const sub = await pdfSubido(env, nivel);
  if (sub) return sub;
  const fab = manualPdf(nivel, "Teacher Diego", "hi@teacherdiego.com");
  if (!fab) throw new Publico("Primero sube el manual (PDF) de este nivel.");
  return new Uint8Array(fab);
}

/** Una pregunta a Claude con el PDF adjunto (queda en caché unos minutos: las siguientes salen más baratas). */
async function preguntar(env, pdf, texto, maxTokens) {
  let res;
  try {
    res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: env.IA_MODELO || "claude-sonnet-5-5",
        max_tokens: maxTokens,
        system: SISTEMA,
        messages: [{ role: "user", content: [
          { type: "document", source: { type: "base64", media_type: "application/pdf", data: Buffer.from(pdf).toString("base64") }, cache_control: { type: "ephemeral" } },
          { type: "text", text: texto },
        ] }],
      }),
    });
  } catch { throw new Publico("No se pudo hablar con Claude. Intenta otra vez en un momento.", 502); }
  if (!res.ok) {
    const det = (await res.text().catch(() => "")).slice(0, 300);
    if (res.status === 401) throw new Publico("La llave de Claude no es válida (avísale a Asesor Sebas).", 502);
    if (/credit|balance/i.test(det)) throw new Publico("La cuenta de Claude se quedó sin saldo (avísale a Asesor Sebas).", 502);
    if (res.status === 429 || res.status === 529) throw new Publico("Claude está saturado. Espera un minuto y toca Continuar.", 503);
    throw new Publico(`Claude no pudo (${res.status}). ${det}`, 502);
  }
  const j = await res.json();
  const t = (j.content || []).filter((c) => c.type === "text").map((c) => c.text).join("");
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a < 0 || b < a) throw new Publico("Claude no devolvió el formato esperado. Toca Continuar para reintentar.", 502);
  try { return JSON.parse(t.slice(a, b + 1)); } catch { throw new Publico("Claude devolvió algo incompleto. Toca Continuar para reintentar.", 502); }
}

/** Revisa que cada lección se pueda calificar. Devuelve la lista de problemas (vacía = todo bien). */
export function revisarTema(t) {
  const p = [];
  const lec = Array.isArray(t?.lecciones) ? t.lecciones : [];
  if (!limpioTitulo(t?.titulo)) p.push("sin título");
  if (lec.filter((l) => l.tipo === "actividad").length < 1) p.push("sin actividades");
  if (lec.filter((l) => l.tipo === "examen").length !== 1) p.push("debe tener 1 examen");
  for (const l of lec) {
    const b = parsear(l.texto);
    const nom = l.titulo || l.tipo;
    if (!b.some((x) => ["opcion", "huecos", "abierta"].includes(x.t))) p.push(`${nom}: sin ejercicios`);
    for (const x of b.filter((x) => x.t === "opcion")) if (x.ok < 0 || x.ops.length < 2) p.push(`${nom}: "${x.q.slice(0, 50)}" sin opción correcta`);
    for (const x of b.filter((x) => x.t === "huecos")) if (!x.partes.some((q) => q.r)) p.push(`${nom}: un completar sin [respuesta]`);
  }
  return p;
}

function normalizar(t, n) {
  const lec = (Array.isArray(t?.lecciones) ? t.lecciones : []).map((l) => ({
    tipo: l?.tipo === "examen" ? "examen" : "actividad",
    titulo: String(l?.titulo || "").slice(0, 120) || (l?.tipo === "examen" ? `Examen · Tema ${n}` : "Actividad"),
    texto: String(l?.texto || "").slice(0, 20000),
  }));
  return { titulo: `Tema ${n} · ${limpioTitulo(t?.titulo)}`, descripcion: String(t?.descripcion || "").slice(0, 160), lecciones: lec };
}

/** Examen final y diagnóstico armados con los exámenes del borrador (como los de fábrica). */
export function examenesDesde(temas, nombreNivel) {
  const final = [`# Examen final · ${nombreNivel}`, `Repasa los ${temas.length} temas. Contesta todo y califica; puedes repetirlo las veces que quieras.`];
  const diag = [`# Examen de diagnóstico · ${nombreNivel}`, "Descubre qué tanto dominas este nivel antes de empezar. Tienes 10 minutos; si algo no lo sabes, déjalo en blanco."];
  for (const t of temas) {
    const ex = t.lecciones.find((l) => l.tipo === "examen");
    if (!ex) continue;
    const ls = ex.texto.split("\n").map((l) => l.trim());
    const op = ls.filter((l) => l.startsWith("? ") || l.startsWith("?"));
    const co = ls.filter((l) => l.startsWith("_"));
    final.push("", `## ${t.titulo}`, ...[op[1], op[op.length - 2], co[co.length - 1] ?? op[0]].filter(Boolean));
    diag.push("", `## ${t.titulo}`, ...[op[0], op[2]].filter(Boolean));
  }
  return { final: final.join("\n"), diagnostico: diag.join("\n") };
}

async function lista(env, nivel) {
  const m = await env.DB.prepare("SELECT valor FROM meta WHERE clave = ?").bind(`ia_lista_${nivel}`).first();
  try { return m ? JSON.parse(m.valor) : null; } catch { return null; }
}

/** Temas actuales del nivel que se pueden reemplazar (sin intro, sin exámenes sueltos, sin ocultos). */
async function temasActuales(env, nivel) {
  const { results } = await env.DB.prepare(
    `SELECT id, titulo, orden FROM modulos WHERE nivel = ? AND publicado = 1 AND (gratis IS NULL OR gratis = 0)
     AND titulo NOT LIKE 'Examen%' AND titulo NOT LIKE 'Introducción%' AND titulo NOT LIKE '★%' ORDER BY orden, id`).bind(nivel).all();
  return results;
}

export async function rutasIaAdmin(request, env, url) {
  const p = url.pathname;
  if (!p.startsWith("/api/admin/ia/")) return null;
  const m = request.method;
  const b = m === "GET" || m === "DELETE" ? Object.fromEntries(url.searchParams) : await leerJson(request);
  const nivel = String(b.nivel || "");
  if (!NIVELES_CONTENIDO.includes(nivel)) throw new Publico("Ese nivel no existe.", 404);

  if (p === "/api/admin/ia/estado" && m === "GET") {
    const l = await lista(env, nivel);
    const { results } = await env.DB.prepare("SELECT n, datos FROM ia_borradores WHERE nivel = ? ORDER BY n").bind(nivel).all();
    const act = await temasActuales(env, nivel);
    const temas = results.map((r) => { const t = JSON.parse(r.datos); return { n: r.n, ...t, reemplaza: act[r.n - 1]?.titulo || null }; });
    return json({ conectada: ok(env), lista: l, temas, sobran: act.slice(l?.temas?.length ?? act.length).map((x) => x.titulo) });
  }

  if (p === "/api/admin/ia/borrador" && m === "DELETE") {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM ia_borradores WHERE nivel = ?").bind(nivel),
      env.DB.prepare("DELETE FROM meta WHERE clave = ?").bind(`ia_lista_${nivel}`),
    ]);
    return json({ ok: true });
  }

  if (!ok(env)) throw new Publico("Falta conectar Claude a la plataforma (lo hace Asesor Sebas).", 400, "sin_ia");

  if (p === "/api/admin/ia/temas" && m === "POST") {
    const pdf = await pdfDelNivel(env, nivel);
    const r = await preguntar(env, pdf,
      `Lista los temas numerados del manual (Tema 1, Tema 2, …), en orden. No incluyas introducción, autoevaluación ni clave de respuestas. Responde: {"temas":["nombre del tema 1","nombre del tema 2",…]} (solo el nombre, sin "Tema N").`, 2000);
    const temas = (Array.isArray(r.temas) ? r.temas : []).map(limpioTitulo).filter(Boolean).slice(0, 40);
    if (!temas.length) throw new Publico("Claude no encontró temas en el manual. Revisa que sea el PDF correcto.");
    await env.DB.batch([
      env.DB.prepare("DELETE FROM ia_borradores WHERE nivel = ?").bind(nivel),
      env.DB.prepare("INSERT INTO meta (clave, valor) VALUES (?1, ?2) ON CONFLICT(clave) DO UPDATE SET valor = ?2")
        .bind(`ia_lista_${nivel}`, JSON.stringify({ temas, creado: iso() })),
    ]);
    return json({ ok: true, temas });
  }

  if (p === "/api/admin/ia/tema" && m === "POST") {
    const l = await lista(env, nivel);
    const n = Math.trunc(Number(b.n));
    if (!l || !(n >= 1 && n <= l.temas.length)) throw new Publico("Primero lee el manual.");
    const pdf = await pdfDelNivel(env, nivel);
    const pedir = (extra = "") => preguntar(env, pdf,
      `Arma el Tema ${n} del manual ("${l.temas[n - 1]}"). Responde: {"titulo":"${l.temas[n - 1]}","descripcion":"una línea corta de qué aprende","lecciones":[{"tipo":"actividad","titulo":"Actividad 1 · …","texto":"…"},{"tipo":"actividad",…},{"tipo":"actividad",…},{"tipo":"examen","titulo":"Examen · Tema ${n}","texto":"…"}]}${extra}`, 8000);
    let t = normalizar(await pedir(), n);
    let problemas = revisarTema(t);
    if (problemas.length) { // un segundo intento diciéndole qué falló
      const t2 = normalizar(await pedir(`\nOJO, en el intento anterior hubo estos problemas, corrígelos: ${problemas.join("; ")}`), n);
      const p2 = revisarTema(t2);
      if (p2.length <= problemas.length) { t = t2; problemas = p2; }
    }
    await env.DB.prepare(`INSERT INTO ia_borradores (nivel, n, datos, creado) VALUES (?1, ?2, ?3, ?4)
      ON CONFLICT(nivel, n) DO UPDATE SET datos = ?3, creado = ?4`).bind(nivel, n, JSON.stringify({ ...t, problemas }), iso()).run();
    return json({ ok: true, n, titulo: t.titulo, problemas });
  }

  if (p === "/api/admin/ia/publicar" && m === "POST") {
    const l = await lista(env, nivel);
    const { results } = await env.DB.prepare("SELECT n, datos FROM ia_borradores WHERE nivel = ? ORDER BY n").bind(nivel).all();
    if (!l || results.length !== l.temas.length) throw new Publico("Todavía faltan temas por armar. Toca Continuar.");
    const temas = results.map((r) => JSON.parse(r.datos));
    if (temas.some((t) => t.problemas?.length) && !b.aunAsi) throw new Publico("Hay temas con problemas. Revísalos o publica de todos modos.", 400, "con_problemas");
    const ahora = iso();
    const act = await temasActuales(env, nivel);
    const ord = (await env.DB.prepare("SELECT MAX(orden) AS o FROM modulos WHERE nivel = ? AND orden < 100").bind(nivel).first())?.o ?? 0;
    let siguiente = Math.max(ord, act.length) + 1;
    for (const [i, t] of temas.entries()) {
      let id = act[i]?.id;
      if (id) {
        await env.DB.prepare("UPDATE modulos SET titulo = ?, descripcion = ?, publicado = 1 WHERE id = ?").bind(t.titulo, t.descripcion, id).run();
      } else {
        const r = await env.DB.prepare("INSERT INTO modulos (titulo, descripcion, nivel, plan_min, orden, gratis) VALUES (?, ?, ?, 'normal', ?, 0)")
          .bind(t.titulo, t.descripcion, nivel, Math.min(siguiente++, 99)).run();
        id = r?.meta?.last_row_id ?? r?.lastInsertRowid;
      }
      // Se reusan las lecciones que ya existen (por tipo y orden) para no perder intentos; lo que sobra se oculta.
      const { results: viejas } = await env.DB.prepare("SELECT id, tipo FROM lecciones WHERE modulo_id = ? AND tipo IN ('actividad','examen') ORDER BY orden, id").bind(id).all();
      const ops = [];
      for (const tipo of ["actividad", "examen"]) {
        const nuevas = t.lecciones.filter((x) => x.tipo === tipo);
        const deEse = viejas.filter((v) => v.tipo === tipo);
        nuevas.forEach((x, j) => {
          const orden = tipo === "examen" ? 9 : j + 1;
          ops.push(deEse[j]
            ? env.DB.prepare("UPDATE lecciones SET titulo = ?, texto = ?, orden = ?, publicado = 1, actualizado = ? WHERE id = ?").bind(x.titulo, x.texto, orden, ahora, deEse[j].id)
            : env.DB.prepare("INSERT INTO lecciones (modulo_id, titulo, texto, tipo, plan_min, orden, actualizado) VALUES (?, ?, ?, ?, 'normal', ?, ?)").bind(id, x.titulo, x.texto, tipo, orden, ahora));
        });
        for (const v of deEse.slice(nuevas.length)) ops.push(env.DB.prepare("UPDATE lecciones SET publicado = 0 WHERE id = ?").bind(v.id));
      }
      if (ops.length) await env.DB.batch(ops);
    }
    for (const x of act.slice(temas.length)) await env.DB.prepare("UPDATE modulos SET publicado = 0 WHERE id = ?").bind(x.id).run();
    // Examen final y diagnóstico (si el nivel los tiene) se rehacen con los exámenes nuevos.
    const nombre = { basico: "Básico", intermedio: "Intermedio", avanzado: "Avanzado", vocabulario: "Vocabulario" }[nivel];
    const ex = examenesDesde(temas, nombre);
    for (const [patron, texto] of [["Examen final%", ex.final], ["Examen de diagnóstico%", ex.diagnostico]]) {
      const mo = await env.DB.prepare("SELECT id FROM modulos WHERE nivel = ? AND titulo LIKE ? ORDER BY id LIMIT 1").bind(nivel, patron).first();
      if (!mo) continue;
      await env.DB.prepare("UPDATE lecciones SET texto = ?, actualizado = ? WHERE modulo_id = ? AND tipo = 'examen'").bind(texto, ahora, mo.id).run();
    }
    await env.DB.batch([
      env.DB.prepare("DELETE FROM ia_borradores WHERE nivel = ?").bind(nivel),
      env.DB.prepare("DELETE FROM meta WHERE clave = ?").bind(`ia_lista_${nivel}`),
    ]);
    return json({ ok: true, temas: temas.length, ocultos: Math.max(0, act.length - temas.length) });
  }
  return null;
}
