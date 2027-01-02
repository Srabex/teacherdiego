// Lo que ve el alumno: sus niveles, y en cada nivel 3 pestañas (Clase, Actividades, Manual) + sus asesorías en vivo.
// Solo se manda el video, la actividad o el manual si el alumno compró ese nivel.
import { datosRef } from "./referidos.js";
import { estrellasDe } from "./estrellas.js";
import { rutasAvisosAlumno } from "./avisos.js";
import { rutasGrabacionesAlumno } from "./grabaciones.js";
import { rutasMensajesAlumno } from "./mensajes.js";
import { rutasCertificadoAlumno } from "./certificado.js";
import { json, Publico, leerJson, iso, hoyLocal } from "./util.js";
import { NIVELES_CONTENIDO, NOMBRE_NIVEL, proximaAsesoria, SECCIONES, esSeccionExtra, accesoDe, nivelesDeSeccion } from "./db.js";
import { publicoYo } from "./auth.js";
import { precios, datosTransferencia } from "./mp.js";
import { reproductor } from "./stream.js";
import { hayPdf, manualPdf } from "./manual-pdf.js";
import { manualesSubidos, pdfSubido } from "./manual-subido.js";
import { juegosAlumno, rutasJuegosAlumno, juegosGratis } from "./juegos.js";
import { materialesAlumno } from "./material.js";
import { parsear, sinRespuestas, calificar, limpiarDatos } from "../public/s/formato.js";
import { sorteoDe, vistaSorteo, bloquesACalificar } from "./sorteo.js";

const MAX_INTENTOS_DIA = 60; // por actividad; frena abusos sin estorbar a quien practica mucho

