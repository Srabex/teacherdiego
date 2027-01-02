// Base D1: las tablas se crean solas la primera vez (no hay que correr SQL a mano en la Console).
// Columnas nuevas: agregar un ALTER en MIGRACIONES con su nombre; se corre una vez y queda marcado en `meta`.
import { ampliarBancos } from "./sorteo.js";
import { hoyLocal, sumarDias } from "./util.js";
import { BASICO, examenFinalBasico } from "./contenido-basico.js";
import { VOCABULARIO, examenDiagnosticoVocabulario, examenFinalVocabulario } from "./contenido-vocabulario.js";
import { INTERMEDIO, examenFinalIntermedio } from "./contenido-intermedio.js";
import { AVANZADO, examenFinalAvanzado, examenDiagnosticoAvanzado } from "./contenido-avanzado.js";

const TABLAS = [
  `CREATE TABLE IF NOT EXISTS meta (clave TEXT PRIMARY KEY, valor TEXT)`,
  `CREATE TABLE IF NOT EXISTS alumnos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    correo TEXT NOT NULL UNIQUE COLLATE NOCASE,
    whatsapp TEXT,
    plan TEXT NOT NULL DEFAULT 'normal',
    cortesia INTEGER NOT NULL DEFAULT 0,
    acceso_hasta TEXT,
    mp_suscripcion TEXT,
    mp_estado TEXT,
    notas TEXT,
    baja INTEGER NOT NULL DEFAULT 0,
    creado TEXT NOT NULL,
    ultimo_acceso TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS codigos (
    correo TEXT PRIMARY KEY, codigo_hash TEXT NOT NULL, expira TEXT NOT NULL,
    intentos INTEGER NOT NULL DEFAULT 0, enviados INTEGER NOT NULL DEFAULT 1, ventana TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sesiones (
    token_hash TEXT PRIMARY KEY, alumno_id INTEGER NOT NULL, expira TEXT NOT NULL, creado TEXT NOT NULL, dispositivo TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS modulos (
    id INTEGER PRIMARY KEY AUTOINCREMENT, titulo TEXT NOT NULL, descripcion TEXT, nivel TEXT,
    plan_min TEXT NOT NULL DEFAULT 'normal', orden INTEGER NOT NULL DEFAULT 0, publicado INTEGER NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS videos (
    id INTEGER PRIMARY KEY AUTOINCREMENT, modulo_id INTEGER NOT NULL, titulo TEXT NOT NULL, descripcion TEXT,
    vimeo_id TEXT NOT NULL, vimeo_h TEXT, minutos INTEGER, plan_min TEXT NOT NULL DEFAULT 'normal',
    orden INTEGER NOT NULL DEFAULT 0, publicado INTEGER NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS lecciones (
    id INTEGER PRIMARY KEY AUTOINCREMENT, modulo_id INTEGER NOT NULL, titulo TEXT NOT NULL, texto TEXT NOT NULL DEFAULT '',
    plan_min TEXT NOT NULL DEFAULT 'normal', orden INTEGER NOT NULL DEFAULT 0, publicado INTEGER NOT NULL DEFAULT 1, actualizado TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS respuestas (
    alumno_id INTEGER NOT NULL, leccion_id INTEGER NOT NULL, datos TEXT NOT NULL, aciertos INTEGER, total INTEGER,
    actualizado TEXT NOT NULL, PRIMARY KEY (alumno_id, leccion_id)
  )`,
  `CREATE TABLE IF NOT EXISTS pagos (
    id INTEGER PRIMARY KEY AUTOINCREMENT, alumno_id INTEGER, mp_id TEXT UNIQUE, monto REAL, estado TEXT,
    fecha TEXT NOT NULL, detalle TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS mp_avisos (
    id INTEGER PRIMARY KEY AUTOINCREMENT, recibido TEXT NOT NULL, tipo TEXT, data_id TEXT, resultado TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_sesiones_alumno ON sesiones (alumno_id)`,
  `CREATE INDEX IF NOT EXISTS idx_videos_modulo ON videos (modulo_id, orden)`,
  `CREATE INDEX IF NOT EXISTS idx_lecciones_modulo ON lecciones (modulo_id, orden)`,
];

