// Mensajitos Diego ↔ alumno (14 dic 2026, pedido de Diego): no es chat en vivo, es como un correo dentro de la plataforma.
// Diego le escribe a un alumno desde su ficha ("¡Bien hecho!"), el alumno lo ve en la plataforma y le contesta cuando pueda.
// A cada lado le llega un correo corto avisando que hay mensaje nuevo (sin el texto completo, para que entren a leerlo).
import { json, Publico, iso } from "./util.js";
import { enviarCorreo, enviarLote } from "./correo.js";

const MAX = 2000;
const limpiar = (v) => String(v ?? "").trim().slice(0, MAX);
const dominio = (env) => `https://${env.DOMINIO || "teacherdiego.com"}`;

async function hilo(env, alumnoId) {
  const { results } = await env.DB.prepare("SELECT id, de, texto, creado, leido, imagen_id FROM mensajes WHERE alumno_id = ? ORDER BY id").bind(alumnoId).all();
  return results;
}

function correoAviso(titulo, cuerpo, liga, boton) {
  return `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#13233F">
    <h2 style="margin:0 0 4px">Teacher Diego</h2>
    <p style="margin:0 0 16px;color:#C8102E;font-size:13px;letter-spacing:2px">INGLÉS FÁCIL Y RÁPIDO</p>
    <p><b>${titulo}</b></p><p>${cuerpo}</p>
    <p><a href="${liga}" style="display:inline-block;background:#C8102E;color:#fff;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:bold">${boton}</a></p>
  </div>`;
}

/** Lo que manda Diego: JSON o, si trae imagen, multipart (texto, avisar, ids, imagen). */
async function leerEnvio(request, env) {
  if (!/multipart\/form-data/i.test(request.headers.get("Content-Type") || "")) {
    const b = await request.json().catch(() => ({}));
    return { texto: limpiar(b.texto), avisar: b.avisar !== false, ids: b.ids, imagenId: null };
  }
  if (Number(request.headers.get("Content-Length") || 0) > 3_000_000) throw new Publico("La imagen pesa demasiado (máx. 2 MB).");
  let f;
  try { f = await request.formData(); } catch { throw new Publico("Datos inválidos."); }
  let ids = [];
  try { ids = JSON.parse(f.get("ids") || "[]"); } catch { ids = []; }
  const img = f.get("imagen");
  let imagenId = null;
  if (img && typeof img !== "string" && img.size) {
    if (!/^image\/(jpeg|png|webp|gif)$/.test(img.type || "")) throw new Publico("La imagen debe ser JPG, PNG, WEBP o GIF.");
    if (img.size > 2_000_000) throw new Publico("La imagen pesa demasiado (máx. 2 MB).");
    const r = await env.DB.prepare("INSERT INTO mensaje_imagenes (datos, tipo, creado) VALUES (?, ?, ?)").bind(new Uint8Array(await img.arrayBuffer()), img.type, iso()).run();
    imagenId = r?.meta?.last_row_id ?? r?.lastInsertRowid ?? null;
  }
  return { texto: limpiar(f.get("texto")), avisar: f.get("avisar") !== "0", ids, imagenId };
}

/** Alumno: ver sus mensajes y contestar. */
export async function rutasMensajesAlumno(request, env, url, r) {
  const { pathname } = url;
  const m = request.method;
  if (pathname === "/api/mensajes" && m === "GET") {
    const lista = await hilo(env, r.a.id);
    // Al abrirlos, los de Diego quedan leídos.
    await env.DB.prepare("UPDATE mensajes SET leido = 1 WHERE alumno_id = ? AND de = 'diego' AND leido = 0").bind(r.a.id).run();
    return json({ mensajes: lista });
  }
  // Imagen de un mensajito: la ve el alumno al que se la mandaron (o Diego).
  const im = /^\/api\/mensajes\/imagen\/(\d+)$/.exec(pathname);
  if (im && m === "GET") {
    if (!r.admin) {
      const mio = await env.DB.prepare("SELECT 1 FROM mensajes WHERE alumno_id = ? AND imagen_id = ? LIMIT 1").bind(r.a.id, im[1]).first();
      if (!mio) throw new Publico("No encontrada.", 404);
    }
    const x = await env.DB.prepare("SELECT datos, tipo FROM mensaje_imagenes WHERE id = ?").bind(im[1]).first();
    if (!x) throw new Publico("No encontrada.", 404);
    return new Response(x.datos instanceof Uint8Array ? x.datos : new Uint8Array(x.datos), { headers: { "Content-Type": x.tipo, "Cache-Control": "private, max-age=86400" } });
  }
  if (pathname === "/api/mensajes/sin-leer" && m === "GET") {
    const x = await env.DB.prepare("SELECT COUNT(*) AS n FROM mensajes WHERE alumno_id = ? AND de = 'diego' AND leido = 0").bind(r.a.id).first();
    return json({ sin_leer: x?.n || 0 });
  }
  if (pathname === "/api/mensajes" && m === "POST") {
    const b = await request.json().catch(() => ({}));
    const texto = limpiar(b.texto);
    if (texto.length < 1) throw new Publico("Escribe tu mensaje.");
    const hoy = await env.DB.prepare("SELECT COUNT(*) AS n FROM mensajes WHERE alumno_id = ? AND de = 'alumno' AND creado >= ?").bind(r.a.id, iso().slice(0, 10)).first();
    if ((hoy?.n || 0) >= 30) throw new Publico("Ya mandaste muchos mensajes hoy. Mañana sigues 🙂", 429);
    await env.DB.prepare("INSERT INTO mensajes (alumno_id, de, texto, creado, leido) VALUES (?, 'alumno', ?, ?, 0)").bind(r.a.id, texto, iso()).run();
    // Aviso a Diego: a hi@ (le llega a su Gmail por Email Routing). Var CORREO_AVISOS para cambiarlo.
    const diego = env.CORREO_AVISOS || `hi@${env.DOMINIO || "teacherdiego.com"}`;
    if (diego) {
      await enviarCorreo(env, {
        para: diego,
        asunto: `✉️ ${r.a.nombre} te escribió en la plataforma`,
        html: correoAviso(`${r.a.nombre} te mandó un mensaje.`, "Entra a tu panel → Alumnos → su ficha para leerlo y contestarle.", `${dominio(env)}/admin`, "Abrir mi panel"),
      }).catch(() => {});
    }
    return json({ ok: true, mensajes: await hilo(env, r.a.id) });
  }
  return null;
}

