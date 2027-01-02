// Pruebas de la plataforma con D1 simulado: `node --test test/*.test.js`
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import worker from "../worker/index.js";
import { d1Local } from "../herramientas/d1-local.mjs";
import { _reiniciar, proximaAsesoria } from "../worker/db.js";
import { hoyLocal, sumarDias, sumarMeses, hmacHex } from "../worker/util.js";
import { parsear, sinRespuestas, calificar } from "../public/s/formato.js";

let env;
const fetchReal = globalThis.fetch;
beforeEach(() => {
  _reiniciar();
  globalThis.fetch = fetchReal;
  env = {
    DB: d1Local(), DEV_LOCAL: "1", ADMIN_EMAILS: "diego@demo.mx", PRECIO_NIVEL: "400", PRECIO_ASESORIAS: "250", WHATSAPP: "523337081210",
    SIN_CONTENIDO_BASICO: "1", // estas pruebas usan el tema de ejemplo; el Básico real se prueba aparte
    ASSETS: { fetch: async () => new Response("ok") },
  };
});

async function llamar(ruta, { metodo = "GET", datos, cookie, headers = {} } = {}) {
  const res = await worker.fetch(new Request(`http://localhost${ruta}`, {
    method: metodo,
    headers: { ...(datos ? { "Content-Type": "application/json" } : {}), ...(cookie ? { Cookie: cookie } : {}), ...headers },
    body: datos ? JSON.stringify(datos) : undefined,
  }), env);
  const set = res.headers.get("Set-Cookie");
  return { status: res.status, j: await res.json().catch(() => null), cookie: set ? set.split(";")[0] : null };
}

async function entrar(correo, registro = null) {
  const r = registro
    ? await llamar("/api/registro", { metodo: "POST", datos: { ...registro, correo } })
    : await llamar("/api/codigo", { metodo: "POST", datos: { correo } });
  assert.equal(r.status, 200, JSON.stringify(r.j));
  const e = await llamar("/api/entrar", { metodo: "POST", datos: { correo, codigo: r.j.dev_codigo } });
  assert.equal(e.status, 200, JSON.stringify(e.j));
  return e.cookie;
}

test("fechas: sumar meses respeta fin de mes", () => {
  assert.equal(sumarMeses("2026-01-31", 1), "2026-02-28");
  assert.equal(sumarMeses("2026-11-25", 1), "2026-12-25");
  assert.equal(sumarMeses("2026-12-15", 1), "2027-01-15");
});

test("próxima asesoría: mismo día antes de que termine, si no la otra semana", () => {
  // sáb 28 nov 2026 22:00 en Chihuahua = dom 29 nov 04:00 UTC
  const sab22 = Date.parse("2026-11-29T04:00:00Z");
  assert.equal(proximaAsesoria(1, "21:00", sab22), "2026-11-30"); // lunes
  assert.equal(proximaAsesoria(5, "21:00", sab22), "2026-12-04"); // viernes
  const lun2030 = Date.parse("2026-12-01T02:30:00Z"); // lun 30 nov 20:30 local
  assert.equal(proximaAsesoria(1, "21:00", lun2030), "2026-11-30");
  const lun2130 = Date.parse("2026-12-01T03:30:00Z"); // lun 30 nov 21:30 local
  assert.equal(proximaAsesoria(1, "21:00", lun2130), "2026-12-07");
});

test("formato: lee la lección, esconde respuestas y califica", () => {
  const b = parsear("# Hola\n= dog = perro\n= cat = gato\n? She ___ happy. | are | *is\n_ I [am|'m] here and you [are].\n> Tell me about you.");
  assert.deepEqual(b.map((x) => x.t), ["h1", "vocab", "opcion", "huecos", "abierta"]);
  assert.equal(b[1].items.length, 2);
  const pub = JSON.stringify(sinRespuestas(b));
  assert.ok(!pub.includes('"ok"') && !pub.includes("'m"), "no debe mandar respuestas");
  const r = calificar(b, { e1: 1, e2: ["’m", "ARE."] });
  assert.equal(r.aciertos, 3); assert.equal(r.total, 3);
  assert.equal(calificar(b, { e1: 0 }).aciertos, 0);
});

test("registro → sin nivel → pago en efectivo del Básico → ve clase, actividades con intentos y manual", async () => {
  env.MES_GRATIS_ASESORIAS = "0"; // esta prueba revisa la suscripción sola; el mes gratis se prueba aparte
  const c = await entrar("ana@demo.mx", { nombre: "Ana López", whatsapp: "614 111 2233" });
  let yo = await llamar("/api/yo", { cookie: c });
  assert.equal(yo.j.niveles.basico.comprado, false);
  assert.equal(yo.j.precios.nivel, 400);

  let cat = await llamar("/api/catalogo", { cookie: c });
  const basico = cat.j.niveles.find((n) => n.nivel === "basico");
  assert.equal(basico.asesoria.dia, 1);
  assert.equal(basico.asesoria.hora_ini, "20:00");
  const act = basico.temas[0].actividades[0];
  assert.equal((await llamar(`/api/leccion/${act.id}`, { cookie: c })).status, 403);
  assert.equal((await llamar("/api/manual/basico", { cookie: c })).status, 403);

  // Diego registra un pago en efectivo del Básico desde el panel.
  const admin = await entrar("diego@demo.mx");
  let lista = await llamar("/api/admin/alumnos", { cookie: admin });
  assert.equal(lista.j.resumen.sin_compra, 1);
  const ana = lista.j.alumnos.find((a) => a.correo === "ana@demo.mx");
  const renovarSinNivel = await llamar(`/api/admin/alumnos/${ana.id}/pago`, { metodo: "POST", cookie: admin, datos: { concepto: "asesorias", nivel: "basico", monto: 250 } });
  assert.equal(renovarSinNivel.status, 400);
  assert.equal((await llamar(`/api/admin/alumnos/${ana.id}/pago`, { metodo: "POST", cookie: admin, datos: { concepto: "nivel", nivel: "basico", monto: 400, metodo: "efectivo" } })).status, 200);
  await llamar("/api/admin/asesorias/basico", { metodo: "PUT", cookie: admin, datos: { dia: 1, hora_ini: "20:00", hora_fin: "21:00", liga: "https://zoom.us/j/123" } });

  yo = await llamar("/api/yo", { cookie: c });
  assert.equal(yo.j.niveles.basico.comprado, true);
  assert.equal(yo.j.niveles.basico.asesorias, false, "comprar el nivel ya no incluye asesorías (8 dic 2026)");
  assert.equal(yo.j.niveles.basico.asesorias_hasta, null);
  assert.equal(yo.j.niveles.intermedio.comprado, false);
  cat = await llamar("/api/catalogo", { cookie: c });
  assert.equal(cat.j.niveles[0].asesoria.liga, undefined, "sin suscripción no ve la liga");

  // Se suscribe a las asesorías: un mes desde hoy y ya ve la liga.
  await llamar(`/api/admin/alumnos/${ana.id}/pago`, { metodo: "POST", cookie: admin, datos: { concepto: "asesorias", nivel: "basico", monto: 200 } });
  yo = await llamar("/api/yo", { cookie: c });
  assert.equal(yo.j.niveles.basico.asesorias, true);
  assert.equal(yo.j.niveles.basico.asesorias_hasta, sumarMeses(hoyLocal(), 1));

  cat = await llamar("/api/catalogo", { cookie: c });
  assert.equal(cat.j.niveles[0].asesoria.liga, "https://zoom.us/j/123");
  assert.equal(cat.j.niveles[1].asesoria.liga, undefined, "la liga del Intermedio no le llega");

  // Dos intentos: se guardan los dos.
  const l = await llamar(`/api/leccion/${act.id}`, { cookie: c });
  assert.equal(l.status, 200);
  assert.ok(l.j.marca.startsWith("ana@demo.mx"));
  const r1 = await llamar(`/api/leccion/${act.id}/respuestas`, { metodo: "POST", cookie: c, datos: { datos: { e1: 0, e2: 0, e3: ["is", "am"] } } });
  assert.equal(r1.j.resultado.aciertos, 3);
  const r2 = await llamar(`/api/leccion/${act.id}/respuestas`, { metodo: "POST", cookie: c, datos: { datos: { e1: 1, e2: 0, e3: ["is", "am"] } } });
  assert.equal(r2.j.resultado.aciertos, 4);
  assert.equal(r2.j.intentos.length, 2);
  assert.deepEqual(r2.j.intentos.map((x) => x.aciertos), [4, 3]);
  cat = await llamar("/api/catalogo", { cookie: c });
  const a2 = cat.j.niveles[0].temas[0].actividades.find((x) => x.id === act.id);
  assert.equal(a2.intentos, 2); assert.equal(a2.mejor, 100);

  const man = await llamar("/api/manual/basico", { cookie: c });
  assert.equal(man.status, 200);
  assert.equal(man.j.alumno.nombre, "Ana López");
  assert.equal(man.j.partes.length, 1);
  assert.equal((await llamar(`/api/leccion/${act.id}/respuestas`, { metodo: "POST", cookie: c, datos: { datos: {} } })).status, 200);

  // Renovar asesorías suma un mes desde el fin del actual.
  await llamar(`/api/admin/alumnos/${ana.id}/pago`, { metodo: "POST", cookie: admin, datos: { concepto: "asesorias", nivel: "basico", monto: 250 } });
  yo = await llamar("/api/yo", { cookie: c });
  assert.equal(yo.j.niveles.basico.asesorias_hasta, sumarMeses(sumarMeses(hoyLocal(), 1), 1));

  // Asesorías vencidas: conserva el nivel, pierde la liga.
  env.DB._db.prepare("UPDATE compras SET asesorias_hasta = ?").run(sumarDias(hoyLocal(), -1));
  yo = await llamar("/api/yo", { cookie: c });
  assert.equal(yo.j.niveles.basico.comprado, true);
  assert.equal(yo.j.niveles.basico.asesorias, false);
  cat = await llamar("/api/catalogo", { cookie: c });
  assert.equal(cat.j.niveles[0].asesoria.liga, undefined);
  assert.equal((await llamar(`/api/leccion/${act.id}`, { cookie: c })).status, 200);
});

test("alumno normal no entra al panel; una sola sesión por cuenta", async () => {
  await entrar("luis@demo.mx", { nombre: "Luis", whatsapp: "6142223344" });
  const c1 = await entrar("luis@demo.mx");
  assert.equal((await llamar("/api/admin/alumnos", { cookie: c1 })).status, 403);
  const c2 = await entrar("luis@demo.mx");
  assert.equal((await llamar("/api/yo", { cookie: c1 })).status, 401, "la sesión anterior se cierra");
  assert.equal((await llamar("/api/yo", { cookie: c2 })).status, 200);
});

test("correo desconocido pide registro; código equivocado no entra", async () => {
  const r = await llamar("/api/codigo", { metodo: "POST", datos: { correo: "nadie@demo.mx" } });
  assert.equal(r.status, 404); assert.equal(r.j.codigo, "no_encontrado");
  await llamar("/api/registro", { metodo: "POST", datos: { nombre: "Pepe", correo: "pepe@demo.mx", whatsapp: "6140000000" } });
  const e = await llamar("/api/entrar", { metodo: "POST", datos: { correo: "pepe@demo.mx", codigo: "000000" } });
  assert.equal(e.status, 400);
});

test("Mercado Pago: Checkout Pro por nivel; aviso con firma abre el nivel una sola vez y rechaza firma falsa", async () => {
  env.MES_GRATIS_ASESORIAS = "0"; // esta prueba revisa la suscripción sola; el mes gratis se prueba aparte
  env.MP_ACCESS_TOKEN = "TEST-token";
  env.MP_WEBHOOK_SECRET = "secreto";
  const c = await entrar("ana@demo.mx", { nombre: "Ana", whatsapp: "6141112233" });

  globalThis.fetch = async (url, opts = {}) => {
    const u = String(url);
    if (u.endsWith("/checkout/preferences") && opts.method === "POST") {
      const b = JSON.parse(opts.body);
      assert.equal(b.items[0].unit_price, 400);
      assert.equal(b.items[0].currency_id, "MXN");
      assert.equal(b.external_reference, "alumno:1:nivel:intermedio");
      assert.ok(b.notification_url.endsWith("/api/mp/aviso?source_news=webhooks"));
      return Response.json({ id: "pref1", init_point: "https://www.mercadopago.com.mx/checkout/v1/redirect?pref_id=pref1" });
    }
    if (u.endsWith("/v1/payments/777")) return Response.json({ id: 777, status: "approved", transaction_amount: 400, external_reference: "alumno:1:nivel:intermedio" });
    if (u.endsWith("/v1/payments/778")) return Response.json({ id: 778, status: "rejected", transaction_amount: 400, external_reference: "alumno:1:nivel:avanzado" });
    if (u.includes("/v1/payments/search")) return Response.json({ results: [] });
    return Response.json({}, { status: 404 });
  };

  const s = await llamar("/api/pago/crear", { metodo: "POST", cookie: c, datos: { concepto: "nivel", nivel: "intermedio" } });
  assert.equal(s.status, 200, JSON.stringify(s.j));
  assert.ok(s.j.liga.includes("pref1"));
  assert.equal((await llamar("/api/pago/crear", { metodo: "POST", cookie: c, datos: { concepto: "asesorias", nivel: "intermedio" } })).j.codigo, "sin_nivel");

  const firmar = async (id, ts = "1700000000", req = "req-1") => ({ "x-signature": `ts=${ts},v1=${await hmacHex("secreto", `id:${id};request-id:${req};ts:${ts};`)}`, "x-request-id": req });
  const falsa = await llamar("/api/mp/aviso?type=payment&data.id=777", { metodo: "POST", datos: { type: "payment", data: { id: "777" } }, headers: { "x-signature": "ts=1,v1=abc", "x-request-id": "x" } });
  assert.equal(falsa.status, 401);
  assert.equal((await llamar("/api/yo", { cookie: c })).j.niveles.intermedio.comprado, false);

  for (let i = 0; i < 2; i++) {
    const ok = await llamar("/api/mp/aviso?type=payment&data.id=777", { metodo: "POST", datos: { type: "payment", data: { id: "777" } }, headers: await firmar("777") });
    assert.equal(ok.status, 200);
  }
  await llamar("/api/mp/aviso?type=payment&data.id=778", { metodo: "POST", datos: { type: "payment", data: { id: "778" } }, headers: await firmar("778") });
  const yo = await llamar("/api/yo", { cookie: c });
  assert.equal(yo.j.niveles.intermedio.comprado, true);
  assert.equal(yo.j.niveles.avanzado.comprado, false, "pago rechazado no abre");
  assert.equal(yo.j.niveles.intermedio.asesorias_hasta, null, "el nivel no trae asesorías");
  const pagos = env.DB._db.prepare("SELECT * FROM pagos").all();
  assert.equal(pagos.length, 1);
  assert.equal(pagos[0].concepto, "nivel:intermedio");

  // Ya tiene el nivel: no lo deja comprar dos veces; renovar asesorías sí.
  assert.equal((await llamar("/api/pago/crear", { metodo: "POST", cookie: c, datos: { concepto: "nivel", nivel: "intermedio" } })).j.codigo, "ya_tiene");

  // Al volver del checkout con payment_id también se registra (si el aviso no llegó). Otro alumno no puede usar ese pago.
  const c2 = await entrar("beto@demo.mx", { nombre: "Beto", whatsapp: "6149990000" });
  await llamar("/api/pago/revisar", { metodo: "POST", cookie: c2, datos: { payment_id: "777" } });
  assert.equal((await llamar("/api/yo", { cookie: c2 })).j.niveles.intermedio.comprado, false);
});

