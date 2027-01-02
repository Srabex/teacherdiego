// Minijuegos por tema (30 dic 2026, "Instrucciones para el ingeniero" de Sebas; primero: "Atrapa a los desobedientes",
// Básico Tema 3). Cada juego es UN archivo .html (sin librerías ni llamadas a otros sitios) que Diego sube en
// panel → Contenido → "+ Juego". Se guarda en D1 en partes de 900 KB (como el libro digital) y se sirve en
// /juegos/<id> solo a quien tiene ese nivel. El alumno lo abre en un iframe con sandbox="allow-scripts" (sin
// allow-same-origin: el juego no toca la sesión). Al terminar, el juego manda postMessage
// {origen:"teacherdiego-juego", evento:"fin", estrellas, puntos, aciertos, total, completado} y la página lo guarda con
// POST /api/juegos/<id>/resultado. El alumno sale de la sesión y el juego de la ruta, nunca del mensaje.
// Sirve para motivar, no para calificar: no cuenta para exámenes ni certificados.
import { json, Publico, iso, esc } from "./util.js";
import { alumnoDeCodigo, COOKIE_REF } from "./referidos.js";
import { NIVELES_CONTENIDO } from "./db.js";

const PARTE = 900_000;
const MAX = 5_000_000;
const cache = {}; // id → { subido, bytes }

const entero = (v, max = 1_000_000) => { const n = Math.trunc(Number(v)); return Number.isFinite(n) && n >= 0 ? Math.min(n, max) : 0; };

/** Juegos por tema para el panel. */
export async function juegosAdmin(env) {
  return (await env.DB.prepare("SELECT id, modulo_id, titulo, orden, publicado, en_retos, gratis, archivo, tamano, subido FROM juegos ORDER BY orden, id").all()).results;
}

/** Juegos publicados con el avance del alumno, para el catálogo. */
export async function juegosAlumno(env, alumnoId) {
  const { results } = await env.DB.prepare(
    `SELECT j.id, j.modulo_id, j.titulo, r.mejor_puntos, r.mejores_estrellas, r.veces
     FROM juegos j LEFT JOIN juego_resultados r ON r.juego_id = j.id AND r.alumno_id = ?
     WHERE j.publicado = 1 ORDER BY j.orden, j.id`).bind(alumnoId).all();
  return results.map((x) => ({ id: x.id, modulo_id: x.modulo_id, titulo: x.titulo, veces: x.veces || 0, estrellas: x.mejores_estrellas ?? null, puntos: x.mejor_puntos ?? null }));
}

async function juegoConNivel(env, id) {
  return env.DB.prepare("SELECT j.*, mo.nivel, mo.titulo AS tema FROM juegos j JOIN modulos mo ON mo.id = j.modulo_id WHERE j.id = ?").bind(id).first();
}

function exigirJuego(r, j) {
  if (!j || (!j.publicado && !r.admin)) throw new Publico("Ese juego no existe.", 404);
  if (!r.admin && !j.gratis && !r.niveles[j.nivel]?.comprado) throw new Publico("Este juego es parte de un nivel que no tienes.", 403, "sin_nivel");
}

async function bytesJuego(env, j) {
  if (cache[j.id]?.subido === j.subido) return cache[j.id].bytes;
  const { results } = await env.DB.prepare("SELECT datos FROM juego_partes WHERE juego_id = ? ORDER BY n").bind(j.id).all();
  if (results.length !== j.partes) return null;
  const trozos = results.map((x) => new Uint8Array(x.datos));
  const bytes = new Uint8Array(trozos.reduce((s, t) => s + t.length, 0));
  let p = 0;
  for (const t of trozos) { bytes.set(t, p); p += t.length; }
  cache[j.id] = { subido: j.subido, bytes };
  return bytes;
}

