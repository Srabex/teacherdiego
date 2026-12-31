// Material descargable por tema (31 dic 2026, Diego: "una sección para subir documentos en los temas", ej. la lista de
// 100 verbos en PDF para que los alumnos la descarguen e impriman). Diego lo sube en panel → Contenido → tema →
// "+ Material". Se guarda en D1 en partes de 900 KB (como el libro digital y los juegos) y se sirve en /material/<id>
// solo a quien tiene ese nivel (o si el tema es gratis). El PDF se abre en el navegador para verlo o imprimirlo;
// con ?bajar=1 se descarga.
import { json, Publico, iso } from "./util.js";
import { NIVELES_CONTENIDO } from "./db.js";

const PARTE = 900_000;
const MAX = 15_000_000;
const cache = {}; // id → { subido, bytes }
export const TIPOS_MATERIAL = {
  pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp",
  doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  mp3: "audio/mpeg",
};
const extDe = (nombre) => (/\.([a-z0-9]+)$/i.exec(nombre || "")?.[1] || "").toLowerCase();

export async function materialesAdmin(env) {
  return (await env.DB.prepare("SELECT id, modulo_id, titulo, archivo, tamano, orden, publicado, subido FROM materiales ORDER BY orden, id").all()).results;
}
export async function materialesAlumno(env) {
  const { results } = await env.DB.prepare("SELECT id, modulo_id, titulo, archivo, tamano FROM materiales WHERE publicado = 1 AND partes > 0 ORDER BY orden, id").all();
  return results.map((x) => ({ id: x.id, modulo_id: x.modulo_id, titulo: x.titulo, ext: extDe(x.archivo), tamano: x.tamano }));
}

async function bytesDe(env, mt) {
  if (cache[mt.id]?.subido === mt.subido) return cache[mt.id].bytes;
  const { results } = await env.DB.prepare("SELECT datos FROM material_partes WHERE material_id = ? ORDER BY n").bind(mt.id).all();
  if (results.length !== mt.partes) return null;
  const trozos = results.map((x) => new Uint8Array(x.datos));
  const bytes = new Uint8Array(trozos.reduce((s, t) => s + t.length, 0));
  let p = 0;
  for (const t of trozos) { bytes.set(t, p); p += t.length; }
  cache[mt.id] = { subido: mt.subido, bytes };
  return bytes;
}