/** Cambios después de la primera versión: { nombre: "mig_xxx", sql: "..." }. Se corren una vez (quedan marcados en `meta`). */
const MIGRACIONES = [
  // Cloudflare Stream (25 nov 2026): el video vive en Stream; vimeo_id queda vacío. stream_listo = ya se puede ver.
  { nombre: "mig_stream_uid", sql: "ALTER TABLE videos ADD COLUMN stream_uid TEXT" },
  { nombre: "mig_stream_listo", sql: "ALTER TABLE videos ADD COLUMN stream_listo INTEGER NOT NULL DEFAULT 0" },
  // Modelo por niveles (28 nov 2026): pago único por nivel, actividades con todos los intentos, asesorías por nivel.
  { nombre: "mig_compras", sql: `CREATE TABLE IF NOT EXISTS compras (
    alumno_id INTEGER NOT NULL, nivel TEXT NOT NULL, desde TEXT NOT NULL, asesorias_hasta TEXT,
    PRIMARY KEY (alumno_id, nivel))` },
  { nombre: "mig_intentos", sql: `CREATE TABLE IF NOT EXISTS intentos (
    id INTEGER PRIMARY KEY AUTOINCREMENT, alumno_id INTEGER NOT NULL, leccion_id INTEGER NOT NULL,
    datos TEXT NOT NULL, aciertos INTEGER, total INTEGER, fecha TEXT NOT NULL)` },
  { nombre: "mig_intentos_idx", sql: "CREATE INDEX IF NOT EXISTS idx_intentos ON intentos (alumno_id, leccion_id, id)" },
  { nombre: "mig_asesorias", sql: `CREATE TABLE IF NOT EXISTS asesorias (
    nivel TEXT PRIMARY KEY, dia INTEGER NOT NULL, hora_ini TEXT NOT NULL, hora_fin TEXT NOT NULL, liga TEXT, nota TEXT)` },
  // Horarios que dio Diego: lunes Básico, miércoles Intermedio, viernes Avanzado, de 8 a 9 pm.
  { nombre: "mig_asesorias_base", sql: `INSERT OR IGNORE INTO asesorias (nivel, dia, hora_ini, hora_fin) VALUES
    ('basico', 1, '20:00', '21:00'), ('intermedio', 3, '20:00', '21:00'), ('avanzado', 5, '20:00', '21:00')` },
  { nombre: "mig_leccion_tipo", sql: "ALTER TABLE lecciones ADD COLUMN tipo TEXT NOT NULL DEFAULT 'actividad'" },
  { nombre: "mig_pago_concepto", sql: "ALTER TABLE pagos ADD COLUMN concepto TEXT" },
  { nombre: "mig_quitar_vip", sql: "DELETE FROM modulos WHERE titulo = 'Módulo VIP · Conversación' AND id NOT IN (SELECT modulo_id FROM videos UNION SELECT modulo_id FROM lecciones)" },
  // Tema gratis (30 nov 2026): la clase de introducción "Easy English" la ve cualquiera, sin pagar.
  { nombre: "mig_tema_gratis", sql: "ALTER TABLE modulos ADD COLUMN gratis INTEGER NOT NULL DEFAULT 0" },
  // Examen de ubicación público (30 nov 2026): solo resultados, sin datos personales.
  { nombre: "mig_ubicacion", sql: `CREATE TABLE IF NOT EXISTS ubicacion (
    id INTEGER PRIMARY KEY AUTOINCREMENT, fecha TEXT NOT NULL, aciertos INTEGER, total INTEGER, nivel TEXT, areas TEXT, origen TEXT)` },
  // Prospectos del examen de ubicación (30 nov 2026): nombre y correo obligatorios, WhatsApp opcional.
  { nombre: "mig_ub_nombre", sql: "ALTER TABLE ubicacion ADD COLUMN nombre TEXT" },
  { nombre: "mig_ub_correo", sql: "ALTER TABLE ubicacion ADD COLUMN correo TEXT" },
  { nombre: "mig_ub_whatsapp", sql: "ALTER TABLE ubicacion ADD COLUMN whatsapp TEXT" },
  { nombre: "mig_ub_ip", sql: "ALTER TABLE ubicacion ADD COLUMN ip TEXT" },
  { nombre: "mig_ub_enviado", sql: "ALTER TABLE ubicacion ADD COLUMN enviado INTEGER NOT NULL DEFAULT 0" },
  { nombre: "mig_ub_idx", sql: "CREATE INDEX IF NOT EXISTS idx_ubicacion_correo ON ubicacion (correo)" },
  { nombre: "mig_ub_respuestas", sql: "ALTER TABLE ubicacion ADD COLUMN respuestas TEXT" },
  // 10 dic 2026 (Diego): ya no hay clase gratis; el gancho es solo el examen de ubicación. Easy English pasa a ser el
  // Tema 1 y los demás temas del Básico recorren un número (Estructura del inglés = Tema 2, … The Boss = Tema 13).
  { nombre: "mig_basico_renumera", sql: "UPDATE modulos SET titulo = 'Tema ' || (CAST(substr(titulo, 6, instr(substr(titulo, 6), ' ') - 1) AS INTEGER) + 1) || substr(titulo, 5 + instr(substr(titulo, 6), ' ')) WHERE nivel = 'basico' AND gratis = 0 AND titulo GLOB 'Tema [0-9]* · *' AND titulo NOT LIKE '%Ejemplo%'" },
  { nombre: "mig_easy_tema1", sql: "UPDATE modulos SET titulo = 'Tema 1 · Easy English: el inglés es fácil' WHERE nivel = 'basico' AND gratis = 1 AND titulo LIKE 'Easy English%'" },
  { nombre: "mig_sin_gratis", sql: "UPDATE modulos SET gratis = 0" },
  // 10 dic 2026 (tarde, video de Diego): son 12 temas por nivel y la introducción no cuenta. Easy English vuelve a ser
  // "Introducción" y los demás regresan a su número (Estructura del inglés = Tema 1 … The Boss = Tema 12). No es gratis.
  { nombre: "mig_intro_vuelve", sql: "UPDATE modulos SET titulo = 'Introducción · Easy English: el inglés es fácil' WHERE nivel = 'basico' AND titulo LIKE 'Tema 1 · Easy English%'" },
  { nombre: "mig_intro_sin_gratis_txt", sql: "UPDATE modulos SET descripcion = replace(descripcion, ' Gratis para todos.', '') WHERE descripcion LIKE '%Gratis para todos.%'" },
  { nombre: "mig_basico_renumera_atras", sql: "UPDATE modulos SET titulo = 'Tema ' || (CAST(substr(titulo, 6, instr(substr(titulo, 6), ' ') - 1) AS INTEGER) - 1) || substr(titulo, 5 + instr(substr(titulo, 6), ' ')) WHERE nivel = 'basico' AND titulo GLOB 'Tema [0-9]* · *' AND titulo NOT LIKE '%Ejemplo%' AND titulo NOT LIKE '%Easy English%' AND CAST(substr(titulo, 6, instr(substr(titulo, 6), ' ') - 1) AS INTEGER) >= 2" },
  { nombre: "mig_nivel_tema", sql: "UPDATE modulos SET nivel = 'basico' WHERE nivel IS NULL OR nivel NOT IN ('basico', 'intermedio', 'avanzado')" },
  // Transferencias avisadas por el alumno (11 dic 2026): quedan "pendiente" hasta que Diego confirma (se registra la compra) o descarta.
  { nombre: "mig_transferencias", sql: `CREATE TABLE IF NOT EXISTS transferencias (id INTEGER PRIMARY KEY AUTOINCREMENT, alumno_id INTEGER NOT NULL,
    concepto TEXT NOT NULL, nivel TEXT NOT NULL, monto INTEGER NOT NULL, fecha TEXT NOT NULL, estado TEXT NOT NULL DEFAULT 'pendiente', resuelto TEXT)` },
  // Recordatorios por correo ya mandados (11 dic 2026): uno por clave (tipo:alumno:nivel:fecha de vencimiento).
  { nombre: "mig_recordatorios", sql: "CREATE TABLE IF NOT EXISTS recordatorios (clave TEXT PRIMARY KEY, fecha TEXT NOT NULL)" },
  // Referidos (12 dic 2026): quién recomendó a quién y el mes gratis que se ganó (una vez por referido).
  { nombre: "mig_referido_por", sql: "ALTER TABLE alumnos ADD COLUMN referido_por INTEGER" },
  // Salidas de dinero (12 dic 2026): pagos a Asesor Sebas (comisión 10% y abonos a la plataforma, con comprobante
  // obligatorio y candado: no se borran) y otros destinos que anota Diego (pauta, gastos varios, uso personal; esos sí se borran).
  { nombre: "mig_pagos_asesor", sql: "CREATE TABLE IF NOT EXISTS pagos_asesor (id INTEGER PRIMARY KEY AUTOINCREMENT, fecha TEXT NOT NULL, concepto TEXT NOT NULL, monto INTEGER NOT NULL, referencia TEXT, archivo BLOB, archivo_tipo TEXT, archivo_nombre TEXT, creado_por TEXT, creado TEXT NOT NULL)" },
  // Razón de cada cortesía (12 dic 2026, Diego): obligatoria, para que Sebas sepa por qué no hubo cobro.
  { nombre: "mig_pagos_nota", sql: "ALTER TABLE pagos ADD COLUMN nota TEXT" },
  { nombre: "mig_referidos", sql: "CREATE TABLE IF NOT EXISTS referidos (referido_id INTEGER PRIMARY KEY, referidor_id INTEGER NOT NULL, fecha TEXT NOT NULL, aplicado INTEGER NOT NULL DEFAULT 0)" },
  // Palomitas de seguimiento (14 dic 2026, Diego): ya le di la bienvenida, ya lo metí al grupo, ya le mandé el tutorial.
  { nombre: "mig_seg_bienvenida", sql: "ALTER TABLE alumnos ADD COLUMN seg_bienvenida INTEGER NOT NULL DEFAULT 0" },
  { nombre: "mig_seg_grupo", sql: "ALTER TABLE alumnos ADD COLUMN seg_grupo INTEGER NOT NULL DEFAULT 0" },
  { nombre: "mig_seg_tutorial", sql: "ALTER TABLE alumnos ADD COLUMN seg_tutorial INTEGER NOT NULL DEFAULT 0" },
  // Seguimiento de prospectos por correo (14 dic 2026): resultados enviados, estado (proceso / cerrado) y notas.
  { nombre: "mig_prospectos_seg", sql: "CREATE TABLE IF NOT EXISTS prospectos_seg (correo TEXT PRIMARY KEY COLLATE NOCASE, resultados INTEGER NOT NULL DEFAULT 0, estado TEXT NOT NULL DEFAULT '', notas TEXT, actualizado TEXT)" },
  // Avisos del inicio del alumno (14 dic 2026): banner que rota cada 5 s.
  { nombre: "mig_avisos", sql: "CREATE TABLE IF NOT EXISTS avisos (id INTEGER PRIMARY KEY AUTOINCREMENT, titulo TEXT NOT NULL, texto TEXT, boton TEXT, accion TEXT, liga TEXT, imagen BLOB, imagen_tipo TEXT, color TEXT, orden INTEGER NOT NULL DEFAULT 0, activo INTEGER NOT NULL DEFAULT 1, hasta TEXT, actualizado TEXT, creado TEXT NOT NULL)" },
  // Asesorías grabadas (14 dic 2026, Diego): pestaña "Asesorías" solo para quien tiene la suscripción vigente.
  { nombre: "mig_grabaciones", sql: "CREATE TABLE IF NOT EXISTS grabaciones (id INTEGER PRIMARY KEY AUTOINCREMENT, nivel TEXT NOT NULL DEFAULT 'todos', titulo TEXT NOT NULL, descripcion TEXT, fecha TEXT NOT NULL, vimeo_id TEXT NOT NULL DEFAULT '', vimeo_h TEXT, stream_uid TEXT, stream_listo INTEGER NOT NULL DEFAULT 0, minutos INTEGER, publicado INTEGER NOT NULL DEFAULT 1, creado TEXT NOT NULL)" },
  // Mensajitos Diego ↔ alumno (14 dic 2026): como correo dentro de la plataforma, no chat en vivo.
  { nombre: "mig_mensajes", sql: "CREATE TABLE IF NOT EXISTS mensajes (id INTEGER PRIMARY KEY AUTOINCREMENT, alumno_id INTEGER NOT NULL, de TEXT NOT NULL, texto TEXT NOT NULL, creado TEXT NOT NULL, leido INTEGER NOT NULL DEFAULT 0)" },
  { nombre: "mig_mensajes_idx", sql: "CREATE INDEX IF NOT EXISTS idx_mensajes_alumno ON mensajes (alumno_id, id)" },
  // Imagen de apoyo en los mensajitos (23 dic 2026, Diego): una sola copia aunque se mande a todos.
  { nombre: "mig_msj_imagenes", sql: "CREATE TABLE IF NOT EXISTS mensaje_imagenes (id INTEGER PRIMARY KEY AUTOINCREMENT, datos BLOB NOT NULL, tipo TEXT NOT NULL, creado TEXT NOT NULL)" },
  // Libro digital que sube Diego desde el panel (29 dic 2026): PDF en partes de 900 KB (ver manual-subido.js).
  { nombre: "mig_manuales_subidos", sql: "CREATE TABLE IF NOT EXISTS manuales_subidos (nivel TEXT PRIMARY KEY, archivo TEXT, tamano INTEGER, partes INTEGER NOT NULL, subido TEXT NOT NULL)" },
  { nombre: "mig_manual_partes", sql: "CREATE TABLE IF NOT EXISTS manual_partes (nivel TEXT NOT NULL, n INTEGER NOT NULL, datos BLOB NOT NULL, PRIMARY KEY (nivel, n))" },
  // Minijuegos por tema (30 dic 2026, ver juegos.js): el .html en partes de 900 KB y el mejor resultado por alumno.
  { nombre: "mig_juegos", sql: "CREATE TABLE IF NOT EXISTS juegos (id INTEGER PRIMARY KEY AUTOINCREMENT, modulo_id INTEGER NOT NULL, titulo TEXT NOT NULL, orden INTEGER DEFAULT 1, publicado INTEGER DEFAULT 0, archivo TEXT, tamano INTEGER, partes INTEGER NOT NULL DEFAULT 0, subido TEXT, creado TEXT)" },
  { nombre: "mig_juego_partes", sql: "CREATE TABLE IF NOT EXISTS juego_partes (juego_id INTEGER NOT NULL, n INTEGER NOT NULL, datos BLOB NOT NULL, PRIMARY KEY (juego_id, n))" },
  { nombre: "mig_juego_resultados", sql: "CREATE TABLE IF NOT EXISTS juego_resultados (alumno_id INTEGER NOT NULL, juego_id INTEGER NOT NULL, mejor_puntos INTEGER DEFAULT 0, mejores_estrellas INTEGER DEFAULT 0, veces INTEGER DEFAULT 0, completado INTEGER DEFAULT 0, ultima TEXT, ultimo_aciertos INTEGER, ultimo_total INTEGER, PRIMARY KEY (alumno_id, juego_id))" },
  // Reto de juego (30 dic 2026, Sebas): Diego decide qué juegos se pueden jugar gratis, sin cuenta, desde una liga de reto.
  { nombre: "mig_juegos_en_retos", sql: "ALTER TABLE juegos ADD COLUMN en_retos INTEGER DEFAULT 1" },
  // Juegos gratis para todos en teacherdiego.com/juegos (2 ene 2027, Diego: gancho y regalo de cumpleaños).
  { nombre: "mig_juegos_gratis", sql: "ALTER TABLE juegos ADD COLUMN gratis INTEGER DEFAULT 0" },
  // Secciones nuevas que crea Diego (30 dic 2026, ej. "Patrones"): funcionan como Vocabulario (de regalo con cualquier nivel).
  // Estrellas de recompensa (30 dic 2026, Diego): un renglón por movimiento; el total es la suma.
  { nombre: "mig_estrellas", sql: "CREATE TABLE IF NOT EXISTS estrellas (id INTEGER PRIMARY KEY AUTOINCREMENT, alumno_id INTEGER NOT NULL, cantidad INTEGER NOT NULL, motivo TEXT, creado TEXT)" },
  { nombre: "mig_estrellas_idx", sql: "CREATE INDEX IF NOT EXISTS idx_estrellas_alumno ON estrellas (alumno_id)" },
  // Material descargable por tema (31 dic 2026, Diego): PDF, imágenes, Office o MP3 en partes de 900 KB.
  { nombre: "mig_materiales", sql: "CREATE TABLE IF NOT EXISTS materiales (id INTEGER PRIMARY KEY AUTOINCREMENT, modulo_id INTEGER NOT NULL, titulo TEXT NOT NULL, archivo TEXT, tamano INTEGER DEFAULT 0, partes INTEGER DEFAULT 0, orden INTEGER DEFAULT 1, publicado INTEGER DEFAULT 1, subido TEXT, creado TEXT)" },
  { nombre: "mig_material_partes", sql: "CREATE TABLE IF NOT EXISTS material_partes (material_id INTEGER NOT NULL, n INTEGER NOT NULL, datos BLOB NOT NULL, PRIMARY KEY (material_id, n))" },
  // Banco de preguntas en exámenes (1 ene 2027): el sorteo de cada alumno para calificar lo que vio.
  { nombre: "mig_sorteos", sql: "CREATE TABLE IF NOT EXISTS sorteos (alumno_id INTEGER NOT NULL, leccion_id INTEGER NOT NULL, ids TEXT NOT NULL, ordenes TEXT, creado TEXT, texto_de TEXT, PRIMARY KEY (alumno_id, leccion_id))" },
  { nombre: "mig_secciones", sql: "CREATE TABLE IF NOT EXISTS secciones (clave TEXT PRIMARY KEY, nombre TEXT NOT NULL, descripcion TEXT, orden INTEGER DEFAULT 100, publicado INTEGER DEFAULT 1, creado TEXT)" },
  // Quién ve cada sección (2 ene 2027, Diego): regalo con cualquier nivel · todos los alumnos · solo a quien él habilite
  // (y, si quiere, también se abre sola con ciertos niveles). Los permisos a mano van en seccion_accesos.
  { nombre: "mig_secciones_acceso", sql: "ALTER TABLE secciones ADD COLUMN acceso TEXT DEFAULT 'regalo'" },
  { nombre: "mig_secciones_con_niveles", sql: "ALTER TABLE secciones ADD COLUMN con_niveles TEXT" },
  { nombre: "mig_seccion_accesos", sql: "CREATE TABLE IF NOT EXISTS seccion_accesos (alumno_id INTEGER NOT NULL, clave TEXT NOT NULL, desde TEXT, PRIMARY KEY (alumno_id, clave))" },
  { nombre: "mig_msj_imagen_id", sql: "ALTER TABLE mensajes ADD COLUMN imagen_id INTEGER" },
  // Primer aviso de fábrica (Diego lo pidió así): la promoción de referidos con el botón Recomendar. Él lo edita o lo borra.
  { nombre: "mig_aviso_referidos", sql: "INSERT INTO avisos (titulo, texto, boton, accion, color, orden, activo, creado) VALUES ('🎁 Invita a un amigo y gana 1 mes GRATIS de asesorías', 'Por cada amigo que se inscriba con tu liga, te regalamos un mes de asesorías en vivo.', 'Recomendar', 'recomendar', 'azul', 0, 1, datetime('now'))" },
];