test("sin Mercado Pago no deja pagar en línea (el front manda a WhatsApp)", async () => {
  const c = await entrar("ana@demo.mx", { nombre: "Ana", whatsapp: "6141112233" });
  const r = await llamar("/api/pago/crear", { metodo: "POST", cookie: c, datos: { concepto: "nivel", nivel: "basico" } });
  assert.equal(r.status, 503); assert.equal(r.j.codigo, "sin_mp");
  const p = await llamar("/api/publico");
  assert.equal(p.j.pago_en_linea, false);
  assert.equal(p.j.whatsapp, "523337081210");
});

test("cortesía ve los 3 niveles; baja no entra", async () => {
  const c = await entrar("maria@demo.mx", { nombre: "María", whatsapp: "6145556677" });
  env.DB._db.prepare("UPDATE alumnos SET cortesia = 1 WHERE correo = 'maria@demo.mx'").run();
  const yo = await llamar("/api/yo", { cookie: c });
  assert.ok(["basico", "intermedio", "avanzado"].every((n) => yo.j.niveles[n].comprado));
  env.DB._db.prepare("UPDATE alumnos SET baja = 1 WHERE correo = 'maria@demo.mx'").run();
  assert.equal((await llamar("/api/yo", { cookie: c })).status, 401);
});

test("panel: crea tema en Intermedio, clase con liga de Vimeo, examen y manual", async () => {
  const admin = await entrar("diego@demo.mx");
  assert.equal((await llamar("/api/admin/modulos", { metodo: "POST", cookie: admin, datos: { titulo: "Tema 1 · Past simple", nivel: "intermedio", orden: 1 } })).status, 200);
  const cont0 = await llamar("/api/admin/contenido", { cookie: admin });
  const tema = cont0.j.modulos.find((x) => x.titulo === "Tema 1 · Past simple");
  assert.equal(tema.nivel, "intermedio");
  const v = await llamar("/api/admin/videos", { metodo: "POST", cookie: admin, datos: { modulo_id: tema.id, titulo: "Clase", liga: "https://vimeo.com/123456789/abcdef1234" } });
  assert.equal(v.status, 200, JSON.stringify(v.j));
  const malo = await llamar("/api/admin/videos", { metodo: "POST", cookie: admin, datos: { modulo_id: tema.id, titulo: "X", liga: "https://youtube.com/watch?v=1" } });
  assert.equal(malo.status, 400);
  assert.equal((await llamar("/api/admin/lecciones", { metodo: "POST", cookie: admin, datos: { modulo_id: tema.id, titulo: "Examen", tipo: "examen", texto: "? I ___ tired. | *was | were" } })).status, 200);
  assert.equal((await llamar("/api/admin/lecciones", { metodo: "POST", cookie: admin, datos: { modulo_id: tema.id, titulo: "Manual", tipo: "manual", texto: "# Past simple\nExplicación." } })).status, 200);
  const cont = await llamar("/api/admin/contenido", { cookie: admin });
  const m = cont.j.modulos.find((x) => x.id === tema.id);
  assert.equal(m.videos[0].vimeo_id, "123456789");
  assert.deepEqual(m.lecciones.map((l) => l.tipo).sort(), ["examen", "manual"]);
  const ases = await llamar("/api/admin/asesorias", { cookie: admin });
  assert.deepEqual(ases.j.asesorias.map((a) => a.dia), [1, 3, 5]);
  assert.equal((await llamar("/api/admin/asesorias/basico", { metodo: "PUT", cookie: admin, datos: { dia: 1, liga: "zoom.us/j/1" } })).status, 400);
});

test("contenido del Básico: se carga una sola vez (intro gratis + 12 temas, 3 actividades y examen cada uno) y quita el ejemplo", async () => {
  delete env.SIN_CONTENIDO_BASICO;
  const admin = await entrar("diego@demo.mx");
  await llamar("/api/admin/alumnos", { cookie: admin });
  _reiniciar(); // otra "instancia": no debe volver a cargar
  const cont = await llamar("/api/admin/contenido", { cookie: admin });
  const temas = cont.j.modulos.filter((m) => m.nivel === "basico");
  assert.equal(temas.length, 14);
  const final = temas[13];
  assert.equal(final.titulo, "Examen final · Básico");
  assert.equal(final.lecciones.length, 1);
  assert.equal(final.lecciones[0].tipo, "examen");
  assert.ok(!temas.some((t) => t.titulo === "Tema 1 · Ejemplo"));
  // 10 dic 2026: sin clase gratis; Easy English es la introducción (no cuenta) y los temas van del 1 al 12.
  assert.equal(temas[0].titulo, "Introducción · Easy English: el inglés es fácil");
  assert.ok(temas.every((t) => !t.gratis));
  assert.equal(temas[1].titulo, "Tema 1 · Estructura del inglés");
  assert.equal(temas[11].titulo, "Tema 11 · Verbo VIP (Be)");
  assert.equal(temas[12].titulo, "Tema 12 · The Boss: perfecto continuo");
  for (const t of temas.slice(1, 13)) {
    assert.equal(t.lecciones.filter((l) => l.tipo === "actividad").length, 3, t.titulo);
    assert.equal(t.lecciones.filter((l) => l.tipo === "examen").length, 1, t.titulo);
  }
});

test("sin clase gratis (10 dic 2026): nadie ve un video sin tener el nivel", async () => {
  delete env.SIN_CONTENIDO_BASICO;
  const admin = await entrar("diego@demo.mx");
  const temas = (await llamar("/api/admin/contenido", { cookie: admin })).j.modulos;
  await llamar("/api/admin/videos", { metodo: "POST", cookie: admin, datos: { modulo_id: temas[0].id, titulo: "Easy English", liga: "https://vimeo.com/123456789" } });
  assert.equal((await llamar("/api/clase-gratis")).j.video, null);
  const c = await entrar("pedro@demo.mx", { nombre: "Pedro", whatsapp: "6140000000" });
  const cat = await llamar("/api/catalogo", { cookie: c });
  const t1 = cat.j.niveles[0].temas[0];
  assert.equal(t1.gratis, false);
  assert.equal((await llamar(`/api/video/${t1.videos[0].id}`, { cookie: c })).status, 403);
});

test("acceso por un año (10 dic 2026): al vencer ya no ve el nivel y puede volver a comprarlo", async () => {
  const c = await entrar("ana@demo.mx", { nombre: "Ana", whatsapp: "6141112233" });
  const hace = (d) => new Date(Date.now() - 6 * 3600e3 - d * 864e5).toISOString().slice(0, 10);
  env.DB._db.prepare("INSERT INTO compras (alumno_id, nivel, desde, asesorias_hasta) VALUES (1, 'basico', ?, NULL)").run(hace(364));
  let yo = await llamar("/api/yo", { cookie: c });
  assert.equal(yo.j.niveles.basico.comprado, true);
  env.DB._db.prepare("UPDATE compras SET desde = ? WHERE alumno_id = 1").run(hace(366));
  yo = await llamar("/api/yo", { cookie: c });
  assert.equal(yo.j.niveles.basico.comprado, false);
  assert.equal(yo.j.niveles.basico.vencido, true);
  const admin = await entrar("diego@demo.mx");
  const r = await llamar("/api/admin/alumnos/1/pago", { metodo: "POST", cookie: admin, datos: { concepto: "nivel", nivel: "basico", monto: 400 } });
  assert.equal(r.status, 200, JSON.stringify(r.j));
  yo = await llamar("/api/yo", { cookie: c });
  assert.equal(yo.j.niveles.basico.comprado, true);
  assert.equal(yo.j.niveles.basico.desde, hace(0));
});

test("manual PDF: solo quien tiene el nivel; lleva su nombre al pie", async () => {
  const c = await entrar("ana@demo.mx", { nombre: "Ana López", whatsapp: "6141112233" });
  const sin = await worker.fetch(new Request("http://localhost/api/manual/basico.pdf", { headers: { Cookie: c } }), env);
  assert.equal(sin.status, 403);
  env.DB._db.prepare("INSERT INTO compras (alumno_id, nivel, desde, asesorias_hasta) VALUES (1, 'basico', ?, ?)").run(hoyLocal(), hoyLocal());
  const res = await worker.fetch(new Request("http://localhost/api/manual/basico.pdf", { headers: { Cookie: c } }), env);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("Content-Type"), "application/pdf");
  assert.ok(res.headers.get("Content-Disposition").includes("Ana Lopez"));
  const txt = Buffer.from(await res.arrayBuffer()).toString("latin1");
  assert.ok(txt.startsWith("%PDF"));
  assert.ok(txt.includes("Uso personal de Ana L\xf3pez \\(ana@demo.mx\\)"));
  assert.ok(!txt.includes("@@TDNOMBRE@@"));
});

test("examen de ubicación: pide nombre y correo, guarda el prospecto y manda el resultado por correo; alto → Intermedio, bajo → Básico; nunca Avanzado", async () => {
  const { PREGUNTAS } = await import("../worker/ubicacion.js");
  const g = await llamar("/api/ubicacion");
  assert.equal(g.j.preguntas.length, PREGUNTAS.length);
  assert.ok(g.j.preguntas.every((p) => !("ok" in p) && !("area" in p)));
  const todas = Object.fromEntries(PREGUNTAS.map((p) => [p.id, p.ok]));

  // Sin nombre o sin correo no hay resultado.
  assert.equal((await llamar("/api/ubicacion", { metodo: "POST", datos: { respuestas: todas, correo: "ana@demo.mx" } })).j.codigo, "falta_nombre");
  assert.equal((await llamar("/api/ubicacion", { metodo: "POST", datos: { respuestas: todas, nombre: "Ana" } })).j.codigo, "falta_correo");
  assert.equal((await llamar("/api/ubicacion", { metodo: "POST", datos: { respuestas: todas, nombre: "Ana", correo: "ana@demo.mx", whatsapp: "123" } })).j.codigo, "whatsapp");

  // Con Resend: le llega su correo con su resultado.
  env.RESEND_API_KEY = "re_test";
  const correos = [];
  globalThis.fetch = async (url, opts) => { if (String(url).includes("resend")) { correos.push(JSON.parse(opts.body)); return Response.json({ id: "x" }); } return Response.json({}); };
  const alto = await llamar("/api/ubicacion", { metodo: "POST", datos: { respuestas: todas, nombre: "Ana López", correo: "ANA@demo.mx", whatsapp: "33 3708 1210" } });
  assert.equal(alto.j.porcentaje, 100); assert.equal(alto.j.nivel, "intermedio"); assert.deepEqual(alto.j.repasar, []);
  assert.equal(alto.j.correo_enviado, true);
  assert.equal(correos.length, 1);
  assert.deepEqual(correos[0].to, ["ana@demo.mx"]);
  assert.ok(correos[0].subject.startsWith("Ana, tu resultado: 100%"));
  assert.ok(correos[0].html.includes("nivel=intermedio"));

  const mitad = Object.fromEntries(PREGUNTAS.map((p, i) => [p.id, i % 2 ? p.ok : (p.ok + 1) % p.ops.length]));
  // WhatsApp obligatorio (10 dic 2026).
  assert.equal((await llamar("/api/ubicacion", { metodo: "POST", datos: { respuestas: mitad, nombre: "Luis", correo: "luis@demo.mx" } })).j.codigo, "whatsapp");
  const bajo = await llamar("/api/ubicacion", { metodo: "POST", datos: { respuestas: mitad, nombre: "Luis", correo: "luis@demo.mx", whatsapp: "6141234567" } });
  assert.equal(bajo.j.nivel, "basico");
  assert.ok(correos[1].html.includes("nivel=basico"));
  // En qué se equivocó: la pregunta, lo que contestó y el tema del Básico, NUNCA la respuesta correcta.
  assert.deepEqual(alto.j.errores, []);
  assert.equal(bajo.j.errores.length, Math.ceil(PREGUNTAS.length / 2));
  const e0 = bajo.j.errores[0], p0 = PREGUNTAS[0];
  assert.equal(e0.q, p0.q); assert.equal(e0.tuya, p0.ops[(p0.ok + 1) % p0.ops.length]); assert.equal(e0.tema, "Tema 1 · Estructura del inglés");
  assert.ok(bajo.j.errores.every((e) => Object.keys(e).sort().join() === "q,tema,tuya"));
  assert.ok(!correos[1].html.includes(`>${p0.ops[p0.ok]}<`) && correos[1].html.includes("En qué te equivocaste"));
  const filas = env.DB._db.prepare("SELECT * FROM ubicacion ORDER BY id").all();
  assert.equal(filas.length, 2);
  assert.equal(filas[0].correo, "ana@demo.mx"); assert.equal(filas[0].whatsapp, "3337081210"); assert.equal(filas[0].enviado, 1);
  assert.equal(filas[1].whatsapp, "6141234567");
  // Se guardan sus respuestas y Diego las ve en el panel (con la correcta).
  assert.ok(JSON.parse(filas[1].respuestas)[PREGUNTAS[0].id] !== undefined);

  // Prospectos en el panel (marca si ya es alumno).
  delete env.RESEND_API_KEY; // en pruebas el código de entrada sale en la respuesta solo sin Resend
  const admin = await entrar("diego@demo.mx");
  await entrar("luis@demo.mx", { nombre: "Luis", whatsapp: "6141234567" });
  const pr = await llamar("/api/admin/prospectos", { cookie: admin });
  assert.equal(pr.j.prospectos.length, 2);
  assert.ok(pr.j.prospectos.find((p) => p.correo === "luis@demo.mx").alumno_id);

  // Tope por correo al día.
  const luis = { respuestas: mitad, nombre: "Luis", correo: "luis@demo.mx", whatsapp: "6141234567" };
  for (let i = 0; i < 4; i++) await llamar("/api/ubicacion", { metodo: "POST", datos: luis });
  assert.equal((await llamar("/api/ubicacion", { metodo: "POST", datos: luis })).j.codigo, "muchos");

  // Detalle para Diego: cada pregunta con lo que contestó y la correcta.
  const id = pr.j.prospectos.find((p) => p.correo === "luis@demo.mx").id;
  const det = await llamar(`/api/admin/prospectos/${id}`, { cookie: admin });
  assert.equal(det.j.preguntas.length, PREGUNTAS.length);
  assert.equal(det.j.preguntas.filter((p) => !p.bien).length, bajo.j.errores.length);
  assert.equal(det.j.preguntas[0].ok, PREGUNTAS[0].ok);
  // Imagen del resultado desde el panel (12 dic 2026): mismos datos que ve el prospecto.
  assert.equal(det.j.tarjeta.nivel, bajo.j.nivel);
  assert.equal(det.j.tarjeta.porcentaje, bajo.j.porcentaje);
  assert.deepEqual(det.j.tarjeta.areas.map((a) => [a.nombre, a.aciertos, a.total]), bajo.j.areas.map((a) => [a.nombre, a.aciertos, a.total]));

  // 3 resultados: 60–84% = Básico-Intermedio.
  const n = PREGUNTAS.length, bien = Math.ceil(n * 0.7);
  const medio = Object.fromEntries(PREGUNTAS.map((p, i) => [p.id, i < bien ? p.ok : (p.ok + 1) % p.ops.length]));
  const rm = await llamar("/api/ubicacion", { metodo: "POST", datos: { respuestas: medio, nombre: "Mar", correo: "mar@demo.mx", whatsapp: "6149876543" } });
  assert.equal(rm.j.nivel, "basico_intermedio");
  assert.ok(PREGUNTAS.every((p) => p.ok >= 0 && p.ok < p.ops.length));
});