/** GET /material/<id>[?bajar=1] */
export async function servirMaterial(env, r, id, url) {
  const texto = (msg, status) => new Response(msg, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
  if (!r) return Response.redirect(`${url.origin}/entrar`, 302);
  const mt = await env.DB.prepare("SELECT ma.*, mo.nivel, mo.gratis FROM materiales ma JOIN modulos mo ON mo.id = ma.modulo_id WHERE ma.id = ?").bind(id).first();
  if (!mt || (!mt.publicado && !r.admin)) return texto("Ese material no existe.", 404);
  if (!r.admin && !mt.gratis && !r.niveles[mt.nivel]?.comprado) return texto("Este material es parte de un nivel que no tienes.", 403);
  const bytes = await bytesDe(env, mt);
  if (!bytes) return texto("No se pudo cargar el archivo. Intenta de nuevo.", 500);
  const ext = extDe(mt.archivo);
  const nombre = mt.archivo || `material.${ext || "pdf"}`;
  const enLinea = !url.searchParams.has("bajar") && ["pdf", "png", "jpg", "jpeg", "webp", "mp3"].includes(ext);
  return new Response(bytes, {
    headers: {
      "Content-Type": TIPOS_MATERIAL[ext] || "application/octet-stream",
      "Content-Disposition": `${enLinea ? "inline" : "attachment"}; filename="${nombre.replace(/[^\w.\- ]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(nombre)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

/** Panel: POST /api/admin/materiales (nuevo), POST /api/admin/materiales/<id> (editar o reemplazar archivo), DELETE. */
export async function rutasMaterialAdmin(request, env, url) {
  const mm = /^\/api\/admin\/materiales(?:\/(\d+))?$/.exec(url.pathname);
  if (!mm) return null;
  const id = mm[1] ? Number(mm[1]) : null;
  if (id && request.method === "DELETE") {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM material_partes WHERE material_id = ?").bind(id),
      env.DB.prepare("DELETE FROM materiales WHERE id = ?").bind(id),
    ]);
    delete cache[id];
    return json({ ok: true });
  }
  if (request.method !== "POST") return null;
  if (Number(request.headers.get("Content-Length") || 0) > MAX + 100_000) throw new Publico("El archivo pesa demasiado (máx. 15 MB).");
  let f;
  try { f = await request.formData(); } catch { throw new Publico("Datos inválidos."); }
  const moduloId = Number(f.get("modulo_id"));
  const mo = await env.DB.prepare("SELECT id, nivel FROM modulos WHERE id = ?").bind(moduloId).first();
  if (!mo || !NIVELES_CONTENIDO.includes(mo.nivel)) throw new Publico("Elige el tema del material.");
  const archivo = f.get("archivo");
  const hayArchivo = archivo && typeof archivo !== "string" && archivo.size;
  let titulo = String(f.get("titulo") || "").trim().slice(0, 120);
  if (!titulo && hayArchivo) titulo = String(archivo.name).replace(/\.[a-z0-9]+$/i, "").replace(/[_-]+/g, " ").trim().slice(0, 120);
  if (!titulo) throw new Publico("Escribe el nombre del material.");
  const orden = Math.trunc(Number(f.get("orden"))) || 1;
  const publicado = f.get("publicado") == null ? 1 : ["on", "1", "true"].includes(String(f.get("publicado"))) ? 1 : 0;
  let bytes = null;
  if (hayArchivo) {
    if (archivo.size > MAX) throw new Publico("El archivo pesa demasiado (máx. 15 MB).");
    if (!TIPOS_MATERIAL[extDe(archivo.name)]) throw new Publico("Sube un PDF, una imagen, un Word, Excel o PowerPoint, o un MP3.");
    bytes = new Uint8Array(await archivo.arrayBuffer());
    if (extDe(archivo.name) === "pdf" && new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-") throw new Publico("Ese archivo no parece un PDF.");
  } else if (!id) throw new Publico("Elige el archivo.");

  let mid = id;
  const ahora = iso();
  if (!mid) {
    const r = await env.DB.prepare("INSERT INTO materiales (modulo_id, titulo, orden, publicado, partes, creado) VALUES (?, ?, ?, ?, 0, ?)").bind(moduloId, titulo, orden, publicado, ahora).run();
    mid = r?.meta?.last_row_id ?? r?.lastInsertRowid;
  } else {
    if (!(await env.DB.prepare("SELECT id FROM materiales WHERE id = ?").bind(mid).first())) throw new Publico("Ese material no existe.", 404);
    await env.DB.prepare("UPDATE materiales SET modulo_id = ?, titulo = ?, orden = ?, publicado = ? WHERE id = ?").bind(moduloId, titulo, orden, publicado, mid).run();
  }
  if (bytes) {
    const partes = [];
    for (let i = 0; i < bytes.length; i += PARTE) partes.push(bytes.slice(i, i + PARTE));
    await env.DB.prepare("DELETE FROM material_partes WHERE material_id = ?").bind(mid).run();
    for (const [n, d] of partes.entries()) await env.DB.prepare("INSERT INTO material_partes (material_id, n, datos) VALUES (?, ?, ?)").bind(mid, n, d).run();
    await env.DB.prepare("UPDATE materiales SET archivo = ?, tamano = ?, partes = ?, subido = ? WHERE id = ?")
      .bind(String(archivo.name).slice(0, 120), bytes.length, partes.length, ahora, mid).run();
    delete cache[mid];
  }
  return json({ ok: true, id: mid });
}