/** Panel de Diego. */
export async function rutasMensajesAdmin(request, env, url) {
  const { pathname } = url;
  const m = request.method;
  if (pathname === "/api/admin/mensajes/sin-leer" && m === "GET") {
    const { results } = await env.DB.prepare("SELECT alumno_id, COUNT(*) AS n FROM mensajes WHERE de = 'alumno' AND leido = 0 GROUP BY alumno_id").all();
    return json({ por_alumno: Object.fromEntries(results.map((x) => [x.alumno_id, x.n])), total: results.reduce((s, x) => s + x.n, 0) });
  }
  // Aviso a varios alumnos de un jalón (23 dic 2026, Diego: "hoy hay clase especial a las 8"). {nombre} se cambia solo.
  if (pathname === "/api/admin/mensajes/todos" && m === "POST") {
    const b = await leerEnvio(request, env);
    const texto = b.texto;
    if (!texto && !b.imagenId) throw new Publico("Escribe el aviso.");
    const ids = [...new Set((Array.isArray(b.ids) ? b.ids : []).map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 1000);
    if (!ids.length) throw new Publico("No hay alumnos en esa lista.");
    const lista = [];
    for (let i = 0; i < ids.length; i += 90) {
      const parte = ids.slice(i, i + 90);
      const { results } = await env.DB.prepare(`SELECT id, nombre, correo FROM alumnos WHERE baja = 0 AND id IN (${parte.map(() => "?").join(",")})`).bind(...parte).all();
      lista.push(...results);
    }
    const ahora = iso();
    const primer = (a) => String(a.nombre || "").trim().split(/\s+/)[0] || "";
    const stmts = lista.map((a) => env.DB.prepare("INSERT INTO mensajes (alumno_id, de, texto, creado, leido, imagen_id) VALUES (?, 'diego', ?, ?, 0, ?)").bind(a.id, texto.replace(/\{nombre\}/gi, primer(a)), ahora, b.imagenId));
    for (let i = 0; i < stmts.length; i += 50) await env.DB.batch(stmts.slice(i, i + 50));
    let correos = 0;
    if (b.avisar) {
      const r = await enviarLote(env, lista.filter((a) => a.correo).map((a) => ({
        para: a.correo,
        asunto: "📣 Aviso de Teacher Diego",
        html: correoAviso(`Hi ${primer(a)}! Teacher Diego te dejó un aviso.`, "Entra a la plataforma para leerlo; ahí mismo le puedes contestar.", `${dominio(env)}/clases#mensajes`, "Leer el aviso"),
      }))).catch(() => ({ enviados: 0 }));
      correos = r.enviados || 0;
    }
    return json({ ok: true, mensajes: lista.length, correos });
  }
  const mm = /^\/api\/admin\/alumnos\/(\d+)\/mensajes$/.exec(pathname);
  if (!mm) return null;
  const id = Number(mm[1]);
  const a = await env.DB.prepare("SELECT id, nombre, correo FROM alumnos WHERE id = ?").bind(id).first();
  if (!a) throw new Publico("Ese alumno no existe.", 404);
  if (m === "GET") {
    const lista = await hilo(env, id);
    await env.DB.prepare("UPDATE mensajes SET leido = 1 WHERE alumno_id = ? AND de = 'alumno' AND leido = 0").bind(id).run();
    return json({ mensajes: lista });
  }
  if (m === "POST") {
    const b = await leerEnvio(request, env);
    const texto = b.texto;
    if (!texto && !b.imagenId) throw new Publico("Escribe el mensaje.");
    await env.DB.prepare("INSERT INTO mensajes (alumno_id, de, texto, creado, leido, imagen_id) VALUES (?, 'diego', ?, ?, 0, ?)").bind(id, texto, iso(), b.imagenId).run();
    if (b.avisar) {
      const n = String(a.nombre || "").split(" ")[0];
      await enviarCorreo(env, {
        para: a.correo,
        asunto: "✉️ Tienes un mensaje de Teacher Diego",
        html: correoAviso(`Hi ${n}! Teacher Diego te dejó un mensaje.`, "Entra a la plataforma para leerlo; ahí mismo le puedes contestar.", `${dominio(env)}/clases#mensajes`, "Leer mi mensaje"),
      }).catch(() => {});
    }
    return json({ ok: true, mensajes: await hilo(env, id) });
  }
  return null;
}