const LECCION_EJEMPLO = `# Actividad 1 · Ejemplo
Así se ve una actividad: el alumno contesta, califica y puede repetirla las veces que quiera. Se guardan todos sus intentos.

## Elige la opción correcta
? She ___ a teacher. | are | *is | am
? I ___ English every day. | *study | studies | studying

## Completa
_ My name [is] Diego and I [am] your teacher.`;

const MANUAL_EJEMPLO = `# Tema 1 · Ejemplo
Esta es la parte del manual de este tema: explicación breve y ejemplos. Se junta con los demás temas en el manual descargable del nivel.

! Tip: aquí va una nota importante.

## Vocabulario
= teacher = maestro
= homework = tarea
= to learn = aprender`;

let lista = false;

export async function asegurarTablas(env) {
  if (lista) { await cargarSecciones(env); return; }
  const listo = await env.DB.prepare("SELECT valor FROM meta WHERE clave = 'tablas'").first().catch(() => null);
  if (!listo) {
    await env.DB.batch(TABLAS.map((s) => env.DB.prepare(s)));
    await sembrar(env);
    await env.DB.prepare("INSERT OR REPLACE INTO meta (clave, valor) VALUES ('tablas', ?)").bind(new Date().toISOString()).run();
  }
  for (const m of MIGRACIONES) {
    const hecho = await env.DB.prepare("SELECT 1 FROM meta WHERE clave = ?").bind(m.nombre).first();
    if (hecho) continue;
    try { await env.DB.prepare(m.sql).run(); } catch (e) { if (!/duplicate column/i.test(String(e))) throw e; }
    await env.DB.prepare("INSERT OR REPLACE INTO meta (clave, valor) VALUES (?, ?)").bind(m.nombre, new Date().toISOString()).run();
  }
  if (!(await env.DB.prepare("SELECT 1 FROM meta WHERE clave = 'ejemplo_manual'").first())) {
    const t1 = await env.DB.prepare("SELECT id FROM modulos WHERE titulo = 'Tema 1 · Ejemplo'").first();
    if (t1) await env.DB.prepare("INSERT INTO lecciones (modulo_id, titulo, texto, tipo, plan_min, orden, actualizado) VALUES (?, 'Manual · Tema 1', ?, 'manual', 'normal', 1, ?)").bind(t1.id, MANUAL_EJEMPLO, new Date().toISOString()).run();
    await env.DB.prepare("INSERT OR REPLACE INTO meta (clave, valor) VALUES ('ejemplo_manual', ?)").bind(new Date().toISOString()).run();
  }
  await cargarBasico(env);
  await cargarExamenFinal(env);
  await cargarIntermedio(env);
  await cargarVocabulario(env);
  await cargarAvanzado(env);
  await cargarDiagnosticoAvanzado(env);
  await ampliarBancos(env);
  await cargarSecciones(env, true);
  lista = true;
}