test("combo: Intermedio + Básico a mitad de precio ($600) abre los dos niveles", async () => {
  env.MP_ACCESS_TOKEN = "TEST";
  const c = await entrar("ana@demo.mx", { nombre: "Ana", whatsapp: "6141112233" });
  globalThis.fetch = async (url, opts = {}) => {
    const u = String(url);
    if (u.endsWith("/checkout/preferences")) {
      const b = JSON.parse(opts.body);
      assert.equal(b.items[0].unit_price, 600);
      assert.equal(b.external_reference, "alumno:1:combo:intermedio");
      return Response.json({ init_point: "https://mp/combo" });
    }
    if (u.endsWith("/v1/payments/900")) return Response.json({ id: 900, status: "approved", transaction_amount: 600, external_reference: "alumno:1:combo:intermedio" });
    return Response.json({ results: [] });
  };
  assert.equal((await llamar("/api/publico")).j.precios.combo, 600);
  assert.equal((await llamar("/api/pago/crear", { metodo: "POST", cookie: c, datos: { concepto: "combo", nivel: "intermedio" } })).status, 200);
  await llamar("/api/pago/revisar", { metodo: "POST", cookie: c, datos: { payment_id: "900" } });
  const yo = (await llamar("/api/yo", { cookie: c })).j;
  assert.equal(yo.niveles.intermedio.comprado, true);
  assert.equal(yo.niveles.basico.comprado, true);
  assert.equal((await llamar("/api/pago/crear", { metodo: "POST", cookie: c, datos: { concepto: "combo", nivel: "intermedio" } })).j.codigo, "ya_tiene");
});

test("liga corta /clase: redirige a la clase en vivo de Diego (o a la clase gratis si no hay liga)", async () => {
  const sin = await worker.fetch(new Request("http://localhost/clase"), env);
  assert.equal(sin.status, 302); assert.ok(sin.headers.get("Location").endsWith("/#clase-gratis"));
  env.CLASE_EN_VIVO = "https://vexa180.com/zoom.php?sponsor=Teacherdiego";
  const con = await worker.fetch(new Request("http://localhost/clase"), env);
  assert.equal(con.status, 302); assert.equal(con.headers.get("Location"), env.CLASE_EN_VIVO);
  assert.equal((await llamar("/api/publico")).j.clase_en_vivo, true);
});

test("clases con liga de YouTube (no listado): se guardan y se ven con el reproductor de YouTube", async () => {
  const { youtubeDeLiga } = await import("../worker/contenido.js");
  for (const l of ["https://youtu.be/dQw4w9WgXcQ?si=abc", "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10", "youtube.com/shorts/dQw4w9WgXcQ", "https://www.youtube.com/live/dQw4w9WgXcQ", "https://m.youtube.com/watch?feature=share&v=dQw4w9WgXcQ"])
    assert.equal(youtubeDeLiga(l), "dQw4w9WgXcQ", l);
  assert.equal(youtubeDeLiga("https://youtube.com/@teacherdiego"), null);
  delete env.SIN_CONTENIDO_BASICO;
  const admin = await entrar("diego@demo.mx");
  const temas = (await llamar("/api/admin/contenido", { cookie: admin })).j.modulos;
  const r = await llamar("/api/admin/videos", { metodo: "POST", cookie: admin, datos: { modulo_id: temas[0].id, titulo: "Easy English", liga: "https://youtu.be/dQw4w9WgXcQ?si=xyz" } });
  assert.equal(r.status, 200, JSON.stringify(r.j));
  const m = (await llamar("/api/admin/contenido", { cookie: admin })).j.modulos.find((x) => x.id === temas[0].id);
  assert.equal(m.videos[0].vimeo_id, "yt:dQw4w9WgXcQ");
  const c = await entrar("pedro@demo.mx", { nombre: "Pedro", whatsapp: "6140000000" });
  const pedro = env.DB._db.prepare("SELECT id FROM alumnos WHERE correo = 'pedro@demo.mx'").get();
  env.DB._db.prepare("INSERT INTO compras (alumno_id, nivel, desde, asesorias_hasta) VALUES (?, 'basico', ?, NULL)").run(pedro.id, hoyLocal());
  const v = await llamar(`/api/video/${m.videos[0].id}`, { cookie: c });
  assert.equal(v.status, 200);
  assert.ok(v.j.src.includes("youtube-nocookie.com/embed/dQw4w9WgXcQ"));
  assert.equal(v.j.vimeo_id, undefined, "no manda el id crudo");
});

test("transferencia (11 dic 2026): el alumno avisa, queda pendiente y Diego la confirma (abre el nivel) o la descarta", async () => {
  // Sin datos de cuenta no se ofrece transferencia.
  const c = await entrar("ana@demo.mx", { nombre: "Ana López", whatsapp: "6141112233" });
  assert.equal((await llamar("/api/yo", { cookie: c })).j.transferencia, null);
  assert.equal((await llamar("/api/pago/transferencia", { metodo: "POST", cookie: c, datos: { concepto: "nivel", nivel: "basico" } })).j.codigo, "sin_transferencia");

  Object.assign(env, { TRANSFERENCIA_BENEFICIARIO: "Diego Alejandro Ramírez Tejeda", TRANSFERENCIA_CLABE: "638180010167404591", TRANSFERENCIA_BANCO: "Nu México" });
  const yo = (await llamar("/api/yo", { cookie: c })).j;
  assert.deepEqual(yo.transferencia, { beneficiario: "Diego Alejandro Ramírez Tejeda", clabe: "638180010167404591", banco: "Nu México" });
  const t = await llamar("/api/pago/transferencia", { metodo: "POST", cookie: c, datos: { concepto: "nivel", nivel: "basico" } });
  assert.equal(t.status, 200, JSON.stringify(t.j));
  assert.equal(t.j.monto, 400);
  assert.equal(t.j.referencia, `TD${yo.id}`);
  // Avisar dos veces lo mismo no duplica; las asesorías sin nivel no se pueden avisar.
  assert.equal((await llamar("/api/pago/transferencia", { metodo: "POST", cookie: c, datos: { concepto: "nivel", nivel: "basico" } })).j.id, t.j.id);
  assert.equal((await llamar("/api/pago/transferencia", { metodo: "POST", cookie: c, datos: { concepto: "asesorias", nivel: "basico" } })).j.codigo, "sin_nivel");
  assert.equal((await llamar("/api/yo", { cookie: c })).j.niveles.basico.comprado, false);

  const d = await entrar("diego@demo.mx", { nombre: "Diego", whatsapp: "3337081210" });
  let p = (await llamar("/api/admin/pagos", { cookie: d })).j;
  assert.equal(p.transferencias.length, 1);
  assert.equal(p.transferencias[0].nombre, "Ana López");
  // Un alumno no puede confirmar su propia transferencia.
  assert.equal((await llamar(`/api/admin/transferencias/${t.j.id}/confirmar`, { metodo: "POST", cookie: c })).status, 403);
  assert.equal((await llamar(`/api/admin/transferencias/${t.j.id}/confirmar`, { metodo: "POST", cookie: d })).status, 200);
  assert.equal((await llamar(`/api/admin/transferencias/${t.j.id}/confirmar`, { metodo: "POST", cookie: d })).status, 404);
  assert.equal((await llamar("/api/yo", { cookie: c })).j.niveles.basico.comprado, true);
  p = (await llamar("/api/admin/pagos", { cookie: d })).j;
  assert.equal(p.transferencias.length, 0);
  assert.equal(p.pagos[0].monto, 400);
  assert.equal(p.pagos[0].detalle, "transferencia");

  // Descartar no abre nada.
  const t2 = await llamar("/api/pago/transferencia", { metodo: "POST", cookie: c, datos: { concepto: "nivel", nivel: "intermedio" } });
  assert.equal((await llamar(`/api/admin/transferencias/${t2.j.id}/descartar`, { metodo: "POST", cookie: d })).status, 200);
  assert.equal((await llamar("/api/yo", { cookie: c })).j.niveles.intermedio.comprado, false);
});

test("examen de ubicación: «No sé» (11 dic 2026) cuenta como error, se guarda y se ve como «No sé»", async () => {
  const { PREGUNTAS, NO_SE } = await import("../worker/ubicacion.js");
  const resp = Object.fromEntries(PREGUNTAS.map((p, i) => [p.id, i === 0 ? NO_SE : p.ok]));
  const r = await llamar("/api/ubicacion", { metodo: "POST", datos: { respuestas: resp, nombre: "Lucrecia", correo: "lu@demo.mx", whatsapp: "6141239876" } });
  assert.equal(r.status, 200, JSON.stringify(r.j));
  assert.equal(r.j.aciertos, PREGUNTAS.length - 1);
  assert.equal(r.j.errores.length, 1);
  assert.equal(r.j.errores[0].tuya, "Aún no lo sé");
  const d = await entrar("diego@demo.mx", { nombre: "Diego", whatsapp: "3337081210" });
  const lista = (await llamar("/api/admin/prospectos", { cookie: d })).j;
  const id = (lista.prospectos || lista).find((x) => x.correo === "lu@demo.mx").id;
  const det = (await llamar(`/api/admin/prospectos/${id}`, { cookie: d })).j;
  assert.equal(det.preguntas[0].tuya, NO_SE);
  assert.equal(det.preguntas[0].bien, false);
});

test("recordatorios (11 dic 2026): nivel a 30 y 3 días, asesorías a 3 días, una sola vez", async () => {
  const { avisosDeHoy, mandarRecordatorios } = await import("../worker/recordatorios.js");
  const hoy = "2026-12-11";
  const av = avisosDeHoy([
    { alumno_id: 1, nivel: "basico", desde: "2026-01-10", asesorias_hasta: "2026-12-14" }, // vence 2027-01-10 → 30 días; asesorías en 3
    { alumno_id: 2, nivel: "intermedio", desde: "2025-12-14", asesorias_hasta: null },      // vence 2026-12-14 → 3 días
    { alumno_id: 3, nivel: "basico", desde: "2026-06-01", asesorias_hasta: null },           // nada
  ], hoy);
  assert.deepEqual(av.map((a) => a.tipo).sort(), ["asesorias3", "nivel3", "nivel30"]);

  const c = await entrar("ana@demo.mx", { nombre: "Ana López", whatsapp: "6141112233" });
  await llamar("/api/yo", { cookie: c });
  const a = await env.DB.prepare("SELECT id FROM alumnos WHERE correo = 'ana@demo.mx'").first();
  await env.DB.prepare("INSERT OR REPLACE INTO compras (alumno_id, nivel, desde, asesorias_hasta) VALUES (?, 'basico', '2026-01-10', '2026-12-14')").bind(a.id).run();
  const ms = Date.parse("2026-12-11T16:00:00Z");
  assert.equal(await mandarRecordatorios(env, ms), 2);
  assert.equal(await mandarRecordatorios(env, ms), 0); // no repite
});

test("teacherdiego.com/asesoria (11 dic 2026): lleva al Zoom solo con suscripción vigente", async () => {
  const ir = async (cookie) => (await worker.fetch(new Request("http://localhost/asesoria", { headers: cookie ? { Cookie: cookie } : {} }), env)).headers.get("location");
  const c = await entrar("ana@demo.mx", { nombre: "Ana López", whatsapp: "6141112233" });
  await env.DB.prepare("UPDATE asesorias SET liga = 'https://us05web.zoom.us/j/123'").run();
  assert.match(await ir(null), /\/entrar\?volver=asesoria$/);
  const a = await env.DB.prepare("SELECT id FROM alumnos WHERE correo = 'ana@demo.mx'").first();
  await env.DB.prepare("DELETE FROM compras WHERE alumno_id = ?").bind(a.id).run();
  assert.match(await ir(c), /\/clases$/);
  await env.DB.prepare("INSERT INTO compras (alumno_id, nivel, desde, asesorias_hasta) VALUES (?, 'basico', '2026-12-01', '2099-01-01')").bind(a.id).run();
  assert.equal(await ir(c), "https://us05web.zoom.us/j/123");
});

test("contenido del Intermedio (12 dic 2026): 12 temas con 3 actividades y examen + examen final, una sola vez", async () => {
  delete env.SIN_CONTENIDO_BASICO;
  const admin = await entrar("diego@demo.mx");
  await llamar("/api/admin/alumnos", { cookie: admin });
  _reiniciar();
  const cont = await llamar("/api/admin/contenido", { cookie: admin });
  const temas = cont.j.modulos.filter((m) => m.nivel === "intermedio");
  assert.equal(temas.length, 13);
  assert.equal(temas[0].titulo, "Tema 1 · a, an, the");
  assert.equal(temas[11].titulo, "Tema 12 · Prepositions");
  assert.equal(temas[12].titulo, "Examen final · Intermedio");
  for (const t of temas.slice(0, 12)) {
    assert.equal(t.lecciones.filter((l) => l.tipo === "actividad").length, 3, t.titulo);
    assert.equal(t.lecciones.filter((l) => l.tipo === "examen").length, 1, t.titulo);
  }
  // Revisión del texto: cada lección tiene ejercicios y toda opción múltiple tiene su correcta.
  const { INTERMEDIO, examenFinalIntermedio } = await import("../worker/contenido-intermedio.js");
  assert.equal(parsear(examenFinalIntermedio()).filter((b) => b.t === "opcion" || b.t === "huecos").length, 36);
  for (const t of INTERMEDIO) for (const l of t.lecciones) {
    const b = parsear(l.texto);
    assert.ok(b.some((x) => ["opcion", "huecos", "abierta"].includes(x.t)), l.titulo);
    for (const x of b.filter((x) => x.t === "opcion")) assert.ok(x.ok >= 0 && x.ops.length >= 2, `${l.titulo}: ${x.q}`);
    for (const x of b.filter((x) => x.t === "huecos")) assert.ok(x.partes.some((p) => p.r), `${l.titulo}`);
  }
});

test("contenido del Avanzado (29 dic 2026): 16 temas del manual 4a ed. + examen final; lo viejo se oculta, no se borra", async () => {
  delete env.SIN_CONTENIDO_BASICO;
  const admin = await entrar("diego@demo.mx");
  await llamar("/api/admin/alumnos", { cookie: admin });
  await env.DB.prepare("DELETE FROM lecciones WHERE modulo_id IN (SELECT id FROM modulos WHERE nivel = 'avanzado')").run();
  await env.DB.prepare("DELETE FROM modulos WHERE nivel = 'avanzado'").run();
  await env.DB.prepare("DELETE FROM meta WHERE clave = 'avanzado_v1'").run();
  await env.DB.prepare("INSERT INTO modulos (titulo, nivel, orden) VALUES ('Tema 1 · Viejo', 'avanzado', 1)").run();
  _reiniciar();
  const cont = await llamar("/api/admin/contenido", { cookie: admin });
  const todos = cont.j.modulos.filter((m) => m.nivel === "avanzado");
  const viejo = todos.find((m) => m.titulo === "(anterior) Tema 1 · Viejo");
  assert.ok(viejo); assert.equal(viejo.publicado, 0);
  const temas = todos.filter((m) => m !== viejo).sort((a, b) => a.orden - b.orden);
  assert.equal(temas.length, 17);
  assert.equal(temas[0].titulo, "Tema 1 · Future Continuous & Future Perfect");
  assert.equal(temas[16].titulo, "Examen final · Avanzado");
  for (const t of temas.slice(0, 16)) {
    assert.equal(t.lecciones.filter((l) => l.tipo === "actividad").length, 3, t.titulo);
    assert.equal(t.lecciones.filter((l) => l.tipo === "examen").length, 1, t.titulo);
  }
  const { AVANZADO, examenFinalAvanzado } = await import("../worker/contenido-avanzado.js");
  assert.equal(parsear(examenFinalAvanzado()).filter((b) => b.t === "opcion" || b.t === "huecos").length, 48);
  for (const t of AVANZADO) for (const l of t.lecciones) {
    const b = parsear(l.texto);
    assert.ok(b.some((x) => ["opcion", "huecos", "abierta"].includes(x.t)), l.titulo);
    for (const x of b.filter((x) => x.t === "opcion")) assert.ok(x.ok >= 0 && x.ops.length >= 2, `${l.titulo}: ${x.q}`);
    for (const x of b.filter((x) => x.t === "huecos")) assert.ok(x.partes.some((p) => p.r), `${l.titulo}`);
  }
  env.SIN_CONTENIDO_BASICO = "1";
});

