// Recordatorios por correo (11 dic 2026, pedido de Sebas): corre una vez al día (cron en wrangler.jsonc).
// - Nivel: 30 días y 3 días antes de que se acabe su año → renovar, o subir al siguiente nivel.
// - Suscripción a asesorías: 3 días antes de que se acabe el mes → seguir otro mes por PRECIO_ASESORIAS.
// Cada aviso se manda UNA vez (tabla `recordatorios`, clave con la fecha de vencimiento: si renueva, la clave cambia).
import { NOMBRE_NIVEL, venceNivel } from "./db.js";
import { enviarCorreo } from "./correo.js";
import { hoyLocal, sumarDias } from "./util.js";

const SIGUIENTE = { basico: "intermedio", intermedio: "avanzado", avanzado: null };
const fechaLarga = (f) => new Date(`${f}T12:00:00Z`).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** Lista de avisos que tocan hoy (puro, para probarlo). */
export function avisosDeHoy(compras, hoy) {
  const out = [];
  for (const c of compras) {
    const vence = venceNivel(c.desde);
    for (const dias of [30, 3]) {
      if (vence && sumarDias(hoy, dias) === vence) out.push({ tipo: `nivel${dias}`, clave: `nivel${dias}:${c.alumno_id}:${c.nivel}:${vence}`, c, vence, dias });
    }
    if (c.asesorias_hasta && sumarDias(hoy, 3) === c.asesorias_hasta) {
      out.push({ tipo: "asesorias3", clave: `asesorias3:${c.alumno_id}:${c.nivel}:${c.asesorias_hasta}`, c, vence: c.asesorias_hasta, dias: 3 });
    }
  }
  return out;
}

function correoDe(env, a) {
  const base = `https://${env.DOMINIO || "teacherdiego.com"}`;
  const nombre = String(a.c.nombre || "").split(" ")[0];
  const nivel = NOMBRE_NIVEL[a.c.nivel];
  const btn = (href, t) => `<a href="${href}" style="display:inline-block;background:#C8102E;color:#fff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px;margin:6px 6px 0 0">${t}</a>`;
  const caja = (cuerpo) => `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#13233F;line-height:1.5">
    <p style="font-size:13px;letter-spacing:.12em;color:#C8102E;font-weight:bold;margin:0 0 12px">TEACHER DIEGO · INGLÉS FÁCIL Y RÁPIDO</p>${cuerpo}
    <p style="font-size:13px;color:#5E6677;margin-top:24px">¿Dudas? Responde este correo o escríbele a Teacher Diego por WhatsApp.</p></div>`;
  if (a.tipo === "asesorias3") {
    const precio = Number(env.PRECIO_ASESORIAS || 0);
    return {
      asunto: `${nombre}, tus asesorías en vivo terminan el ${fechaLarga(a.vence)}`,
      html: caja(`<h2 style="margin:0 0 8px">Tus asesorías en vivo terminan en 3 días</h2>
        <p>Hola ${nombre}: tu mes de asesorías con Teacher Diego termina el <b>${fechaLarga(a.vence)}</b>. Si quieres seguir practicando en vivo cada semana, suscríbete otro mes${precio ? ` por <b>$${precio}</b>` : ""}.</p>
        ${btn(`${base}/entrar?nivel=${a.c.nivel}`, "Seguir con mis asesorías")}`),
      texto: `Hola ${nombre}: tu mes de asesorías termina el ${fechaLarga(a.vence)}. Para seguir otro mes entra a ${base}/clases`,
    };
  }
  const sig = SIGUIENTE[a.c.nivel];
  const cuando = a.dias === 30 ? "el próximo mes" : "en 3 días";
  return {
    asunto: `${nombre}, tu acceso al ${nivel} termina ${cuando}`,
    html: caja(`<h2 style="margin:0 0 8px">Tu acceso al ${nivel} termina ${cuando}</h2>
      <p>Hola ${nombre}: tu año en el ${nivel} termina el <b>${fechaLarga(a.vence)}</b>. Después ya no podrás ver tus clases, actividades ni tu libro digital.</p>
      <p>¿Qué sigue para ti?</p>
      ${sig ? btn(`${base}/entrar?nivel=${sig}`, `Subir al ${NOMBRE_NIVEL[sig]}`) : ""}
      ${btn(`${base}/entrar?nivel=${a.c.nivel}`, `Renovar el ${nivel} otro año`)}
      <p style="margin-top:16px">Y si quieres practicar en vivo, también puedes suscribirte a las asesorías semanales con Teacher Diego.</p>`),
    texto: `Hola ${nombre}: tu acceso al ${nivel} termina el ${fechaLarga(a.vence)}. Renueva o sube de nivel en ${base}/clases`,
  };
}

/** Lo llama el cron diario. Devuelve cuántos mandó (para pruebas y registros). */
export async function mandarRecordatorios(env, ms = Date.now()) {
  const hoy = hoyLocal(ms);
  const { results } = await env.DB.prepare(
    `SELECT c.alumno_id, c.nivel, c.desde, c.asesorias_hasta, a.nombre, a.correo
     FROM compras c JOIN alumnos a ON a.id = c.alumno_id WHERE COALESCE(a.baja, 0) = 0 AND COALESCE(a.cortesia, 0) = 0`,
  ).all();
  let n = 0;
  for (const av of avisosDeHoy(results, hoy)) {
    const ya = await env.DB.prepare("INSERT OR IGNORE INTO recordatorios (clave, fecha) VALUES (?, ?)").bind(av.clave, new Date(ms).toISOString()).run();
    if (!ya.meta?.changes) continue; // ya se mandó
    const c = correoDe(env, av);
    await enviarCorreo(env, { para: av.c.correo, asunto: c.asunto, html: c.html, texto: c.texto });
    n++;
  }
  return n;
}