/**
 * Carga UNA vez el nivel Básico de Diego (worker/contenido-basico.js): intro gratis + 12 temas con 3 actividades
 * y examen cada uno. Quita el "Tema 1 · Ejemplo" si sigue ahí. Después Diego lo edita desde el panel.
 */
async function cargarBasico(env) {
  if (env.SIN_CONTENIDO_BASICO) return;
  // Se "aparta" primero la marca: si dos peticiones llegan a la vez, solo una carga el contenido.
  const ap = await env.DB.prepare("INSERT OR IGNORE INTO meta (clave, valor) VALUES ('basico_v1', 'cargando')").run();
  if (!(ap?.meta?.changes ?? ap?.changes)) return;
  const ej = await env.DB.prepare("SELECT id FROM modulos WHERE titulo = 'Tema 1 · Ejemplo'").first();
  if (ej) {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM intentos WHERE leccion_id IN (SELECT id FROM lecciones WHERE modulo_id = ?)").bind(ej.id),
      env.DB.prepare("DELETE FROM respuestas WHERE leccion_id IN (SELECT id FROM lecciones WHERE modulo_id = ?)").bind(ej.id),
      env.DB.prepare("DELETE FROM lecciones WHERE modulo_id = ?").bind(ej.id),
      env.DB.prepare("DELETE FROM videos WHERE modulo_id = ?").bind(ej.id),
      env.DB.prepare("DELETE FROM modulos WHERE id = ?").bind(ej.id),
    ]);
  }
  const ahora = new Date().toISOString();
  for (const [i, t] of BASICO.entries()) {
    const r = await env.DB.prepare("INSERT INTO modulos (titulo, descripcion, nivel, plan_min, orden, gratis) VALUES (?, ?, 'basico', 'normal', ?, ?)")
      .bind(t.titulo, t.descripcion, i, t.gratis || 0).run();
    const id = r?.meta?.last_row_id ?? r?.lastInsertRowid;
    if (t.lecciones.length) {
      await env.DB.batch(t.lecciones.map((l, j) =>
        env.DB.prepare("INSERT INTO lecciones (modulo_id, titulo, texto, tipo, plan_min, orden, actualizado) VALUES (?, ?, ?, ?, 'normal', ?, ?)")
          .bind(id, l.titulo, l.texto, l.tipo, l.tipo === "examen" ? 9 : j + 1, ahora)));
    }
  }
  await env.DB.prepare("UPDATE meta SET valor = ? WHERE clave = 'basico_v1'").bind(ahora).run();
}