test("Avanzado (12 dic 2026): se ve pero no se vende en línea; Diego lo puede registrar", async () => {
  Object.assign(env, { TRANSFERENCIA_CLABE: "638180010167404591" });
  const c = await entrar("ana@demo.mx", { nombre: "Ana López", whatsapp: "6141112233" });
  assert.equal((await llamar("/api/pago/transferencia", { metodo: "POST", cookie: c, datos: { concepto: "nivel", nivel: "avanzado" } })).j.codigo, "avanzado_cerrado");
  assert.equal((await llamar("/api/pago/transferencia", { metodo: "POST", cookie: c, datos: { concepto: "nivel", nivel: "basico" } })).status, 200);
  const cat = await llamar("/api/catalogo", { cookie: c });
  assert.ok(cat.j.niveles.some((n) => n.nivel === "avanzado"));
});

test("seguimiento a prospectos (12 dic 2026): mensaje ya escrito según su resultado", async () => {
  const { mensajeSeguimiento, rangoSeguimiento } = await import("../public/s/seguimiento.js");
  assert.deepEqual([0, 39, 40, 79, 80, 100].map((p) => rangoSeguimiento(p)), ["bajo", "bajo", "medio", "medio", "alto", "alto"]);
  const precios = { nivel: 400, combo: 600 };
  const bajo = mensajeSeguimiento({ nombre: "Ana López", pct: 25, precios });
  assert.match(bajo, /^Hola Ana, soy Teacher Diego/);
  assert.match(bajo, /te fallaron/); assert.match(bajo, /nivel=basico/); assert.match(bajo, /\$400/);
  const medio = mensajeSeguimiento({ nombre: "Luis", pct: 55, precios });
  assert.match(medio, /vas muy bien/i); assert.match(medio, /reforzar los dos/); assert.match(medio, /\$600/); assert.match(medio, /nivel=combo/);
  const alto = mensajeSeguimiento({ nombre: "Carla", pct: 90, precios });
  assert.match(alto, /Prácticamente ya terminaste el Básico/); assert.match(alto, /nivel=intermedio/);
});

test("seguimiento editable (12 dic 2026): Diego cambia los mensajes y los rangos desde el panel", async () => {
  const { mensajeSeguimiento } = await import("../public/s/seguimiento.js");
  const admin = await entrar("diego@demo.mx");
  const alumno = await entrar("ana@demo.mx", { nombre: "Ana López", whatsapp: "6141112233" });
  assert.equal((await llamar("/api/admin/seguimiento", { cookie: alumno })).status, 403);
  const g = await llamar("/api/admin/seguimiento", { cookie: admin });
  assert.equal(g.j.plantillas.corte1, 40);
  assert.equal(g.j.editado, false);
  const malo = await llamar("/api/admin/seguimiento", { metodo: "PUT", cookie: admin, datos: { bajo: "a", medio: "b", alto: "c", corte1: 70, corte2: 50 } });
  assert.equal(malo.status, 400);
  const vacio = await llamar("/api/admin/seguimiento", { metodo: "PUT", cookie: admin, datos: { bajo: "", medio: "b", alto: "c", corte1: 30, corte2: 70 } });
  assert.equal(vacio.status, 400);
  const ok = await llamar("/api/admin/seguimiento", { metodo: "PUT", cookie: admin, datos: { bajo: "Hey {nombre}, {porcentaje} → {liga}", medio: "Medio {combo}", alto: "Alto {precio}", corte1: 30, corte2: 70 } });
  assert.equal(ok.status, 200, JSON.stringify(ok.j));
  const p = (await llamar("/api/admin/seguimiento", { cookie: admin })).j;
  assert.equal(p.editado, true);
  assert.equal(mensajeSeguimiento({ nombre: "Ana López", pct: 25, precios: { nivel: 400, combo: 600 }, plantillas: p.plantillas }), "Hey Ana, 25% → teacherdiego.com/entrar?nivel=basico");
  assert.equal(mensajeSeguimiento({ nombre: "Ana", pct: 35, precios: { nivel: 400, combo: 600 }, plantillas: p.plantillas }), "Medio $600");
  assert.equal(mensajeSeguimiento({ nombre: "Ana", pct: 70, precios: { nivel: 400, combo: 600 }, plantillas: p.plantillas }), "Alto $400");
  await llamar("/api/admin/seguimiento", { metodo: "PUT", cookie: admin, datos: { restaurar: true } });
  assert.equal((await llamar("/api/admin/seguimiento", { cookie: admin })).j.editado, false);
});

test("mes gratis de asesorías (12 dic 2026): comprar un nivel abre un mes de asesorías; no quita lo que ya tenía", async () => {
  const admin = await entrar("diego@demo.mx");
  const c = await entrar("ana@demo.mx", { nombre: "Ana López", whatsapp: "6141112233" });
  const ana = (await llamar("/api/yo", { cookie: c })).j;
  await llamar("/api/admin/asesorias/basico", { metodo: "PUT", cookie: admin, datos: { dia: 3, hora_ini: "20:00", hora_fin: "21:00", liga: "https://zoom.us/j/123" } });
  assert.equal((await llamar(`/api/admin/alumnos/${ana.id}/pago`, { metodo: "POST", cookie: admin, datos: { concepto: "nivel", nivel: "basico", monto: 400, metodo: "efectivo" } })).status, 200);
  const yo = (await llamar("/api/yo", { cookie: c })).j;
  assert.equal(yo.niveles.basico.asesorias, true);
  assert.equal(yo.niveles.basico.asesorias_hasta, sumarMeses(hoyLocal(), 1));
  const cat = await llamar("/api/catalogo", { cookie: c });
  assert.equal(cat.j.niveles[0].asesoria.liga, "https://zoom.us/j/123", "con el mes gratis ve la liga");
  // Si ya tenía más tiempo pagado, no se le recorta.
  env.DB._db.prepare("UPDATE compras SET asesorias_hasta = ? WHERE alumno_id = ?").run(sumarMeses(hoyLocal(), 3), ana.id);
  env.DB._db.prepare("UPDATE compras SET desde = ? WHERE alumno_id = ?").run(sumarDias(hoyLocal(), -400), ana.id);
  await llamar(`/api/admin/alumnos/${ana.id}/pago`, { metodo: "POST", cookie: admin, datos: { concepto: "nivel", nivel: "basico", monto: 400, metodo: "efectivo" } });
  assert.equal(env.DB._db.prepare("SELECT asesorias_hasta FROM compras WHERE alumno_id = ?").get(ana.id).asesorias_hasta, sumarMeses(hoyLocal(), 3));
});

test("referidos (12 dic 2026): liga única; cuando el referido paga un nivel, quien lo recomendó gana 1 mes de asesorías", async () => {
  env.MES_GRATIS_ASESORIAS = "0"; // para ver solo el premio del referido
  const admin = await entrar("diego@demo.mx");
  const c1 = await entrar("ana@demo.mx", { nombre: "Ana López", whatsapp: "6141112233" });
  const ana = (await llamar("/api/yo", { cookie: c1 })).j;
  assert.equal(ana.ref.codigo, `ANA${ana.id}`);
  assert.equal(ana.ref.inscritos, 0);
  // Ana tiene el Básico (sin asesorías).
  await llamar(`/api/admin/alumnos/${ana.id}/pago`, { metodo: "POST", cookie: admin, datos: { concepto: "nivel", nivel: "basico", monto: 400, metodo: "efectivo" } });
  // Liga inventada: no guarda nada. Liga real: cookie td_ref.
  const malo = await worker.fetch(new Request(`http://localhost/r/LUIS${ana.id}`), env);
  assert.equal(malo.status, 302); assert.equal(malo.headers.get("Set-Cookie"), null);
  const ok = await worker.fetch(new Request(`http://localhost/r/ana${ana.id}`), env);
  assert.equal(ok.status, 302);
  const ck = ok.headers.get("Set-Cookie").split(";")[0];
  assert.equal(ck, `td_ref=${ana.id}`);
  // Luis se registra con esa cookie.
  const reg = await llamar("/api/registro", { metodo: "POST", datos: { nombre: "Luis Pérez", correo: "luis@demo.mx", whatsapp: "6145556677" }, headers: { Cookie: ck } });
  const c2 = (await llamar("/api/entrar", { metodo: "POST", datos: { correo: "luis@demo.mx", codigo: reg.j.dev_codigo } })).cookie;
  const luis = (await llamar("/api/yo", { cookie: c2 })).j;
  // Registrarse no da premio; pagar sí, una sola vez.
  assert.equal((await llamar("/api/yo", { cookie: c1 })).j.niveles.basico.asesorias_hasta, null);
  await llamar(`/api/admin/alumnos/${luis.id}/pago`, { metodo: "POST", cookie: admin, datos: { concepto: "nivel", nivel: "basico", monto: 400, metodo: "efectivo" } });
  const yo1 = (await llamar("/api/yo", { cookie: c1 })).j;
  assert.equal(yo1.niveles.basico.asesorias_hasta, sumarMeses(hoyLocal(), 1));
  assert.equal(yo1.ref.inscritos, 1);
  await llamar(`/api/admin/alumnos/${luis.id}/pago`, { metodo: "POST", cookie: admin, datos: { concepto: "nivel", nivel: "intermedio", monto: 400, metodo: "efectivo" } });
  assert.equal((await llamar("/api/yo", { cookie: c1 })).j.niveles.basico.asesorias_hasta, sumarMeses(hoyLocal(), 1), "solo una vez por referido");
  const det = (await llamar(`/api/admin/alumnos/${luis.id}/detalle`, { cookie: admin })).j;
  assert.equal(det.recomendo.nombre, "Ana López");
  // Nadie se puede referir a sí mismo.
  const self = await worker.fetch(new Request(`http://localhost/r/LUIS${luis.id}`), env);
  assert.ok(self.headers.get("Set-Cookie"));
});

test("referidos: si quien recomendó no tiene nivel vigente, el mes se guarda y se suma cuando compra", async () => {
  env.MES_GRATIS_ASESORIAS = "0";
  const admin = await entrar("diego@demo.mx");
  const c1 = await entrar("ana@demo.mx", { nombre: "Ana López", whatsapp: "6141112233" });
  const ana = (await llamar("/api/yo", { cookie: c1 })).j;
  const reg = await llamar("/api/registro", { metodo: "POST", datos: { nombre: "Luis Pérez", correo: "luis@demo.mx", whatsapp: "6145556677" }, headers: { Cookie: `td_ref=${ana.id}` } });
  const luis = env.DB._db.prepare("SELECT id FROM alumnos WHERE correo = 'luis@demo.mx'").get();
  assert.ok(reg.j);
  await llamar(`/api/admin/alumnos/${luis.id}/pago`, { metodo: "POST", cookie: admin, datos: { concepto: "nivel", nivel: "basico", monto: 400, metodo: "efectivo" } });
  assert.equal(env.DB._db.prepare("SELECT aplicado FROM referidos WHERE referido_id = ?").get(luis.id).aplicado, 0);
  await llamar(`/api/admin/alumnos/${ana.id}/pago`, { metodo: "POST", cookie: admin, datos: { concepto: "nivel", nivel: "basico", monto: 400, metodo: "efectivo" } });
  assert.equal((await llamar("/api/yo", { cookie: c1 })).j.niveles.basico.asesorias_hasta, sumarMeses(hoyLocal(), 1));
  assert.equal(env.DB._db.prepare("SELECT aplicado FROM referidos WHERE referido_id = ?").get(luis.id).aplicado, 1);
});

test("panel (12 dic 2026): cortesía de un solo nivel, mes de asesorías de cortesía, desactivar asesorías y estado de cuenta", async () => {
  const admin = await entrar("diego@demo.mx");
  const c = await entrar("ana@demo.mx", { nombre: "Ana López", whatsapp: "6141112233" });
  const ana = (await llamar("/api/yo", { cookie: c })).j;
  // Cortesía solo del Básico: sin razón no se puede; con razón ve el Básico, no el Intermedio.
  assert.equal((await llamar(`/api/admin/alumnos/${ana.id}/pago`, { metodo: "POST", cookie: admin, datos: { concepto: "nivel", nivel: "basico", monto: 0, metodo: "cortesía" } })).status, 400);
  await llamar(`/api/admin/alumnos/${ana.id}/pago`, { metodo: "POST", cookie: admin, datos: { concepto: "nivel", nivel: "basico", monto: 0, metodo: "cortesía", razon: "Alumna fundadora, pagó hace mucho" } });
  let yo = (await llamar("/api/yo", { cookie: c })).j;
  assert.equal(yo.niveles.basico.comprado, true);
  assert.equal(yo.niveles.intermedio.comprado, false);
  // Desactivar asesorías (fecha de ayer) y luego un mes de cortesía.
  const ayer = sumarDias(hoyLocal(), -1);
  await llamar(`/api/admin/alumnos/${ana.id}/nivel/basico`, { metodo: "PUT", cookie: admin, datos: { asesorias_hasta: ayer } });
  assert.equal((await llamar("/api/yo", { cookie: c })).j.niveles.basico.asesorias, false);
  await llamar(`/api/admin/alumnos/${ana.id}/pago`, { metodo: "POST", cookie: admin, datos: { concepto: "asesorias", nivel: "basico", monto: 0, metodo: "cortesía", razon: "Ayudó con un testimonio" } });
  yo = (await llamar("/api/yo", { cookie: c })).j;
  assert.equal(yo.niveles.basico.asesorias, true);
  // Un pago real de 300 en efectivo del Intermedio.
  await llamar(`/api/admin/alumnos/${ana.id}/pago`, { metodo: "POST", cookie: admin, datos: { concepto: "nivel", nivel: "intermedio", monto: 300, metodo: "efectivo" } });
  const r = (await llamar("/api/admin/pagos", { cookie: admin })).j;
  assert.equal(r.cuenta.total, 300);
  assert.equal(r.cuenta.alumnos, 1);
  assert.equal(r.cuenta.cortesias, 2);
  assert.equal(r.cuenta.meses[0].efectivo, 300);
  assert.equal(r.cuenta.movimientos.length, 3);
  assert.equal(r.cuenta.lista_cortesias.length, 2);
  assert.ok(r.cuenta.lista_cortesias.some((x) => x.nota === "Alumna fundadora, pagó hace mucho"));
  // Cortesía total (3 niveles) también pide razón y queda en la lista.
  assert.equal((await llamar(`/api/admin/alumnos/${ana.id}`, { metodo: "PUT", cookie: admin, datos: { nombre: "Ana López", cortesia: true } })).status, 400);
  assert.equal((await llamar(`/api/admin/alumnos/${ana.id}`, { metodo: "PUT", cookie: admin, datos: { nombre: "Ana López", cortesia: true, razon_cortesia: "Es mi sobrina" } })).status, 200);
  assert.equal((await llamar("/api/admin/pagos", { cookie: admin })).j.cuenta.lista_cortesias[0].nota, "Es mi sobrina");
  assert.equal(r.cuenta.meses[0].comision_10, 30);
  assert.equal(r.cuenta.meses[0].comision, null, "sin COMISION_DESDE todavía no aplica");
  env.COMISION_DESDE = hoyLocal().slice(0, 7);
  assert.equal((await llamar("/api/admin/pagos", { cookie: admin })).j.cuenta.meses[0].comision, 30, "10% sin mínimo (acuerdo final)");
  env.COMISION_MINIMO = "400";
  assert.equal((await llamar("/api/admin/pagos", { cookie: admin })).j.cuenta.meses[0].comision, 400, "si algún día se pone mínimo");
});