/** GET /juegos/<id>: el archivo del juego, solo dentro de nuestro sitio (para el iframe). */
export async function servirJuego(env, r, id) {
  const html = (msg, status) => new Response(`<!doctype html><meta charset="utf-8"><body style="font-family:sans-serif;display:grid;place-items:center;min-height:90vh;text-align:center;color:#13233F"><p>${msg}</p></body>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Frame-Options": "SAMEORIGIN", "Content-Security-Policy": "frame-ancestors 'self'" } });
  const j = await juegoConNivel(env, id);
  // Juego abierto a retos (publicado + casilla "en retos"): lo juega cualquiera, sin cuenta, desde /reto/<id>/<código>.
  const abierto = j && j.publicado && (j.en_retos !== 0 || j.gratis);
  if (!abierto) {
    if (!r) return html("Entra a tu cuenta para jugar.", 401);
    try { exigirJuego(r, j); } catch (e) { return html(e.message, e.status || 403); }
  }
  const bytes = await bytesJuego(env, j);
  if (!bytes) return html("El juego no se pudo cargar. Intenta de nuevo.", 500);
  return new Response(bytes, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      // Solo esta ruta se deja poner en un iframe, y solo dentro de teacherdiego.com (el resto del sitio sigue en DENY).
      "X-Frame-Options": "SAMEORIGIN",
      "Content-Security-Policy": "frame-ancestors 'self'",
      "Referrer-Policy": "no-referrer",
    },
  });
}

/** Rutas del alumno: datos del juego y guardar su resultado. */
export async function rutasJuegosAlumno(request, env, url, r) {
  let mm;
  if ((mm = /^\/api\/juego\/(\d+)$/.exec(url.pathname)) && request.method === "GET") {
    const j = await juegoConNivel(env, mm[1]);
    exigirJuego(r, j);
    const res = await env.DB.prepare("SELECT * FROM juego_resultados WHERE alumno_id = ? AND juego_id = ?").bind(r.a.id, j.id).first();
    return json({ id: j.id, titulo: j.titulo, nivel: j.nivel, tema: j.tema, modulo_id: j.modulo_id,
      resultado: res ? { estrellas: res.mejores_estrellas, puntos: res.mejor_puntos, veces: res.veces, ultima: res.ultima } : null });
  }
  if ((mm = /^\/api\/juegos\/(\d+)\/resultado$/.exec(url.pathname)) && request.method === "POST") {
    const j = await juegoConNivel(env, mm[1]);
    exigirJuego(r, j);
    let b;
    try { b = await request.json(); } catch { throw new Publico("Datos inválidos."); }
    const estrellas = Math.min(3, entero(b?.estrellas, 3));
    const puntos = entero(b?.puntos);
    const total = entero(b?.total, 10_000);
    const aciertos = Math.min(total || 10_000, entero(b?.aciertos, 10_000));
    const completado = b?.completado === true ? 1 : 0;
    const ahora = iso();
    await env.DB.prepare(`INSERT INTO juego_resultados (alumno_id, juego_id, mejor_puntos, mejores_estrellas, veces, completado, ultima, ultimo_aciertos, ultimo_total)
      VALUES (?1, ?2, ?3, ?4, 1, ?5, ?6, ?7, ?8)
      ON CONFLICT(alumno_id, juego_id) DO UPDATE SET mejor_puntos = MAX(mejor_puntos, ?3), mejores_estrellas = MAX(mejores_estrellas, ?4),
        veces = veces + 1, completado = MAX(completado, ?5), ultima = ?6, ultimo_aciertos = ?7, ultimo_total = ?8`)
      .bind(r.a.id, j.id, puntos, estrellas, completado, ahora, aciertos, total).run();
    const res = await env.DB.prepare("SELECT mejor_puntos, mejores_estrellas, veces FROM juego_resultados WHERE alumno_id = ? AND juego_id = ?").bind(r.a.id, j.id).first();
    return json({ ok: true, estrellas: res.mejores_estrellas, puntos: res.mejor_puntos, veces: res.veces, record: puntos >= res.mejor_puntos && puntos > 0 });
  }
  return null;
}

/** Panel: POST /api/admin/juegos (nuevo) y POST /api/admin/juegos/<id> (editar o reemplazar el archivo), DELETE para borrar. */
export async function rutasJuegosAdmin(request, env, url) {
  const p = url.pathname;
  let mm = /^\/api\/admin\/juegos(?:\/(\d+))?$/.exec(p);
  if (!mm) return null;
  const id = mm[1] ? Number(mm[1]) : null;
  if (id && request.method === "DELETE") {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM juego_partes WHERE juego_id = ?").bind(id),
      env.DB.prepare("DELETE FROM juego_resultados WHERE juego_id = ?").bind(id),
      env.DB.prepare("DELETE FROM juegos WHERE id = ?").bind(id),
    ]);
    delete cache[id];
    return json({ ok: true });
  }
  if (request.method !== "POST") return null;
  if (Number(request.headers.get("Content-Length") || 0) > MAX + 100_000) throw new Publico("El juego pesa demasiado (máx. 5 MB).");
  let f;
  try { f = await request.formData(); } catch { throw new Publico("Datos inválidos."); }
  const titulo = String(f.get("titulo") || "").trim().slice(0, 120);
  if (!titulo) throw new Publico("Escribe el título del juego.");
  const moduloId = Number(f.get("modulo_id"));
  const mo = await env.DB.prepare("SELECT id, nivel FROM modulos WHERE id = ?").bind(moduloId).first();
  if (!mo || !NIVELES_CONTENIDO.includes(mo.nivel)) throw new Publico("Elige el tema del juego.");
  const orden = Math.trunc(Number(f.get("orden"))) || 1;
  const publicado = ["on", "1", "true"].includes(String(f.get("publicado"))) ? 1 : 0;
  const gratis = f.get("gratis") == null ? null : ["on", "1", "true"].includes(String(f.get("gratis"))) ? 1 : 0;
  if (f.get("mensaje_gratis") != null) {
    await env.DB.prepare("INSERT INTO meta (clave, valor) VALUES ('juegos_gratis_mensaje', ?) ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor")
      .bind(String(f.get("mensaje_gratis")).trim().slice(0, 160)).run();
  }
  const enRetos = f.get("en_retos") == null ? null : ["on", "1", "true"].includes(String(f.get("en_retos"))) ? 1 : 0; // sin el campo: se queda como estaba (nuevo: abierto)
  const archivo = f.get("archivo");
  let bytes = null;
  if (archivo && typeof archivo !== "string" && archivo.size) {
    if (archivo.size > MAX) throw new Publico("El juego pesa demasiado (máx. 5 MB).");
    if (!/\.html?$/i.test(archivo.name || "")) throw new Publico("El juego tiene que ser un archivo .html.");
    bytes = new Uint8Array(await archivo.arrayBuffer());
    const inicio = new TextDecoder().decode(bytes.slice(0, 2000)).toLowerCase();
    if (!inicio.includes("<html") && !inicio.includes("<!doctype")) throw new Publico("Ese archivo no parece una página HTML.");
  } else if (!id) throw new Publico("Elige el archivo .html del juego.");

  let jid = id;
  const ahora = iso();
  if (!jid) {
    const r = await env.DB.prepare("INSERT INTO juegos (modulo_id, titulo, orden, publicado, en_retos, gratis, partes, creado) VALUES (?, ?, ?, ?, ?, ?, 0, ?)").bind(moduloId, titulo, orden, publicado, enRetos ?? 1, gratis ?? 0, ahora).run();
    jid = r?.meta?.last_row_id ?? r?.lastInsertRowid;
  } else {
    const ya = await env.DB.prepare("SELECT id FROM juegos WHERE id = ?").bind(jid).first();
    if (!ya) throw new Publico("Ese juego no existe.", 404);
    await env.DB.prepare("UPDATE juegos SET modulo_id = ?, titulo = ?, orden = ?, publicado = ?, en_retos = COALESCE(?, en_retos), gratis = COALESCE(?, gratis) WHERE id = ?").bind(moduloId, titulo, orden, publicado, enRetos, gratis, jid).run();
  }
  if (bytes) {
    // Reemplazar el archivo no toca juego_resultados: los alumnos conservan sus estrellas y su récord.
    const partes = [];
    for (let i = 0; i < bytes.length; i += PARTE) partes.push(bytes.slice(i, i + PARTE));
    await env.DB.prepare("DELETE FROM juego_partes WHERE juego_id = ?").bind(jid).run();
    for (const [n, d] of partes.entries()) await env.DB.prepare("INSERT INTO juego_partes (juego_id, n, datos) VALUES (?, ?, ?)").bind(jid, n, d).run();
    await env.DB.prepare("UPDATE juegos SET archivo = ?, tamano = ?, partes = ?, subido = ? WHERE id = ?")
      .bind(String(archivo.name).slice(0, 120), bytes.length, partes.length, ahora, jid).run();
    delete cache[jid];
  }
  return json({ ok: true, id: jid });
}

/** GET /reto/<id>/<código> (30 dic 2026, Sebas): el amigo que recibe el reto juega ahí mismo, sin cuenta, ve su resultado
 *  contra el de quien lo retó y hasta el final se le ofrece el examen de ubicación. La liga guarda el referido (cookie
 *  td_ref, como /r/). Si el juego no está abierto a retos, se va a la liga de referido normal. No se guarda nada del invitado. */
export async function paginaReto(env, request, url, id, codigo) {
  const j = await juegoConNivel(env, id);
  const a = codigo ? await alumnoDeCodigo(env, codigo) : null;
  const ir = (u) => new Response(null, { status: 302, headers: { Location: u, "Cache-Control": "no-store" } });
  if (!j || !j.publicado || (j.en_retos === 0 && !j.gratis)) return ir(a ? `${url.origin}/r/${encodeURIComponent(codigo)}` : `${url.origin}/ubicacion`);
  const res = a ? await env.DB.prepare("SELECT mejor_puntos, mejores_estrellas FROM juego_resultados WHERE alumno_id = ? AND juego_id = ?").bind(a.id, j.id).first() : null;
  const nombre = a ? String(a.nombre || "").trim().split(/\s+/)[0].slice(0, 30) : "";
  const pts = res?.mejor_puntos || 0, est = Math.min(3, res?.mejores_estrellas || 0);
  const titulo = nombre && pts ? `¿Superas a ${nombre}? ${pts} puntos en ${j.titulo}` : `Reto: ${j.titulo}`;
  const hayGratis = !!(await env.DB.prepare("SELECT 1 AS x FROM juegos WHERE gratis = 1 AND publicado = 1 AND partes > 0 LIMIT 1").first());
  const datos = { id: j.id, titulo: j.titulo, nombre, puntos: pts, estrellas: est, mas_juegos: hayGratis };
  const html = `<!doctype html><html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)} · Teacher Diego</title><meta name="robots" content="noindex"><meta name="theme-color" content="#13233F">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:title" content="${esc(titulo)}"><meta property="og:description" content="Juega gratis aquí mismo, sin registrarte. Minijuego para aprender inglés de Teacher Diego.">