/** Examen final del Básico (8 dic 2026): un tema al final con un solo examen. Se agrega UNA vez si ya está el Básico. */
async function cargarExamenFinal(env) {
  if (env.SIN_CONTENIDO_BASICO) return;
  const hay = await env.DB.prepare("SELECT valor FROM meta WHERE clave = 'basico_v1'").first();
  if (!hay || hay.valor === "cargando") return;
  const ap = await env.DB.prepare("INSERT OR IGNORE INTO meta (clave, valor) VALUES ('basico_final_v1', ?)").bind(new Date().toISOString()).run();
  if (!(ap?.meta?.changes ?? ap?.changes)) return;
  const r = await env.DB.prepare("INSERT INTO modulos (titulo, descripcion, nivel, plan_min, orden, gratis) VALUES (?, ?, 'basico', 'normal', 100, 0)")
    .bind(EXAMEN_FINAL, "Repaso de los temas del Básico.").run();
  const id = r?.meta?.last_row_id ?? r?.lastInsertRowid;
  await env.DB.prepare("INSERT INTO lecciones (modulo_id, titulo, texto, tipo, plan_min, orden, actualizado) VALUES (?, ?, ?, 'examen', 'normal', 9, ?)")
    .bind(id, "Examen final · Básico", examenFinalBasico(), new Date().toISOString()).run();
}
export const EXAMEN_FINAL = "Examen final · Básico";

