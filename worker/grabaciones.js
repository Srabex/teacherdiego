// Asesorías grabadas (14 dic 2026, pedido de Diego): pestaña "Asesorías" junto a Clase / Actividades / Libro digital.
// Diego sube las grabaciones (Stream o liga de YouTube no listado). Solo las ven quienes tienen la suscripción de
// asesorías vigente (en cualquier nivel, porque la asesoría es una sola para todos) o cortesía/admin.
// Cada grabación es "de todos los niveles" o de uno en particular.
import { json, Publico, iso } from "./util.js";
import { reproductor, estadoVideo, borrarVideo, streamListo } from "./stream.js";
import { videoDeLiga, srcDeLiga } from "./contenido.js";

const NIVELES_G = ["todos", "basico", "intermedio", "avanzado"];
const limpiar = (v, n) => String(v ?? "").trim().slice(0, n);
const COLS = "id, nivel, titulo, descripcion, fecha, vimeo_id, vimeo_h, stream_uid, stream_listo, minutos, publicado, creado";

/** ¿Tiene la suscripción de asesorías vigente en algún nivel? (admins y cortesía total: sí). */
export const tieneAsesorias = (r) => Object.values(r.niveles || {}).some((n) => n.asesorias);

export async function rutasGrabacionesAlumno(request, env, url, r) {
  const { pathname } = url;
  if (pathname === "/api/grabaciones" && request.method === "GET") {
    const nivel = url.searchParams.get("nivel") || "";
    const { results } = await env.DB.prepare(
      `SELECT id, nivel, titulo, descripcion, fecha, minutos FROM grabaciones
       WHERE publicado = 1 AND (stream_uid IS NULL OR stream_listo = 1) AND (nivel = 'todos' OR nivel = ?)
       ORDER BY fecha DESC, id DESC`,
    ).bind(nivel).all();
    // Sin suscripción solo se dice cuántas hay (para antojar), sin títulos ni videos.
    if (!tieneAsesorias(r)) return json({ acceso: false, total: results.length, grabaciones: [] });
    return json({ acceso: true, total: results.length, grabaciones: results });
  }
  const mm = /^\/api\/grabacion\/(\d+)$/.exec(pathname);
  if (mm && request.method === "GET") {
    if (!tieneAsesorias(r)) throw new Publico("Las asesorías grabadas son para quien tiene la suscripción de asesorías vigente.", 403, "sin_asesorias");
    const g = await env.DB.prepare(`SELECT ${COLS} FROM grabaciones WHERE id = ? AND publicado = 1`).bind(Number(mm[1])).first();
    if (!g) throw new Publico("Esa grabación no existe.", 404);
    if (g.stream_uid) {
      if (!g.stream_listo) throw new Publico("Esta grabación todavía se está procesando. Intenta en unos minutos.", 409);
      return json({ id: g.id, titulo: g.titulo, descripcion: g.descripcion, fecha: g.fecha, src: await reproductor(env, g.stream_uid) });
    }
    return json({ id: g.id, titulo: g.titulo, descripcion: g.descripcion, fecha: g.fecha, src: srcDeLiga(g) });
  }
  return null;
}

export async function rutasGrabacionesAdmin(request, env, url) {
  const { pathname } = url;
  const m = request.method;
  if (pathname === "/api/admin/grabaciones" && m === "GET") {
    const { results } = await env.DB.prepare(`SELECT ${COLS} FROM grabaciones ORDER BY fecha DESC, id DESC`).all();
    return json({ grabaciones: results, stream_listo: streamListo(env) });
  }
  let mm;
  if ((mm = /^\/api\/admin\/grabaciones\/(\d+)\/estado$/.exec(pathname)) && m === "POST") {
    const g = await env.DB.prepare("SELECT * FROM grabaciones WHERE id = ?").bind(mm[1]).first();
    if (!g?.stream_uid) throw new Publico("Esa grabación no está en Stream.", 404);
    const e = await estadoVideo(env, g.stream_uid);
    if (e.listo) await env.DB.prepare("UPDATE grabaciones SET stream_listo = 1, minutos = COALESCE(minutos, ?) WHERE id = ?").bind(e.minutos, g.id).run();
    return json(e);
  }
  if ((pathname === "/api/admin/grabaciones" && m === "POST") || ((mm = /^\/api\/admin\/grabaciones\/(\d+)$/.exec(pathname)) && m === "PUT")) {
    const b = await request.json().catch(() => { throw new Publico("Datos inválidos."); });
    const titulo = limpiar(b.titulo, 160);
    if (!titulo) throw new Publico("Escribe el título de la asesoría.");
    const previo = mm ? await env.DB.prepare("SELECT * FROM grabaciones WHERE id = ?").bind(mm[1]).first() : null;
    const uid = /^[a-f0-9]{32}$/i.test(String(b.stream_uid || "")) ? String(b.stream_uid) : previo?.stream_uid || null;
    const v = uid ? null : videoDeLiga(b.liga);
    if (!uid && !v) throw new Publico("Pega la liga del video de YouTube (o sube el archivo).");
    const listo = uid ? (uid === previo?.stream_uid ? previo.stream_listo : 0) : 0;
    const fecha = /^\d{4}-\d{2}-\d{2}$/.test(String(b.fecha || "")) ? String(b.fecha) : iso().slice(0, 10);
    const nivel = NIVELES_G.includes(b.nivel) ? b.nivel : "todos";
    const vals = [nivel, titulo, limpiar(b.descripcion, 600) || null, fecha, v?.id || "", v?.h || null, uid, listo, Number(b.minutos) || null, b.publicado === false ? 0 : 1];
    if (m === "POST") {
      await env.DB.prepare("INSERT INTO grabaciones (nivel, titulo, descripcion, fecha, vimeo_id, vimeo_h, stream_uid, stream_listo, minutos, publicado, creado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(...vals, iso()).run();
    } else {
      await env.DB.prepare("UPDATE grabaciones SET nivel = ?, titulo = ?, descripcion = ?, fecha = ?, vimeo_id = ?, vimeo_h = ?, stream_uid = ?, stream_listo = ?, minutos = ?, publicado = ? WHERE id = ?")
        .bind(...vals, mm[1]).run();
    }
    if (previo?.stream_uid && previo.stream_uid !== uid) await borrarVideo(env, previo.stream_uid);
    return json({ ok: true });
  }
  if ((mm = /^\/api\/admin\/grabaciones\/(\d+)$/.exec(pathname)) && m === "DELETE") {
    const g = await env.DB.prepare("SELECT stream_uid FROM grabaciones WHERE id = ?").bind(mm[1]).first();
    await env.DB.prepare("DELETE FROM grabaciones WHERE id = ?").bind(mm[1]).run();
    if (g?.stream_uid) await borrarVideo(env, g.stream_uid);
    return json({ ok: true });
  }
  return null;
}
