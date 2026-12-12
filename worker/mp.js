// Mercado Pago: pago único por nivel con Checkout Pro (/checkout/preferences).
// Flujo: el alumno elige un nivel → creamos una "preferencia" → lo mandamos al checkout de MP (init_point) →
// MP avisa (webhook /api/mp/aviso, tipo "payment") → si el pago está aprobado se registra la compra una sola vez.
// Conceptos: "nivel" (el nivel por un año desde el 10 dic 2026; desde el 8 dic ya NO incluye asesorías) y "asesorias"
// (suscripción de 1 mes a las asesorías en vivo de un nivel que ya compró; $200).
// Secrets: MP_ACCESS_TOKEN (Access Token de producción de la app de Diego) y MP_WEBHOOK_SECRET (clave secreta de Webhooks).
import { premiarReferido } from "./referidos.js";
import { json, Publico, leerJson, iso, hoyLocal, sumarMeses, hmacHex } from "./util.js";
import { NIVELES, NOMBRE_NIVEL, esNivel, venceNivel } from "./db.js";

const API = "https://api.mercadopago.com";
export const CONCEPTOS = ["nivel", "asesorias", "combo"];
// combo (30 nov 2026, idea de Diego): Intermedio + Básico a mitad de precio, para quien va al Intermedio sin tener el Básico.

export const precioDe = (env, concepto) => {
  const nivel = Number(env.PRECIO_NIVEL) || 0;
  if (concepto === "asesorias") return Number(env.PRECIO_ASESORIAS) || 0;
  if (concepto === "combo") return nivel ? nivel + Math.round(nivel / 2) : 0;
  return nivel;
};
export const precios = (env) => ({ nivel: precioDe(env, "nivel"), asesorias: precioDe(env, "asesorias"), combo: precioDe(env, "combo") });
export const nombreConcepto = (concepto, nivel) =>
  concepto === "asesorias" ? `Suscripción mensual a las asesorías en vivo · ${NOMBRE_NIVEL[nivel]}`
    : concepto === "combo" ? "Nivel Intermedio + Nivel Básico a mitad de precio" : `Nivel ${NOMBRE_NIVEL[nivel]}`;

async function mp(env, path, opts = {}) {
  if (!env.MP_ACCESS_TOKEN) throw new Publico("El pago en línea todavía no está listo. Escríbenos por WhatsApp.", 503, "sin_mp");
  const res = await fetch(`${API}${path}`, {
    ...opts,
    headers: { Authorization: `Bearer ${env.MP_ACCESS_TOKEN}`, "Content-Type": "application/json", ...(opts.headers || {}) },
  });
  const datos = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error("mercadopago", path, res.status, JSON.stringify(datos).slice(0, 500));
    throw new Publico("Mercado Pago no respondió bien. Intenta de nuevo en un momento.", 502, "mp_error");
  }
  return datos;
}

/** external_reference = "alumno:<id>:<concepto>:<nivel>" */
export const referencia = (id, concepto, nivel) => `alumno:${id}:${concepto}:${nivel}`;
export function leerReferencia(ref) {
  const m = /^alumno:(\d+):(nivel|asesorias|combo):(basico|intermedio|avanzado)$/.exec(String(ref || ""));
  return m ? { id: Number(m[1]), concepto: m[2], nivel: m[3] } : null;
}

/**
 * Registra una compra una sola vez por id de pago (MP o manual).
 * - nivel / combo: el nivel queda por un año + un mes gratis de asesorías (12 dic 2026; antes sin asesorías). Si ya lo
 *   tenía y se le venció, la compra le abre otro año desde hoy.
 * - asesorias: suma un mes desde el fin de su mes actual (o desde hoy si no tenía o ya había terminado). Solo si tiene el nivel.
 */