/**
 * Carga UNA vez el nivel Intermedio (worker/contenido-intermedio.js, manual 4a edición, 12 dic 2026):
 * 12 temas con 3 actividades + examen y el examen final. Si ya había temas del Intermedio en la base
 * (Diego los creó a mano), no toca nada. Después Diego lo edita desde el panel.
 */
/** Carga UNA vez el Vocabulario (17 dic 2026): diagnóstico + 18 temas + examen final. */
async function cargarVocabulario(env) {
  if (env.SIN_CONTENIDO_BASICO) return;
  const ap = await env.DB.prepare("INSERT OR IGNORE INTO meta (clave, valor) VALUES ('vocabulario_v1', ?)").bind(new Date().toISOString()).run();
  if (!(ap?.meta?.changes ?? ap?.changes)) return;
  const hay = await env.DB.prepare("SELECT COUNT(*) AS n FROM modulos WHERE nivel = 'vocabulario'").first();
  if (hay?.n) return;
  const ahora = new Date().toISOString();
  const temas = [
    { titulo: "Examen de diagnóstico · Vocabulario", descripcion: "Descubre cuánto vocabulario ya sabes (10 minutos).", orden: 0,
      lecciones: [{ titulo: "Examen de diagnóstico · Vocabulario", tipo: "examen", texto: examenDiagnosticoVocabulario() }] },
    ...VOCABULARIO.map((t, i) => ({ ...t, orden: i + 1 })),
    { titulo: "Examen final · Vocabulario", descripcion: "Repaso de los 18 temas.", orden: 100,
      lecciones: [{ titulo: "Examen final · Vocabulario", tipo: "examen", texto: examenFinalVocabulario() }] },
  ];
  for (const t of temas) {
    const r = await env.DB.prepare("INSERT INTO modulos (titulo, descripcion, nivel, plan_min, orden, gratis) VALUES (?, ?, 'vocabulario', 'normal', ?, 0)")
      .bind(t.titulo, t.descripcion, t.orden).run();
    const id = r?.meta?.last_row_id ?? r?.lastInsertRowid;
    await env.DB.batch(t.lecciones.map((l, j) =>
      env.DB.prepare("INSERT INTO lecciones (modulo_id, titulo, texto, tipo, plan_min, orden, actualizado) VALUES (?, ?, ?, ?, 'normal', ?, ?)")
        .bind(id, l.titulo, l.texto, l.tipo, l.tipo === "examen" ? 9 : j + 1, ahora)));
  }
}

async function cargarIntermedio(env) {
  if (env.SIN_CONTENIDO_BASICO) return;
  const ap = await env.DB.prepare("INSERT OR IGNORE INTO meta (clave, valor) VALUES ('intermedio_v1', ?)").bind(new Date().toISOString()).run();
  if (!(ap?.meta?.changes ?? ap?.changes)) return;
  const hay = await env.DB.prepare("SELECT COUNT(*) AS n FROM modulos WHERE nivel = 'intermedio'").first();
  if (hay?.n) return;
  const ahora = new Date().toISOString();
  const temas = [...INTERMEDIO.map((t, i) => ({ ...t, orden: i + 1 })),
    { titulo: "Examen final · Intermedio", descripcion: "Repaso de los temas del Intermedio.", orden: 100,
      lecciones: [{ titulo: "Examen final · Intermedio", tipo: "examen", texto: examenFinalIntermedio() }] }];
  for (const t of temas) {
    const r = await env.DB.prepare("INSERT INTO modulos (titulo, descripcion, nivel, plan_min, orden, gratis) VALUES (?, ?, 'intermedio', 'normal', ?, 0)")
      .bind(t.titulo, t.descripcion, t.orden).run();
    const id = r?.meta?.last_row_id ?? r?.lastInsertRowid;
    await env.DB.batch(t.lecciones.map((l, j) =>
      env.DB.prepare("INSERT INTO lecciones (modulo_id, titulo, texto, tipo, plan_min, orden, actualizado) VALUES (?, ?, ?, ?, 'normal', ?, ?)")
        .bind(id, l.titulo, l.texto, l.tipo, l.tipo === "examen" ? 9 : j + 1, ahora)));
  }
}