<meta property="og:image" content="https://teacherdiego.com/og.jpg"><meta property="og:type" content="website">
<link rel="stylesheet" href="/s/estilos.css"><link rel="stylesheet" href="/s/reto.css">
</head><body>
<header class="reto-cab"><a href="/" class="reto-logo"><img src="/logo.svg" alt="" height="34"><span><b>TEACHER DIEGO</b><small>INGLÉS FÁCIL Y RÁPIDO</small></span></a></header>
<main class="reto">
  <section class="reto-intro">
    ${nombre && pts ? `<p class="reto-kicker">🎮 Te retaron</p><h1><b>${esc(nombre)}</b> hizo <b>${pts} puntos</b> <span class="reto-est">${"★".repeat(est)}<i>${"★".repeat(3 - est)}</i></span></h1><p class="reto-sub">en «${esc(j.titulo)}». ¿La superas? Juega gratis aquí mismo, sin registrarte.</p><button class="btn btn-claro btn-chico reto-lleno" id="juego-lleno">⛶ Pantalla completa</button>`
      : `<p class="reto-kicker">🎮 Reto de Teacher Diego</p><h1>${esc(j.titulo)}</h1><p class="reto-sub">Juega gratis aquí mismo, sin registrarte. ¿Cuántos puntos haces?</p><button class="btn btn-claro btn-chico reto-lleno" id="juego-lleno">⛶ Pantalla completa</button>`}
  </section>
  <section class="reto-fin" id="reto-fin" hidden></section>
  <div class="juego-caja" id="juego-caja">
    <button class="juego-salir" type="button">✕ Salir</button>
    <iframe id="juego" src="/juegos/${j.id}" sandbox="allow-scripts" allow="autoplay; fullscreen" title="${esc(j.titulo)}"></iframe>
  </div>