test("pagos a Asesor Sebas (12 dic 2026): con comprobante obligatorio, palomita por mes y sin forma de borrarlos", async () => {
  Object.assign(env, { COMISION_DESDE: hoyLocal().slice(0, 7), COMISION_MINIMO: "0", PLATAFORMA_TOTAL: "5000", PLATAFORMA_PAGADO_PREVIO: "400" });
  const admin = await entrar("diego@demo.mx");
  const c = await entrar("ana@demo.mx", { nombre: "Ana López", whatsapp: "6141112233" });
  const ana = (await llamar("/api/yo", { cookie: c })).j;
  await llamar(`/api/admin/alumnos/${ana.id}/pago`, { metodo: "POST", cookie: admin, datos: { concepto: "nivel", nivel: "basico", monto: 400, metodo: "transferencia" } });
  const subir = async (campos, conArchivo = true) => {
    const fd = new FormData();
    for (const [k, v] of Object.entries(campos)) fd.set(k, v);
    if (conArchivo) fd.set("comprobante", new Blob([new Uint8Array([37, 80, 68, 70])], { type: "application/pdf" }), "comp.pdf");
    const res = await worker.fetch(new Request("http://localhost/api/admin/pagos-asesor", { method: "POST", headers: { Cookie: admin }, body: fd }), env);
    return { status: res.status, j: await res.json() };
  };
  let r = (await llamar("/api/admin/pagos", { cookie: admin })).j.cuenta;
  assert.equal(r.meses[0].comision, 40);
  assert.equal(r.meses[0].comision_estado, "pendiente");
  assert.equal(r.asesor.comision.pendiente, 40);
  assert.equal(r.asesor.plataforma.restante, 4600);
  // Sin comprobante no se registra.
  assert.equal((await subir({ concepto: "comision", monto: "40" }, false)).status, 400);
  const ok = await subir({ concepto: "comision", monto: "40", referencia: "SPEI 123" });
  assert.equal(ok.status, 200, JSON.stringify(ok.j));
  await subir({ concepto: "plataforma", monto: "100" });
  r = (await llamar("/api/admin/pagos", { cookie: admin })).j.cuenta;
  assert.equal(r.meses[0].comision_estado, "pagado");
  assert.equal(r.asesor.comision.pendiente, 0);
  assert.equal(r.asesor.plataforma.restante, 4500);
  assert.equal(r.asesor.pagos.length, 2);
  // El comprobante se puede ver; no hay forma de borrar el pago.
  const comp = await worker.fetch(new Request(`http://localhost/api/admin/pagos-asesor/${ok.j.id}/comprobante`, { headers: { Cookie: admin } }), env);
  assert.equal(comp.headers.get("Content-Type"), "application/pdf");
  assert.equal((await llamar(`/api/admin/pagos-asesor/${ok.j.id}`, { metodo: "DELETE", cookie: admin })).status, 403, "candado");
  // Otros destinos (pauta, varios, personal): sin comprobante obligatorio y sí se pueden borrar.
  const pauta = await subir({ concepto: "pauta", monto: "150", referencia: "Anuncio TikTok" }, false);
  assert.equal(pauta.status, 200, JSON.stringify(pauta.j));
  assert.equal((await llamar("/api/admin/pagos", { cookie: admin })).j.cuenta.asesor.otros.pauta, 150);
  assert.equal((await llamar(`/api/admin/pagos-asesor/${pauta.j.id}`, { metodo: "DELETE", cookie: admin })).status, 200);
  // Un alumno no puede registrar pagos a Asesor Sebas.
  const fd = new FormData(); fd.set("concepto", "comision"); fd.set("monto", "1");
  assert.equal((await worker.fetch(new Request("http://localhost/api/admin/pagos-asesor", { method: "POST", headers: { Cookie: c }, body: fd }), env)).status, 403);
});

test("corregir pagos (12 dic 2026): descuento o cortesía con razón; la comisión se recalcula; MP no se corrige", async () => {
  Object.assign(env, { COMISION_DESDE: hoyLocal().slice(0, 7), COMISION_MINIMO: "0", TRANSFERENCIA_CLABE: "638180010167404591" });
  const admin = await entrar("diego@demo.mx");
  const c = await entrar("ana@demo.mx", { nombre: "Ana López", whatsapp: "6141112233" });
  const ana = (await llamar("/api/yo", { cookie: c })).j;
  // Transferencia con descuento: Diego confirma lo que de verdad llegó ($300).
  const t = await llamar("/api/pago/transferencia", { metodo: "POST", cookie: c, datos: { concepto: "nivel", nivel: "basico" } });
  assert.equal((await llamar(`/api/admin/transferencias/${t.j.id}/confirmar`, { metodo: "POST", cookie: admin, datos: { monto: 300 } })).status, 200);
  let r = (await llamar("/api/admin/pagos", { cookie: admin })).j;
  assert.equal(r.cuenta.total, 300);
  assert.equal(r.cuenta.meses[0].comision, 30);
  // Un pago en efectivo de $400 que en realidad fue cortesía: se corrige a $0 con razón.
  await llamar(`/api/admin/alumnos/${ana.id}/pago`, { metodo: "POST", cookie: admin, datos: { concepto: "nivel", nivel: "intermedio", monto: 400, metodo: "efectivo" } });
  const pago = env.DB._db.prepare("SELECT id FROM pagos WHERE monto = 400").get();
  assert.equal((await llamar(`/api/admin/pagos/${pago.id}/corregir`, { metodo: "POST", cookie: admin, datos: { monto: 0 } })).status, 400, "sin razón no");
  assert.equal((await llamar(`/api/admin/pagos/${pago.id}/corregir`, { metodo: "POST", cookie: admin, datos: { monto: 0, razon: "Alumna fundadora, no pagó" } })).status, 200);
  r = (await llamar("/api/admin/pagos", { cookie: admin })).j;
  assert.equal(r.cuenta.total, 300);
  assert.ok(r.cuenta.lista_cortesias.some((x) => x.nota === "Alumna fundadora, no pagó"));
  assert.equal((await llamar("/api/yo", { cookie: c })).j.niveles.intermedio.comprado, true, "el acceso no cambia");
  // Pago de Mercado Pago: no se corrige.
  env.DB._db.prepare("INSERT INTO pagos (alumno_id, mp_id, monto, estado, fecha, concepto) VALUES (?, 'pay:999', 400, 'aprobado', ?, 'nivel:avanzado')").run(ana.id, new Date().toISOString());
  const mp = env.DB._db.prepare("SELECT id FROM pagos WHERE mp_id = 'pay:999'").get();
  assert.equal((await llamar(`/api/admin/pagos/${mp.id}/corregir`, { metodo: "POST", cookie: admin, datos: { monto: 0, razon: "prueba prueba" } })).status, 403);
});


test("14 dic 2026: examen de ubicación de 36 (3 por tema), palomitas de alumnos y prospectos, y avisos", async () => {
  const { PREGUNTAS, AREAS } = await import("../worker/ubicacion.js");
  assert.equal(PREGUNTAS.length, 36);
  for (const a of Object.keys(AREAS)) assert.equal(PREGUNTAS.filter((p) => p.area === a).length, 3, a);
  assert.equal(new Set(PREGUNTAS.map((p) => p.id)).size, 36);

  const diego = await entrar("diego@demo.mx");
  const ana = await entrar("ana14@demo.mx", { nombre: "Ana Catorce", whatsapp: "3312345678" });
  const lista = (await llamar("/api/admin/alumnos", { cookie: diego })).j.alumnos;
  const a = lista.find((x) => x.correo === "ana14@demo.mx");
  assert.equal(a.seg_bienvenida, 0);
  assert.equal((await llamar(`/api/admin/alumnos/${a.id}/seguimiento`, { metodo: "PUT", cookie: diego, datos: { campo: "grupo", valor: true } })).status, 200);
  assert.equal((await llamar(`/api/admin/alumnos/${a.id}/seguimiento`, { metodo: "PUT", cookie: diego, datos: { campo: "otra", valor: true } })).status, 400);
  assert.equal((await llamar("/api/admin/alumnos", { cookie: diego })).j.alumnos.find((x) => x.id === a.id).seg_grupo, 1);
  assert.equal((await llamar(`/api/admin/alumnos/${a.id}/seguimiento`, { metodo: "PUT", cookie: ana, datos: { campo: "grupo", valor: true } })).status, 403);

  // Prospecto registrado sin examen: sale en "registrados"; palomita de resultados lo pone en proceso.
  let pr = (await llamar("/api/admin/prospectos", { cookie: diego })).j;
  assert.ok(pr.registrados.some((x) => x.correo === "ana14@demo.mx"));
  const s1 = (await llamar("/api/admin/prospectos/seguimiento", { metodo: "PUT", cookie: diego, datos: { correo: "ANA14@demo.mx", resultados: true } })).j;
  assert.equal(s1.estado, "proceso");
  const s2 = (await llamar("/api/admin/prospectos/seguimiento", { metodo: "PUT", cookie: diego, datos: { correo: "ana14@demo.mx", estado: "cerrado", notas: "No le interesa por ahora" } })).j;
  assert.equal(s2.resultados, 1); assert.equal(s2.estado, "cerrado");
  pr = (await llamar("/api/admin/prospectos", { cookie: diego })).j;
  const r = pr.registrados.find((x) => x.correo === "ana14@demo.mx");
  assert.equal(r.seg_estado, "cerrado"); assert.equal(r.seg_notas, "No le interesa por ahora");

  // Avisos: el de fábrica (referidos) + uno nuevo; el alumno solo ve los activos y vigentes.
  const fd = new FormData(); fd.set("titulo", "🎄 Feliz Navidad"); fd.set("accion", "asesoria"); fd.set("boton", "Entrar"); fd.set("color", "rojo");
  const res = await worker.fetch(new Request("http://localhost/api/admin/avisos", { method: "POST", body: fd, headers: { Cookie: diego } }), env);
  assert.equal(res.status, 200);
  const fd2 = new FormData(); fd2.set("titulo", "Viejo"); fd2.set("hasta", "2020-01-01");
  await worker.fetch(new Request("http://localhost/api/admin/avisos", { method: "POST", body: fd2, headers: { Cookie: diego } }), env);
  const vistos = (await llamar("/api/avisos", { cookie: ana })).j.avisos.map((x) => x.titulo);
  assert.ok(vistos.includes("🎄 Feliz Navidad")); assert.ok(vistos.some((t) => t.includes("Invita a un amigo"))); assert.ok(!vistos.includes("Viejo"));
  assert.equal((await llamar("/api/admin/avisos", { cookie: ana })).status, 403);
  assert.equal((await llamar("/api/admin/avisos", { cookie: diego })).j.avisos.length, 3);
});


test("14 dic 2026: asesorías grabadas solo con suscripción de asesorías vigente", async () => {
  const diego = await entrar("diego@demo.mx");
  const sin = await entrar("sinases@demo.mx", { nombre: "Sin Asesorías", whatsapp: "3311112222" });
  const r1 = await llamar("/api/admin/grabaciones", { metodo: "POST", cookie: diego, datos: { titulo: "Asesoría 1", fecha: "2026-12-09", liga: "https://youtu.be/dQw4w9WgXcQ" } });
  assert.equal(r1.status, 200, JSON.stringify(r1.j));
  assert.equal((await llamar("/api/admin/grabaciones", { metodo: "POST", cookie: diego, datos: { titulo: "Mala" } })).status, 400);
  const lista = (await llamar("/api/admin/grabaciones", { cookie: diego })).j.grabaciones;
  assert.equal(lista.length, 1);
  // Sin suscripción: ve cuántas hay pero no los videos.
  const v1 = (await llamar("/api/grabaciones?nivel=basico", { cookie: sin })).j;
  assert.equal(v1.acceso, false); assert.equal(v1.total, 1); assert.equal(v1.grabaciones.length, 0);
  assert.equal((await llamar(`/api/grabacion/${lista[0].id}`, { cookie: sin })).status, 403);
  // Admin (o quien tiene asesorías vigentes) sí la ve.
  const v2 = (await llamar("/api/grabaciones?nivel=intermedio", { cookie: diego })).j;
  assert.equal(v2.acceso, true); assert.equal(v2.grabaciones[0].titulo, "Asesoría 1");
  assert.ok((await llamar(`/api/grabacion/${lista[0].id}`, { cookie: diego })).j.src.includes("youtube"));
  assert.equal((await llamar("/api/admin/grabaciones", { cookie: sin })).status, 403);
});

test("14 dic 2026: mensajitos Diego ↔ alumno (como correo, no chat)", async () => {
  const diego = await entrar("diego@demo.mx");
  const al = await entrar("msj@demo.mx", { nombre: "Mensa Jero", whatsapp: "3311113333" });
  const id = (await llamar("/api/admin/alumnos", { cookie: diego })).j.alumnos.find((x) => x.correo === "msj@demo.mx").id;
  assert.equal((await llamar(`/api/admin/alumnos/${id}/mensajes`, { metodo: "POST", cookie: diego, datos: { texto: "¡Bien hecho! 👏", avisar: false } })).status, 200);
  assert.equal((await llamar("/api/mensajes/sin-leer", { cookie: al })).j.sin_leer, 1);
  const h = (await llamar("/api/mensajes", { cookie: al })).j.mensajes;
  assert.equal(h[0].de, "diego"); assert.equal(h[0].texto, "¡Bien hecho! 👏");
  assert.equal((await llamar("/api/mensajes/sin-leer", { cookie: al })).j.sin_leer, 0);
  assert.equal((await llamar("/api/mensajes", { metodo: "POST", cookie: al, datos: { texto: "¡Gracias teacher!" } })).status, 200);
  assert.equal((await llamar("/api/mensajes", { metodo: "POST", cookie: al, datos: { texto: "  " } })).status, 400);
  const sl = (await llamar("/api/admin/mensajes/sin-leer", { cookie: diego })).j;
  assert.equal(sl.por_alumno[id], 1);
  const ha = (await llamar(`/api/admin/alumnos/${id}/mensajes`, { cookie: diego })).j.mensajes;
  assert.equal(ha.length, 2); assert.equal(ha[0].leido, 1);
  assert.equal((await llamar("/api/admin/mensajes/sin-leer", { cookie: diego })).j.total, 0);
  assert.equal((await llamar(`/api/admin/alumnos/${id}/mensajes`, { cookie: al })).status, 403);
});