export async function rutasAlumno(request, env, url, r) {
  const { pathname } = url;
  const m = request.method;

  const av = await rutasAvisosAlumno(request, env, url);
  if (av) return av;
  const gr = await rutasGrabacionesAlumno(request, env, url, r);
  if (gr) return gr;
  const ms = await rutasMensajesAlumno(request, env, url, r);
  if (ms) return ms;
  const ce = await rutasCertificadoAlumno(request, env, r, pathname, m);
  if (ce) return ce;

  const jg = await rutasJuegosAlumno(request, env, url, r);
  if (jg) return jg;

  if (pathname === "/api/yo" && m === "GET") {
    // 23 dic 2026 (Diego): si ya hizo su examen de ubicación, lo mostramos arriba de los niveles con su recomendación.
    const ex = await env.DB.prepare("SELECT aciertos, total, nivel, fecha FROM ubicacion WHERE correo = ? COLLATE NOCASE AND total > 0 ORDER BY id DESC LIMIT 1").bind(r.a.correo).first().catch(() => null);
    const examen = ex ? { porcentaje: Math.round((100 * ex.aciertos) / ex.total), nivel: ex.nivel, fecha: ex.fecha } : null;
    return json({ ...publicoYo(r), ref: await datosRef(env, r.a), precios: precios(env), whatsapp: env.WHATSAPP || "", pago_en_linea: !!env.MP_ACCESS_TOKEN, transferencia: datosTransferencia(env), examen, mi_whatsapp: r.a.whatsapp || "", estrellas: await estrellasDe(env, r.a.id, 5) });
  }

  if (pathname === "/api/catalogo" && m === "GET") {
    const [mods, vids, lecs, ints, ases] = await Promise.all([
      env.DB.prepare("SELECT id, titulo, descripcion, nivel, gratis FROM modulos WHERE publicado = 1 ORDER BY orden, id").all(),
      env.DB.prepare("SELECT id, modulo_id, titulo, descripcion, minutos FROM videos WHERE publicado = 1 AND (stream_uid IS NULL OR stream_listo = 1) ORDER BY orden, id").all(),
      env.DB.prepare("SELECT id, modulo_id, titulo, tipo FROM lecciones WHERE publicado = 1 ORDER BY orden, id").all(),
      env.DB.prepare("SELECT leccion_id, COUNT(*) AS intentos, MAX(CASE WHEN total > 0 THEN 100.0 * aciertos / total END) AS mejor FROM intentos WHERE alumno_id = ? GROUP BY leccion_id").bind(r.a.id).all(),
      env.DB.prepare("SELECT * FROM asesorias").all(),
    ]);
    const subidos = await manualesSubidos(env);
    const juegos = await juegosAlumno(env, r.a.id);
    const materiales = await materialesAlumno(env);
    const avance = new Map(ints.results.map((x) => [x.leccion_id, { intentos: x.intentos, mejor: x.mejor == null ? null : Math.round(x.mejor) }]));
    // Secciones nuevas de Diego (30 dic 2026): ocultas solo las ve él.
    const visibles = NIVELES_CONTENIDO.filter((n) => r.admin || !esSeccionExtra(n) || SECCIONES.find((x) => x.clave === n)?.publicado);
    const niveles = visibles.map((nivel) => {
      const mio = r.niveles[nivel] || { comprado: false, regalo: true, asesorias: false };
      const sec = SECCIONES.find((x) => x.clave === nivel);
      const a = ases.results.find((x) => x.nivel === nivel);
      const temas = mods.results.filter((mo) => mo.nivel === nivel).map((mo) => {
        const delTema = lecs.results.filter((l) => l.modulo_id === mo.id);
        return {
          id: mo.id, titulo: mo.titulo, descripcion: mo.descripcion, gratis: !!mo.gratis,
          videos: vids.results.filter((v) => v.modulo_id === mo.id).map(({ id, titulo, minutos }) => ({ id, titulo, minutos })),
          actividades: delTema.filter((l) => l.tipo !== "manual").map((l) => ({ id: l.id, titulo: l.titulo, tipo: l.tipo, ...(avance.get(l.id) || { intentos: 0, mejor: null }) })),
          manual: delTema.some((l) => l.tipo === "manual"),
          juegos: juegos.filter((j) => j.modulo_id === mo.id).map(({ modulo_id, ...j }) => j),
          materiales: materiales.filter((x) => x.modulo_id === mo.id).map(({ modulo_id, ...x }) => x),
        };
      });
      return {
        nivel, nombre: NOMBRE_NIVEL[nivel], ...mio, temas, ...(sec ? { extra: true, descripcion: sec.descripcion || "", oculta: !sec.publicado, acceso: accesoDe(sec), regalo: accesoDe(sec) === "regalo", con_niveles: nivelesDeSeccion(sec) } : {}), manual_pdf: hayPdf(nivel) || !!subidos[nivel],
        asesoria: a ? {
          dia: a.dia, hora_ini: a.hora_ini, hora_fin: a.hora_fin, nota: a.nota || "",
          proxima: proximaAsesoria(a.dia, a.hora_fin),
          liga: mio.asesorias ? a.liga || "" : undefined, // la liga solo a quien tiene asesorías vigentes
        } : null,
      };
    });
    // Juegos gratis (2 ene 2027, Diego): también salen adentro para quien entra sin haber comprado.
    const gratis = (await juegosGratis(env)).map((g) => ({ ...g, ...(() => { const x = juegos.find((y) => y.id === g.id); return x ? { estrellas: x.estrellas, puntos: x.puntos, veces: x.veces } : {}; })() }));
    return json({ niveles, juegos_gratis: gratis });
  }

  let mm;
  if ((mm = /^\/api\/video\/(\d+)$/.exec(pathname)) && m === "GET") {
    const v = await env.DB.prepare("SELECT v.*, mo.nivel, mo.gratis FROM videos v JOIN modulos mo ON mo.id = v.modulo_id WHERE v.id = ? AND v.publicado = 1").bind(mm[1]).first();
    if (!v) throw new Publico("Ese video no existe.", 404);
    if (!v.gratis) exigirNivel(r, v.nivel);
    if (v.stream_uid) {
      if (!v.stream_listo) throw new Publico("Este video todavía se está procesando. Intenta en unos minutos.", 409);
      return json({ id: v.id, titulo: v.titulo, descripcion: v.descripcion, nivel: v.nivel, src: await reproductor(env, v.stream_uid) });
    }
    return json({ id: v.id, titulo: v.titulo, descripcion: v.descripcion, nivel: v.nivel, src: srcDeLiga(v) });
  }

  if ((mm = /^\/api\/leccion\/(\d+)$/.exec(pathname)) && m === "GET") {
    const l = await leccionPermitida(env, r, mm[1]);
    const todos = parsear(l.texto);
    const sorteo = await sorteoDe(env, r.a.id, l, todos); // banco de preguntas (1 ene 2027)
    return json({
      id: l.id, titulo: l.titulo, tipo: l.tipo, nivel: l.nivel, tema: l.tema,
      bloques: sinRespuestas(sorteo ? vistaSorteo(todos, sorteo) : todos),
      ...(sorteo ? { sorteo: true } : {}),
      intentos: await historial(env, r.a.id, l.id),
      marca: `${r.a.correo} · ${hoyLocal()}`,
    });
  }

  // Cada vez que califica se guarda un intento nuevo (no se borra el anterior).
  if ((mm = /^\/api\/leccion\/(\d+)\/respuestas$/.exec(pathname)) && m === "POST") {
    const l = await leccionPermitida(env, r, mm[1]);
    if (l.tipo === "manual") throw new Publico("El manual no se califica.");
    const hoy = await env.DB.prepare("SELECT COUNT(*) AS n FROM intentos WHERE alumno_id = ? AND leccion_id = ? AND fecha > ?").bind(r.a.id, l.id, iso(-864e5)).first();
    if ((hoy?.n || 0) >= MAX_INTENTOS_DIA) throw new Publico("Ya practicaste mucho esta actividad hoy. Descansa y sigue mañana.", 429);
    const b = await leerJson(request, 60_000);
    const bloques = await bloquesACalificar(env, r.a.id, l.id, parsear(l.texto));
    const datos = limpiarDatos(bloques, b.datos);
    const res = calificar(bloques, datos);
    const ahora = iso();
    await env.DB.batch([
      env.DB.prepare("INSERT INTO intentos (alumno_id, leccion_id, datos, aciertos, total, fecha) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(r.a.id, l.id, JSON.stringify(datos), res.aciertos, res.total, ahora),
      // Último intento (lo usa el panel para leer las respuestas abiertas).
      env.DB.prepare(`INSERT INTO respuestas (alumno_id, leccion_id, datos, aciertos, total, actualizado) VALUES (?1, ?2, ?3, ?4, ?5, ?6)
        ON CONFLICT(alumno_id, leccion_id) DO UPDATE SET datos = ?3, aciertos = ?4, total = ?5, actualizado = ?6`)
        .bind(r.a.id, l.id, JSON.stringify(datos), res.aciertos, res.total, ahora),
    ]);
    return json({ ok: true, resultado: res, intentos: await historial(env, r.a.id, l.id) });
  }

  // Manual PDF original de Diego con el nombre y correo del alumno al pie de cada hoja.
  if ((mm = /^\/api\/manual\/([a-z]+)\.pdf$/.exec(pathname)) && m === "GET") {
    const nivel = mm[1];
    if (!NIVELES_CONTENIDO.includes(nivel)) throw new Publico("Ese nivel no existe.", 404);
    exigirNivel(r, nivel);
    // Si Diego subió su PDF desde el panel, ese manda (sin nombre al pie; el libro digital pone la marca de agua).
    const pdf = (await pdfSubido(env, nivel)) || manualPdf(nivel, r.a.nombre, r.a.correo);
    if (!pdf) throw new Publico("El manual de este nivel se sube muy pronto.", 404);
    const nombre = `Manual Teacher Diego - ${NOMBRE_NIVEL[nivel]} - ${r.a.nombre}`.normalize("NFD").replace(/[^\w .-]/g, "");
    return new Response(pdf, { headers: {
      "Content-Type": "application/pdf", "Cache-Control": "private, no-store",
      "Content-Disposition": `attachment; filename="${nombre}.pdf"`,
    } });
  }

  // Manual del nivel: todas las partes "manual" de sus temas, en orden, con el nombre del alumno para estamparlo.
  if ((mm = /^\/api\/manual\/([a-z]+)$/.exec(pathname)) && m === "GET") {
    const nivel = mm[1];
    if (!NIVELES_CONTENIDO.includes(nivel)) throw new Publico("Ese nivel no existe.", 404);
    exigirNivel(r, nivel);
    const { results } = await env.DB.prepare(
      `SELECT l.titulo, l.texto, mo.titulo AS tema FROM lecciones l JOIN modulos mo ON mo.id = l.modulo_id
       WHERE mo.nivel = ? AND mo.publicado = 1 AND l.publicado = 1 AND l.tipo = 'manual' ORDER BY mo.orden, mo.id, l.orden, l.id`,
    ).bind(nivel).all();
    return json({
      nivel, nombre: NOMBRE_NIVEL[nivel],
      alumno: { nombre: r.a.nombre, correo: r.a.correo },
      fecha: hoyLocal(),
      partes: results.map((x) => ({ tema: x.tema, titulo: x.titulo, bloques: sinRespuestas(parsear(x.texto)) })),
    });
  }

  return null;
}

function exigirNivel(r, nivel) {
  if (!r.niveles[nivel]?.comprado && esSeccionExtra(nivel) && accesoDe(SECCIONES.find((x) => x.clave === nivel)) === "condicion")
    throw new Publico(`La sección ${NOMBRE_NIVEL[nivel]} se abre con permiso de Teacher Diego. Escríbele por mensajito para pedirla.`, 403);
  if (!r.niveles[nivel]?.comprado) throw new Publico(nivel === "vocabulario" || esSeccionExtra(nivel) ? `${nivel === "vocabulario" ? "El Vocabulario" : `La sección ${NOMBRE_NIVEL[nivel]}`} es de regalo con cualquier nivel: compra el Básico, Intermedio o Avanzado para abrirlo.` : `Esto es parte del nivel ${NOMBRE_NIVEL[nivel] || ""}. Cómpralo para abrirlo.`, 403, "sin_nivel");
}

async function leccionPermitida(env, r, id) {
  const l = await env.DB.prepare("SELECT l.*, mo.nivel, mo.titulo AS tema FROM lecciones l JOIN modulos mo ON mo.id = l.modulo_id WHERE l.id = ? AND l.publicado = 1").bind(id).first();
  if (!l) throw new Publico("Esa actividad no existe.", 404);
  exigirNivel(r, l.nivel);
  return l;
}

const historial = async (env, alumnoId, leccionId) =>
  (await env.DB.prepare("SELECT id, aciertos, total, fecha FROM intentos WHERE alumno_id = ? AND leccion_id = ? ORDER BY id DESC LIMIT 50").bind(alumnoId, leccionId).all()).results;

/** Saca el id de una liga de YouTube (watch?v=, youtu.be/, shorts/, embed/, live/). */
export function youtubeDeLiga(liga) {
  const s = String(liga ?? "").trim();
  const m = /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i.exec(s);
  return m ? m[1] : null;
}

/** Liga de YouTube o Vimeo → lo que se guarda en videos (YouTube va como vimeo_id "yt:<id>", sin cambiar la tabla). */
export function videoDeLiga(liga) {
  const yt = youtubeDeLiga(liga);
  if (yt) return { id: `yt:${yt}`, h: "" };
  return vimeoDeLiga(liga);
}

/** URL del reproductor para un video guardado con liga (YouTube o Vimeo). */
export function srcDeLiga(v) {
  const id = String(v.vimeo_id || "");
  if (id.startsWith("yt:")) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id.slice(3))}?rel=0&modestbranding=1&playsinline=1`;
  return `https://player.vimeo.com/video/${encodeURIComponent(id)}?${v.vimeo_h ? `h=${encodeURIComponent(v.vimeo_h)}&` : ""}dnt=1&title=0&byline=0&portrait=0&badge=0`;
}

/** Saca id y hash de una liga de Vimeo (vimeo.com/123/abc, player.vimeo.com/video/123?h=abc, /manage/videos/123/abc). */
export function vimeoDeLiga(liga) {
  const s = String(liga ?? "").trim();
  if (/^\d{6,12}$/.test(s)) return { id: s, h: "" };
  let m = /player\.vimeo\.com\/video\/(\d+)(?:\?[^#]*\bh=([a-f0-9]+))?/i.exec(s);
  if (m) return { id: m[1], h: m[2] || "" };
  m = /vimeo\.com\/(?:manage\/videos\/|video\/)?(\d+)(?:\/([a-f0-9]{6,}))?/i.exec(s);
  if (m) return { id: m[1], h: m[2] || (/[?&]h=([a-f0-9]+)/i.exec(s)?.[1] ?? "") };
  return null;
}