</main>
<script id="reto-datos" type="application/json">${JSON.stringify(datos).replace(/</g, "\\u003c")}</script>
<script type="module" src="/s/reto.js"></script>
</body></html>`;
  const h = new Headers({ "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Frame-Options": "DENY", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin" });
  if (a) h.append("Set-Cookie", `${COOKIE_REF}=${a.id}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${60 * 86400}`);
  return new Response(html, { headers: h });
}

/** Juegos gratis para todos (2 ene 2027). */
export async function juegosGratis(env) {
  const { results } = await env.DB.prepare(`SELECT j.id, j.titulo, mo.titulo AS tema, mo.nivel FROM juegos j JOIN modulos mo ON mo.id = j.modulo_id
    WHERE j.gratis = 1 AND j.publicado = 1 AND j.partes > 0 ORDER BY j.orden, j.id`).all();
  return results;
}

/** GET /juegos (2 ene 2027, Diego): página pública con los juegos gratis. Se juegan sin cuenta (en /reto/<id>) y al
 *  terminar cada uno se invita al examen de ubicación, y del examen a comprar. Diego los elige con la casilla
 *  "🎁 Gratis para todos" del juego y puede poner un mensaje arriba (ej. su cumpleaños). */
export async function paginaJuegosGratis(env, url) {
  const juegos = await juegosGratis(env);
  if (!juegos.length) return new Response(null, { status: 302, headers: { Location: `${url.origin}/ubicacion`, "Cache-Control": "no-store" } });
  const mensaje = (await env.DB.prepare("SELECT valor FROM meta WHERE clave = 'juegos_gratis_mensaje'").first())?.valor || "";
  const NIVEL = { basico: "Básico", intermedio: "Intermedio", avanzado: "Avanzado", vocabulario: "Vocabulario" };
  const titulo = "Juega gratis y aprende inglés · Teacher Diego";
  const html = `<!doctype html><html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title><meta name="description" content="Juegos para aprender inglés, gratis y sin registrarte. ¿Cuántos puntos haces?">