test("17 dic 2026: Vocabulario de regalo con cualquier nivel (no se vende solo)", async () => {
  const { VOCABULARIO, examenDiagnosticoVocabulario, examenFinalVocabulario } = await import("../worker/contenido-vocabulario.js");
  assert.equal(VOCABULARIO.length, 18);
  for (const t of VOCABULARIO) assert.equal(t.lecciones.length, 4, t.titulo);
  assert.equal((examenDiagnosticoVocabulario().match(/^\? /gm) || []).length, 36);
  delete env.SIN_CONTENIDO_BASICO;
  const admin = await entrar("diego@demo.mx");
  const mods = (await llamar("/api/admin/contenido", { cookie: admin })).j.modulos.filter((m) => m.nivel === "vocabulario");
  assert.equal(mods.length, 20); // diagnóstico + 18 temas + final
  const c = await entrar("voc@demo.mx", { nombre: "Voca Bulario", whatsapp: "3310001111" });
  let cat = (await llamar("/api/catalogo", { cookie: c })).j.niveles;
  let v = cat.find((n) => n.nivel === "vocabulario");
  assert.equal(v.comprado, false);
  assert.ok(v.manual_pdf);
  const leccion = v.temas[1].actividades[0].id;
  assert.equal((await llamar(`/api/leccion/${leccion}`, { cookie: c })).status, 403);
  // No se puede comprar solo.
  assert.notEqual((await llamar("/api/pago/transferencia", { metodo: "POST", cookie: c, datos: { concepto: "nivel", nivel: "vocabulario" } })).status, 200);
  // Con el Básico se abre solo.
  const id = (await llamar("/api/admin/alumnos", { cookie: admin })).j.alumnos.find((a) => a.correo === "voc@demo.mx").id;
  assert.equal((await llamar(`/api/admin/alumnos/${id}/pago`, { metodo: "POST", cookie: admin, datos: { concepto: "nivel", nivel: "basico", monto: 400, metodo: "efectivo" } })).status, 200);
  cat = (await llamar("/api/catalogo", { cookie: c })).j.niveles;
  v = cat.find((n) => n.nivel === "vocabulario");
  assert.equal(v.comprado, true);
  assert.equal((await llamar(`/api/leccion/${leccion}`, { cookie: c })).status, 200);
  assert.equal((await llamar("/api/manual/vocabulario.pdf", { cookie: c })).status, 200);
});

test("23 dic 2026: bienvenida editable, aviso a todos y examen en /api/yo", async () => {
  const { armarMensaje, textoNiveles, bienvenidaDe } = await import("../public/s/bienvenida.js");
  assert.equal(textoNiveles(["Básico", "Intermedio"]), "a los niveles Básico e Intermedio");
  assert.ok(armarMensaje("¡Hola {nombre}! {niveles} {correo}", { nombre: "Ana López", correo: "a@b.mx", niveles: "al nivel Básico" }).startsWith("¡Hola Ana! al nivel Básico a@b.mx"));
  const diego = await entrar("diego@demo.mx");
  assert.equal((await llamar("/api/admin/bienvenida", { metodo: "PUT", cookie: diego, datos: { bienvenida: "", cortesia: "x" } })).status, 400);
  const g = (await llamar("/api/admin/bienvenida", { metodo: "PUT", cookie: diego, datos: { bienvenida: "Hola {nombre} 🎉🎉", cortesia: "Regalo {nombre}" } })).j;
  assert.equal(g.plantillas.bienvenida, "Hola {nombre} 🎉🎉");
  assert.equal((await llamar("/api/admin/bienvenida", { cookie: diego })).j.editado, true);
  assert.deepEqual((await llamar("/api/admin/bienvenida", { metodo: "PUT", cookie: diego, datos: { restaurar: true } })).j.plantillas, bienvenidaDe(null));
  const a1 = await entrar("av1@demo.mx", { nombre: "Uno Prueba", whatsapp: "3311110001" });
  const a2 = await entrar("av2@demo.mx", { nombre: "Dos Prueba", whatsapp: "3311110002" });
  assert.equal((await llamar("/api/admin/mensajes/todos", { metodo: "POST", cookie: a1, datos: { texto: "x", ids: [1] } })).status, 403);
  const ids = (await llamar("/api/admin/alumnos", { cookie: diego })).j.alumnos.filter((x) => /^av\d@/.test(x.correo)).map((x) => x.id);
  const r = (await llamar("/api/admin/mensajes/todos", { metodo: "POST", cookie: diego, datos: { texto: "¡Hola {nombre}! Clase especial a las 8", ids, avisar: false } })).j;
  assert.equal(r.mensajes, 2);
  assert.equal((await llamar("/api/mensajes", { cookie: a2 })).j.mensajes[0].texto, "¡Hola Dos! Clase especial a las 8");
  // /api/yo trae su examen si ya lo hizo (null si no).
  assert.equal((await llamar("/api/yo", { cookie: a1 })).j.examen, null);
});

test("23 dic 2026: comprobantes de Asesor Sebas en .zip por mes", async () => {
  const { armarZip, crc32 } = await import("../worker/zip.js");
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
  const z = armarZip([{ nombre: "a.txt", datos: new TextEncoder().encode("hola") }]);
  assert.equal(new DataView(z.buffer).getUint32(0, true), 0x04034b50);
  const diego = await entrar("diego@demo.mx");
  assert.equal((await llamar("/api/admin/pagos-asesor/zip?mes=2026-12", { cookie: diego })).status, 404);
});

test("23 dic 2026: mensajito con imagen de apoyo (a todos y a uno)", async () => {
  const diego = await entrar("diego@demo.mx");
  const a1 = await entrar("img1@demo.mx", { nombre: "Ima Uno", whatsapp: "3311119001" });
  const a2 = await entrar("img2@demo.mx", { nombre: "Ima Dos", whatsapp: "3311119002" });
  const al = (await llamar("/api/admin/alumnos", { cookie: diego })).j.alumnos;
  const id1 = al.find((x) => x.correo === "img1@demo.mx").id;
  const fd = new FormData();
  fd.set("texto", "¡Hola {nombre}! Clase a las 8"); fd.set("avisar", "0"); fd.set("ids", JSON.stringify([id1]));
  fd.set("imagen", new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])], { type: "image/jpeg" }), "x.jpg");
  const res = await worker.fetch(new Request("http://localhost/api/admin/mensajes/todos", { method: "POST", body: fd, headers: { Cookie: diego } }), env);
  assert.equal(res.status, 200);
  const m = (await llamar("/api/mensajes", { cookie: a1 })).j.mensajes[0];
  assert.equal(m.texto, "¡Hola Ima! Clase a las 8"); assert.ok(m.imagen_id);
  const ver = (c) => worker.fetch(new Request(`http://localhost/api/mensajes/imagen/${m.imagen_id}`, { headers: { Cookie: c } }), env);
  assert.equal((await ver(a1)).headers.get("Content-Type"), "image/jpeg");
  assert.equal((await ver(a2)).status, 404);
  assert.equal((await ver(diego)).status, 200);
  // Sin imagen sigue funcionando con JSON.
  assert.equal((await llamar(`/api/admin/alumnos/${id1}/mensajes`, { metodo: "POST", cookie: diego, datos: { texto: "Hola", avisar: false } })).status, 200);
});

test("27 dic 2026: certificado al pasar el examen final con 80%+, con folio verificable", async () => {
  const a = await entrar("cert@demo.mx", { nombre: "Carla Certificada", whatsapp: "3311118001" });
  const yo = (await llamar("/api/yo", { cookie: a })).j;
  // Temas y examen final de prueba en el Básico.
  const ahora0 = new Date().toISOString();
  for (const [t, o] of [["Tema 1 · Saludos", 1], ["Tema 2 · Colores", 2]]) await env.DB.prepare("INSERT INTO modulos (titulo, nivel, orden) VALUES (?, 'basico', ?)").bind(t, o).run();
  const mf = await env.DB.prepare("INSERT INTO modulos (titulo, nivel, orden) VALUES ('Examen final · Básico', 'basico', 100)").run();
  await env.DB.prepare("INSERT INTO lecciones (modulo_id, titulo, texto, tipo, orden, actualizado) VALUES (?, 'Examen final', '? a | *b | c', 'examen', 1, ?)").bind(mf.meta?.last_row_id ?? mf.lastInsertRowid, ahora0).run();
  // Sin pasar el final: no hay certificado.
  assert.equal((await llamar("/api/certificado/basico", { cookie: a })).j.ok, false);
  const final = await env.DB.prepare("SELECT l.id FROM lecciones l JOIN modulos mo ON mo.id = l.modulo_id WHERE mo.nivel = 'basico' AND mo.titulo LIKE 'Examen final%' AND l.tipo = 'examen' LIMIT 1").first();
  assert.ok(final, "hay examen final del Básico");
  const alumno = await env.DB.prepare("SELECT id FROM alumnos WHERE correo = 'cert@demo.mx'").first();
  await env.DB.prepare("INSERT INTO intentos (alumno_id, leccion_id, datos, aciertos, total, fecha) VALUES (?, ?, '{}', 20, 36, ?)").bind(alumno.id, final.id, new Date().toISOString()).run();
  assert.equal((await llamar("/api/certificado/basico", { cookie: a })).j.ok, false); // 56%
  await env.DB.prepare("INSERT INTO intentos (alumno_id, leccion_id, datos, aciertos, total, fecha) VALUES (?, ?, '{}', 33, 36, ?)").bind(alumno.id, final.id, new Date().toISOString()).run();
  // Candadito: con el final aprobado pero el examen del tema 2 en 50%, todavía no.
  const m2 = await env.DB.prepare("SELECT id FROM modulos WHERE titulo = 'Tema 2 · Colores'").first();
  const ex2 = await env.DB.prepare("INSERT INTO lecciones (modulo_id, titulo, texto, tipo, orden, actualizado) VALUES (?, 'Examen · Tema 2', '? a | *b', 'examen', 9, ?)").bind(m2.id, ahora0).run();
  const ex2id = ex2.meta?.last_row_id ?? ex2.lastInsertRowid;
  await env.DB.prepare("INSERT INTO intentos (alumno_id, leccion_id, datos, aciertos, total, fecha) VALUES (?, ?, '{}', 5, 10, ?)").bind(alumno.id, ex2id, new Date().toISOString()).run();
  const falta = (await llamar("/api/certificado/basico", { cookie: a })).j;
  assert.equal(falta.ok, false); assert.equal(falta.final, true); assert.deepEqual(falta.faltan, ["Tema 2 · Colores"]);
  await env.DB.prepare("INSERT INTO intentos (alumno_id, leccion_id, datos, aciertos, total, fecha) VALUES (?, ?, '{}', 9, 10, ?)").bind(alumno.id, ex2id, new Date().toISOString()).run();
  const c = (await llamar("/api/certificado/basico", { cookie: a })).j;
  assert.equal(c.ok, true);
  assert.equal(c.porcentaje, 92); assert.match(c.folio, /^TD-B\d+-\d+$/); assert.ok(c.temas.includes("Colores")); assert.equal(c.nombre, "Carla Certificada");
  const ok = await worker.fetch(new Request(`http://localhost/certificado/${c.folio}`), env);
  assert.equal(ok.status, 200); assert.match(await ok.text(), /Certificado válido/);
  assert.equal((await worker.fetch(new Request("http://localhost/certificado/TD-B1-99999"), env)).status, 404);
});

test("libro digital que sube Diego (29 dic 2026): reemplaza al de fábrica y se puede regresar", async () => {
  const admin = await entrar("diego@demo.mx");
  const subir = async (bytes, nombre) => {
    const fd = new FormData(); fd.set("pdf", new File([bytes], nombre, { type: "application/pdf" }));
    const res = await worker.fetch(new Request("http://localhost/api/admin/manual/intermedio", { method: "POST", body: fd, headers: { Cookie: admin } }), env);
    return { status: res.status, j: await res.json() };
  };
  assert.equal((await subir(new TextEncoder().encode("hola"), "x.pdf")).status, 400); // no es PDF
  // 2 MB para que se guarde en varias partes
  const pdf = new Uint8Array(2_000_000); pdf.set(new TextEncoder().encode("%PDF-1.7\n")); pdf[1_500_000] = 7;
  env.RESEND_API_KEY = "prueba"; env.AVISO_MANUALES = "hola@asesorsebas.com";
  const correos = [];
  globalThis.fetch = async (url, opts = {}) => {
    if (String(url).includes("api.resend.com")) { correos.push(JSON.parse(opts.body)); return new Response("{}", { status: 200 }); }
    return fetchReal(url, opts);
  };
  const r = await subir(pdf, "Manual_Intermedio_8va.pdf");
  assert.equal(r.status, 200); assert.equal(r.j.tamano, 2_000_000); assert.equal(r.j.aviso, true);
  assert.equal(correos.length, 1);
  assert.deepEqual(correos[0].to, ["hola@asesorsebas.com"]);
  assert.match(correos[0].subject, /Diego subió un manual nuevo · Intermedio/);
  assert.equal(correos[0].attachments[0].filename, "Manual_Intermedio_8va.pdf");
  assert.equal(Buffer.from(correos[0].attachments[0].content, "base64").length, 2_000_000);
  globalThis.fetch = fetchReal; delete env.RESEND_API_KEY;
  const cont = await llamar("/api/admin/contenido", { cookie: admin });
  assert.equal(cont.j.manuales.intermedio.archivo, "Manual_Intermedio_8va.pdf");
  const c = await entrar("carla@demo.mx", { nombre: "Carla", whatsapp: "6141112233" });
  await env.DB.prepare("INSERT OR IGNORE INTO compras (alumno_id, nivel, desde) SELECT id, 'intermedio', '2026-12-01' FROM alumnos WHERE correo = 'carla@demo.mx'").run();
  const bajar = async () => new Uint8Array(await (await worker.fetch(new Request("http://localhost/api/manual/intermedio.pdf", { headers: { Cookie: c } }), env)).arrayBuffer());
  const b = await bajar();
  assert.equal(b.length, 2_000_000); assert.equal(b[1_500_000], 7);
  assert.equal((await llamar("/api/admin/manual/intermedio", { metodo: "DELETE", cookie: admin })).status, 200);
  const f = await bajar();
  assert.notEqual(f.length, 2_000_000); assert.equal(String.fromCharCode(...f.slice(0, 5)), "%PDF-");
  // Solo el admin puede subir
  const fd = new FormData(); fd.set("pdf", new File([pdf], "a.pdf"));
  assert.equal((await worker.fetch(new Request("http://localhost/api/admin/manual/intermedio", { method: "POST", body: fd, headers: { Cookie: c } }), env)).status, 403);
});

test("examen de diagnóstico del Avanzado (29 dic 2026): 32 preguntas, 2 por tema", async () => {
  const { examenDiagnosticoAvanzado } = await import("../worker/contenido-avanzado.js");
  const b = parsear(examenDiagnosticoAvanzado());
  assert.equal(b.filter((x) => x.t === "opcion").length, 32);
  assert.ok(b.every((x) => x.t !== "opcion" || x.ok >= 0));
});

