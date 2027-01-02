// Panel de Diego (/admin): alumnos y sus niveles, contenido por nivel y tema (clases, actividades, exámenes, manual),
// asesorías en vivo, pagos y avisos de Mercado Pago. Solo correos de ADMIN_EMAILS (entran con el mismo código por correo).
import { rutasAvisosAdmin } from "./avisos.js";
import { rutasGrabacionesAdmin } from "./grabaciones.js";
import { rutasMensajesAdmin } from "./mensajes.js";
import { rutasManualAdmin, manualesSubidos } from "./manual-subido.js";
import { rutasJuegosAdmin, juegosAdmin } from "./juegos.js";
import { rutasEstrellasAdmin, estrellasDe } from "./estrellas.js";
import { rutasMaterialAdmin, materialesAdmin } from "./material.js";
import { json, Publico, leerJson, limpiar, correoValido, whatsapp, iso, hoyLocal, esFecha } from "./util.js";
import { NIVELES, TIPOS, esNivel, esNivelContenido, nivelesDe, proximaAsesoria, SECCIONES, cargarSecciones, claveSeccion, esSeccionExtra, ACCESOS_SECCION, accesoDe, nivelesDeSeccion } from "./db.js";
import { esAdmin } from "./auth.js";
import { revisarAlumno, registrarCompra, CONCEPTOS } from "./mp.js";
import { videoDeLiga } from "./contenido.js";
import { PREGUNTAS, AREAS, TEMA_DE_AREA } from "./ubicacion.js";
import { crearSubida, estadoVideo, borrarVideo, streamListo, usoStream, olvidarUsoStream } from "./stream.js";
import { parsear } from "../public/s/formato.js";
import { plantillasDe } from "../public/s/seguimiento.js";
import { armarZip } from "./zip.js";
import { hayPdf } from "./manual-pdf.js";
import { bienvenidaDe, CLAVES_BIENVENIDA } from "../public/s/bienvenida.js";

const bit = (v) => (v ? 1 : 0);
const num = (v, def = 0) => (Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : def);
const nivel = (v) => (esNivelContenido(v) ? v : "basico"); // temas: incluye Vocabulario
const tipo = (v) => (TIPOS.includes(v) ? v : "actividad");
const hora = (v, def) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(v || "")) ? String(v) : def);

// "suscripcion" (29 dic 2026): lo que cobran los servicios que se meten solo para las suscripciones mensuales (p. ej. la IA);
// se descuenta antes de sacar el 20% de Asesor Sebas. Lleva comprobante y candado como los pagos a Asesor Sebas.
const CONCEPTOS_SALIDA = ["comision", "plataforma", "suscripcion", "pauta", "varios", "personal"];
const CON_CANDADO = ["comision", "plataforma", "suscripcion"];