/**
 * Avanzado (29 dic 2026, Manual Avanzado ed. 4 final): 16 temas con 3 actividades + examen y examen final.
 * Se carga UNA vez (meta.avanzado_v1). Diego pidió cambiar "todo" a como quedó el manual: si ya había temas del
 * Avanzado en la base NO se borran (pueden tener clases o intentos): se ocultan y se renombran "(anterior) …".
 */
async function cargarAvanzado(env) {
  if (env.SIN_CONTENIDO_BASICO) return;
  const ap = await env.DB.prepare("INSERT OR IGNORE INTO meta (clave, valor) VALUES ('avanzado_v1', ?)").bind(new Date().toISOString()).run();
  if (!(ap?.meta?.changes ?? ap?.changes)) return;
  await env.DB.prepare("UPDATE modulos SET publicado = 0, titulo = '(anterior) ' || titulo, orden = orden + 1000 WHERE nivel = 'avanzado'").run();
  const ahora = new Date().toISOString();
  const temas = [...AVANZADO.map((t, i) => ({ ...t, orden: i + 1 })),
    { titulo: "Examen final · Avanzado", descripcion: "Repaso de los 16 temas del Avanzado.", orden: 100,
      lecciones: [{ titulo: "Examen final · Avanzado", tipo: "examen", texto: examenFinalAvanzado() }] }];
  for (const t of temas) {
    const r = await env.DB.prepare("INSERT INTO modulos (titulo, descripcion, nivel, plan_min, orden, gratis) VALUES (?, ?, 'avanzado', 'normal', ?, 0)")
      .bind(t.titulo, t.descripcion, t.orden).run();
    const id = r?.meta?.last_row_id ?? r?.lastInsertRowid;
    await env.DB.batch(t.lecciones.map((l, j) =>
      env.DB.prepare("INSERT INTO lecciones (modulo_id, titulo, texto, tipo, plan_min, orden, actualizado) VALUES (?, ?, ?, ?, 'normal', ?, ?)")
        .bind(id, l.titulo, l.texto, l.tipo, l.tipo === "examen" ? 9 : j + 1, ahora)));
  }
}

/** Examen de diagnóstico del Avanzado (29 dic 2026, pedido de Diego): tema al inicio, 32 preguntas, 10 min. UNA vez. */
async function cargarDiagnosticoAvanzado(env) {
  if (env.SIN_CONTENIDO_BASICO) return;
  const ap = await env.DB.prepare("INSERT OR IGNORE INTO meta (clave, valor) VALUES ('avanzado_diag_v1', ?)").bind(new Date().toISOString()).run();
  if (!(ap?.meta?.changes ?? ap?.changes)) return;
  const t = "Examen de diagnóstico · Avanzado";
  const ya = await env.DB.prepare("SELECT id FROM modulos WHERE nivel = 'avanzado' AND titulo = ?").bind(t).first();
  if (ya) return;
  const r = await env.DB.prepare("INSERT INTO modulos (titulo, descripcion, nivel, plan_min, orden, gratis) VALUES (?, ?, 'avanzado', 'normal', 0, 0)")
    .bind(t, "Descubre qué tanto dominas el Avanzado antes de empezar (10 minutos).").run();
  const id = r?.meta?.last_row_id ?? r?.lastInsertRowid;
  await env.DB.prepare("INSERT INTO lecciones (modulo_id, titulo, texto, tipo, plan_min, orden, actualizado) VALUES (?, ?, ?, 'examen', 'normal', 9, ?)")
    .bind(id, t, examenDiagnosticoAvanzado(), new Date().toISOString()).run();
}

/** Contenido de ejemplo para que la plataforma no arranque vacía (Diego lo borra o edita desde el panel). */
async function sembrar(env) {
  const hay = await env.DB.prepare("SELECT COUNT(*) AS n FROM modulos").first();
  if (hay?.n) return;
  const ahora = new Date().toISOString();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO modulos (titulo, descripcion, nivel, plan_min, orden) VALUES (?, ?, 'basico', 'normal', 1)")
      .bind("Tema 1 · Ejemplo", "Así se ve un tema: clase, actividades y manual."),
    env.DB.prepare("INSERT INTO lecciones (modulo_id, titulo, texto, plan_min, orden, actualizado) VALUES (1, ?, ?, 'normal', 1, ?)")
      .bind("Actividad 1", LECCION_EJEMPLO, ahora),
  ]);
  // El manual de ejemplo se agrega después de la migración de `tipo` (ver asegurarTablas).
}

/** Solo para pruebas: olvidar que las tablas ya se revisaron. */
export function _reiniciar() { lista = false; }

// ---------- Niveles y acceso ----------