export async function registrarCompra(env, { alumnoId, concepto, nivel, pagoId, monto = null, fecha = iso(), detalle = null, nota = null }) {
  if (!esNivel(nivel) || !CONCEPTOS.includes(concepto)) return "concepto inválido";
  if (concepto === "combo") nivel = "intermedio";
  const tiene = await env.DB.prepare("SELECT * FROM compras WHERE alumno_id = ? AND nivel = ?").bind(alumnoId, nivel).first();
  if (concepto === "asesorias" && (!tiene || venceNivel(tiene.desde) < hoyLocal())) return "sin nivel";
  const r = await env.DB.prepare("INSERT OR IGNORE INTO pagos (alumno_id, mp_id, monto, estado, fecha, detalle, concepto, nota) VALUES (?, ?, ?, 'aprobado', ?, ?, ?, ?)")
    .bind(alumnoId, String(pagoId), monto, fecha, detalle, `${concepto}:${nivel}`, nota).run();
  if (!(r?.meta?.changes ?? r?.changes)) return "repetido";
  if (concepto === "asesorias") await sumarMesAsesorias(env, tiene, alumnoId, nivel);
  else {
    await darNivel(env, alumnoId, nivel);
    if (concepto === "combo") await darNivel(env, alumnoId, "basico");
    // 12 dic 2026 (Diego): cada nivel comprado trae UN MES GRATIS de asesorías semanales (var MES_GRATIS_ASESORIAS = "0" lo apaga).
    if (env.MES_GRATIS_ASESORIAS !== "0") await mesGratisAsesorias(env, alumnoId, nivel);
    // Referidos (12 dic 2026): quien lo recomendó gana 1 mes gratis de asesorías; y si él tenía meses ganados guardados, se le suman.
    await premiarReferido(env, alumnoId).catch((e) => console.error("referidos", e));
  }
  return "ok";
}

/** Nivel nuevo: un año desde hoy, sin asesorías. Si ya lo tenía vigente no cambia; si se le venció, otro año desde hoy. */
async function darNivel(env, alumnoId, nivel) {
  const hoy = hoyLocal();
  await env.DB.prepare("INSERT OR IGNORE INTO compras (alumno_id, nivel, desde, asesorias_hasta) VALUES (?, ?, ?, NULL)").bind(alumnoId, nivel, hoy).run();
  const c = await env.DB.prepare("SELECT desde FROM compras WHERE alumno_id = ? AND nivel = ?").bind(alumnoId, nivel).first();
  if (c?.desde && venceNivel(c.desde) < hoy) await env.DB.prepare("UPDATE compras SET desde = ? WHERE alumno_id = ? AND nivel = ?").bind(hoy, alumnoId, nivel).run();
}

/** Mes gratis de asesorías al comprar el nivel: hasta un mes desde hoy (si ya tenía más, no se le quita nada). */
async function mesGratisAsesorias(env, alumnoId, nivel) {
  const hasta = sumarMeses(hoyLocal(), 1);
  await env.DB.prepare("UPDATE compras SET asesorias_hasta = ? WHERE alumno_id = ? AND nivel = ? AND (asesorias_hasta IS NULL OR asesorias_hasta < ?)")
    .bind(hasta, alumnoId, nivel, hasta).run();
}

/** Suscripción a asesorías: un mes desde que se acaba la actual (o desde hoy). */
async function sumarMesAsesorias(env, tiene, alumnoId, nivel) {
  const hoy = hoyLocal();
  const base = tiene.asesorias_hasta && tiene.asesorias_hasta >= hoy ? tiene.asesorias_hasta : hoy;
  await env.DB.prepare("UPDATE compras SET asesorias_hasta = ? WHERE alumno_id = ? AND nivel = ?").bind(sumarMeses(base, 1), alumnoId, nivel).run();
}

/** Crea la preferencia de Checkout Pro y regresa la liga de pago. */
/** Revisa que el alumno pueda comprar eso y devuelve el nivel real (combo → intermedio) y el monto. */
function validarCompra(env, r, concepto, nivel) {
  if (!esNivel(nivel)) throw new Publico("Elige un nivel.");
  if (!CONCEPTOS.includes(concepto)) throw new Publico("¿Qué quieres pagar?");
  if (concepto === "combo") {
    nivel = "intermedio";
    if (r.niveles.intermedio?.comprado) throw new Publico("Ya tienes el Intermedio.", 409, "ya_tiene");
    if (r.niveles.basico?.comprado) throw new Publico("Ya tienes el Básico: compra solo el Intermedio.", 409, "ya_tiene");
  }
  const n = r.niveles[nivel];
  // 12 dic 2026 (Diego): el Avanzado todavía no se vende en línea. Se ve, pero primero van Básico e Intermedio;
  // quien ya tiene los dos le escribe a Diego y él lo registra en el panel. Renovarlo (si ya lo tuvo) sí se puede.
  if (concepto === "nivel" && nivel === "avanzado" && !n?.comprado && !n?.vencido)
    throw new Publico("Para el Avanzado primero necesitas el Básico y el Intermedio. Si ya los tienes, escríbele a Teacher Diego por WhatsApp.", 409, "avanzado_cerrado");
  if (concepto === "nivel" && n?.comprado) throw new Publico("Ya tienes este nivel vigente. Si quieres asesorías en vivo, suscríbete.", 409, "ya_tiene");
  if (concepto === "asesorias" && !n?.comprado) throw new Publico("Las asesorías son para alumnos del nivel: primero compra el nivel.", 409, "sin_nivel");
  const monto = precioDe(env, concepto);
  if (!monto) throw new Publico("Todavía no hay precio para esto. Escríbenos por WhatsApp.", 503, "sin_precio");
  return { nivel, monto };
}