export async function rutasAdmin(request, env, url, r) {
  if (!r.admin) throw new Publico("Esta sección es solo para el administrador.", 403, "no_admin");
  const av = await rutasAvisosAdmin(request, env, url);
  if (av) return av;
  const gr = await rutasGrabacionesAdmin(request, env, url);
  if (gr) return gr;
  const man = await rutasManualAdmin(request, env, url);
  if (man) return man;
  const jg = await rutasJuegosAdmin(request, env, url);
  if (jg) return jg;
  const mt = await rutasMaterialAdmin(request, env, url);
  if (mt) return mt;
  const ms = await rutasMensajesAdmin(request, env, url);
  if (ms) return ms;
  const es = await rutasEstrellasAdmin(env, request, url.pathname, request.method);
  if (es) return es;
  const { pathname } = url;
  const m = request.method;
  const hoy = hoyLocal();
  let mm;

  // ---------- Alumnos ----------
  if (pathname === "/api/admin/alumnos" && m === "GET") {
    const [al, co] = await Promise.all([
      env.DB.prepare(
        `SELECT a.*, (SELECT COUNT(*) FROM pagos p WHERE p.alumno_id = a.id) AS pagos,
                (SELECT COUNT(*) FROM intentos x WHERE x.alumno_id = a.id) AS intentos,
                (SELECT COUNT(*) FROM referidos r WHERE r.referidor_id = a.id) AS referidos,
                (SELECT COALESCE(SUM(e.cantidad), 0) FROM estrellas e WHERE e.alumno_id = a.id) AS estrellas
         FROM alumnos a ORDER BY a.baja, a.nombre COLLATE NOCASE`,
      ).all(),
      env.DB.prepare("SELECT * FROM compras").all(),
    ]);
    const alumnos = al.results.filter((a) => !esAdmin(env, a.correo)).map((a) => {
      const compras = co.results.filter((c) => c.alumno_id === a.id && !a.baja);
      const niveles = a.cortesia && !a.baja ? [...NIVELES] : compras.map((c) => c.nivel);
      return { ...a, niveles, asesorias: compras.filter((c) => c.asesorias_hasta >= hoy).map((c) => c.nivel) };
    });
    const activos = alumnos.filter((a) => !a.baja);
    return json({
      alumnos,
      resumen: {
        total: alumnos.length,
        con_nivel: activos.filter((a) => a.niveles.length).length,
        sin_compra: activos.filter((a) => !a.niveles.length).length,
        asesorias: activos.filter((a) => a.asesorias.length).length,
        ...Object.fromEntries(NIVELES.map((n) => [n, activos.filter((a) => a.niveles.includes(n)).length])),
      },
      hoy,
    });
  }

  if (pathname === "/api/admin/alumnos" && m === "POST") {
    const b = await leerJson(request);
    const nombre = limpiar(b.nombre, 80);
    const correo = correoValido(b.correo);
    if (nombre.length < 2 || !correo) throw new Publico("Nombre y correo son obligatorios.");
    const existe = await env.DB.prepare("SELECT id FROM alumnos WHERE correo = ? COLLATE NOCASE").bind(correo).first();
    if (existe) throw new Publico("Ya hay un alumno con ese correo.", 409, "duplicado");
    if (b.cortesia && limpiar(b.razon_cortesia, 300).length < 5) throw new Publico("Escribe la razón de la cortesía.");
    const nuevo = await env.DB.prepare("INSERT INTO alumnos (nombre, correo, whatsapp, plan, cortesia, notas, creado) VALUES (?, ?, ?, 'normal', ?, ?, ?)")
      .bind(nombre, correo, whatsapp(b.whatsapp), bit(b.cortesia), limpiar(b.notas, 1000) || null, iso()).run();
    const nuevoId = nuevo?.meta?.last_row_id ?? nuevo?.lastInsertRowid;
    if (b.cortesia) await anotarCortesiaTotal(env, nuevoId, b.razon_cortesia);
    return json({ ok: true, id: Number(nuevoId) || null });
  }

  if ((mm = /^\/api\/admin\/alumnos\/(\d+)$/.exec(pathname)) && m === "PUT") {
    const b = await leerJson(request);
    const nombre = limpiar(b.nombre, 80);
    if (nombre.length < 2) throw new Publico("Escribe el nombre.");
    const antes = await alumno(env, mm[1]);
    if (b.cortesia && !antes.cortesia) await anotarCortesiaTotal(env, antes.id, b.razon_cortesia);
    await env.DB.prepare("UPDATE alumnos SET nombre = ?, whatsapp = ?, cortesia = ?, notas = ?, baja = ? WHERE id = ?")
      .bind(nombre, whatsapp(b.whatsapp), bit(b.cortesia), limpiar(b.notas, 1000) || null, bit(b.baja), mm[1]).run();
    if (b.baja) await env.DB.prepare("DELETE FROM sesiones WHERE alumno_id = ?").bind(mm[1]).run();
    return json({ ok: true });
  }

  if ((mm = /^\/api\/admin\/alumnos\/(\d+)\/revisar$/.exec(pathname)) && m === "POST") {
    const a = await alumno(env, mm[1]);
    return json(await revisarAlumno(env, a.id));
  }

  // Pago fuera de Mercado Pago (efectivo, transferencia o cortesía): da el nivel o un mes de suscripción a asesorías.
  if ((mm = /^\/api\/admin\/alumnos\/(\d+)\/pago$/.exec(pathname)) && m === "POST") {
    const a = await alumno(env, mm[1]);
    const b = await leerJson(request);
    if (!esNivel(b.nivel) || !CONCEPTOS.includes(b.concepto)) throw new Publico("Elige el nivel y qué pagó.");
    const metodo = limpiar(b.metodo, 40) || "efectivo";
    const esCortesia = /cortes/i.test(metodo) || !(Number(b.monto) > 0);
    const razon = limpiar(b.razon, 300);
    if (esCortesia && razon.length < 5) throw new Publico("Escribe la razón de la cortesía (para que Asesor Sebas sepa por qué no hubo cobro).");
    const res = await registrarCompra(env, {
      alumnoId: a.id, concepto: b.concepto, nivel: b.nivel, pagoId: `manual:${Date.now()}:${crypto.randomUUID().slice(0, 8)}`,
      monto: esCortesia ? 0 : Number(b.monto), detalle: esCortesia ? "cortesía" : metodo, nota: esCortesia ? razon : null,
    });
    if (res === "sin nivel") throw new Publico("Para renovar asesorías primero debe tener el nivel.");
    return json({ ok: true });
  }

  // Ajustes a mano de un nivel: cambiar la fecha de fin de asesorías o quitar el nivel (reembolso o error).
  if ((mm = /^\/api\/admin\/alumnos\/(\d+)\/nivel\/([a-z]+)$/.exec(pathname)) && (m === "PUT" || m === "DELETE")) {
    if (!esNivel(mm[2])) throw new Publico("Ese nivel no existe.", 404);
    if (m === "DELETE") {
      await env.DB.prepare("DELETE FROM compras WHERE alumno_id = ? AND nivel = ?").bind(mm[1], mm[2]).run();
      return json({ ok: true });
    }
    const b = await leerJson(request);
    if (b.asesorias_hasta && !esFecha(b.asesorias_hasta)) throw new Publico("Revisa la fecha.");
    await env.DB.prepare("UPDATE compras SET asesorias_hasta = ? WHERE alumno_id = ? AND nivel = ?").bind(b.asesorias_hasta || null, mm[1], mm[2]).run();
    return json({ ok: true });
  }

  if ((mm = /^\/api\/admin\/alumnos\/(\d+)\/cerrar-sesion$/.exec(pathname)) && m === "POST") {
    await env.DB.prepare("DELETE FROM sesiones WHERE alumno_id = ?").bind(mm[1]).run();
    return json({ ok: true });
  }

  if ((mm = /^\/api\/admin\/alumnos\/(\d+)\/detalle$/.exec(pathname)) && m === "GET") {
    const a = await alumno(env, mm[1]);
    const [pagos, compras, acts, ses] = await Promise.all([
      env.DB.prepare("SELECT * FROM pagos WHERE alumno_id = ? ORDER BY fecha DESC LIMIT 30").bind(a.id).all(),
      env.DB.prepare("SELECT * FROM compras WHERE alumno_id = ?").bind(a.id).all(),
      env.DB.prepare(
        `SELECT i.leccion_id, l.titulo, l.tipo, mo.titulo AS tema, mo.nivel, COUNT(*) AS intentos, MAX(i.fecha) AS ultimo,
                MAX(CASE WHEN i.total > 0 THEN 100.0 * i.aciertos / i.total END) AS mejor
         FROM intentos i JOIN lecciones l ON l.id = i.leccion_id JOIN modulos mo ON mo.id = l.modulo_id
         WHERE i.alumno_id = ? GROUP BY i.leccion_id ORDER BY ultimo DESC`,
      ).bind(a.id).all(),
      env.DB.prepare("SELECT creado, dispositivo FROM sesiones WHERE alumno_id = ? AND expira > ?").bind(a.id, iso()).all(),
    ]);
    const [recomendo, refs] = await Promise.all([
      a.referido_por ? env.DB.prepare("SELECT id, nombre FROM alumnos WHERE id = ?").bind(a.referido_por).first() : null,
      env.DB.prepare("SELECT b.nombre, r.fecha, r.aplicado FROM referidos r JOIN alumnos b ON b.id = r.referido_id WHERE r.referidor_id = ? ORDER BY r.fecha DESC").bind(a.id).all(),
    ]);
    return json({
      recomendo, referidos: refs.results,
      alumno: a, niveles: await nivelesDe(env, a, false, hoy), compras: compras.results,
      pagos: pagos.results, actividades: acts.results.map((x) => ({ ...x, mejor: x.mejor == null ? null : Math.round(x.mejor) })), sesiones: ses.results,
      estrellas: await estrellasDe(env, a.id),
      // Secciones "solo a quien yo habilite" (2 ene 2027): si la tiene a mano o se le abre por nivel.
      secciones_especiales: await (async () => {
        const esp = SECCIONES.filter((x) => accesoDe(x) === "condicion");
        if (!esp.length) return [];
        const mias = new Set((await env.DB.prepare("SELECT clave FROM seccion_accesos WHERE alumno_id = ?").bind(a.id).all()).results.map((x) => x.clave));
        const niv = await nivelesDe(env, a, false, hoy);
        return esp.map((x) => ({ clave: x.clave, nombre: x.nombre, habilitada: mias.has(x.clave), por_nivel: nivelesDeSeccion(x).some((n) => niv[n]?.comprado) }));
      })(),
    });
  }

  // Mensajes de WhatsApp para alumnos (23 dic 2026): bienvenida y cortesía, Diego los edita en panel → Alumnos.
  if (pathname === "/api/admin/bienvenida" && m === "GET") {
    const fila = await env.DB.prepare("SELECT valor FROM meta WHERE clave = 'bienvenida'").first();
    let g = null;
    try { g = fila ? JSON.parse(fila.valor) : null; } catch { g = null; }
    return json({ plantillas: bienvenidaDe(g), editado: !!g });
  }
  if (pathname === "/api/admin/bienvenida" && m === "PUT") {
    const b = await leerJson(request);
    if (b?.restaurar) {
      await env.DB.prepare("DELETE FROM meta WHERE clave = 'bienvenida'").run();
      return json({ ok: true, plantillas: bienvenidaDe(null) });
    }
    const out = {};
    for (const k of CLAVES_BIENVENIDA) {
      const t = String(b?.[k] ?? "").replace(/\r/g, "").trim();
      if (!t) throw new Publico("Ningún mensaje puede quedar vacío.");
      if (t.length > 1500) throw new Publico("Cada mensaje puede tener hasta 1,500 letras.");
      out[k] = t;
    }
    await env.DB.prepare("INSERT OR REPLACE INTO meta (clave, valor) VALUES ('bienvenida', ?)").bind(JSON.stringify(out)).run();
    return json({ ok: true, plantillas: bienvenidaDe(out) });
  }

  // ---------- Prospectos (examen de ubicación) ----------
  // Mensajes de seguimiento a prospectos (12 dic 2026): Diego los edita en panel → Prospectos.
  if (pathname === "/api/admin/seguimiento" && m === "GET") {
    const fila = await env.DB.prepare("SELECT valor FROM meta WHERE clave = 'seguimiento'").first();
    let guardadas = null;
    try { guardadas = fila ? JSON.parse(fila.valor) : null; } catch { guardadas = null; }
    return json({ plantillas: plantillasDe(guardadas), editado: !!guardadas });
  }
  if (pathname === "/api/admin/seguimiento" && m === "PUT") {
    const b = await leerJson(request);
    if (b?.restaurar) {
      await env.DB.prepare("DELETE FROM meta WHERE clave = 'seguimiento'").run();
      return json({ ok: true, plantillas: plantillasDe(null) });
    }
    const out = {};
    for (const k of ["bajo", "medio", "alto"]) {
      const t = String(b?.[k] ?? "").replace(/\r/g, "").trim();
      if (!t) throw new Publico("Ningún mensaje puede quedar vacío.");
      if (t.length > 1500) throw new Publico("Cada mensaje puede tener hasta 1,500 letras.");
      out[k] = t;
    }
    const c1 = Number(b?.corte1), c2 = Number(b?.corte2);
    if (!Number.isInteger(c1) || !Number.isInteger(c2) || c1 < 1 || c2 > 100 || c1 >= c2)
      throw new Publico("Revisa los rangos: el primero debe ser menor que el segundo (entre 1 y 100).");
    out.corte1 = c1; out.corte2 = c2;
    await env.DB.prepare("INSERT OR REPLACE INTO meta (clave, valor) VALUES ('seguimiento', ?)").bind(JSON.stringify(out)).run();
    return json({ ok: true, plantillas: plantillasDe(out) });
  }
  if (pathname === "/api/admin/prospectos" && m === "GET") {
    const { results } = await env.DB.prepare(
      `SELECT u.id, u.fecha, u.nombre, u.correo, u.whatsapp, u.aciertos, u.total, u.nivel, u.origen, u.enviado,
              a.id AS alumno_id, (SELECT COUNT(*) FROM compras c WHERE c.alumno_id = a.id) AS compras,
              s.resultados AS seg_resultados, s.estado AS seg_estado, s.notas AS seg_notas
       FROM ubicacion u LEFT JOIN alumnos a ON a.correo = u.correo COLLATE NOCASE
       LEFT JOIN prospectos_seg s ON s.correo = u.correo COLLATE NOCASE
       WHERE u.correo IS NOT NULL ORDER BY u.id DESC LIMIT 1000`,
    ).all();
    // 14 dic 2026 (Diego): quien entró con su correo y se registró pero no compró ni hizo el examen también es prospecto.
    const { results: sinExamen } = await env.DB.prepare(
      `SELECT a.id AS alumno_id, a.nombre, a.correo, a.whatsapp, a.creado AS fecha,
              s.resultados AS seg_resultados, s.estado AS seg_estado, s.notas AS seg_notas
       FROM alumnos a LEFT JOIN prospectos_seg s ON s.correo = a.correo COLLATE NOCASE
       WHERE COALESCE(a.cortesia, 0) = 0 AND COALESCE(a.baja, 0) = 0
         AND NOT EXISTS (SELECT 1 FROM compras c WHERE c.alumno_id = a.id)
         AND NOT EXISTS (SELECT 1 FROM ubicacion u WHERE u.correo = a.correo COLLATE NOCASE)
       ORDER BY a.id DESC LIMIT 500`,
    ).all();
    const admins = String(env.ADMIN_EMAILS || "").toLowerCase().split(",").map((x) => x.trim());
    return json({ prospectos: results, registrados: sinExamen.filter((a) => !admins.includes(String(a.correo).toLowerCase())) });
  }
  // Seguimiento de un prospecto (14 dic 2026, Diego): palomita "ya le mandé sus resultados", estado y notas. Por correo.
  if (pathname === "/api/admin/prospectos/seguimiento" && m === "PUT") {
    const b = await leerJson(request);
    const correo = correoValido(b.correo);
    if (!correo) throw new Publico("Falta el correo.");
    const ant = (await env.DB.prepare("SELECT * FROM prospectos_seg WHERE correo = ? COLLATE NOCASE").bind(correo).first()) || { resultados: 0, estado: "", notas: null };
    const resultados = b.resultados === undefined ? ant.resultados : bit(b.resultados);
    let estado = b.estado === undefined ? ant.estado : (["", "proceso", "cerrado"].includes(b.estado) ? b.estado : ant.estado);
    if (b.resultados && !ant.resultados && !estado) estado = "proceso"; // mandar resultados lo pone "en proceso"
    const notas = b.notas === undefined ? ant.notas : limpiar(b.notas, 1000) || null;
    await env.DB.prepare(`INSERT INTO prospectos_seg (correo, resultados, estado, notas, actualizado) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(correo) DO UPDATE SET resultados = excluded.resultados, estado = excluded.estado, notas = excluded.notas, actualizado = excluded.actualizado`)
      .bind(correo, resultados, estado, notas, iso()).run();
    return json({ ok: true, resultados, estado, notas });
  }
  // Palomitas de un alumno (14 dic 2026): bienvenida, grupo de WhatsApp, tutorial.
  if ((mm = /^\/api\/admin\/alumnos\/(\d+)\/seguimiento$/.exec(pathname)) && m === "PUT") {
    const b = await leerJson(request);
    const campo = { bienvenida: "seg_bienvenida", grupo: "seg_grupo", tutorial: "seg_tutorial" }[b.campo];
    if (!campo) throw new Publico("Palomita desconocida.");
    await env.DB.prepare(`UPDATE alumnos SET ${campo} = ? WHERE id = ?`).bind(bit(b.valor), Number(mm[1])).run();
    return json({ ok: true });
  }

  // Detalle de un examen (10 dic 2026, Diego): todas sus respuestas, cuál era la correcta y en qué falló.
  if ((mm = /^\/api\/admin\/prospectos\/(\d+)$/.exec(pathname)) && m === "GET") {
    const u = await env.DB.prepare("SELECT * FROM ubicacion WHERE id = ?").bind(Number(mm[1])).first();
    if (!u) throw new Publico("No encontré ese examen.", 404);
    let resp = null;
    try { resp = u.respuestas ? JSON.parse(u.respuestas) : null; } catch { resp = null; }
    return json({
      examen: { id: u.id, fecha: u.fecha, nombre: u.nombre, correo: u.correo, whatsapp: u.whatsapp, aciertos: u.aciertos, total: u.total, nivel: u.nivel },
      // Para la imagen del resultado (12 dic 2026: Diego la saca desde el panel).
      tarjeta: { aciertos: u.aciertos, total: u.total, nivel: u.nivel, porcentaje: Math.round((100 * u.aciertos) / (u.total || 1)), areas: areasDe(u.areas) },
      preguntas: resp ? PREGUNTAS.map((p) => ({ q: p.q, area: AREAS[p.area], tema: TEMA_DE_AREA[p.area], ops: p.ops, ok: p.ok, tuya: resp[p.id] ?? null, bien: resp[p.id] === p.ok })) : null,
    });
  }

  // ---------- Asesorías en vivo ----------
  if (pathname === "/api/admin/asesorias" && m === "GET") {
    const [ases, co] = await Promise.all([
      env.DB.prepare("SELECT * FROM asesorias").all(),
      env.DB.prepare("SELECT c.nivel, c.asesorias_hasta, a.id, a.nombre, a.correo, a.whatsapp FROM compras c JOIN alumnos a ON a.id = c.alumno_id WHERE c.asesorias_hasta >= ? AND a.baja = 0 ORDER BY a.nombre COLLATE NOCASE").bind(hoy).all(),
    ]);
    return json({
      asesorias: NIVELES.map((n) => {
        const a = ases.results.find((x) => x.nivel === n) || { nivel: n, dia: 1, hora_ini: "20:00", hora_fin: "21:00" };
        return { ...a, proxima: proximaAsesoria(a.dia, a.hora_fin), alumnos: co.results.filter((c) => c.nivel === n) };
      }),
    });
  }
  if ((mm = /^\/api\/admin\/asesorias\/([a-z]+)$/.exec(pathname)) && m === "PUT") {
    if (!esNivel(mm[1])) throw new Publico("Ese nivel no existe.", 404);
    const b = await leerJson(request);
    const dia = num(b.dia, 1);
    if (dia < 1 || dia > 7) throw new Publico("Elige el día.");
    const liga = limpiar(b.liga, 400);
    if (liga && !/^https:\/\/\S+$/.test(liga)) throw new Publico("La liga debe empezar con https://");
    await env.DB.prepare(
      `INSERT INTO asesorias (nivel, dia, hora_ini, hora_fin, liga, nota) VALUES (?1, ?2, ?3, ?4, ?5, ?6)
       ON CONFLICT(nivel) DO UPDATE SET dia = ?2, hora_ini = ?3, hora_fin = ?4, liga = ?5, nota = ?6`,
    ).bind(mm[1], dia, hora(b.hora_ini, "20:00"), hora(b.hora_fin, "21:00"), liga || null, limpiar(b.nota, 300) || null).run();
    return json({ ok: true });
  }

  // Espacio de videos en Stream (1 ene 2027): minutos guardados contra el límite de los bloques contratados.
  if (pathname === "/api/admin/stream-uso" && m === "GET") {
    if (!streamListo(env)) return json({ disponible: false });
    if (url.searchParams.has("fresco")) olvidarUsoStream();
    try { return json({ disponible: true, ...(await usoStream(env)) }); }
    catch { return json({ disponible: false, error: "No se pudo leer el espacio de Stream ahorita." }); }
  }

  // ---------- Contenido ----------
  if (pathname === "/api/admin/contenido" && m === "GET") {
    const juegos = await juegosAdmin(env);
    const materiales = await materialesAdmin(env);
    const [mods, vids, lecs] = await Promise.all([
      env.DB.prepare("SELECT * FROM modulos ORDER BY orden, id").all(),
      env.DB.prepare("SELECT * FROM videos ORDER BY orden, id").all(),
      env.DB.prepare("SELECT id, modulo_id, titulo, tipo, orden, publicado, actualizado FROM lecciones ORDER BY orden, id").all(),
    ]);
    return json({
      stream_listo: streamListo(env),
      manuales: await manualesSubidos(env),
      manual_fabrica: Object.fromEntries(["basico", "intermedio", "avanzado", "vocabulario"].map((n) => [n, hayPdf(n)])),
      secciones: SECCIONES,
      juegos_gratis_mensaje: (await env.DB.prepare("SELECT valor FROM meta WHERE clave = 'juegos_gratis_mensaje'").first())?.valor || "",
      modulos: mods.results.map((mo) => ({
        ...mo,
        videos: vids.results.filter((v) => v.modulo_id === mo.id),
        lecciones: lecs.results.filter((l) => l.modulo_id === mo.id),
        juegos: juegos.filter((j) => j.modulo_id === mo.id),
        materiales: materiales.filter((x) => x.modulo_id === mo.id),
      })),
    });
  }

  // ---------- Secciones nuevas (30 dic 2026, Diego: "que también pueda agregar secciones", ej. Patrones) ----------
  // Funcionan como Vocabulario: de regalo con cualquier nivel vigente, sin precio ni asesorías. Adentro llevan temas
  // con clase, actividades, examen, manual y juegos, igual que los niveles.
  if (pathname === "/api/admin/secciones" && m === "POST") {
    const b = await leerJson(request);
    const nombre = limpiar(b.nombre, 40);
    if (!nombre) throw new Publico("Escribe el nombre de la sección.");
    await cargarSecciones(env, true);
    if (SECCIONES.some((x) => x.nombre.toLowerCase() === nombre.toLowerCase())) throw new Publico("Ya hay una sección con ese nombre.");
    const clave = claveSeccion(nombre);
    const orden = SECCIONES.reduce((mx, x) => Math.max(mx, x.orden || 0), 100) + 1;
    const { acceso, con } = reglaSeccion(b);
    await env.DB.prepare("INSERT INTO secciones (clave, nombre, descripcion, orden, publicado, creado, acceso, con_niveles) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(clave, nombre, limpiar(b.descripcion, 160) || null, orden, b.publicado === false ? 0 : 1, iso(), acceso, con).run();
    await cargarSecciones(env, true);
    return json({ ok: true, clave });
  }
  // Habilitar o quitar a mano una sección "solo a quien yo habilite" a un alumno (2 ene 2027).
  if ((mm = /^\/api\/admin\/alumnos\/(\d+)\/secciones\/([a-z]+)$/.exec(pathname)) && (m === "POST" || m === "DELETE")) {
    await cargarSecciones(env, true);
    if (!esSeccionExtra(mm[2])) throw new Publico("Esa sección no existe.", 404);
    if (!(await env.DB.prepare("SELECT id FROM alumnos WHERE id = ?").bind(mm[1]).first())) throw new Publico("No encontré a ese alumno.", 404);
    if (m === "POST") await env.DB.prepare("INSERT OR IGNORE INTO seccion_accesos (alumno_id, clave, desde) VALUES (?, ?, ?)").bind(mm[1], mm[2], iso()).run();
    else await env.DB.prepare("DELETE FROM seccion_accesos WHERE alumno_id = ? AND clave = ?").bind(mm[1], mm[2]).run();
    return json({ ok: true });
  }
  if ((mm = /^\/api\/admin\/secciones\/([a-z]+)$/.exec(pathname)) && (m === "PUT" || m === "DELETE")) {
    await cargarSecciones(env, true);
    if (!esSeccionExtra(mm[1])) throw new Publico("Esa sección no existe o no se puede cambiar.", 404);
    if (m === "DELETE") {
      const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM modulos WHERE nivel = ?").bind(mm[1]).first();
      if (n?.n) throw new Publico("La sección todavía tiene temas. Bórralos o muévelos a otra sección primero.");
      await env.DB.prepare("DELETE FROM secciones WHERE clave = ?").bind(mm[1]).run();
    } else {
      const b = await leerJson(request);
      const nombre = limpiar(b.nombre, 40);
      if (!nombre) throw new Publico("Escribe el nombre de la sección.");
      const { acceso, con } = reglaSeccion(b);
      await env.DB.prepare("UPDATE secciones SET nombre = ?, descripcion = ?, publicado = ?, acceso = ?, con_niveles = ? WHERE clave = ?")
        .bind(nombre, limpiar(b.descripcion, 160) || null, b.publicado === false ? 0 : 1, acceso, con, mm[1]).run();
    }
    await cargarSecciones(env, true);
    return json({ ok: true });
  }

  if ((pathname === "/api/admin/modulos" && m === "POST") || ((mm = /^\/api\/admin\/modulos\/(\d+)$/.exec(pathname)) && m === "PUT")) {
    const b = await leerJson(request);
    const titulo = limpiar(b.titulo, 120);
    if (!titulo) throw new Publico("Escribe el título del tema.");
    const vals = [titulo, limpiar(b.descripcion, 400) || null, nivel(b.nivel), "normal", num(b.orden), bit(b.publicado ?? 1), bit(b.gratis)];
    if (m === "POST") await env.DB.prepare("INSERT INTO modulos (titulo, descripcion, nivel, plan_min, orden, publicado, gratis) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(...vals).run();
    else await env.DB.prepare("UPDATE modulos SET titulo = ?, descripcion = ?, nivel = ?, plan_min = ?, orden = ?, publicado = ?, gratis = ? WHERE id = ?").bind(...vals, mm[1]).run();
    return json({ ok: true });
  }
  if ((mm = /^\/api\/admin\/modulos\/(\d+)$/.exec(pathname)) && m === "DELETE") {
    const n = await env.DB.prepare("SELECT (SELECT COUNT(*) FROM videos WHERE modulo_id = ?1) + (SELECT COUNT(*) FROM lecciones WHERE modulo_id = ?1) AS n").bind(mm[1]).first();
    if (n?.n) throw new Publico("Primero mueve o borra la clase y las actividades de este tema.");
    await env.DB.prepare("DELETE FROM modulos WHERE id = ?").bind(mm[1]).run();
    return json({ ok: true });
  }

  // Subir a Cloudflare Stream: el Worker solo prepara la subida; el archivo va del navegador directo a Stream.
  if (pathname === "/api/admin/stream/subir" && m === "POST") {
    const b = await leerJson(request);
    return json(await crearSubida(env, limpiar(b.nombre, 120), b.tamano));
  }
  // Revisa si Stream ya terminó de procesar (y guarda la duración).
  if ((mm = /^\/api\/admin\/videos\/(\d+)\/estado$/.exec(pathname)) && m === "POST") {
    const v = await env.DB.prepare("SELECT * FROM videos WHERE id = ?").bind(mm[1]).first();
    if (!v?.stream_uid) throw new Publico("Ese video no está en Stream.", 404);
    const e = await estadoVideo(env, v.stream_uid);
    if (e.listo) await env.DB.prepare("UPDATE videos SET stream_listo = 1, minutos = COALESCE(minutos, ?) WHERE id = ?").bind(e.minutos, v.id).run();
    return json(e);
  }

  if ((pathname === "/api/admin/videos" && m === "POST") || ((mm = /^\/api\/admin\/videos\/(\d+)$/.exec(pathname)) && m === "PUT")) {
    const b = await leerJson(request);
    const titulo = limpiar(b.titulo, 160);
    if (!titulo) throw new Publico("Escribe el título del video.");
    const previo = mm ? await env.DB.prepare("SELECT * FROM videos WHERE id = ?").bind(mm[1]).first() : null;
    // 1 ene 2027 (Diego): si el video estaba en Stream y pega una liga de YouTube, manda la liga y el de Stream se borra
    // (antes la liga se ignoraba y el video subido seguía ocupando espacio).
    const subidaNueva = /^[a-f0-9]{32}$/i.test(String(b.stream_uid || ""));
    const ligaNueva = !subidaNueva && String(b.liga || "").trim() ? videoDeLiga(b.liga) : null;
    const uid = subidaNueva ? String(b.stream_uid) : ligaNueva ? null : previo?.stream_uid || null;
    const v = uid ? null : ligaNueva || videoDeLiga(b.liga);
    if (!uid && !v) throw new Publico("Pega la liga del video de YouTube (o sube el archivo).");
    const listo = uid ? (uid === previo?.stream_uid ? previo.stream_listo : 0) : 0;
    const vals = [num(b.modulo_id), titulo, limpiar(b.descripcion, 600) || null, v?.id || "", v?.h || null, uid, listo, num(b.minutos) || null, "normal", num(b.orden), bit(b.publicado ?? 1)];
    if (m === "POST") await env.DB.prepare("INSERT INTO videos (modulo_id, titulo, descripcion, vimeo_id, vimeo_h, stream_uid, stream_listo, minutos, plan_min, orden, publicado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(...vals).run();
    else await env.DB.prepare("UPDATE videos SET modulo_id = ?, titulo = ?, descripcion = ?, vimeo_id = ?, vimeo_h = ?, stream_uid = ?, stream_listo = ?, minutos = ?, plan_min = ?, orden = ?, publicado = ? WHERE id = ?").bind(...vals, mm[1]).run();
    // Si se reemplazó el archivo, el viejo se borra de Stream (para no pagar por guardarlo).
    if (previo?.stream_uid && previo.stream_uid !== uid) await borrarVideo(env, previo.stream_uid);
    return json({ ok: true });
  }
  if ((mm = /^\/api\/admin\/videos\/(\d+)$/.exec(pathname)) && m === "DELETE") {
    const v = await env.DB.prepare("SELECT stream_uid FROM videos WHERE id = ?").bind(mm[1]).first();
    await env.DB.prepare("DELETE FROM videos WHERE id = ?").bind(mm[1]).run();
    if (v?.stream_uid) await borrarVideo(env, v.stream_uid);
    return json({ ok: true });
  }

  if ((mm = /^\/api\/admin\/lecciones\/(\d+)$/.exec(pathname)) && m === "GET") {
    const l = await env.DB.prepare("SELECT * FROM lecciones WHERE id = ?").bind(mm[1]).first();
    if (!l) throw new Publico("No existe.", 404);
    return json(l);
  }
  if ((pathname === "/api/admin/lecciones" && m === "POST") || ((mm = /^\/api\/admin\/lecciones\/(\d+)$/.exec(pathname)) && m === "PUT")) {
    const b = await leerJson(request, 120_000);
    const titulo = limpiar(b.titulo, 160);
    const texto = String(b.texto ?? "").slice(0, 60_000);
    if (!titulo) throw new Publico("Escribe el título.");
    parsear(texto); // valida que se pueda leer
    const vals = [num(b.modulo_id), titulo, texto, tipo(b.tipo), num(b.orden), bit(b.publicado ?? 1), iso()];
    if (m === "POST") await env.DB.prepare("INSERT INTO lecciones (modulo_id, titulo, texto, tipo, orden, publicado, actualizado) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(...vals).run();
    else await env.DB.prepare("UPDATE lecciones SET modulo_id = ?, titulo = ?, texto = ?, tipo = ?, orden = ?, publicado = ?, actualizado = ? WHERE id = ?").bind(...vals, mm[1]).run();
    return json({ ok: true });
  }
  if ((mm = /^\/api\/admin\/lecciones\/(\d+)$/.exec(pathname)) && m === "DELETE") {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM respuestas WHERE leccion_id = ?").bind(mm[1]),
      env.DB.prepare("DELETE FROM intentos WHERE leccion_id = ?").bind(mm[1]),
      env.DB.prepare("DELETE FROM lecciones WHERE id = ?").bind(mm[1]),
    ]);
    return json({ ok: true });
  }

  // Respuestas de una lección (para revisar las abiertas).
  if ((mm = /^\/api\/admin\/lecciones\/(\d+)\/respuestas$/.exec(pathname)) && m === "GET") {
    const l = await env.DB.prepare("SELECT * FROM lecciones WHERE id = ?").bind(mm[1]).first();
    if (!l) throw new Publico("No existe.", 404);
    const { results } = await env.DB.prepare(
      "SELECT r.*, a.nombre, a.correo FROM respuestas r JOIN alumnos a ON a.id = r.alumno_id WHERE r.leccion_id = ? ORDER BY r.actualizado DESC",
    ).bind(l.id).all();
    return json({ leccion: { id: l.id, titulo: l.titulo, tipo: l.tipo }, bloques: parsear(l.texto), respuestas: results.map((x) => ({ ...x, datos: JSON.parse(x.datos) })) });
  }

  // ---------- Transferencias avisadas: Diego ya vio el dinero en su cuenta → confirmar (abre el nivel) o descartar ----------
  if ((mm = /^\/api\/admin\/transferencias\/(\d+)\/(confirmar|descartar)$/.exec(pathname)) && m === "POST") {
    const t = await env.DB.prepare("SELECT * FROM transferencias WHERE id = ? AND estado = 'pendiente'").bind(mm[1]).first();
    if (!t) throw new Publico("Esa transferencia ya se resolvió.", 404);
    if (mm[2] === "confirmar") {
      // 12 dic 2026: Diego puede poner lo que de verdad le llegó (p. ej. $300 con descuento).
      const b = await leerJson(request).catch(() => ({}));
      const recibido = Number(b?.monto) > 0 ? Math.round(Number(b.monto)) : t.monto;
      const res = await registrarCompra(env, { alumnoId: t.alumno_id, concepto: t.concepto, nivel: t.nivel, pagoId: `transf:${t.id}`, monto: recibido, detalle: "transferencia", nota: recibido !== t.monto ? `Pagó ${recibido} en lugar de ${t.monto}` : null });
      if (res === "sin nivel") throw new Publico("Para la suscripción a asesorías primero debe tener el nivel vigente.");
    }
    await env.DB.prepare("UPDATE transferencias SET estado = ?, resuelto = ? WHERE id = ?").bind(mm[2] === "confirmar" ? "confirmada" : "descartada", iso(), t.id).run();
    return json({ ok: true });
  }

  // Corregir el monto de un pago registrado a mano o por transferencia (12 dic 2026, Diego): descuentos o un pago que en
  // realidad fue cortesía ($0). Pide razón y la deja anotada. Los pagos de Mercado Pago no se corrigen (los dice MP).
  if ((mm = /^\/api\/admin\/pagos\/(\d+)\/corregir$/.exec(pathname)) && m === "POST") {
    const p = await env.DB.prepare("SELECT * FROM pagos WHERE id = ?").bind(mm[1]).first();
    if (!p) throw new Publico("Ese pago no existe.", 404);
    if (!/^(manual|transf):/.test(String(p.mp_id))) throw new Publico("Los pagos de Mercado Pago no se pueden corregir aquí.", 403, "es_mp");
    const b = await leerJson(request);
    const monto = Math.round(Number(b.monto));
    if (!(monto >= 0) || monto > 100_000) throw new Publico("Escribe el monto correcto (0 si fue cortesía).");
    const razon = limpiar(b.razon, 300);
    if (razon.length < 5) throw new Publico("Escribe la razón del cambio (para que Asesor Sebas esté enterado).");
    const nota = monto === 0 ? razon : `Corregido de $${p.monto} a $${monto}: ${razon}`;
    await env.DB.prepare("UPDATE pagos SET monto = ?, detalle = ?, nota = ? WHERE id = ?")
      .bind(monto, monto === 0 ? "cortesía" : (p.detalle === "cortesía" ? "efectivo" : p.detalle), nota, p.id).run();
    return json({ ok: true });
  }

  // ---------- Pagos ----------
  // Pago de Diego a Asesor Sebas con comprobante (foto o PDF). Solo se agrega: no hay ruta para quitarlo.
  if (pathname === "/api/admin/pagos-asesor" && m === "POST") {
    if (Number(request.headers.get("Content-Length") || 0) > 3_000_000) throw new Publico("El comprobante pesa demasiado (máx. 2 MB).");
    let f;
    try { f = await request.formData(); } catch { throw new Publico("Datos inválidos."); }
    const concepto = CONCEPTOS_SALIDA.includes(f.get("concepto")) ? f.get("concepto") : null;
    if (!concepto) throw new Publico("¿A dónde se fue el dinero?");
    const deSebas = CON_CANDADO.includes(concepto);
    const monto = Math.round(Number(f.get("monto")));
    if (!(monto > 0) || monto > 1_000_000) throw new Publico("Escribe el monto que pagaste.");
    const fecha = esFecha(f.get("fecha")) ? f.get("fecha") : hoy;
    const archivo = f.get("comprobante");
    const hay = archivo && typeof archivo !== "string" && archivo.size;
    if (!hay && deSebas) throw new Publico("Falta el comprobante: los pagos a Asesor Sebas solo se registran con comprobante.");
    const tipo = hay ? String(archivo.type || "") : null;
    if (hay && !/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(tipo)) throw new Publico("El comprobante debe ser foto (JPG, PNG) o PDF.");
    if (hay && archivo.size > 2_000_000) throw new Publico("El comprobante pesa demasiado (máx. 2 MB).");
    const bytes = hay ? new Uint8Array(await archivo.arrayBuffer()) : null;
    const r2 = await env.DB.prepare("INSERT INTO pagos_asesor (fecha, concepto, monto, referencia, archivo, archivo_tipo, archivo_nombre, creado_por, creado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(fecha, concepto, monto, limpiar(f.get("referencia"), 80) || null, bytes, tipo, hay ? limpiar(archivo.name, 80) || null : null, r.a.correo, iso()).run();
    return json({ ok: true, id: r2?.meta?.last_row_id ?? r2?.lastInsertRowid });
  }
  // Solo se pueden borrar las salidas que NO son pagos a Asesor Sebas (esas tienen candado).
  if ((mm = /^\/api\/admin\/pagos-asesor\/(\d+)$/.exec(pathname)) && m === "DELETE") {
    const p = await env.DB.prepare("SELECT concepto FROM pagos_asesor WHERE id = ?").bind(mm[1]).first();
    if (!p) throw new Publico("No encontrado.", 404);
    if (CON_CANDADO.includes(p.concepto)) throw new Publico("Este movimiento tiene candado: no se puede quitar.", 403, "candado");
    await env.DB.prepare("DELETE FROM pagos_asesor WHERE id = ?").bind(mm[1]).run();
    return json({ ok: true });
  }
  // Todos los comprobantes de pagos a Asesor Sebas (10% y abonos) en un .zip, por mes (23 dic 2026, para Claridad/Brigthon).
  if (pathname === "/api/admin/pagos-asesor/zip" && m === "GET") {
    const mes = /^\d{4}-\d{2}$/.test(url.searchParams.get("mes") || "") ? url.searchParams.get("mes") : null;
    const { results } = await env.DB.prepare(`SELECT id, fecha, concepto, monto, archivo, archivo_tipo FROM pagos_asesor WHERE concepto IN ('comision','plataforma','suscripcion') AND archivo IS NOT NULL ${mes ? "AND substr(fecha, 1, 7) = ?" : ""} ORDER BY fecha, id`).bind(...(mes ? [mes] : [])).all();
    if (!results.length) throw new Publico(mes ? "Ese mes no tiene comprobantes." : "Todavía no hay comprobantes.", 404);
    const zip = armarZip(results.map((p) => ({
      nombre: `${String(p.fecha).slice(0, 10)} ${p.concepto === "comision" ? "Comision" : p.concepto === "suscripcion" ? "Gasto suscripciones" : "Abono cuenta"} $${p.monto} #${p.id}${p.archivo_tipo === "application/pdf" ? ".pdf" : p.archivo_tipo === "image/png" ? ".png" : ".jpg"}`,
      datos: p.archivo instanceof Uint8Array ? p.archivo : new Uint8Array(p.archivo),
    })));
    return new Response(zip, { headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="Teacher Diego - comprobantes ${mes || "todos"}.zip"`, "Cache-Control": "private, no-store" } });
  }
  if ((mm = /^\/api\/admin\/pagos-asesor\/(\d+)\/comprobante$/.exec(pathname)) && m === "GET") {
    const p = await env.DB.prepare("SELECT archivo, archivo_tipo, archivo_nombre FROM pagos_asesor WHERE id = ?").bind(mm[1]).first();
    if (!p || !p.archivo) throw new Publico("Este registro no tiene comprobante.", 404);
    const datos = p.archivo instanceof Uint8Array ? p.archivo : new Uint8Array(p.archivo);
    return new Response(datos, { headers: { "Content-Type": p.archivo_tipo, "Content-Disposition": `inline; filename="comprobante-${mm[1]}${p.archivo_tipo === "application/pdf" ? ".pdf" : ".jpg"}"`, "Cache-Control": "private, no-store" } });
  }

  if (pathname === "/api/admin/pagos" && m === "GET") {
    const [todos, pagos, avisos, ub, transf] = await Promise.all([
      env.DB.prepare("SELECT p.fecha, p.monto, p.mp_id, p.detalle, p.concepto, p.nota, p.alumno_id, a.nombre FROM pagos p LEFT JOIN alumnos a ON a.id = p.alumno_id ORDER BY p.fecha").all(),
      env.DB.prepare("SELECT p.*, a.nombre FROM pagos p LEFT JOIN alumnos a ON a.id = p.alumno_id ORDER BY p.fecha DESC LIMIT 100").all(),
      env.DB.prepare("SELECT * FROM mp_avisos ORDER BY id DESC LIMIT 30").all(),
      env.DB.prepare("SELECT COUNT(*) AS n, SUM(nivel = 'intermedio') AS altos, ROUND(AVG(100.0 * aciertos / total)) AS promedio FROM ubicacion WHERE fecha > ?").bind(iso(-30 * 864e5)).first(),
      env.DB.prepare("SELECT t.*, a.nombre, a.correo, a.whatsapp FROM transferencias t JOIN alumnos a ON a.id = t.alumno_id WHERE t.estado = 'pendiente' ORDER BY t.fecha").all(),
    ]);
    const mes = hoy.slice(0, 7);
    const delMes = pagos.results.filter((p) => String(p.fecha).slice(0, 7) === mes);
    // Estado de cuenta (12 dic 2026): lo que ha entrado, de quién y por qué medio. Los gastos los lleva Diego por fuera.
    const medio = (p) => (/^transf:/.test(String(p.mp_id)) ? "transferencia" : /^manual:/.test(String(p.mp_id)) ? (/cortes/i.test(p.detalle || "") ? "cortesía" : /transf/i.test(p.detalle || "") ? "transferencia" : "efectivo") : "mercadopago");
    const meses = new Map();
    let total = 0, cortesias = 0;
    const pagaron = new Set();
    for (const p of todos.results) {
      const md = medio(p), monto = Number(p.monto) || 0;
      if (md === "cortesía" || !monto) { cortesias++; continue; }
      total += monto; pagaron.add(p.alumno_id);
      const k = String(p.fecha).slice(0, 7);
      const x = meses.get(k) || { mes: k, pagos: 0, total: 0, mercadopago: 0, transferencia: 0, efectivo: 0, suscripciones: 0 };
      x.pagos++; x.total += monto; x[md] += monto;
      if (String(p.concepto || "").startsWith("asesorias")) x.suscripciones += monto;
      meses.set(k, x);
    }
    // Comisión Asesor Sebas (acuerdo del 12 dic 2026): 10% de lo que entra (var COMISION_DESDE = primer mes que aplica).
    // Acuerdo del 29 dic 2026: desde COMISION_SUSCRIPCION_DESDE, las suscripciones mensuales (concepto asesorias) pagan
    // COMISION_SUSCRIPCION (20%) sobre lo que queda después de restar los gastos de suscripción del mes (salidas "suscripcion");
    // todo lo demás sigue en 10% sobre lo que paga el alumno.
    const porc = Number(env.COMISION_PORCENTAJE || 10), minimo = Number(env.COMISION_MINIMO ?? 0) || 0, desde = env.COMISION_DESDE || "";
    const porcSus = Number(env.COMISION_SUSCRIPCION || 20), desdeSus = env.COMISION_SUSCRIPCION_DESDE || "";
    const pa = (await env.DB.prepare("SELECT id, fecha, concepto, monto, referencia, archivo_tipo, archivo_nombre, creado_por, creado FROM pagos_asesor ORDER BY fecha, id").all()).results;
    const gastoSusMes = {};
    for (const g of pa.filter((p) => p.concepto === "suscripcion")) { const k = String(g.fecha).slice(0, 7); gastoSusMes[k] = (gastoSusMes[k] || 0) + (Number(g.monto) || 0); }
    for (const k of Object.keys(gastoSusMes)) if (!meses.has(k)) meses.set(k, { mes: k, pagos: 0, total: 0, mercadopago: 0, transferencia: 0, efectivo: 0, suscripciones: 0 });
    for (const x of meses.values()) {
      x.comision_10 = Math.round((x.total * porc) / 100);
      if (desdeSus && x.mes >= desdeSus) {
        x.gasto_suscripcion = gastoSusMes[x.mes] || 0;
        const neto = Math.max(0, x.suscripciones - x.gasto_suscripcion);
        x.comision_suscripcion = Math.round((neto * porcSus) / 100);
        x.comision_10 = Math.round(((x.total - x.suscripciones) * porc) / 100) + x.comision_suscripcion;
      }
      x.comision = desde && x.mes >= desde ? Math.max(minimo, x.comision_10) : null;
    }
    // Pagos a Asesor Sebas: lo pagado de comisión se reparte del mes más viejo al más nuevo (palomita por mes).
    const listaCortesias = todos.results.filter((p) => medio(p) === "cortesía" || !(Number(p.monto) > 0)).map((p) => ({ fecha: p.fecha, nombre: p.nombre, concepto: p.concepto, nota: p.nota || "" })).reverse();
    const pagadoCom = pa.filter((p) => p.concepto === "comision").reduce((t, p) => t + (Number(p.monto) || 0), 0);
    const abonos = pa.filter((p) => p.concepto === "plataforma").reduce((t, p) => t + (Number(p.monto) || 0), 0);
    const otros = Object.fromEntries(["suscripcion", "pauta", "varios", "personal"].map((k) => [k, pa.filter((p) => p.concepto === k).reduce((t, p) => t + (Number(p.monto) || 0), 0)]));
    let resto = pagadoCom, comTotal = 0;
    for (const x of [...meses.values()].sort((a, b) => a.mes.localeCompare(b.mes))) {
      if (x.comision == null) continue;
      comTotal += x.comision;
      const cubre = Math.min(resto, x.comision); resto -= cubre;
      x.comision_pagada = cubre;
      x.comision_estado = cubre >= x.comision ? "pagado" : cubre > 0 ? "parcial" : "pendiente";
    }
    const totalPlat = Number(env.PLATAFORMA_TOTAL || 5000), previo = Number(env.PLATAFORMA_PAGADO_PREVIO || 0);
    const asesor = {
      comision: { total: comTotal, pagado: pagadoCom, pendiente: Math.max(0, comTotal - pagadoCom), adelantado: Math.max(0, pagadoCom - comTotal) },
      plataforma: { total: totalPlat, previo, abonado: previo + abonos, restante: Math.max(0, totalPlat - previo - abonos), desglose: env.PLATAFORMA_DESGLOSE || "" },
      otros,
      pagos: pa.reverse(),
    };
    const cuenta = { lista_cortesias: listaCortesias, asesor, total, alumnos: pagaron.size, cortesias, comision: { porcentaje: porc, minimo, desde, suscripcion: porcSus, suscripcion_desde: desdeSus }, meses: [...meses.values()].reverse(),
      movimientos: todos.results.map((p) => ({ fecha: p.fecha, nombre: p.nombre, concepto: p.concepto, monto: Number(p.monto) || 0, medio: medio(p), nota: p.nota || "" })).reverse() };
    return json({
      cuenta,
      pagos: pagos.results, avisos: avisos.results, transferencias: transf.results,
      mes: { cobros: delMes.length, total: delMes.reduce((s, p) => s + (Number(p.monto) || 0), 0) },
      mp_listo: !!env.MP_ACCESS_TOKEN, firma_lista: !!env.MP_WEBHOOK_SECRET,
      ubicacion: { examenes: ub?.n || 0, intermedio: ub?.altos || 0, promedio: ub?.promedio ?? null },
    });
  }

  throw new Publico("No encontrado.", 404);
}

/** Cortesía total (los 3 niveles): exige razón y queda anotada como movimiento de $0 para que Sebas la vea. */
async function anotarCortesiaTotal(env, alumnoId, razon) {
  const r = limpiar(razon, 300);
  if (r.length < 5) throw new Publico("Escribe la razón de la cortesía (para que Asesor Sebas sepa por qué no hubo cobro).");
  await env.DB.prepare("INSERT INTO pagos (alumno_id, mp_id, monto, estado, fecha, detalle, concepto, nota) VALUES (?, ?, 0, 'aprobado', ?, 'cortesía', 'cortesia:todo', ?)")
    .bind(alumnoId, `manual:${Date.now()}:${crypto.randomUUID().slice(0, 8)}`, iso(), r).run();
}

async function alumno(env, id) {
  const a = await env.DB.prepare("SELECT * FROM alumnos WHERE id = ?").bind(id).first();
  if (!a) throw new Publico("Ese alumno no existe.", 404);
  return a;
}

/** Áreas guardadas de un examen de ubicación ([area, aciertos, total]) con su nombre, para la tarjeta. */
function areasDe(txt) {
  try { return (JSON.parse(txt || "[]") || []).map(([area, aciertos, total]) => ({ nombre: AREAS[area] || area, aciertos, total })); } catch { return []; }
}

/** Regla de acceso de una sección (2 ene 2027): regalo · todos · condicion (+ niveles que la abren solos). */
function reglaSeccion(b) {
  const acceso = ACCESOS_SECCION.includes(b.acceso) ? b.acceso : "regalo";
  const con = acceso === "condicion" ? (Array.isArray(b.con_niveles) ? b.con_niveles : String(b.con_niveles || "").split(",")).filter((n) => NIVELES.includes(n)).join(",") || null : null;
  return { acceso, con };
}