test("acuerdo 29 dic 2026: suscripciones al 20% después de los gastos de suscripción; lo demás al 10%; cuenta de $12,000", async () => {
  const mes = hoyLocal().slice(0, 7);
  Object.assign(env, { COMISION_DESDE: mes, COMISION_MINIMO: "0", COMISION_SUSCRIPCION: "20", COMISION_SUSCRIPCION_DESDE: mes,
    PLATAFORMA_TOTAL: "12000", PLATAFORMA_DESGLOSE: "Plataforma $5,000 · IA $2,000 · Teachers $5,000", PLATAFORMA_PAGADO_PREVIO: "400" });
  const admin = await entrar("diego@demo.mx");
  const c = await entrar("ana@demo.mx", { nombre: "Ana López", whatsapp: "6141112233" });
  const ana = (await llamar("/api/yo", { cookie: c })).j;
  const ahora = new Date().toISOString();
  env.DB._db.prepare("INSERT INTO pagos (alumno_id, mp_id, monto, estado, fecha, concepto) VALUES (?, 'pay:n1', 400, 'aprobado', ?, 'nivel:basico')").run(ana.id, ahora);
  env.DB._db.prepare("INSERT INTO pagos (alumno_id, mp_id, monto, estado, fecha, concepto) VALUES (?, 'pay:s1', 200, 'aprobado', ?, 'asesorias:basico')").run(ana.id, ahora);
  env.DB._db.prepare("INSERT INTO pagos (alumno_id, mp_id, monto, estado, fecha, concepto) VALUES (?, 'pay:s2', 200, 'aprobado', ?, 'asesorias:basico')").run(ana.id, ahora);
  let m = (await llamar("/api/admin/pagos", { cookie: admin })).j.cuenta.meses.find((x) => x.mes === mes);
  assert.equal(m.suscripciones, 400);
  assert.equal(m.comision, 40 + 80, "10% de $400 del nivel + 20% de $400 de suscripciones");
  // Gasto de la IA del mes ($100): el 20% sale de lo que queda ($300).
  const fd = new FormData(); fd.set("concepto", "suscripcion"); fd.set("monto", "100"); fd.set("fecha", hoyLocal());
  fd.set("comprobante", new File([new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3])], "ia.jpg", { type: "image/jpeg" }));
  const res = await worker.fetch(new Request("http://localhost/api/admin/pagos-asesor", { method: "POST", body: fd, headers: { Cookie: admin } }), env);
  assert.equal(res.status, 200);
  const r = (await llamar("/api/admin/pagos", { cookie: admin })).j;
  m = r.cuenta.meses.find((x) => x.mes === mes);
  assert.equal(m.gasto_suscripcion, 100);
  assert.equal(m.comision, 40 + 60);
  assert.equal(r.cuenta.asesor.plataforma.total, 12000);
  assert.match(r.cuenta.asesor.plataforma.desglose, /Teachers/);
  // Sin comprobante no se registra, y tiene candado.
  const fd2 = new FormData(); fd2.set("concepto", "suscripcion"); fd2.set("monto", "50");
  assert.equal((await worker.fetch(new Request("http://localhost/api/admin/pagos-asesor", { method: "POST", body: fd2, headers: { Cookie: admin } }), env)).status, 400);
  const g = r.cuenta.asesor.pagos.find((p) => p.concepto === "suscripcion");
  assert.equal((await llamar(`/api/admin/pagos-asesor/${g.id}`, { metodo: "DELETE", cookie: admin })).status, 403);
});

test("minijuegos (30 dic 2026): Diego sube el .html, el alumno con el nivel lo juega en iframe y se guarda su mejor resultado", async () => {
  delete env.SIN_CONTENIDO_BASICO;
  const admin = await entrar("diego@demo.mx");
  const cont = await llamar("/api/admin/contenido", { cookie: admin });
  const tema = cont.j.modulos.find((m) => m.nivel === "basico" && /^Tema 3/.test(m.titulo)) || cont.j.modulos.find((m) => m.nivel === "basico");
  const html = new TextEncoder().encode("<!doctype html><html><body>" + "x".repeat(1_200_000) + "</body></html>"); // 2 partes
  const subir = async (url, campos, cookie = admin) => {
    const fd = new FormData();
    for (const [k, v] of Object.entries(campos)) fd.set(k, v);
    const res = await worker.fetch(new Request(`http://localhost${url}`, { method: "POST", body: fd, headers: { Cookie: cookie } }), env);
    return { status: res.status, j: await res.json() };
  };
  assert.equal((await subir("/api/admin/juegos", { titulo: "X", modulo_id: tema.id, archivo: new File([new Uint8Array([1, 2])], "x.pdf") })).status, 400);
  const r = await subir("/api/admin/juegos", { titulo: "Atrapa a los desobedientes", modulo_id: tema.id, orden: 1, publicado: "0", archivo: new File([html], "juego-verbos.html", { type: "text/html" }) });
  assert.equal(r.status, 200);
  const id = r.j.id;
  // Oculto: el admin sí lo ve, el alumno con el nivel todavía no.
  const ver = async (cookie) => worker.fetch(new Request(`http://localhost/juegos/${id}`, { headers: cookie ? { Cookie: cookie } : {} }), env);
  let res = await ver(admin);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("X-Frame-Options"), "SAMEORIGIN");
  assert.match(res.headers.get("Content-Security-Policy"), /frame-ancestors 'self'/);
  assert.equal((await res.arrayBuffer()).byteLength, html.length);
  const ana = await entrar("ana@demo.mx", { nombre: "Ana López", whatsapp: "6141112233" });
  const anaId = (await llamar("/api/yo", { cookie: ana })).j.id;
  env.DB._db.prepare("INSERT OR IGNORE INTO compras (alumno_id, nivel, desde) VALUES (?, 'basico', ?)").run(anaId, hoyLocal());
  assert.equal((await ver(ana)).status, 404);
  // Publicar y reemplazar el archivo (el id no cambia).
  assert.equal((await subir(`/api/admin/juegos/${id}`, { titulo: "Atrapa a los desobedientes", modulo_id: tema.id, orden: 1, publicado: "on", en_retos: "0" })).status, 200);
  res = await ver(ana);
  assert.equal(res.status, 200);
  const cat = (await llamar("/api/catalogo", { cookie: ana })).j;
  const t = cat.niveles.find((n) => n.nivel === "basico").temas.find((x) => x.id === tema.id);
  assert.equal(t.juegos[0].id, id); assert.equal(t.juegos[0].veces, 0);
  // Resultado: rangos validados y se queda el mejor.
  const mandar = (d) => llamar(`/api/juegos/${id}/resultado`, { metodo: "POST", cookie: ana, datos: d });
  let g = await mandar({ completado: true, estrellas: 9, puntos: 390, aciertos: 25, total: 27 });
  assert.equal(g.j.estrellas, 3); assert.equal(g.j.puntos, 390); assert.equal(g.j.record, true);
  g = await mandar({ completado: false, estrellas: 1, puntos: -50, aciertos: 3, total: 27 });
  assert.equal(g.j.estrellas, 3); assert.equal(g.j.puntos, 390); assert.equal(g.j.veces, 2); assert.equal(g.j.record, false);
  // Reemplazar el archivo no borra resultados.
  assert.equal((await subir(`/api/admin/juegos/${id}`, { titulo: "Atrapa", modulo_id: tema.id, publicado: "on", archivo: new File([new TextEncoder().encode("<html>v2</html>")], "v2.html") })).status, 200);
  assert.equal(await (await ver(ana)).text(), "<html>v2</html>");
  assert.equal((await llamar(`/api/juego/${id}`, { cookie: ana })).j.resultado.puntos, 390);
  // Sin el nivel no entra; sin sesión tampoco; un alumno no puede subir juegos.
  const pedro = await entrar("pedro@demo.mx", { nombre: "Pedro", whatsapp: "6141112244" });
  assert.equal((await ver(pedro)).status, 403);
  assert.equal((await ver(null)).status, 401);
  assert.equal((await llamar(`/api/juegos/${id}/resultado`, { metodo: "POST", cookie: pedro, datos: { estrellas: 3 } })).status, 403);
  assert.equal((await subir("/api/admin/juegos", { titulo: "Y", modulo_id: tema.id, archivo: new File([html], "y.html") }, ana)).status, 403);
  // Reto (30 dic 2026): cerrado → la liga manda al referido normal; abierto → página pública con el récord de Ana,
  // guarda el referido y el juego se puede jugar sin cuenta.
  const cod = (await llamar("/api/yo", { cookie: ana })).j.ref.codigo;
  const reto = (ruta) => worker.fetch(new Request(`http://localhost${ruta}`, { redirect: "manual" }), env);
  res = await reto(`/reto/${id}/${cod}`);
  assert.equal(res.status, 302); assert.match(res.headers.get("Location"), new RegExp(`/r/${cod}$`));
  assert.equal((await subir(`/api/admin/juegos/${id}`, { titulo: "Atrapa", modulo_id: tema.id, publicado: "on", en_retos: "on" })).status, 200);
  res = await reto(`/reto/${id}/${cod}`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get("Set-Cookie"), new RegExp(`td_ref=${anaId};`));
  const pag = await res.text();
  assert.match(pag, /¿Superas a Ana\? 390 puntos en Atrapa/);
  assert.match(pag, /src="\/juegos\//);
  assert.equal((await ver(null)).status, 200);
  assert.equal((await reto(`/reto/${id}/XX999`)).status, 200); // código inválido: se puede jugar, sin récord ni cookie
  assert.equal((await reto(`/reto/99999/${cod}`)).status, 302);
  // Borrar.
  assert.equal((await llamar(`/api/admin/juegos/${id}`, { metodo: "DELETE", cookie: admin })).status, 200);
  assert.equal((await ver(admin)).status, 404);
  env.SIN_CONTENIDO_BASICO = "1";
});

test("secciones nuevas (30 dic 2026): Diego crea 'Patrones' y se abre de regalo con cualquier nivel, como Vocabulario", async () => {
  const admin = await entrar("diego@demo.mx");
  let r = await llamar("/api/admin/secciones", { metodo: "POST", cookie: admin, datos: { nombre: "Patrones", descripcion: "Estructuras clave", publicado: false } });
  assert.equal(r.status, 200); assert.equal(r.j.clave, "patrones");
  assert.equal((await llamar("/api/admin/secciones", { metodo: "POST", cookie: admin, datos: { nombre: "patrones" } })).status, 400);
  const cont = await llamar("/api/admin/contenido", { cookie: admin });
  assert.equal(cont.j.secciones[0].nombre, "Patrones");
  // Tema y actividad dentro de la sección.
  const t = await llamar("/api/admin/modulos", { metodo: "POST", cookie: admin, datos: { titulo: "Patrón 1 · I want to", nivel: "patrones", orden: 1, publicado: true } });
  assert.equal(t.status, 200);
  const mod = (await llamar("/api/admin/contenido", { cookie: admin })).j.modulos.find((m) => m.titulo === "Patrón 1 · I want to");
  assert.equal(mod.nivel, "patrones");
  const ana = await entrar("ana@demo.mx", { nombre: "Ana López", whatsapp: "6141112233" });
  const anaId = (await llamar("/api/yo", { cookie: ana })).j.id;
  // Oculta: Ana no la ve; Diego sí.
  let cat = (await llamar("/api/catalogo", { cookie: ana })).j;
  assert.ok(!cat.niveles.some((n) => n.nivel === "patrones"));
  assert.ok((await llamar("/api/catalogo", { cookie: admin })).j.niveles.some((n) => n.nivel === "patrones" && n.oculta));
  assert.equal((await llamar("/api/admin/secciones/patrones", { metodo: "PUT", cookie: admin, datos: { nombre: "Patrones", descripcion: "Estructuras clave", publicado: true } })).status, 200);
  cat = (await llamar("/api/catalogo", { cookie: ana })).j;
  let p = cat.niveles.find((n) => n.nivel === "patrones");
  assert.equal(p.comprado, false); assert.equal(p.regalo, true); assert.equal(p.extra, true); assert.equal(p.temas.length, 1);
  // Con cualquier nivel se abre.
  env.DB._db.prepare("INSERT OR IGNORE INTO compras (alumno_id, nivel, desde) VALUES (?, 'intermedio', ?)").run(anaId, hoyLocal());
  p = (await llamar("/api/catalogo", { cookie: ana })).j.niveles.find((n) => n.nivel === "patrones");
  assert.equal(p.comprado, true);
  // No se borra con temas; sin temas sí.
  assert.equal((await llamar("/api/admin/secciones/patrones", { metodo: "DELETE", cookie: admin })).status, 400);
  assert.equal((await llamar(`/api/admin/modulos/${mod.id}`, { metodo: "DELETE", cookie: admin })).status, 200);
  assert.equal((await llamar("/api/admin/secciones/patrones", { metodo: "DELETE", cookie: admin })).status, 200);
  assert.ok(!(await llamar("/api/catalogo", { cookie: ana })).j.niveles.some((n) => n.nivel === "patrones"));
  // Un alumno no crea secciones; no se puede tocar una sección fija.
  assert.equal((await llamar("/api/admin/secciones", { metodo: "POST", cookie: ana, datos: { nombre: "X" } })).status, 403);
  assert.equal((await llamar("/api/admin/secciones/vocabulario", { metodo: "DELETE", cookie: admin })).status, 404);
});

test("estrellas de recompensa (30 dic 2026): Diego da y quita estrellas; el alumno ve su total", async () => {
  const admin = await entrar("diego@demo.mx");
  const ana = await entrar("ana@demo.mx", { nombre: "Ana López", whatsapp: "6141112233" });
  const anaId = (await llamar("/api/yo", { cookie: ana })).j.id;
  assert.equal((await llamar("/api/yo", { cookie: ana })).j.estrellas.total, 0);
  let r = await llamar(`/api/admin/alumnos/${anaId}/estrellas`, { metodo: "POST", cookie: admin, datos: { cantidad: 5, motivo: "Asesoría en vivo" } });
  assert.equal(r.status, 200); assert.equal(r.j.estrellas.total, 5);
  r = await llamar(`/api/admin/alumnos/${anaId}/estrellas`, { metodo: "POST", cookie: admin, datos: { cantidad: 3 } });
  assert.equal(r.j.estrellas.total, 8);
  assert.equal((await llamar(`/api/admin/alumnos/${anaId}/estrellas`, { metodo: "POST", cookie: admin, datos: { cantidad: -20 } })).status, 400);
  assert.equal((await llamar(`/api/admin/alumnos/${anaId}/estrellas`, { metodo: "POST", cookie: admin, datos: { cantidad: 0 } })).status, 400);
  assert.equal((await llamar(`/api/admin/alumnos/${anaId}/estrellas`, { metodo: "POST", cookie: ana, datos: { cantidad: 50 } })).status, 403);
  // Deshacer el +3.
  r = await llamar(`/api/admin/estrellas/${r.j.estrellas.historial[0].id}`, { metodo: "DELETE", cookie: admin });
  assert.equal(r.j.estrellas.total, 5);
  const yo = (await llamar("/api/yo", { cookie: ana })).j;
  assert.equal(yo.estrellas.total, 5); assert.equal(yo.estrellas.historial[0].motivo, "Asesoría en vivo");
  const lista = (await llamar("/api/admin/alumnos", { cookie: admin })).j.alumnos;
  assert.equal(lista.find((a) => a.id === anaId).estrellas, 5);
  assert.equal((await llamar(`/api/admin/alumnos/${anaId}/detalle`, { cookie: admin })).j.estrellas.total, 5);
});