/** Datos de la cuenta de Diego para pagar por transferencia (null si no está configurada). */
export const datosTransferencia = (env) => (env.TRANSFERENCIA_CLABE
  ? { beneficiario: env.TRANSFERENCIA_BENEFICIARIO || "", clabe: env.TRANSFERENCIA_CLABE, banco: env.TRANSFERENCIA_BANCO || "" } : null);

/** El alumno avisa que transfirió: queda pendiente hasta que Diego lo confirma en el panel. Un aviso por lo mismo. */
export async function avisarTransferencia(env, r, concepto, nivel) {
  if (!datosTransferencia(env)) throw new Publico("El pago por transferencia no está disponible. Escríbenos por WhatsApp.", 503, "sin_transferencia");
  if (!CONCEPTOS.includes(concepto)) throw new Publico("¿Qué quieres pagar?");
  const v = validarCompra(env, r, concepto, nivel);
  const ya = await env.DB.prepare("SELECT id FROM transferencias WHERE alumno_id = ? AND concepto = ? AND nivel = ? AND estado = 'pendiente'")
    .bind(r.a.id, concepto, v.nivel).first();
  const id = ya?.id ?? (await env.DB.prepare("INSERT INTO transferencias (alumno_id, concepto, nivel, monto, fecha) VALUES (?, ?, ?, ?, ?) RETURNING id")
    .bind(r.a.id, concepto, v.nivel, v.monto, iso()).first()).id;
  return { ok: true, id, monto: v.monto, referencia: `TD${r.a.id}`, concepto: nombreConcepto(concepto, v.nivel) };
}

export async function crearPago(env, r, concepto, nivel, origen) {
  ({ nivel } = validarCompra(env, r, concepto, nivel));
  const monto = precioDe(env, concepto);
  const titulo = `Teacher Diego · ${nombreConcepto(concepto, nivel)}`;
  const pref = await mp(env, "/checkout/preferences", {
    method: "POST",
    body: JSON.stringify({
      items: [{ id: `${concepto}-${nivel}`, title: titulo, quantity: 1, unit_price: monto, currency_id: "MXN" }],
      payer: { email: r.a.correo, name: r.a.nombre },
      external_reference: referencia(r.a.id, concepto, nivel),
      back_urls: { success: `${origen}/clases?pago=listo`, pending: `${origen}/clases?pago=listo`, failure: `${origen}/clases?pago=fallo` },
      auto_return: "approved",
      notification_url: `${origen}/api/mp/aviso?source_news=webhooks`,
      statement_descriptor: "TEACHER DIEGO",
    }),
  });
  return { ok: true, liga: pref.init_point };
}

/** Revisa un pago de MP y, si está aprobado, registra la compra. */
export async function procesarPago(env, pago) {
  const ref = leerReferencia(pago?.external_reference);
  if (!ref) return "sin referencia";
  if (pago.status !== "approved") return `pago ${pago.status || "?"}`;
  const a = await env.DB.prepare("SELECT id FROM alumnos WHERE id = ?").bind(ref.id).first();
  if (!a) return "sin alumno";
  const res = await registrarCompra(env, {
    alumnoId: a.id, concepto: ref.concepto, nivel: ref.nivel, pagoId: `pay:${pago.id}`,
    monto: pago.transaction_amount ?? null, fecha: pago.date_approved || iso(), detalle: "Mercado Pago",
  });
  return `${ref.concepto} ${ref.nivel} alumno ${a.id}: ${res}`;
}

