// Avisos del inicio del alumno (14 dic 2026, idea de Diego): banner arriba de la asesoría que rota cada 5 s.
// Diego los da de alta en panel → Avisos: título, texto, imagen opcional, botón (recomendar, asesoría, WhatsApp o liga) y hasta cuándo.
import { json, Publico, iso, hoyLocal } from "./util.js";

const COLORES = ["marino", "azul", "rojo", "perla"];
const ACCIONES = ["", "recomendar", "asesoria", "whatsapp", "examen", "liga"];
const MAX_IMAGEN = 1_500_000;

const limpiar = (v, n) => String(v ?? "").trim().slice(0, n);

function publico(a) {
  return {
    id: a.id, titulo: a.titulo, texto: a.texto || "", boton: a.boton || "", accion: a.accion || "", liga: a.liga || "",
    color: a.color || "marino", orden: a.orden, activo: !!a.activo, hasta: a.hasta || "",
    imagen: a.imagen_tipo ? `/api/avisos/${a.id}/imagen?v=${encodeURIComponent(a.actualizado || a.creado)}` : "",
  };
}
const COLUMNAS = "id, titulo, texto, boton, liga, color, orden, activo, hasta, imagen_tipo, creado, accion, actualizado";

/** Para el alumno: solo los activos y vigentes. */
export async function rutasAvisosAlumno(request, env, url) {
  const { pathname } = url;
  if (pathname === "/api/avisos" && request.method === "GET") {
    const { results } = await env.DB.prepare(`SELECT ${COLUMNAS} FROM avisos WHERE activo = 1 AND (hasta IS NULL OR hasta = '' OR hasta >= ?) ORDER BY orden, id DESC`)
      .bind(hoyLocal()).all();
    return json({ avisos: results.map(publico) });
  }
  const mm = /^\/api\/avisos\/(\d+)\/imagen$/.exec(pathname);
  if (mm && request.method === "GET") {
    const a = await env.DB.prepare("SELECT imagen, imagen_tipo FROM avisos WHERE id = ?").bind(Number(mm[1])).first();
    if (!a || !a.imagen) throw new Publico("Sin imagen.", 404);
    const datos = a.imagen instanceof Uint8Array ? a.imagen : new Uint8Array(a.imagen);
    return new Response(datos, { headers: { "Content-Type": a.imagen_tipo, "Cache-Control": "private, max-age=86400" } });
  }
  return null;
}

/** Panel de Diego. */
export async function rutasAvisosAdmin(request, env, url) {
  const { pathname } = url;
  const m = request.method;
  if (pathname === "/api/admin/avisos" && m === "GET") {
    const { results } = await env.DB.prepare(`SELECT ${COLUMNAS} FROM avisos ORDER BY orden, id DESC`).all();
    return json({ avisos: results.map(publico) });
  }
  const mm = /^\/api\/admin\/avisos(?:\/(\d+))?$/.exec(pathname);
  if (mm && (m === "POST" || (m === "PUT" && mm[1]))) {
    let f;
    try { f = await request.formData(); } catch { throw new Publico("Datos inválidos."); }
    const titulo = limpiar(f.get("titulo"), 120);
    if (titulo.length < 2) throw new Publico("Ponle un título al aviso.");
    const accion = ACCIONES.includes(String(f.get("accion") || "")) ? String(f.get("accion") || "") : "";
    const liga = limpiar(f.get("liga"), 400);
    if (accion === "liga" && !/^https?:\/\//i.test(liga)) throw new Publico("La liga debe empezar con https://");
    const color = COLORES.includes(String(f.get("color"))) ? String(f.get("color")) : "marino";
    const hasta = /^\d{4}-\d{2}-\d{2}$/.test(String(f.get("hasta") || "")) ? String(f.get("hasta")) : null;
    const archivo = f.get("imagen");
    const hay = archivo && typeof archivo !== "string" && archivo.size;
    if (hay && !/^image\/(jpeg|png|webp|gif)$/.test(archivo.type)) throw new Publico("La imagen debe ser JPG, PNG o WebP.");
    if (hay && archivo.size > MAX_IMAGEN) throw new Publico("La imagen pesa demasiado (máx. 1.5 MB).");
    const bytes = hay ? new Uint8Array(await archivo.arrayBuffer()) : null;
    const datos = [titulo, limpiar(f.get("texto"), 400) || null, limpiar(f.get("boton"), 40) || null, accion, liga || null, color,
      Number(f.get("orden")) || 0, f.get("activo") === "0" ? 0 : 1, hasta, iso()];
    if (m === "POST") {
      await env.DB.prepare("INSERT INTO avisos (titulo, texto, boton, accion, liga, color, orden, activo, hasta, actualizado, creado, imagen, imagen_tipo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(...datos, iso(), bytes, hay ? archivo.type : null).run();
    } else {
      const id = Number(mm[1]);
      await env.DB.prepare("UPDATE avisos SET titulo = ?, texto = ?, boton = ?, accion = ?, liga = ?, color = ?, orden = ?, activo = ?, hasta = ?, actualizado = ? WHERE id = ?")
        .bind(...datos, id).run();
      if (hay) await env.DB.prepare("UPDATE avisos SET imagen = ?, imagen_tipo = ? WHERE id = ?").bind(bytes, archivo.type, id).run();
      if (f.get("quitar_imagen") === "1") await env.DB.prepare("UPDATE avisos SET imagen = NULL, imagen_tipo = NULL WHERE id = ?").bind(id).run();
    }
    return json({ ok: true });
  }
  if (mm && mm[1] && m === "DELETE") {
    await env.DB.prepare("DELETE FROM avisos WHERE id = ?").bind(Number(mm[1])).run();
    return json({ ok: true });
  }
  return null;
}