export const NIVELES = ["basico", "intermedio", "avanzado"];
// 17 dic 2026 (Diego): Vocabulario es una sección de REGALO: no se vende sola; la tiene gratis quien tenga
// cualquier nivel vigente (o cortesía/admin). Tiene temas como los demás, pero no compras ni asesorías.
export const REGALO = "vocabulario";
export const NIVELES_CONTENIDO = [...NIVELES, REGALO];
export const NOMBRE_NIVEL = { basico: "Básico", intermedio: "Intermedio", avanzado: "Avanzado", vocabulario: "Vocabulario" };
// Secciones que crea Diego en el panel (30 dic 2026): se suman a NIVELES_CONTENIDO y NOMBRE_NIVEL (los mismos arreglos, para que
// todo lo que ya revisa "¿existe este nivel?" las reconozca). Se releen de D1 cada 20 s como máximo por si otra instancia las cambió.
export const SECCIONES = []; // [{ clave, nombre, descripcion, orden, publicado }]
const FIJAS = [...NIVELES_CONTENIDO];
let seccionesLeidas = 0;
export async function cargarSecciones(env, ya = false) {
  if (!ya && Date.now() - seccionesLeidas < 20_000) return;
  seccionesLeidas = Date.now();
  const { results } = await env.DB.prepare("SELECT * FROM secciones ORDER BY orden, creado").all().catch(() => ({ results: [] }));
  for (const s of SECCIONES) if (!FIJAS.includes(s.clave)) delete NOMBRE_NIVEL[s.clave];
  SECCIONES.length = 0; NIVELES_CONTENIDO.length = 0; NIVELES_CONTENIDO.push(...FIJAS);
  for (const s of results) {
    if (FIJAS.includes(s.clave)) continue;
    SECCIONES.push(s); NIVELES_CONTENIDO.push(s.clave); NOMBRE_NIVEL[s.clave] = s.nombre;
  }
}
export const esSeccionExtra = (n) => SECCIONES.some((s) => s.clave === n);
export const ACCESOS_SECCION = ["regalo", "todos", "condicion"];
export const accesoDe = (x) => (ACCESOS_SECCION.includes(x?.acceso) ? x.acceso : "regalo");
export const nivelesDeSeccion = (x) => String(x?.con_niveles || "").split(",").filter((n) => NIVELES.includes(n));
export const esRegalo = (n) => n === REGALO || esSeccionExtra(n);
/** Clave corta para una sección nueva: "Patrones de inglés" → "patrones" (solo letras, para las rutas). */
export function claveSeccion(nombre) {
  const base = String(nombre || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]/g, "").slice(0, 20) || "seccion";
  let c = base;
  const usadas = new Set([...FIJAS, ...SECCIONES.map((s) => s.clave), "combo", "todos", "nivel", "cortesia", "asesorias"]);
  while (usadas.has(c)) c += "x";
  return c;
}
export const esNivelContenido = (n) => NIVELES_CONTENIDO.includes(n);
export const TIPOS = ["actividad", "examen", "manual"];
export const esNivel = (n) => NIVELES.includes(n);
// 10 dic 2026 (Diego): las clases se pueden ver durante UN AÑO desde la compra (antes: para siempre).
export const DIAS_ACCESO = 365;
export const venceNivel = (desde) => (desde ? sumarDias(desde, DIAS_ACCESO) : null);

/**
 * Qué niveles tiene el alumno. Un nivel comprado dura un año desde `desde` (clase, actividades, libro digital);
 * las asesorías en vivo duran hasta `asesorias_hasta` (un mes por compra o renovación).
 * Admins y cortesías tienen todo. Dado de baja: nada.
 */
export async function nivelesDe(env, a, admin = false, hoy = hoyLocal()) {
  const todo = (desde) => Object.fromEntries(NIVELES.map((n) => [n, { comprado: true, desde, asesorias_hasta: null, asesorias: true }]));
  const regalos = [REGALO, ...SECCIONES.map((s) => s.clave)];
  const conRegalos = (base, valor) => { for (const k of regalos) base[k] = { ...valor }; return base; };
  if (admin || (a.cortesia && !a.baja)) return conRegalos(todo(null), { comprado: true, regalo: true, desde: null, asesorias: false });
  const out = conRegalos(Object.fromEntries(NIVELES.map((n) => [n, { comprado: false, asesorias: false }])), { comprado: false, regalo: true, asesorias: false });
  if (a.baja) return out;
  const { results } = await env.DB.prepare("SELECT nivel, desde, asesorias_hasta FROM compras WHERE alumno_id = ?").bind(a.id).all();
  for (const c of results) {
    if (!out[c.nivel]) continue;
    const vence = venceNivel(c.desde);
    if (vence && vence < hoy) { out[c.nivel] = { comprado: false, vencido: true, desde: c.desde, vence, asesorias: false }; continue; }
    out[c.nivel] = { comprado: true, desde: c.desde, vence, asesorias_hasta: c.asesorias_hasta, asesorias: !!c.asesorias_hasta && c.asesorias_hasta >= hoy };
  }
  // Vocabulario de regalo: mientras tenga algún nivel vigente (vence con el último que venza).
  const vigentes = NIVELES.filter((n) => out[n].comprado);
  const venceDe = (ns) => ns.map((n) => out[n].vence).filter(Boolean).sort().pop() || null;
  if (vigentes.length) out[REGALO] = { comprado: true, regalo: true, vence: venceDe(vigentes), asesorias: false };
  // Secciones de Diego (2 ene 2027): cada una con su regla de acceso.
  const manuales = SECCIONES.some((x) => accesoDe(x) === "condicion")
    ? new Set((await env.DB.prepare("SELECT clave FROM seccion_accesos WHERE alumno_id = ?").bind(a.id).all()).results.map((x) => x.clave))
    : new Set();
  for (const x of SECCIONES) {
    const acc = accesoDe(x);
    let abre = false, vence = null;
    if (acc === "todos") abre = true;
    else if (acc === "regalo") { abre = vigentes.length > 0; vence = venceDe(vigentes); }
    else {
      const con = nivelesDeSeccion(x).filter((n) => out[n]?.comprado);
      if (con.length) { abre = true; vence = venceDe(con); }
      if (manuales.has(x.clave)) { abre = true; vence = null; }
    }
    out[x.clave] = { comprado: abre, regalo: acc === "regalo", acceso: acc, ...(vence ? { vence } : {}), asesorias: false };
  }
  return out;
}

/** Próxima fecha de asesoría (YYYY-MM-DD) para un día de la semana (1 = lunes … 7 = domingo), hora local de Chihuahua. */
export function proximaAsesoria(dia, horaFin, ms = Date.now()) {
  const local = new Date(ms - 6 * 3600e3);
  const hoyDia = local.getUTCDay() || 7;
  const hhmm = local.toISOString().slice(11, 16);
  let falta = (dia - hoyDia + 7) % 7;
  if (falta === 0 && hhmm >= horaFin) falta = 7;
  return sumarDias(local.toISOString().slice(0, 10), falta);
}