/** Al volver del checkout MP manda ?payment_id=…; además se buscan sus pagos por referencia (por si el aviso no llegó). */
export async function revisarAlumno(env, alumnoId, paymentId = null) {
  let nuevos = 0;
  const revisar = async (p) => { if ((await procesarPago(env, p)).endsWith(": ok")) nuevos++; };
  if (paymentId && /^\d{1,20}$/.test(String(paymentId))) {
    const p = await mp(env, `/v1/payments/${paymentId}`).catch(() => null);
    if (p && leerReferencia(p.external_reference)?.id === Number(alumnoId)) await revisar(p);
  }
  for (const concepto of CONCEPTOS) {
    for (const nivel of NIVELES) {
      const ref = encodeURIComponent(referencia(alumnoId, concepto, nivel));
      const lista = await mp(env, `/v1/payments/search?external_reference=${ref}&sort=date_created&criteria=desc&limit=20`).catch(() => ({ results: [] }));
      for (const p of lista.results || []) await revisar(p);
    }
  }
  return { ok: true, nuevos };
}

/** Firma de Mercado Pago: x-signature "ts=…,v1=…" sobre "id:<data.id>;request-id:<x-request-id>;ts:<ts>;". */
export async function firmaValida(env, request, dataId) {
  if (!env.MP_WEBHOOK_SECRET) return true; // sin clave configurada no se valida (solo mientras se prueba)
  const partes = Object.fromEntries(String(request.headers.get("x-signature") || "").split(",").map((p) => p.split("=").map((x) => x.trim())));
  if (!partes.ts || !partes.v1) return false;
  const id = /^[a-z0-9]+$/i.test(dataId) ? String(dataId).toLowerCase() : dataId;
  let manifiesto = "";
  if (id) manifiesto += `id:${id};`;
  const req = request.headers.get("x-request-id");
  if (req) manifiesto += `request-id:${req};`;
  manifiesto += `ts:${partes.ts};`;
  return (await hmacHex(env.MP_WEBHOOK_SECRET, manifiesto)) === partes.v1;
}

/** Webhook de MP. Siempre contesta 200 rápido (si no, MP reintenta); lo que pasó queda en mp_avisos. */
export async function avisoMP(request, env, url) {
  const cuerpo = await leerJson(request, 20_000).catch(() => ({}));
  const tipo = cuerpo.type || url.searchParams.get("type") || url.searchParams.get("topic") || "";
  const dataId = String(url.searchParams.get("data.id") || cuerpo?.data?.id || url.searchParams.get("id") || "");
  if (!(await firmaValida(env, request, dataId))) {
    await log(env, tipo, dataId, "firma inválida");
    return json({ ok: false }, 401);
  }
  let resultado = "ignorado";
  try {
    if (tipo === "payment" && /^\d{1,20}$/.test(dataId)) resultado = await procesarPago(env, await mp(env, `/v1/payments/${dataId}`));
  } catch (e) {
    resultado = `error: ${e.message}`;
  }
  await log(env, tipo, dataId, resultado);
  return json({ ok: true });
}

const log = (env, tipo, id, resultado) =>
  env.DB.prepare("INSERT INTO mp_avisos (recibido, tipo, data_id, resultado) VALUES (?, ?, ?, ?)").bind(iso(), tipo, id, String(resultado).slice(0, 300)).run().catch(() => {});

/** Rutas del alumno para pagar: /api/pago/* */
export async function rutasPago(request, env, url, r) {
  const { pathname } = url;
  const m = request.method;
  if (pathname === "/api/pago/crear" && m === "POST") {
    const b = await leerJson(request, 1000);
    return json(await crearPago(env, r, String(b.concepto || "nivel"), String(b.nivel || ""), url.origin));
  }
  if (pathname === "/api/pago/transferencia" && m === "POST") {
    const b = await leerJson(request, 1000);
    return json(await avisarTransferencia(env, r, String(b.concepto || "nivel"), String(b.nivel || "")));
  }
  if (pathname === "/api/pago/revisar" && m === "POST") {
    const b = await leerJson(request, 1000).catch(() => ({}));
    return json(await revisarAlumno(env, r.a.id, b.payment_id));
  }
  return null;
}