<meta name="theme-color" content="#13233F"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:title" content="${esc(mensaje || "🎮 Juega gratis y aprende inglés con Teacher Diego")}"><meta property="og:description" content="Juegos para aprender inglés, gratis y sin registrarte. ¿Cuántos puntos haces?">
<meta property="og:image" content="https://teacherdiego.com/og.jpg"><meta property="og:type" content="website"><meta property="og:url" content="https://teacherdiego.com/juegos">
<link rel="stylesheet" href="/s/estilos.css"><link rel="stylesheet" href="/s/reto.css">
</head><body>
<header class="reto-cab"><a href="/" class="reto-logo"><img src="/logo.svg" alt="" height="34"><span><b>TEACHER DIEGO</b><small>INGLÉS FÁCIL Y RÁPIDO</small></span></a></header>
<main class="reto juegos-gratis">
  <section class="reto-intro">
    <p class="reto-kicker">🎮 Juegos gratis</p>
    <h1>${mensaje ? esc(mensaje) : "Juega gratis y aprende inglés"}</h1>
    <p class="reto-sub">Sin registrarte: tocas uno y juegas ahí mismo. ¿Cuántos puntos haces?</p>
  </section>
  <div class="jg-lista">
    ${juegos.map((j) => `<a class="jg-card" href="/reto/${j.id}"><span class="jg-ico">🎮</span><span><b>${esc(j.titulo)}</b><small>${esc(NIVEL[j.nivel] || "")}${j.tema ? ` · ${esc(j.tema)}` : ""}</small></span><span class="jg-ir">Jugar →</span></a>`).join("")}
  </div>
  <a class="reto-examen" href="/ubicacion?utm_source=juegos">
    <b>¿En qué nivel de inglés estás? →</b>
    <span>Haz tu examen de ubicación gratis · 10 minutos · tu resultado al instante</span>
  </a>
</main>
</body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Frame-Options": "DENY", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin" } });
}
