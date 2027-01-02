// Teacher Diego — plataforma de inglés por niveles (pago único por nivel) (Cloudflare Worker + D1, sin compilación).
// Páginas estáticas en public/ (landing, /entrar, /clases, /admin); todo /api/* lo atiende este Worker.
import { rutaReferido } from "./referidos.js";
import { json, Publico } from "./util.js";
import { asegurarTablas } from "./db.js";
import { rutasAuth, sesionActual } from "./auth.js";
import { rutasAlumno, srcDeLiga } from "./contenido.js";
import { rutasAdmin } from "./admin.js";
import { rutasPago, avisoMP, precios } from "./mp.js";
import { rutasUbicacion } from "./ubicacion.js";
import { reproductor } from "./stream.js";
import { mandarRecordatorios } from "./recordatorios.js";

const SEGURIDAD = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin", // Vimeo revisa el dominio de origen: no quitar
  "X-Frame-Options": "DENY",
};

import { paginaVerificar } from "./certificado.js";
import { servirJuego, paginaReto, paginaJuegosGratis, juegosGratis } from "./juegos.js";
import { servirMaterial } from "./material.js";

export default {
  // Recordatorios de vencimiento (nivel y asesorías) una vez al día.
  async scheduled(evento, env, ctx) {
    ctx.waitUntil((async () => { await asegurarTablas(env); await mandarRecordatorios(env); })());
  },
  async fetch(request, env) {
    const url = new URL(request.url);

    // www y dominios viejos → dominio principal (cuando DOMINIO esté puesto).
    if (env.DOMINIO && url.hostname !== env.DOMINIO && (url.hostname === `www.${env.DOMINIO}` || String(env.REDIRIGIR || "").split(",").map((x) => x.trim()).includes(url.hostname))) {
      url.hostname = env.DOMINIO;
      return Response.redirect(url.toString(), 301);
    }

    // Liga de referido (12 dic 2026): teacherdiego.com/r/ANA23 → guarda quién lo recomendó y manda a la portada.
    if (url.pathname.startsWith("/r/")) {
      await asegurarTablas(env);
      const r = await rutaReferido(request, env, url);
      if (r) return r;
    }
    // Liga corta de la asesoría (11 dic 2026, Diego): teacherdiego.com/asesoria → su Zoom, SOLO para quien tiene la suscripción
    // vigente (o admin). Así la liga es bonita y no se puede pasar a quien no paga. Sin sesión → entrar; sin suscripción → a suscribirse.
    if (/^\/(asesoria|asesorias)\/?$/.test(url.pathname)) {
      await asegurarTablas(env);
      const r = await sesionActual(env, request);
      const ir = (u) => new Response(null, { status: 302, headers: { Location: u, "Cache-Control": "no-store" } });
      if (!r) return ir(`${url.origin}/entrar?volver=asesoria`);
      const conAses = Object.entries(r.niveles).filter(([, n]) => n.asesorias).map(([k]) => k);
      if (!conAses.length) return ir(`${url.origin}/clases`);
      const { results } = await env.DB.prepare("SELECT nivel, liga FROM asesorias WHERE liga IS NOT NULL AND liga <> ''").all();
      const a = results.find((x) => conAses.includes(x.nivel)) || (r.admin ? results[0] : null);
      return ir(a?.liga || `${url.origin}/clases`);
    }

    // Verificar un certificado (27 dic 2026): teacherdiego.com/certificado/TD-B12-345
    const cv = /^\/certificado\/([A-Za-z0-9-]{4,40})\/?$/.exec(url.pathname);
    if (cv) { await asegurarTablas(env); return paginaVerificar(env, cv[1]); }

    // Minijuegos (30 dic 2026): el .html del juego, solo para quien tiene el nivel y solo dentro de un iframe de este sitio.
    const jv = /^\/juegos\/(\d+)\/?$/.exec(url.pathname);
    if (jv) { await asegurarTablas(env); return servirJuego(env, await sesionActual(env, request), jv[1]); }

    // Material descargable del tema (31 dic 2026): PDF para ver o imprimir; ?bajar=1 lo descarga.
    const mv = /^\/material\/(\d+)(?:\/[^/]*)?\/?$/.exec(url.pathname);
    if (mv) { await asegurarTablas(env); return servirMaterial(env, await sesionActual(env, request), mv[1], url); }

    // Juegos gratis para todos (2 ene 2027): teacherdiego.com/juegos
    if (url.pathname === "/juegos" || url.pathname === "/juegos/") { await asegurarTablas(env); return paginaJuegosGratis(env, url); }

    // Reto de un juego (30 dic 2026): teacherdiego.com/reto/1/ANA23 → el amigo juega sin cuenta y compara con Ana.
    const rt = /^\/reto\/(\d+)(?:\/([A-Za-z0-9]{2,14}))?\/?$/.exec(url.pathname);
    if (rt) { await asegurarTablas(env); return paginaReto(env, request, url, rt[1], rt[2]); }

    // Liga corta de la clase en vivo (para imágenes y redes): teacherdiego.com/clase → liga de Zoom de Diego (var CLASE_EN_VIVO).
    if (/^\/(clase|envivo|zoom)\/?$/.test(url.pathname)) {
      if (env.CLASE_EN_VIVO) return new Response(null, { status: 302, headers: { Location: env.CLASE_EN_VIVO, "Cache-Control": "no-store" } });
      return Response.redirect(`${url.origin}/#clase-gratis`, 302);
    }

    if (!url.pathname.startsWith("/api/")) {
      const res = await env.ASSETS.fetch(request);
      const out = new Response(res.body, res);
      for (const [k, v] of Object.entries(SEGURIDAD)) out.headers.set(k, v);
      if (/^\/(clases|admin|entrar|manual|ubicacion)(\.html)?$/.test(url.pathname)) out.headers.set("Cache-Control", "no-store");
      return out;
    }

    try {
      await asegurarTablas(env);
      if (url.pathname === "/api/mp/aviso" && request.method === "POST") return await avisoMP(request, env, url);
      // Datos públicos de la landing (precios y WhatsApp salen de wrangler.jsonc, un solo lugar).
      if (url.pathname === "/api/publico" && request.method === "GET") {
        const jg = (await juegosGratis(env).catch(() => [])).length;
        return json({ precios: precios(env), whatsapp: env.WHATSAPP || "", pago_en_linea: !!env.MP_ACCESS_TOKEN, transferencia: !!env.TRANSFERENCIA_CLABE, clase_en_vivo: !!env.CLASE_EN_VIVO, tiktok: env.TIKTOK || "", juegos_gratis: jg }, 200, { "Cache-Control": "public, max-age=60" });
      }

      // Examen de ubicación y clase gratis: sin cuenta.
      const ub = await rutasUbicacion(request, env, url);
      if (ub) return ub;
      if (url.pathname === "/api/clase-gratis" && request.method === "GET") return await claseGratis(env);

      const auth = await rutasAuth(request, env, url);
      if (auth) return auth;

      const r = await sesionActual(env, request);
      if (!r) throw new Publico("Tu sesión se cerró (entraste en otro dispositivo o ya venció). Entra de nuevo con tu correo.", 401, "sin_sesion");

      if (url.pathname.startsWith("/api/admin/")) return await rutasAdmin(request, env, url, r);
      if (url.pathname.startsWith("/api/pago/")) {
        const p = await rutasPago(request, env, url, r);
        if (p) return p;
      }
      const a = await rutasAlumno(request, env, url, r);
      if (a) return a;
      throw new Publico("No encontrado.", 404);
    } catch (e) {
      if (e instanceof Publico) return json({ error: e.message, ...(e.codigo ? { codigo: e.codigo } : {}) }, e.status);
      console.error("api", e);
      return json({ error: "Algo salió mal. Intenta de nuevo en un momento." }, 500);
    }
  },
};

/** La clase de introducción (tema marcado como gratis): la ve cualquiera en la página, sin cuenta. */
async function claseGratis(env) {
  const v = await env.DB.prepare(
    `SELECT v.* FROM videos v JOIN modulos mo ON mo.id = v.modulo_id
     WHERE mo.gratis = 1 AND mo.publicado = 1 AND v.publicado = 1 AND (v.stream_uid IS NULL OR v.stream_listo = 1)
     ORDER BY mo.orden, v.orden, v.id LIMIT 1`,
  ).first();
  if (!v) return json({ video: null });
  const src = v.stream_uid ? await reproductor(env, v.stream_uid)
    : srcDeLiga(v);
  return json({ video: { titulo: v.titulo, minutos: v.minutos, src } }, 200, { "Cache-Control": "no-store" });
}