test("material descargable por tema (31 dic 2026): Diego sube un PDF y solo quien tiene el nivel lo abre", async () => {
  const admin = await entrar("diego@demo.mx");
  const tema = (await llamar("/api/admin/contenido", { cookie: admin })).j.modulos.find((m) => m.nivel === "basico" && !m.gratis);
  const pdf = new Uint8Array(await (await import("node:fs/promises")).readFile(new URL("../public/manuales/basico.pdf", import.meta.url)).catch(() => new TextEncoder().encode("%PDF-1.4\n%prueba\n")));
  const subir = (ruta, campos, cookie = admin) => {
    const f = new FormData(); for (const [k, v] of Object.entries(campos)) f.set(k, v);
    return worker.fetch(new Request(`http://localhost${ruta}`, { method: "POST", body: f, headers: { cookie } }), env);
  };
  assert.equal((await subir("/api/admin/materiales", { modulo_id: tema.id, archivo: new File(["hola"], "x.exe") })).status, 400);
  assert.equal((await subir("/api/admin/materiales", { modulo_id: tema.id, archivo: new File(["hola"], "falso.pdf") })).status, 400);
  let res = await subir("/api/admin/materiales", { modulo_id: tema.id, archivo: new File([pdf], "100_verbos_-_Manual_Basico.pdf") });
  assert.equal(res.status, 200);
  const id = (await res.json()).id;
  const mat = (await llamar("/api/admin/contenido", { cookie: admin })).j.modulos.find((m) => m.id === tema.id).materiales[0];
  assert.equal(mat.titulo, "100 verbos Manual Basico");
  const ana = await entrar("ana@demo.mx", { nombre: "Ana López", whatsapp: "6141112233" });
  const anaId = (await llamar("/api/yo", { cookie: ana })).j.id;
  const ver = (cookie, q = "") => worker.fetch(new Request(`http://localhost/material/${id}${q}`, { headers: cookie ? { cookie } : {}, redirect: "manual" }), env);
  assert.equal((await ver(null)).status, 302);
  assert.equal((await ver(ana)).status, 403);
  env.DB._db.prepare("INSERT OR IGNORE INTO compras (alumno_id, nivel, desde) VALUES (?, 'basico', ?)").run(anaId, hoyLocal());
  res = await ver(ana);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("Content-Type"), "application/pdf");
  assert.match(res.headers.get("Content-Disposition"), /^inline/);
  assert.equal((await res.arrayBuffer()).byteLength, pdf.length);
  assert.match((await ver(ana, "?bajar=1")).headers.get("Content-Disposition"), /^attachment/);
  const t = (await llamar("/api/catalogo", { cookie: ana })).j.niveles.find((n) => n.nivel === "basico").temas.find((x) => x.id === tema.id);
  assert.equal(t.materiales[0].ext, "pdf");
  assert.equal((await subir("/api/admin/materiales", { modulo_id: tema.id, archivo: new File([pdf], "y.pdf") }, ana)).status, 403);
  assert.equal((await llamar(`/api/admin/materiales/${id}`, { metodo: "DELETE", cookie: admin })).status, 200);
  assert.equal((await ver(ana)).status, 404);
});

test("espacio de videos en Stream (1 ene 2027): el panel ve minutos usados contra el límite", async () => {
  const admin = await entrar("diego@demo.mx");
  assert.equal((await llamar("/api/admin/stream-uso", { cookie: admin })).j.disponible, false);
  env.CF_ACCOUNT_ID = "cuenta"; env.CF_STREAM_TOKEN = "token";
  globalThis.fetch = async (url) => {
    if (String(url).endsWith("/stream/storage-usage")) return Response.json({ success: true, result: { totalStorageMinutes: 612.4, totalStorageMinutesLimit: 1000, videoCount: 9 } });
    return Response.json({});
  };
  try {
    const r = (await llamar("/api/admin/stream-uso?fresco=1", { cookie: admin })).j;
    assert.deepEqual(r, { disponible: true, minutos: 612, limite: 1000, videos: 9 });
    const ana = await entrar("ana@demo.mx", { nombre: "Ana López", whatsapp: "6141112233" });
    assert.equal((await llamar("/api/admin/stream-uso", { cookie: ana })).status, 403);
  } finally { delete env.CF_ACCOUNT_ID; delete env.CF_STREAM_TOKEN; }
});

test("banco de preguntas (1 ene 2027): finales y diagnósticos muestran N al azar de un banco más grande", async () => {
  delete env.SIN_CONTENIDO_BASICO;
  const admin = await entrar("diego@demo.mx");
  const ana = await entrar("ana@demo.mx", { nombre: "Ana López", whatsapp: "6141112233" });
  const anaId = (await llamar("/api/yo", { cookie: ana })).j.id;
  for (const n of ["basico", "intermedio", "avanzado"]) env.DB._db.prepare("INSERT OR IGNORE INTO compras (alumno_id, nivel, desde) VALUES (?, ?, ?)").run(anaId, n, hoyLocal());
  const exs = env.DB._db.prepare("SELECT l.id, l.titulo, l.texto FROM lecciones l JOIN modulos mo ON mo.id = l.modulo_id WHERE l.tipo = 'examen' AND (mo.titulo LIKE 'Examen final%' OR mo.titulo LIKE 'Examen de diagnóstico%') AND mo.titulo NOT LIKE '%(anterior)%'").all();
  assert.ok(exs.length >= 6, `exámenes: ${exs.length}`);
  for (const ex of exs) {
    const m = /^@ preguntas (\d+)/m.exec(ex.texto);
    assert.ok(m, `${ex.titulo} sin banco`);
    const banco = ex.texto.split("\n").filter((l) => /^[?_] /.test(l)).length;
    assert.ok(banco >= Number(m[1]) * 2 - 5, `${ex.titulo}: banco ${banco} para ${m[1]}`);
    if (process.env.VER_BANCOS) console.log("BANCO", ex.titulo, m[1], banco);
  }
  const fin = exs.find((x) => x.titulo === "Examen final · Nivel Básico" || /Examen final.*B[aá]sico/.test(x.titulo));
  const a = (await llamar(`/api/leccion/${fin.id}`, { cookie: ana })).j;
  const preg = a.bloques.filter((b) => ["opcion", "huecos", "abierta"].includes(b.t));
  assert.equal(preg.length, 36);
  assert.ok(a.bloques.every((b) => b.t !== "sorteo" && b.t !== "h2"));
  assert.ok(preg.filter((b) => b.t === "opcion").every((b) => Array.isArray(b.orden) && b.orden.length === b.ops.length && b.ok === undefined));
  // Recargar antes de calificar: mismo examen.
  const a2 = (await llamar(`/api/leccion/${fin.id}`, { cookie: ana })).j;
  assert.deepEqual(a2.bloques.map((b) => b.id), a.bloques.map((b) => b.id));
  // Califica solo las 36 que vio.
  const r = (await llamar(`/api/leccion/${fin.id}/respuestas`, { metodo: "POST", cookie: ana, datos: { datos: {} } })).j;
  assert.equal(r.resultado.total, preg.reduce((s, b) => s + (b.t === "huecos" ? b.partes.filter((p) => typeof p !== "string").length : b.t === "opcion" ? 1 : 0), 0));
  // El siguiente intento es otro sorteo.
  const a3 = (await llamar(`/api/leccion/${fin.id}`, { cookie: ana })).j;
  assert.notDeepEqual(a3.bloques.map((b) => b.id), a.bloques.map((b) => b.id));
});

test("video (1 ene 2027): pegar liga de YouTube a un video de Stream lo cambia y borra el de Stream", async () => {
  const admin = await entrar("diego@demo.mx");
  const tema = (await llamar("/api/admin/contenido", { cookie: admin })).j.modulos.find((m) => m.nivel === "basico");
  env.CF_ACCOUNT_ID = "cuenta"; env.CF_STREAM_TOKEN = "token";
  const borrados = [];
  globalThis.fetch = async (url, opts = {}) => { if ((opts.method || "GET") === "DELETE") borrados.push(String(url)); return Response.json({ success: true, result: {} }); };
  try {
    const uid = "a".repeat(32);
    await llamar("/api/admin/videos", { metodo: "POST", cookie: admin, datos: { modulo_id: tema.id, titulo: "Clase Stream", stream_uid: uid } });
    const v = env.DB._db.prepare("SELECT id FROM videos WHERE stream_uid = ?").get(uid);
    // Editar sin liga: sigue en Stream.
    await llamar(`/api/admin/videos/${v.id}`, { metodo: "PUT", cookie: admin, datos: { modulo_id: tema.id, titulo: "Clase Stream", liga: "" } });
    assert.equal(env.DB._db.prepare("SELECT stream_uid FROM videos WHERE id = ?").get(v.id).stream_uid, uid);
    // Con liga de YouTube: cambia y se borra de Stream.
    const r = await llamar(`/api/admin/videos/${v.id}`, { metodo: "PUT", cookie: admin, datos: { modulo_id: tema.id, titulo: "Clase Stream", liga: "https://youtu.be/dQw4w9WgXcQ" } });
    assert.equal(r.status, 200);
    const d = env.DB._db.prepare("SELECT stream_uid, vimeo_id FROM videos WHERE id = ?").get(v.id);
    assert.equal(d.stream_uid, null); assert.equal(d.vimeo_id, "yt:dQw4w9WgXcQ");
    assert.ok(borrados.some((u) => u.endsWith(`/stream/${uid}`)));
  } finally { delete env.CF_ACCOUNT_ID; delete env.CF_STREAM_TOKEN; }
});

test("secciones con acceso (2 ene 2027): regalo, gratis para todos o solo a quien Diego habilite (y por nivel)", async () => {
  const admin = await entrar("diego@demo.mx");
  const ana = await entrar("ana@demo.mx", { nombre: "Ana López", whatsapp: "6141112233" });
  const anaId = (await llamar("/api/yo", { cookie: ana })).j.id;
  const sec = async (clave) => (await llamar("/api/catalogo", { cookie: ana })).j.niveles.find((n) => n.nivel === clave);
  // Teachers Training: solo a quien Diego habilite, o a quien compre el Avanzado.
  let r = await llamar("/api/admin/secciones", { metodo: "POST", cookie: admin, datos: { nombre: "Teachers Training", acceso: "condicion", con_niveles: ["avanzado", "xx"] } });
  assert.equal(r.status, 200);
  const tt = r.j.clave;
  let s = await sec(tt);
  assert.equal(s.comprado, false); assert.equal(s.acceso, "condicion"); assert.equal(s.regalo, false); assert.deepEqual(s.con_niveles, ["avanzado"]);
  // Un nivel cualquiera no la abre.
  env.DB._db.prepare("INSERT OR IGNORE INTO compras (alumno_id, nivel, desde) VALUES (?, 'basico', ?)").run(anaId, hoyLocal());
  assert.equal((await sec(tt)).comprado, false);
  // Diego la habilita a mano.
  let d = (await llamar(`/api/admin/alumnos/${anaId}/detalle`, { cookie: admin })).j;
  assert.deepEqual(d.secciones_especiales, [{ clave: tt, nombre: "Teachers Training", habilitada: false, por_nivel: false }]);
  assert.equal((await llamar(`/api/admin/alumnos/${anaId}/secciones/${tt}`, { metodo: "POST", cookie: admin })).status, 200);
  assert.equal((await sec(tt)).comprado, true);
  assert.equal((await llamar(`/api/admin/alumnos/${anaId}/secciones/${tt}`, { metodo: "DELETE", cookie: admin })).status, 200);
  assert.equal((await sec(tt)).comprado, false);
  // Comprar el Avanzado la abre sola.
  env.DB._db.prepare("INSERT OR IGNORE INTO compras (alumno_id, nivel, desde) VALUES (?, 'avanzado', ?)").run(anaId, hoyLocal());
  assert.equal((await sec(tt)).comprado, true);
  d = (await llamar(`/api/admin/alumnos/${anaId}/detalle`, { cookie: admin })).j;
  assert.equal(d.secciones_especiales[0].por_nivel, true);
  // Gratis para todos: la ve alguien sin comprar.
  r = await llamar("/api/admin/secciones", { metodo: "POST", cookie: admin, datos: { nombre: "Bienvenida", acceso: "todos" } });
  const pepe = await entrar("pepe@demo.mx", { nombre: "Pepe", whatsapp: "6141112244" });
  const bien = (await llamar("/api/catalogo", { cookie: pepe })).j.niveles.find((n) => n.nivel === r.j.clave);
  assert.equal(bien.comprado, true); assert.equal(bien.acceso, "todos");
  const ttPepe = (await llamar("/api/catalogo", { cookie: pepe })).j.niveles.find((n) => n.nivel === tt);
  assert.equal(ttPepe.comprado, false);
  // Cambiar la regla con PUT; un alumno no puede habilitarse solo.
  assert.equal((await llamar(`/api/admin/secciones/${tt}`, { metodo: "PUT", cookie: admin, datos: { nombre: "Teachers Training", acceso: "regalo" } })).status, 200);
  assert.equal((await sec(tt)).regalo, true);
  assert.equal((await llamar(`/api/admin/alumnos/${anaId}/secciones/${tt}`, { metodo: "POST", cookie: ana })).status, 403);
  for (const c of [tt, r.j.clave]) await llamar(`/api/admin/secciones/${c}`, { metodo: "DELETE", cookie: admin });
});

test("juegos gratis (2 ene 2027): Diego marca juegos como gratis y salen en /juegos para jugar sin cuenta", async () => {
  delete env.SIN_CONTENIDO_BASICO;
  const admin = await entrar("diego@demo.mx");
  const tema = (await llamar("/api/admin/contenido", { cookie: admin })).j.modulos.find((m) => m.nivel === "basico" && !m.gratis);
  const subir = (ruta, campos) => { const f = new FormData(); for (const [k, v] of Object.entries(campos)) f.set(k, v); return worker.fetch(new Request(`http://localhost${ruta}`, { method: "POST", body: f, headers: { cookie: admin } }), env); };
  const html = new File(["<!doctype html><html><body>juego</body></html>"], "j.html");
  const pub = (ruta) => worker.fetch(new Request(`http://localhost${ruta}`, { redirect: "manual" }), env);
  // Sin juegos gratis: /juegos manda al examen.
  assert.equal((await pub("/juegos")).status, 302);
  let r = await subir("/api/admin/juegos", { titulo: "Atrapa", modulo_id: tema.id, publicado: "on", en_retos: "0", gratis: "on", mensaje_gratis: "🎂 Regalo de cumpleaños", archivo: html });
  const id = (await r.json()).id;
  r = await pub("/juegos");
  assert.equal(r.status, 200);
  const pag = await r.text();
  assert.match(pag, /Regalo de cumpleaños/); assert.match(pag, new RegExp(`href="/reto/${id}"`));
  // Se juega sin cuenta aunque esté apagado en retos, porque es gratis.
  assert.equal((await pub(`/reto/${id}`)).status, 200);
  assert.equal((await pub(`/juegos/${id}`)).status, 200);
  assert.equal((await llamar("/api/publico")).j.juegos_gratis, 1);
  // Adentro: alguien que entra sin comprar lo ve y lo juega.
  const pepe = await entrar("pepe@demo.mx", { nombre: "Pepe", whatsapp: "6141112244" });
  const cat = (await llamar("/api/catalogo", { cookie: pepe })).j;
  assert.equal(cat.juegos_gratis.length, 1); assert.equal(cat.juegos_gratis[0].id, id);
  assert.equal((await llamar(`/api/juego/${id}`, { cookie: pepe })).status, 200);
  assert.equal((await llamar(`/api/juegos/${id}/resultado`, { metodo: "POST", cookie: pepe, datos: { estrellas: 2, puntos: 100, aciertos: 8, total: 10, completado: true } })).status, 200);
  assert.equal((await llamar("/api/catalogo", { cookie: pepe })).j.juegos_gratis[0].puntos, 100);
  // Quitarle lo gratis.
  await subir(`/api/admin/juegos/${id}`, { titulo: "Atrapa", modulo_id: tema.id, publicado: "on", en_retos: "0", gratis: "0" });
  assert.equal((await pub("/juegos")).status, 302);
  assert.equal((await pub(`/juegos/${id}`)).status, 401);
  assert.equal((await llamar(`/api/juego/${id}`, { cookie: pepe })).status, 403);
});
