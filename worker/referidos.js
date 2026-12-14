// Referidos (12 dic 2026, idea de Sebas): cada alumno tiene su liga teacherdiego.com/r/<CÓDIGO>.
// Quien llega por ella y se registra queda ligado a quien lo recomendó (alumnos.referido_por).
// Cuando ese referido PAGA un nivel (la primera vez), quien lo recomendó gana 1 mes gratis de asesorías.
// Al que llega referido no se le da nada extra (él ya trae su mes gratis por comprar el nivel).
// Si quien recomendó no tiene ningún nivel vigente, el mes queda guardado y se le suma cuando compre uno.
import { hoyLocal, sumarMeses, iso, esc } from "./util.js";
import { venceNivel } from "./db.js";
import { enviarCorreo } from "./correo.js";

export const COOKIE_REF = "td_ref";
const DIAS_COOKIE = 60;

/** Código bonito: primeras letras del nombre + número de alumno (ANA23). */
export function codigoRef(a) {
  const letras = String(a?.nombre || "").trim().split(/\s+/)[0].normalize("NFD").replace(/[^A-Za-z]/g, "").slice(0, 6).toUpperCase() || "TD";
  return `${letras}${a.id}`;
}
/** El número del final es el alumno; las letras se revisan contra su nombre para que no se inventen. */
export async function alumnoDeCodigo(env, codigo) {
  const m = /^([A-Za-z]{1,6})(\d{1,7})$/.exec(String(codigo || "").trim());
  if (!m) return null;
  const a = await env.DB.prepare("SELECT id, nombre, baja FROM alumnos WHERE id = ?").bind(Number(m[2])).first();
  if (!a || a.baja || codigoRef(a) !== `${m[1].toUpperCase()}${m[2]}`) return null;
  return a;
}

export function leerCookieRef(request) {
  const m = new RegExp(`(?:^|;\\s*)${COOKIE_REF}=(\\d{1,7})(?:;|$)`).exec(request.headers.get("Cookie") || "");
  return m ? Number(m[1]) : null;
}

/** teacherdiego.com/r/ANA23 → guarda quién lo recomendó (cookie 60 días) y manda al examen de ubicación. */
export async function rutaReferido(request, env, url) {
  const m = /^\/r\/([A-Za-z0-9]{2,14})\/?$/.exec(url.pathname);
  if (!m) return null;
  const a = await alumnoDeCodigo(env, m[1]);
  const destino = `${url.origin}/ubicacion?utm_source=referido`; // 14 dic 2026: directo al examen (Diego)
  const h = new Headers({ Location: destino, "Cache-Control": "no-store" });
  if (a) h.append("Set-Cookie", `${COOKIE_REF}=${a.id}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${DIAS_COOKIE * 86400}`);
  return new Response(null, { status: 302, headers: h });
}

/** Al registrarse: si llegó con liga de alguien (y no es él mismo), lo deja ligado. Solo la primera vez. */
export async function ligarReferido(env, request, alumnoId) {
  const ref = leerCookieRef(request);
  if (!ref || ref === alumnoId) return;
  const quien = await env.DB.prepare("SELECT id FROM alumnos WHERE id = ? AND (baja IS NULL OR baja = 0)").bind(ref).first();
  if (!quien) return;
  await env.DB.prepare("UPDATE alumnos SET referido_por = ? WHERE id = ? AND referido_por IS NULL").bind(ref, alumnoId).run();
}

/** Mes gratis en el nivel vigente más reciente (sumado a lo que ya tenga). Regresa el nivel o null si no tiene ninguno vigente. */
async function sumarMesGratis(env, alumnoId) {
  const hoy = hoyLocal();
  const { results } = await env.DB.prepare("SELECT nivel, desde, asesorias_hasta FROM compras WHERE alumno_id = ? ORDER BY desde DESC").bind(alumnoId).all();
  const c = results.find((x) => venceNivel(x.desde) >= hoy);
  if (!c) return null;
  const base = c.asesorias_hasta && c.asesorias_hasta >= hoy ? c.asesorias_hasta : hoy;
  await env.DB.prepare("UPDATE compras SET asesorias_hasta = ? WHERE alumno_id = ? AND nivel = ?").bind(sumarMeses(base, 1), alumnoId, c.nivel).run();
  return c.nivel;
}

/** Se llama cuando alguien paga un nivel: premia a quien lo recomendó (una sola vez por referido) y aplica premios pendientes del que compra. */
export async function premiarReferido(env, alumnoId) {
  // 1) Si el que compra tenía meses ganados guardados (no tenía nivel cuando los ganó), se los suma ahora.
  const { results: pend } = await env.DB.prepare("SELECT referido_id FROM referidos WHERE referidor_id = ? AND aplicado = 0").bind(alumnoId).all();
  for (const p of pend) {
    if (await sumarMesGratis(env, alumnoId)) await env.DB.prepare("UPDATE referidos SET aplicado = 1 WHERE referido_id = ?").bind(p.referido_id).run();
  }
  // 2) Premio para quien lo recomendó.
  const a = await env.DB.prepare("SELECT nombre, referido_por FROM alumnos WHERE id = ?").bind(alumnoId).first();
  if (!a?.referido_por) return;
  const r = await env.DB.prepare("INSERT OR IGNORE INTO referidos (referido_id, referidor_id, fecha, aplicado) VALUES (?, ?, ?, 0)").bind(alumnoId, a.referido_por, iso()).run();
  if (!(r?.meta?.changes ?? r?.changes)) return;
  const nivel = await sumarMesGratis(env, a.referido_por);
  if (nivel) await env.DB.prepare("UPDATE referidos SET aplicado = 1 WHERE referido_id = ?").bind(alumnoId).run();
  const quien = await env.DB.prepare("SELECT nombre, correo FROM alumnos WHERE id = ?").bind(a.referido_por).first();
  if (quien?.correo) {
    const n = esc(String(quien.nombre || "").split(" ")[0]);
    const amigo = esc(String(a.nombre || "").split(" ")[0]);
    await enviarCorreo(env, {
      para: quien.correo,
      asunto: `¡${String(quien.nombre || "").split(" ")[0]}, ganaste un mes gratis de asesorías!`,
      html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#13233F">
        <h2 style="margin:0 0 4px">Teacher Diego</h2>
        <p style="margin:0 0 16px;color:#C8102E;font-size:13px;letter-spacing:2px">INGLÉS FÁCIL Y RÁPIDO</p>
        <p>Hi ${n}! 🎉 <b>${amigo}</b> se inscribió con tu liga, así que <b>ganaste un mes gratis de asesorías en vivo</b>.</p>
        <p>${nivel ? "Ya está sumado a tu cuenta: te esperamos en la asesoría de esta semana." : "Lo guardamos para ti: se suma en cuanto tengas un nivel activo."}</p>
        <p>Sigue compartiendo tu liga: por cada persona que se inscriba, otro mes gratis.</p>
        <p><a href="https://teacherdiego.com/clases" style="display:inline-block;background:#C8102E;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:bold">Ir a mi plataforma</a></p>
      </div>`,
      texto: `¡${amigo} se inscribió con tu liga! Ganaste un mes gratis de asesorías en vivo. teacherdiego.com/clases`,
    }).catch(() => {});
  }
}

/** Lo que ve el alumno: su liga y cuántos inscritos lleva. */
export async function datosRef(env, a) {
  const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM referidos WHERE referidor_id = ?").bind(a.id).first();
  return { codigo: codigoRef(a), liga: `teacherdiego.com/r/${codigoRef(a)}`, inscritos: n?.n || 0 };
}
