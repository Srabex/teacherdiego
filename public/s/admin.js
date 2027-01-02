// Panel de Diego: alumnos y sus niveles, contenido por nivel (temas con clase, actividades, examen y manual),
// asesorías en vivo y pagos de Mercado Pago.
import { $, $$, api, esc, aviso, pesos, fechaCorta, LOGO } from "./comun.js";
import { parsear, sinRespuestas } from "./formato.js";
import { pintarHoja } from "./hoja.js";
import { mensajeSeguimiento, plantillasDe } from "./seguimiento.js";
import { bienvenidaDe, textoNiveles, armarMensaje } from "./bienvenida.js";
import { bajarTarjeta } from "./tarjeta-ubicacion.js";
import { bajarTarjetaCortesia } from "./tarjeta-cortesia.js";

$("#logo").innerHTML = `${LOGO}<span><b>Teacher Diego</b><small>Panel</small></span>`;

const NIVELES = [["basico", "Básico"], ["intermedio", "Intermedio"], ["avanzado", "Avanzado"]];
const NIVELES_CONT = [...NIVELES, ["vocabulario", "🎁 Vocabulario"]]; // 17 dic 2026: temas del Vocabulario (regalo)
const FIJAS_CONT = NIVELES_CONT.length;
let secciones = []; // 30 dic 2026: secciones que crea Diego (ej. Patrones), de regalo como Vocabulario
const NOMBRE = Object.fromEntries(NIVELES_CONT);
const DIAS = ["", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const TIPO = { actividad: ["✍", "Actividad", "normal"], examen: ["★", "Examen", "vip"], manual: ["📖", "Manual", "cortesia"] };
const pillNivel = (n, activo = true) => `<span class="pill ${activo ? "normal" : "gris"}">${NOMBRE[n]}</span>`;
const dlg = (titulo, html, ancho = false) => { $("#dlg-titulo").textContent = titulo; $("#dlg-cont").innerHTML = html; $("#dlg").classList.toggle("ancho", ancho); if (!$("#dlg").open) $("#dlg").showModal(); };
const cerrar = () => $("#dlg").close();
const wa = (n) => (n ? `https://wa.me/52${n}` : "");
const selNivel = (sel, nombre = "nivel", lista = NIVELES) => `<select name="${nombre}">${lista.map(([k, t]) => `<option value="${k}" ${k === sel ? "selected" : ""}>${t}</option>`).join("")}</select>`;

// ---------- Pestañas ----------
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-tab]");
  if (!t) return;
  $$("[data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b === t)));
  $$("[data-panel]").forEach((p) => { p.hidden = p.dataset.panel !== t.dataset.tab; });
  ({ alumnos: cargarAlumnos, contenido: cargarContenido, asesorias: cargarAsesorias, prospectos: cargarProspectos, avisos: cargarAvisosAdmin, pagos: cargarPagos })[t.dataset.tab]();
});

// ---------- Alumnos ----------
let alumnos = [];
let sinLeerMsj = {};
let filtro = "con_nivel";

async function cargarAlumnos() {
  const [r, ms] = await Promise.all([api("/api/admin/alumnos"), api("/api/admin/mensajes/sin-leer").catch(() => ({ por_alumno: {}, total: 0 }))]);
  alumnos = r.alumnos;
  sinLeerMsj = ms.por_alumno || {};
  const s = r.resumen;
  const cifras = [
    ["con_nivel", s.con_nivel, "Con algún nivel"], ["basico", s.basico, "Básico"], ["intermedio", s.intermedio, "Intermedio"], ["avanzado", s.avanzado, "Avanzado"],
    ["asesorias", s.asesorias, "Con asesorías vigentes"], ["falta_seg", alumnos.filter((a) => !a.baja && a.niveles.length && SEG_ALUMNO.some(([k]) => !a["seg_" + k])).length, "Falta bienvenida, grupo o tutorial"],
    ["sin_compra", s.sin_compra, "Registrados sin comprar"], ["todos", s.total, "Todos"],
  ];
  if (ms.total) cifras.unshift(["mensajes", Object.keys(sinLeerMsj).length, `✉️ Te escribieron (${ms.total} sin leer)`]);
  pintarAvisoTodos();
  $("#cifras").innerHTML = cifras.map(([k, n, t]) => `<button class="cifra" data-filtro="${k}" aria-pressed="${filtro === k}"><b>${n}</b><span>${t}</span></button>`).join("");
  pintarAlumnos();
}

function pintarAlumnos() {
  const q = $("#buscar").value.trim().toLowerCase();
  const lista = alumnos.filter((a) => {
    if (filtro !== "todos" && filtro !== "mensajes" && a.baja) return false;
    if (filtro === "con_nivel" && !a.niveles.length) return false;
    if (filtro === "sin_compra" && a.niveles.length) return false;
    if (filtro === "asesorias" && !a.asesorias.length) return false;
    if (filtro === "mensajes" && !sinLeerMsj[a.id]) return false;
    if (filtro === "falta_seg" && !(a.niveles.length && SEG_ALUMNO.some(([k]) => !a["seg_" + k]))) return false;
    if (NOMBRE[filtro] && !a.niveles.includes(filtro)) return false;
    return !q || `${a.nombre} ${a.correo} ${a.whatsapp || ""} ${a.notas || ""}`.toLowerCase().includes(q);
  });
  $("#lista-alumnos").innerHTML = lista.length ? lista.map((a) => `
    <div class="fila" data-alumno="${a.id}">
      <div><div class="nom"><span class="semaforo" style="background:${a.baja ? "#9AA0AA" : a.asesorias.length ? "#1E7B4F" : a.niveles.length ? "#2148A0" : "#C8102E"}"></span>${esc(a.nombre)}${sinLeerMsj[a.id] ? ` <span class="pill msj">✉️ ${sinLeerMsj[a.id]}</span>` : ""}</div>
        <div class="sub">${esc(a.correo)}${a.asesorias.length ? ` · asesorías: ${a.asesorias.map((n) => NOMBRE[n]).join(", ")}` : ""}</div>
        ${a.notas ? `<div class="nota-lista">📝 ${esc(a.notas)}</div>` : ""}${a.estrellas ? `<div class="sub">⭐ ${a.estrellas} estrella${a.estrellas === 1 ? "" : "s"}</div>` : ""}
        <div class="segs">${SEG_ALUMNO.map(([k, t]) => `<button type="button" class="seg${a["seg_" + k] ? " hecho" : ""}" data-seg-alumno="${a.id}" data-campo="${k}" title="Toca para marcar o desmarcar">${a["seg_" + k] ? "✓" : "○"} ${t}</button>`).join("")}</div></div>
      <div class="ocultar-cel">${a.cortesia ? `<span class="pill cortesia">Cortesía</span>` : ""}</div>
      <div>${a.baja ? `<span class="pill gris">Baja</span>` : a.niveles.length ? a.niveles.map((n) => pillNivel(n)).join(" ") : `<span class="pill no">Sin comprar</span>`}</div>
    </div>`).join("") : `<div class="vacio">No hay alumnos en esta vista.</div>`;
}

// Palomitas de seguimiento de alumnos (14 dic 2026, Diego): se marcan desde la lista, sin abrir la ficha.
const SEG_ALUMNO = [["bienvenida", "Bienvenida"], ["grupo", "Grupo de WhatsApp"], ["tutorial", "Tutorial"]];
document.addEventListener("click", async (e) => {
  const sg = e.target.closest("[data-seg-alumno]");
  if (!sg) return;
  e.stopPropagation();
  const a = alumnos.find((x) => String(x.id) === sg.dataset.segAlumno);
  const k = "seg_" + sg.dataset.campo, valor = a ? !a[k] : true;
  try {
    await api(`/api/admin/alumnos/${sg.dataset.segAlumno}/seguimiento`, { metodo: "PUT", datos: { campo: sg.dataset.campo, valor } });
    if (a) a[k] = valor ? 1 : 0;
    pintarAlumnos();
  } catch (err) { aviso(err.message); }
}, true);

document.addEventListener("click", (e) => {
  const c = e.target.closest("[data-filtro]");
  if (c) { filtro = c.dataset.filtro; $$("[data-filtro]").forEach((b) => b.setAttribute("aria-pressed", String(b === c))); pintarAlumnos(); }
  const f = e.target.closest("[data-alumno]");
  if (f) fichaAlumno(f.dataset.alumno);
});
$("#buscar").addEventListener("input", pintarAlumnos);

// Alta de alumno; `pre` trae los datos ya llenos cuando viene de un prospecto (12 dic 2026, Diego: "convertirlo a alumno").
function formNuevoAlumno(pre = {}) {
  const v = (k) => esc(pre[k] || "");
  dlg(pre.correo ? "Convertir en alumno" : "Nuevo alumno", `<form id="f-nuevo">
    ${pre.correo ? `<p class="ayuda" style="margin-top:0">Sus datos ya vienen del examen de ubicación. Revisa y dale <b>Guardar</b>; luego en su ficha le das su nivel (Registrar pago o Dar de cortesía).</p>` : ""}
    <label>Nombre</label><input name="nombre" required value="${v("nombre")}">
    <label>Correo (con este entra)</label><input name="correo" type="email" required value="${v("correo")}">
    <label>WhatsApp</label><input name="whatsapp" inputmode="tel" value="${v("whatsapp")}">
    <label class="check"><input type="checkbox" name="cortesia" data-pide-razon> Cortesía total (ve los 3 niveles sin pagar)</label>
    <div data-razon hidden><label>¿Por qué le das cortesía? (obligatorio, lo ve Asesor Sebas)</label><textarea name="razon_cortesia" rows="2" maxlength="300"></textarea></div>
    ${pre.correo ? "" : `<p class="ayuda">Si va a pagar por Mercado Pago, mejor que se registre él mismo en la página. Aquí das de alta a quien paga en efectivo; luego, en su ficha, "Registrar pago".</p>`}
    <div class="fila-btns"><button class="btn btn-rojo btn-chico">Guardar</button></div></form>`);
  $("#f-nuevo").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    try {
      const r = await api("/api/admin/alumnos", { metodo: "POST", datos: { ...Object.fromEntries(f), cortesia: f.get("cortesia") === "on" } });
      cerrar(); aviso("Alumno agregado ✓"); filtro = "todos"; cargarAlumnos();
      if (pre.correo) cargarProspectos();
      if (r.id) fichaAlumno(r.id); // directo a su ficha para darle su nivel
    } catch (err) {
      // 14 dic 2026 (Diego): si ya se había registrado solo (entró con su correo), no es error: abrir su ficha para darle su nivel.
      if (err.codigo === "duplicado") {
        const lista = alumnos.length ? alumnos : (await api("/api/admin/alumnos")).alumnos;
        const ya = lista.find((x) => String(x.correo).toLowerCase() === String(f.get("correo")).trim().toLowerCase());
        if (ya) { cerrar(); aviso("Ya estaba registrado(a): aquí le das su nivel"); return fichaAlumno(ya.id); }
      }
      aviso(err.message);
    }
  });
}
$("#nuevo-alumno").addEventListener("click", () => formNuevoAlumno());


/** Niveles que tiene por cortesía: todos con cortesía total; si no, los que se le dieron con pago de $0 / método cortesía. */
function nivelesCortesia(a, compras, pagos) {
  if (a.cortesia) return NIVELES.map(([n]) => n);
  const set = new Set();
  for (const p of pagos || []) {
    if (p.detalle !== "cortesía" && Number(p.monto) !== 0) continue;
    const [t, n] = String(p.concepto || "").split(":");
    if (t === "nivel" && n) set.add(n);
    if (t === "combo") { set.add("basico"); set.add("intermedio"); }
  }
  return NIVELES.map(([n]) => n).filter((n) => set.has(n) && compras.some((c) => c.nivel === n));
}

/** Mensaje de WhatsApp de la ficha (12 dic 2026, idea de Sebas): si ya tiene acceso (cortesía o nivel), se lo avisa
 *  con cómo entrar; si no, solo el saludo. Diego lo revisa antes de mandarlo. */
// 23 dic 2026: los textos de bienvenida y cortesía ya los edita Diego (panel → Alumnos → Mensajes de WhatsApp).
let bienv = bienvenidaDe(null);
api("/api/admin/bienvenida").then((r) => { bienv = bienvenidaDe(r.plantillas); }).catch(() => {});
function mensajeAcceso(a, compras, pagos = []) {
  const nombre = String(a.nombre || "").trim().split(/\s+/)[0] || "";
  const datos = { nombre: a.nombre, correo: a.correo };
  if (a.cortesia) return armarMensaje(bienv.cortesia, { ...datos, niveles: textoNiveles([], true) });
  if (compras.length) {
    const cort = nivelesCortesia(a, compras, pagos);
    const nombres = NIVELES.filter(([n]) => compras.some((c) => c.nivel === n)).map(([, t]) => t);
    return armarMensaje(cort.length === compras.length ? bienv.cortesia : bienv.bienvenida, { ...datos, niveles: textoNiveles(nombres) });
  }
  return `¡Hola${nombre ? ` ${nombre}` : ""}! Soy Teacher Diego.`;
}

// ---------- Editar la bienvenida (23 dic 2026) ----------
function llenarBienvenida() {
  const f = $("#bien-form");
  if (!f) return;
  if (!f.dataset.lleno) { f.elements.bienvenida.value = bienv.bienvenida; f.elements.cortesia.value = bienv.cortesia; f.dataset.lleno = "1"; }
  pintarVistasBien();
}
function pintarVistasBien() {
  const f = $("#bien-form");
  const ej = { nombre: "Ana López", correo: "ana@gmail.com" };
  $("[data-bvista='bienvenida']").textContent = `Así se ve: ${armarMensaje(f.elements.bienvenida.value || " ", { ...ej, niveles: textoNiveles(["Básico"]) })}`;
  $("[data-bvista='cortesia']").textContent = `Así se ve: ${armarMensaje(f.elements.cortesia.value || " ", { ...ej, niveles: textoNiveles(["Básico", "Intermedio"]) })}`;
}
$("#bien")?.addEventListener("toggle", async (e) => { if (e.target.open) { try { bienv = bienvenidaDe((await api("/api/admin/bienvenida")).plantillas); } catch {} llenarBienvenida(); } });
$("#bien-form")?.addEventListener("input", pintarVistasBien);
$("#bien-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  try { bienv = bienvenidaDe((await api("/api/admin/bienvenida", { metodo: "PUT", datos: { bienvenida: e.target.bienvenida.value, cortesia: e.target.cortesia.value } })).plantillas); aviso("Mensajes guardados ✓"); }
  catch (err) { aviso(err.message); }
});
$("#bien-restaurar")?.addEventListener("click", async (e) => {
  const b = e.currentTarget;
  if (!b.dataset.seguro) { b.dataset.seguro = "1"; b.textContent = "¿Seguro? Toca otra vez"; setTimeout(() => { delete b.dataset.seguro; b.textContent = "Regresar a los originales"; }, 4000); return; }
  delete b.dataset.seguro; b.textContent = "Regresar a los originales";
  try { bienv = bienvenidaDe((await api("/api/admin/bienvenida", { metodo: "PUT", datos: { restaurar: true } })).plantillas); delete $("#bien-form").dataset.lleno; llenarBienvenida(); aviso("Listo: volvieron los mensajes originales"); }
  catch (err) { aviso(err.message); }
});

// ---------- Aviso a todos (23 dic 2026, Diego: "hoy hay clase especial a las 8") ----------
const enviadosWA = new Set();
function destinatarios() {
  const q = $("#at-form").elements.quien.value;
  return alumnos.filter((a) => !a.baja && (q === "todos" || (q === "con_nivel" && a.niveles.length) || (q === "sin_compra" && !a.niveles.length)
    || (q === "asesorias" && a.asesorias.length) || (NOMBRE[q] && a.niveles.includes(q))));
}
const textoAviso = (a) => $("#at-form").elements.texto.value.replace(/\{nombre\}/gi, String(a?.nombre || "").trim().split(/\s+/)[0] || "");
function pintarAvisoTodos() {
  const f = $("#at-form");
  if (!f) return;
  const d = destinatarios();
  $("#at-cuantos").textContent = `Le llega a ${d.length} alumno${d.length === 1 ? "" : "s"}${d.length ? ` · ${d.filter((a) => a.whatsapp).length} con WhatsApp` : ""}.`;
  if ($("#at-lista").dataset.abierta) pintarListaWA();
}
function pintarListaWA() {
  const d = destinatarios().filter((a) => a.whatsapp);
  $("#at-lista").innerHTML = d.length ? `<p class="ayuda" style="margin:0 0 6px">Toca cada botón verde: se abre WhatsApp con el aviso ya escrito, solo le das enviar y regresas. Se van palomeando.</p>` + d.map((a) => `
    <div class="fila" style="cursor:default"><div><div class="nom">${enviadosWA.has(a.id) ? "✓ " : ""}${esc(a.nombre)}</div><div class="sub">${esc(a.whatsapp)}</div></div>
    <div></div><div><a class="btn ${enviadosWA.has(a.id) ? "btn-claro" : "btn-wa"} btn-chico" target="_blank" rel="noopener" data-wa-aviso="${a.id}" href="${wa(a.whatsapp)}?text=${encodeURIComponent(textoAviso(a))}">${enviadosWA.has(a.id) ? "Enviado ✓" : "WhatsApp"}</a></div></div>`).join("")
    : `<div class="vacio">Nadie de esta lista tiene WhatsApp guardado.</div>`;
}
$("#aviso-todos")?.addEventListener("toggle", (e) => { if (e.target.open) pintarAvisoTodos(); });
$("#at-form")?.addEventListener("input", pintarAvisoTodos);
$("#at-form")?.addEventListener("change", pintarAvisoTodos);
$("#at-wa")?.addEventListener("click", () => {
  if (!$("#at-form").elements.texto.value.trim()) return aviso("Primero escribe el aviso.");
  $("#at-lista").dataset.abierta = "1"; pintarListaWA();
});
$("#at-lista")?.addEventListener("click", (e) => { const b = e.target.closest("[data-wa-aviso]"); if (b) setTimeout(() => { enviadosWA.add(Number(b.dataset.waAviso)); pintarListaWA(); }, 300); });
$("#at-copiar")?.addEventListener("click", async () => {
  const t = $("#at-form").elements.texto.value.replace(/\{nombre\}\s*/gi, "").replace(/¡Hola\s*!/g, "¡Hola!").trim();
  if (!t) return aviso("Primero escribe el aviso.");
  try { await navigator.clipboard.writeText(t); aviso("Aviso copiado ✓ Pégalo en tu grupo o lista de difusión"); } catch { aviso("No se pudo copiar; selecciónalo y cópialo a mano."); }
});
$("#at-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target, d = destinatarios(), btn = f.querySelector("button[type=submit]");
  if (!f.texto.value.trim() && !f.imagen.files[0]) return aviso("Primero escribe el aviso.");
  if (!d.length) return aviso("No hay alumnos en esa lista.");
  if (!btn.dataset.seguro) { btn.dataset.seguro = "1"; btn.textContent = `¿Seguro? Se manda a ${d.length}. Toca otra vez`; setTimeout(() => { delete btn.dataset.seguro; btn.textContent = "📣 Mandar por la plataforma a todos"; }, 5000); return; }
  delete btn.dataset.seguro; btn.textContent = "Mandando…"; btn.disabled = true;
  try {
    const r = await mandarMensaje("/api/admin/mensajes/todos", { texto: f.texto.value, ids: d.map((a) => a.id), avisar: f.avisar.checked }, f.imagen.files[0]);
    f.imagen.value = "";
    aviso(`Listo ✓ Aviso enviado a ${r.mensajes} alumno${r.mensajes === 1 ? "" : "s"}${r.correos ? ` y ${r.correos} correo${r.correos === 1 ? "" : "s"}` : ""}`, 6000);
  } catch (err) { aviso(err.message); }
  finally { btn.disabled = false; btn.textContent = "📣 Mandar por la plataforma a todos"; }
});

let hayCambiosEstrellas = false;
$("#dlg").addEventListener("close", () => { if (hayCambiosEstrellas) { hayCambiosEstrellas = false; cargarAlumnos(); } });
async function fichaAlumno(id) {
  const d = await api(`/api/admin/alumnos/${id}/detalle`);
  const a = d.alumno;
  const compras = Object.fromEntries(d.compras.map((c) => [c.nivel, c]));
  dlg(a.nombre, `
    <dl class="datos">
      <dt>Correo</dt><dd>${esc(a.correo)}</dd>
      ${d.recomendo ? `<dt>Lo recomendó</dt><dd>${esc(d.recomendo.nombre)}</dd>` : ""}
      ${d.referidos?.length ? `<dt>Referidos inscritos</dt><dd>${d.referidos.map((x) => `${esc(x.nombre)}${x.aplicado ? "" : " (mes guardado)"}`).join(", ")} · ${d.referidos.length} ${d.referidos.length === 1 ? "mes ganado" : "meses ganados"}</dd>` : ""}
      <dt>Actividades</dt><dd>${d.actividades.length} distintas · ${d.actividades.reduce((s, x) => s + x.intentos, 0)} intentos</dd>
      <dt>Sesión</dt><dd>${d.sesiones.length ? `Abierta (${esc((d.sesiones[0].dispositivo || "").slice(0, 40))}…)` : "Sin sesión"}</dd>
    </dl>
    <div class="estrellas-admin" id="estrellas-admin"></div>
    ${(d.secciones_especiales || []).length ? `<div class="tarjeta" style="padding:10px 14px;margin:0 0 12px"><b>⭐ Secciones especiales</b><div class="ayuda" style="margin:2px 0 6px">Solo las ve si se las habilitas aquí${d.secciones_especiales.some((x) => x.por_nivel) ? " (o si ya se le abren por el nivel que compró)" : ""}.</div>
      ${d.secciones_especiales.map((x) => `<label class="check"><input type="checkbox" data-sec-esp="${x.clave}" ${x.habilitada ? "checked" : ""}> ${esc(x.nombre)}${x.por_nivel ? ` <span class="pill">ya se le abre por su nivel</span>` : ""}</label>`).join("")}</div>` : ""}
    <h3 style="margin-top:8px">Niveles</h3>
    <div class="lista">${NIVELES.map(([n, t]) => {
      const c = compras[n];
      const vig = c?.asesorias_hasta && c.asesorias_hasta >= new Date().toISOString().slice(0, 10);
      return `<div class="fila fila-nivel" style="cursor:default"><div><div class="nom">${t}</div>
        <div class="sub">${c ? `Desde ${fechaCorta(c.desde)} (acceso hasta ${fechaCorta(new Date(Date.parse(`${c.desde}T12:00:00Z`) + 365 * 864e5).toISOString().slice(0, 10))}) · ${!c.asesorias_hasta ? "sin suscripción a asesorías" : `asesorías ${vig ? "hasta" : "terminaron el"} ${fechaCorta(c.asesorias_hasta)}`}` : a.cortesia ? "Cortesía" : "No lo tiene"}</div></div>
        <div class="fila-btns acciones-nivel">${c
          ? `${vig ? `<button class="btn btn-claro btn-chico" data-acc="ases-quitar" data-nivel="${n}">Desactivar asesorías</button>` : ""}
             <button class="btn btn-azul btn-chico" data-acc="ases-pago" data-nivel="${n}">+1 mes asesorías (pagado)</button>
             <button class="btn btn-claro btn-chico" data-acc="ases-cortesia" data-nivel="${n}">+1 mes asesorías (cortesía)</button>
             <button class="btn btn-claro btn-chico" data-acc="fecha" data-nivel="${n}" data-fecha="${c.asesorias_hasta || ""}">Cambiar fecha</button>
             <button class="btn btn-claro btn-chico" data-acc="quitar" data-nivel="${n}">Quitar nivel</button>`
          : `<button class="btn btn-azul btn-chico" data-acc="nivel-pago" data-nivel="${n}">Registrar pago</button>
             <button class="btn btn-claro btn-chico" data-acc="nivel-cortesia" data-nivel="${n}">Dar de cortesía</button>`}</div></div>`;
    }).join("")}</div>
    <div class="fila-btns">
      ${a.whatsapp ? `<a class="btn btn-wa btn-chico" target="_blank" rel="noopener" href="${wa(a.whatsapp)}?text=${encodeURIComponent(mensajeAcceso(a, d.compras, d.pagos))}">WhatsApp${a.cortesia || d.compras.length ? " · avisarle su acceso" : ""}</a>` : `<span class="ayuda">Para mandarle WhatsApp, agrega su número abajo.</span>`}
      ${a.cortesia || d.compras.length ? `<button class="btn btn-azul btn-chico" data-acc="imagen-acceso">🖼 Imagen de ${a.cortesia || (d.compras.length && nivelesCortesia(a, d.compras, d.pagos).length === d.compras.length) ? "cortesía" : "bienvenida"}</button>` : ""}
      <button class="btn btn-rojo btn-chico" data-acc="pago">Registrar pago (efectivo/transferencia)</button>
      <button class="btn btn-claro btn-chico" data-acc="revisar">Revisar en Mercado Pago</button>
      ${d.sesiones.length ? `<button class="btn btn-claro btn-chico" data-acc="sesion">Cerrar su sesión</button>` : ""}
    </div>
    <h3 style="margin-top:18px">✉️ Mensajes</h3>
    <div id="hilo-admin" class="hilo"><p class="ayuda">Cargando…</p></div>
    <form id="f-msj-admin" class="responder">
      <div class="segs" style="margin:0 0 6px">${["¡Bien hecho! 👏 Vas muy bien.", "¡Excelente trabajo! Sigue así 💪", "Te espero en la asesoría del miércoles 🙌", "Vi que no has entrado, ¿todo bien? ¿Te ayudo en algo?"].map((t) => `<button type="button" class="seg" data-rapido="${esc(t)}">${esc(t)}</button>`).join("")}</div>
      <textarea name="texto" rows="3" maxlength="2000" placeholder="Escríbele a ${esc(String(a.nombre || "").split(" ")[0])}…"></textarea>
      <label class="adjuntar">🖼 Imagen de apoyo (opcional) <input type="file" name="imagen" accept="image/*"></label>
      <label class="check"><input type="checkbox" name="avisar" checked> Avisarle por correo que tiene un mensaje</label>
      <div class="fila-btns"><button class="btn btn-rojo btn-chico">Enviar mensaje</button></div>
    </form>
    <form id="f-alumno" style="margin-top:10px">
      <label>Nombre</label><input name="nombre" value="${esc(a.nombre)}" required>
      <label>WhatsApp</label><input name="whatsapp" value="${esc(a.whatsapp || "")}" inputmode="tel">
      <label class="check"><input type="checkbox" name="cortesia" ${a.cortesia ? "checked" : "data-pide-razon"}> Cortesía total (ve los 3 niveles y las asesorías sin pagar). Para un solo nivel o un mes de asesorías usa los botones de arriba.</label>
      <div data-razon hidden><label>¿Por qué le das cortesía? (obligatorio, lo ve Asesor Sebas)</label><textarea name="razon_cortesia" rows="2" maxlength="300"></textarea></div>
      <label class="check"><input type="checkbox" name="baja" ${a.baja ? "checked" : ""}> Dar de baja (ya no entra)</label>
      <label>Notas</label><textarea name="notas" rows="3">${esc(a.notas || "")}</textarea>
      <div class="fila-btns"><button class="btn btn-azul btn-chico">Guardar cambios</button></div>
    </form>
    ${d.pagos.length ? `<h3 style="margin-top:22px">Pagos</h3><div class="lista">${d.pagos.map((p) => `<div class="fila" style="cursor:default"><div>${fechaCorta(p.fecha)}<div class="sub">${concepto(p.concepto)}${p.nota ? ` · <i>“${esc(p.nota)}”</i>` : ""}</div></div><div>${p.monto ? pesos(p.monto) : "$0"}</div><div class="sub">${/^(manual|transf):/.test(String(p.mp_id)) ? `${esc(p.detalle || "manual")} ${botonCorregir(p)}` : "Mercado Pago"}</div></div>`).join("")}</div>` : ""}
    ${d.actividades.length ? `<h3 style="margin-top:22px">Actividades</h3><div class="lista">${d.actividades.map((l) => `<div class="fila" style="cursor:default"><div>${esc(l.titulo)}<div class="sub">${NOMBRE[l.nivel] || ""} · ${esc(l.tema)} · ${l.intentos} intento(s)</div></div><div>${l.mejor != null ? `${l.mejor}%` : "—"}</div><div class="sub">${fechaCorta(l.ultimo)}</div></div>`).join("")}</div>` : ""}
  `);
  // Mensajitos (14 dic 2026): el hilo se carga aparte; al abrirlo quedan leídos los del alumno.
  const pintarHiloAdmin = (lista) => { $("#hilo-admin").innerHTML = lista.length ? lista.map((m) => `<div class="burbuja ${m.de === "diego" ? "de-mi" : "de-diego"}"><div class="quien">${m.de === "diego" ? "Tú" : esc(a.nombre)} · ${fechaCorta(m.creado)}${m.de === "diego" ? (m.leido ? " · leído ✓" : " · sin leer") : ""}</div>${m.imagen_id ? `<img class="msj-img" src="/api/mensajes/imagen/${m.imagen_id}" alt="" loading="lazy">` : ""}${esc(m.texto)}</div>`).join("") : `<p class="ayuda">Sin mensajes todavía. Mándale uno: lo ve al entrar a su plataforma y te puede contestar.</p>`; $("#hilo-admin").scrollTop = 1e6; };
  // ⭐ Estrellas de recompensa (30 dic 2026, Diego): se las da al final de la asesoría en vivo; el alumno ve su total.
  const pintarEstrellas = (e) => {
    $("#estrellas-admin").innerHTML = `
      <div class="est-cab"><b>⭐ Estrellas de recompensa</b><span class="est-total">${e.total}</span></div>
      <div class="est-dar">
        <input id="est-motivo" maxlength="80" value="Asesoría en vivo" aria-label="Motivo">
        ${[1, 2, 3, 5].map((n) => `<button type="button" class="btn btn-azul btn-chico" data-est="${n}">+${n} ⭐</button>`).join("")}
        <button type="button" class="btn btn-claro btn-chico" data-est="otra">Otra cantidad</button>
      </div>
      ${e.historial.length ? `<div class="est-hist">${e.historial.map((h) => `<div><span class="${h.cantidad < 0 ? "menos" : ""}">${h.cantidad > 0 ? "+" : ""}${h.cantidad} ⭐</span> ${esc(h.motivo || "")} <small>${fechaCorta(h.creado)}</small> <button type="button" class="est-quitar" data-est-borrar="${h.id}" title="Deshacer este movimiento">✕</button></div>`).join("")}</div>` : `<p class="ayuda" style="margin:6px 0 0">Todavía no tiene estrellas. Dáselas al final de su asesoría en vivo; las ve arriba de sus avisos.</p>`}`;
  };
  pintarEstrellas(d.estrellas || { total: 0, historial: [] });
  document.querySelectorAll("[data-sec-esp]").forEach((c) => c.addEventListener("change", async () => {
    try {
      await api(`/api/admin/alumnos/${id}/secciones/${c.dataset.secEsp}`, { metodo: c.checked ? "POST" : "DELETE" });
      aviso(c.checked ? "Sección habilitada ✓" : "Sección quitada");
    } catch (err) { c.checked = !c.checked; aviso(err.message); }
  }));
  $("#estrellas-admin").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-est],[data-est-borrar]");
    if (!b) return;
    try {
      let r;
      if (b.dataset.estBorrar) {
        if (!confirm("¿Deshacer este movimiento de estrellas?")) return;
        r = await api(`/api/admin/estrellas/${b.dataset.estBorrar}`, { metodo: "DELETE" });
      } else {
        let n = b.dataset.est;
        if (n === "otra") { n = prompt("¿Cuántas estrellas? (para quitar, ponlas con menos: -2)", "10"); if (n == null) return; }
        r = await api(`/api/admin/alumnos/${id}/estrellas`, { metodo: "POST", datos: { cantidad: Number(n), motivo: $("#est-motivo").value } });
        aviso(`${Number(n) > 0 ? `+${Number(n)}` : n} ⭐ para ${String(a.nombre || "").split(" ")[0]} · ahora tiene ${r.estrellas.total}`);
      }
      pintarEstrellas(r.estrellas); hayCambiosEstrellas = true;
    } catch (err) { aviso(err.message); }
  });
  api(`/api/admin/alumnos/${id}/mensajes`).then((r) => { pintarHiloAdmin(r.mensajes); if (sinLeerMsj[id]) { sinLeerMsj[id] = 0; pintarAlumnos(); } }).catch(() => {});
  $("#f-msj-admin").addEventListener("click", (e) => { const t = e.target.closest("[data-rapido]"); if (t) { e.currentTarget.texto.value = t.dataset.rapido; e.currentTarget.texto.focus(); } });
  $("#f-msj-admin").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector("button.btn-rojo"); btn.disabled = true;
    try {
      const r = await mandarMensaje(`/api/admin/alumnos/${id}/mensajes`, { texto: e.target.texto.value, avisar: e.target.avisar.checked }, e.target.imagen.files[0]);
      e.target.texto.value = ""; e.target.imagen.value = ""; pintarHiloAdmin(r.mensajes); aviso("Mensaje enviado ✓");
    } catch (err) { aviso(err.message); } finally { btn.disabled = false; }
  });
  $("#f-alumno").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    try {
      await api(`/api/admin/alumnos/${id}`, { metodo: "PUT", datos: { ...Object.fromEntries(f), cortesia: f.get("cortesia") === "on", baja: f.get("baja") === "on" } });
      cerrar(); aviso("Guardado"); cargarAlumnos();
    } catch (err) { aviso(err.message); }
  });
  $("#dlg-cont").onclick = async (e) => {
    const b = e.target.closest("[data-acc]");
    if (!b) return;
    const acc = b.dataset.acc;
    try {
      if (acc === "pago") return formPago(id, a.nombre, Object.keys(compras));
      if (acc === "imagen-acceso") {
        // 12 dic 2026 (Sebas): imagen de felicidades para mandarla por WhatsApp junto con el mensaje.
        const cort = nivelesCortesia(a, d.compras, d.pagos);
        const niveles = a.cortesia ? NIVELES.map(([n]) => n) : NIVELES.map(([n]) => n).filter((n) => compras[n]);
        b.disabled = true;
        try { await bajarTarjetaCortesia({ nombre: a.nombre, correo: a.correo, niveles, cortesia: cort.length > 0 && cort.length === niveles.length }); } finally { b.disabled = false; }
        return;
      }
      // 12 dic 2026 (Diego): cortesías por nivel o por mes de asesorías, y activar/desactivar asesorías a mano.
      if (acc === "nivel-pago") return formPago(id, a.nombre, Object.keys(compras), "nivel", b.dataset.nivel);
      if (acc === "ases-pago") return formPago(id, a.nombre, Object.keys(compras), "asesorias", b.dataset.nivel);
      if (acc === "nivel-cortesia" || acc === "ases-cortesia") {
        const conc = acc === "nivel-cortesia" ? "nivel" : "asesorias";
        return formCortesia(id, a.nombre, conc, b.dataset.nivel);
      }
      if (acc === "ases-quitar") {
        if (!confirm("¿Desactivar sus asesorías desde hoy? Ya no verá la liga de Zoom.")) return;
        const ayer = new Date(Date.now() - 864e5 - 6 * 36e5).toISOString().slice(0, 10);
        await api(`/api/admin/alumnos/${id}/nivel/${b.dataset.nivel}`, { metodo: "PUT", datos: { asesorias_hasta: ayer } });
        aviso("Asesorías desactivadas");
      }
      if (acc === "fecha") {
        const f = prompt("¿Hasta qué fecha tiene asesorías? (AAAA-MM-DD)", b.dataset.fecha);
        if (f === null) return;
        await api(`/api/admin/alumnos/${id}/nivel/${b.dataset.nivel}`, { metodo: "PUT", datos: { asesorias_hasta: f.trim() } });
        aviso("Fecha cambiada");
      }
      if (acc === "quitar") {
        if (!confirm(`¿Quitarle el nivel ${NOMBRE[b.dataset.nivel]}? Deja de verlo (por ejemplo, si se le devolvió el dinero). El alumno y su historial se quedan; lo encuentras en "Todos". Ojo: si solo quieres cambiar el pago, mejor usa "Corregir" en sus pagos.`)) return;
        await api(`/api/admin/alumnos/${id}/nivel/${b.dataset.nivel}`, { metodo: "DELETE" });
        aviso("Nivel quitado");
      }
      if (acc === "revisar") { const r = await api(`/api/admin/alumnos/${id}/revisar`, { metodo: "POST" }); aviso(r.nuevos ? `${r.nuevos} pago(s) nuevos registrados` : "Sin pagos nuevos en Mercado Pago"); }
      if (acc === "sesion") { await api(`/api/admin/alumnos/${id}/cerrar-sesion`, { metodo: "POST" }); aviso("Sesión cerrada"); }
      fichaAlumno(id); cargarAlumnos();
    } catch (err) { aviso(err.message); }
  };
}

// Corregir un pago (12 dic 2026, Diego): descuento ($300 en vez de $400) o un pago que en realidad fue cortesía ($0).
const botonCorregir = (p) => `<button class="btn btn-claro btn-chico" type="button" data-corregir-pago="${p.id}" data-monto="${Number(p.monto) || 0}" data-quien="${esc(p.nombre || "")}">Corregir</button>`;
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-corregir-pago]");
  if (!b) return;
  e.stopPropagation();
  dlg(`Corregir pago${b.dataset.quien ? ` · ${b.dataset.quien}` : ""}`, `<form id="f-corregir">
    <p>Registrado: <b>${pesos(Number(b.dataset.monto))}</b>. Pon lo que <b>de verdad</b> te pagó. Si en realidad fue cortesía, pon <b>0</b>.</p>
    <label>Monto correcto</label><input name="monto" type="number" inputmode="numeric" min="0" required value="${b.dataset.monto}">
    <label>¿Por qué el cambio? (obligatorio, lo ve Asesor Sebas)</label><textarea name="razon" rows="2" maxlength="300" required minlength="5" placeholder="Ej.: le dejé el nivel en $300 por pagar de contado"></textarea>
    <p class="ayuda">El acceso del alumno no cambia. La comisión de Asesor Sebas se recalcula sola.</p>
    <div class="fila-btns"><button class="btn btn-rojo btn-chico">Guardar corrección</button></div></form>`);
  $("#f-corregir").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    try { await api(`/api/admin/pagos/${b.dataset.corregirPago}/corregir`, { metodo: "POST", datos: Object.fromEntries(new FormData(ev.target)) }); cerrar(); aviso("Pago corregido ✓"); cargarPagos(); cargarAlumnos(); }
    catch (err) { aviso(err.message); }
  });
}, true);

const concepto = (c) => { const [t, n] = String(c || "").split(":"); if (t === "cortesia") return "Cortesía total (3 niveles)"; return t === "asesorias" ? `Suscripción asesorías ${NOMBRE[n] || ""} (1 mes)` : t === "combo" ? "Intermedio + Básico" : t === "nivel" ? `Nivel ${NOMBRE[n] || ""}` : "Pago"; };

// Cortesía de un nivel o de un mes de asesorías: la razón es obligatoria (12 dic 2026, Diego: "para que Sebas esté enterado").
function formCortesia(id, nombre, conc, nivel) {
  dlg(`Cortesía · ${nombre}`, `<form id="f-cortesia">
    <p>${conc === "nivel" ? `Le das el <b>${NOMBRE[nivel]}</b> de cortesía: 1 año + 1 mes de asesorías, sin cobro.` : "Le das <b>1 mes de asesorías</b> de cortesía, sin cobro."}</p>
    <label>¿Por qué le das cortesía? (obligatorio, lo ve Asesor Sebas)</label>
    <textarea name="razon" rows="3" maxlength="300" required minlength="5" placeholder="Ej.: alumna fundadora, ya me había pagado hace meses"></textarea>
    <div class="fila-btns"><button class="btn btn-rojo btn-chico">Dar cortesía</button></div></form>`);
  $("#f-cortesia").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      await api(`/api/admin/alumnos/${id}/pago`, { metodo: "POST", datos: { concepto: conc, nivel, monto: 0, metodo: "cortesía", razon: new FormData(e.target).get("razon") } });
      aviso(conc === "nivel" ? "Nivel de cortesía activado ✓" : "Mes de asesorías de cortesía activado ✓"); fichaAlumno(id); cargarAlumnos();
    } catch (err) { aviso(err.message); }
  });
}
// Al marcar "Cortesía total" aparece el campo de la razón (obligatorio).
document.addEventListener("change", (e) => {
  if (!e.target.matches("[data-pide-razon]")) return;
  const caja = e.target.closest("form").querySelector("[data-razon]");
  caja.hidden = !e.target.checked;
  caja.querySelector("textarea").required = e.target.checked;
});

function formPago(id, nombre, tiene, conc = "nivel", nivel = null) {
  const montoBase = conc === "asesorias" ? 199 : 400;
  dlg(`Registrar pago · ${nombre}`, `<form id="f-pago">
    <div class="dos"><div><label>¿Qué pagó?</label><select name="concepto">${[["nivel", "Un nivel (1 año + 1 mes de asesorías gratis)"], ["asesorias", "1 mes de asesorías"], ["combo", "Intermedio + Básico a mitad de precio"]].map(([v, t]) => `<option value="${v}" ${v === conc ? "selected" : ""}>${t}</option>`).join("")}</select></div>
      <div><label>Nivel</label>${selNivel(nivel || NIVELES.find(([k]) => !tiene.includes(k))?.[0] || "basico")}</div></div>
    <div class="dos"><div><label>Monto (lo que te pagó de verdad)</label><input name="monto" type="number" inputmode="numeric" value="${montoBase}"></div>
      <div><label>¿Cómo pagó?</label><select name="metodo"><option>efectivo</option><option>transferencia</option><option>cortesía</option></select></div></div>
    <div id="pago-razon" hidden><label>¿Por qué es cortesía? (obligatorio, lo ve Asesor Sebas)</label><textarea name="razon" rows="2" maxlength="300"></textarea></div>
    <p class="ayuda">Ya tiene: ${tiene.length ? tiene.map((n) => NOMBRE[n]).join(", ") : "ningún nivel"}.</p>
    <div class="fila-btns"><button class="btn btn-rojo btn-chico">Registrar</button></div></form>`);
  const fp = $("#f-pago");
  const revisarRazon = () => { const c = fp.elements.metodo.value === "cortesía" || !(Number(fp.elements.monto.value) > 0); $("#pago-razon").hidden = !c; fp.elements.razon.required = c; };
  fp.elements.metodo.addEventListener("change", revisarRazon); fp.elements.monto.addEventListener("input", revisarRazon);
  $("#f-pago").addEventListener("submit", async (e) => {
    e.preventDefault();
    try { await api(`/api/admin/alumnos/${id}/pago`, { metodo: "POST", datos: Object.fromEntries(new FormData(e.target)) }); aviso("Pago registrado ✓"); fichaAlumno(id); cargarAlumnos(); }
    catch (err) { aviso(err.message); }
  });
}

// ---------- Contenido ----------
let modulos = [];
let streamActivo = false;
let revisando = null;
let nivelAdmin = "basico";

async function cargarContenido() {
  const r = await api("/api/admin/contenido");
  modulos = r.modulos; streamActivo = r.stream_listo;
  if (streamActivo) pintarUsoStream();
  secciones = r.secciones || [];
  mensajeJuegosGratis = r.juegos_gratis_mensaje || "";
  NIVELES_CONT.length = FIJAS_CONT;
  for (const x of secciones) { const ic = x.acceso === "todos" ? "🆓" : x.acceso === "condicion" ? "⭐" : "🎁"; NIVELES_CONT.push([x.clave, `${ic} ${x.nombre}`]); NOMBRE[x.clave] = `${ic} ${x.nombre}`; }
  if (!NIVELES_CONT.some(([k]) => k === nivelAdmin)) nivelAdmin = "basico";
  const sec = secciones.find((x) => x.clave === nivelAdmin);
  $("#nivel-admin").innerHTML = NIVELES_CONT.map(([k, t]) => `<a href="#" data-nivel-admin="${k}" aria-current="${k === nivelAdmin}">${t}${secciones.find((x) => x.clave === k && !x.publicado) ? " (oculta)" : ""} <span class="candado">${modulos.filter((m) => m.nivel === k).length}</span></a>`).join("")
    + `<a href="#" id="nueva-seccion" title="Crear una sección nueva, como Vocabulario">+ Sección</a>`;
  $("#seccion-info").innerHTML = sec ? `<div class="tarjeta" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:12px">
      <div style="flex:1;min-width:220px"><b>${sec.acceso === "todos" ? "🆓" : sec.acceso === "condicion" ? "⭐" : "🎁"} ${esc(sec.nombre)}</b> ${sec.publicado ? "" : `<span class="pill gris">Oculta</span>`}
        <div class="ayuda">${sec.acceso === "todos" ? "🆓 Gratis para todos los alumnos con cuenta." : sec.acceso === "condicion" ? `⭐ Solo a quien habilites en su ficha${sec.con_niveles ? ` o a quien compre: ${sec.con_niveles.split(",").map((k) => ({ basico: "Básico", intermedio: "Intermedio", avanzado: "Avanzado" })[k]).join(", ")}` : ""}.` : "🎁 De regalo con cualquier nivel comprado, igual que Vocabulario."}${sec.descripcion ? ` · ${esc(sec.descripcion)}` : ""}</div></div>
      <button class="btn btn-claro btn-chico" id="editar-seccion">Editar sección</button></div>` : "";
  $("#nueva-seccion").addEventListener("click", (e) => { e.preventDefault(); formSeccion(); });
  $("#editar-seccion")?.addEventListener("click", () => formSeccion(sec));
  pintarLibroNivel(r);
  const temas = modulos.filter((m) => m.nivel === nivelAdmin);
  $("#lista-modulos").innerHTML = temas.length ? temas.map((m, i) => `
    <section class="mod-admin">
      <header>
        <div><h3>${m.gratis ? "★" : `${temas.filter((x) => !x.gratis).indexOf(m) + 1}.`} ${esc(m.titulo)} ${m.publicado ? "" : `<span class="pill gris">Oculto</span>`}</h3>
          <div class="ayuda">${m.gratis ? "<b>Gratis</b> · " : ""}${m.videos.length ? "Clase ✓" : "Sin clase"} · ${m.lecciones.filter((l) => l.tipo === "actividad").length} actividades · ${m.lecciones.some((l) => l.tipo === "examen") ? "examen ✓" : "sin examen"} · ${m.lecciones.some((l) => l.tipo === "manual") ? "manual ✓" : "sin manual"}${(m.juegos || []).length ? ` · ${m.juegos.length} juego${m.juegos.length === 1 ? "" : "s"}` : ""}${(m.materiales || []).length ? ` · ${m.materiales.length} material${m.materiales.length === 1 ? "" : "es"}` : ""}</div></div>
        <div class="fila-btns" style="margin:0">
          <button class="btn btn-claro btn-chico" data-mod="${m.id}">Editar tema</button>
          <button class="btn btn-azul btn-chico" data-nuevo-video="${m.id}">+ Clase</button>
          <button class="btn btn-rojo btn-chico" data-nueva-leccion="${m.id}" data-tipo="actividad">+ Actividad</button>
          <button class="btn btn-marino btn-chico" data-nueva-leccion="${m.id}" data-tipo="examen">+ Examen</button>
          <button class="btn btn-claro btn-chico" data-nueva-leccion="${m.id}" data-tipo="manual">+ Manual</button>
          <button class="btn btn-claro btn-chico" data-nuevo-juego="${m.id}">+ Juego</button>
          <button class="btn btn-claro btn-chico" data-nuevo-material="${m.id}">+ Material</button>
        </div>
      </header>
      ${m.videos.map((v) => `<div class="fila" data-video="${v.id}"><span>▶</span><div><div class="nom">${esc(v.titulo)}</div><div class="sub">Clase · ${v.stream_uid ? "video subido" : String(v.vimeo_id).startsWith("yt:") ? "YouTube" : "Vimeo"}${v.minutos ? ` · ${v.minutos} min` : ""}</div></div><div>${v.stream_uid && !v.stream_listo ? `<span class="pill gracia" data-procesando="${v.id}">Procesando…</span>` : ""} ${v.publicado ? "" : `<span class="pill gris">Oculto</span>`}</div></div>`).join("")}
      ${[...m.lecciones].sort((a, b) => Object.keys(TIPO).indexOf(a.tipo) - Object.keys(TIPO).indexOf(b.tipo) || a.orden - b.orden).map((l) => { const [ico, t, c] = TIPO[l.tipo] || TIPO.actividad; return `<div class="fila" data-leccion="${l.id}"><span>${ico}</span><div><div class="nom">${esc(l.titulo)}</div><div class="sub">${t} · ${fechaCorta(l.actualizado)}</div></div><div><span class="pill ${c}">${t}</span> ${l.publicado ? "" : `<span class="pill gris">Oculta</span>`}</div></div>`; }).join("")}
      ${(m.juegos || []).map((j) => `<div class="fila" data-juego="${j.id}"><span>🎮</span><div><div class="nom">${esc(j.titulo)}</div><div class="sub">Juego · ${esc(j.archivo || "")}${j.tamano ? ` · ${(j.tamano / 1e6).toFixed(1)} MB` : ""}${j.subido ? ` · ${fechaCorta(j.subido)}` : ""}</div></div><div><span class="pill vip">Juego</span> ${j.gratis ? `<span class="pill">🎁 Gratis</span>` : ""} ${j.publicado ? "" : `<span class="pill gris">Oculto</span>`}</div></div>`).join("")}
      ${(m.materiales || []).map((x) => `<div class="fila" data-material="${x.id}"><span>📄</span><div><div class="nom">${esc(x.titulo)}</div><div class="sub">Material para descargar · ${esc(x.archivo || "")}${x.tamano ? ` · ${x.tamano >= 1e6 ? `${(x.tamano / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(x.tamano / 1e3))} KB`}` : ""}</div></div><div><span class="pill">Material</span> ${x.publicado ? "" : `<span class="pill gris">Oculto</span>`}</div></div>`).join("")}
    </section>`).join("") : `<div class="vacio">Esta sección no tiene temas todavía. Crea el primero con “+ Tema”.</div>`;
  revisarProcesando();
}

/** 📕 Libro digital del nivel (29 dic 2026, pedido de Diego): él sube su PDF y los alumnos lo ven al momento. */
function pintarLibroNivel(r) {
  const sub = (r.manuales || {})[nivelAdmin];
  const fab = (r.manual_fabrica || {})[nivelAdmin];
  const mb = (n) => `${(n / 1e6).toFixed(1)} MB`;
  $("#libro-nivel").innerHTML = `<div class="tarjeta libro-nivel" style="margin:12px 0;padding:14px 16px">
    <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
      <div style="flex:1;min-width:220px"><b>📕 Libro digital · ${esc(NOMBRE[nivelAdmin])}</b>
        <div class="ayuda" style="margin:4px 0 0">${sub
          ? `Los alumnos ven el que subiste el ${fechaCorta(sub.subido)}: <b>${esc(sub.archivo || "manual.pdf")}</b> (${mb(sub.tamano)}).`
          : fab ? "Los alumnos ven el manual que cargó Asesor Sebas. Si lo mejoras, súbelo aquí y se cambia al momento."
          : "Este nivel todavía no tiene libro digital. Sube el PDF del manual."}</div></div>
      <label class="btn btn-azul btn-chico" style="cursor:pointer">⬆️ Subir manual (PDF)<input type="file" accept="application/pdf,.pdf" id="subir-libro" hidden></label>
      ${sub || fab ? `<a class="btn btn-claro btn-chico" href="/clases#/n/${nivelAdmin}/manual" target="_blank" rel="noopener">Ver como alumno</a>` : ""}
      ${sub && fab ? `<button class="btn btn-claro btn-chico" id="libro-fabrica">Regresar al anterior</button>` : ""}
    </div>
    <div class="ayuda" id="libro-estado" style="margin:8px 0 0"></div></div>`;
}

document.addEventListener("change", async (e) => {
  if (e.target.id !== "subir-libro") return;
  const f = e.target.files[0];
  if (!f) return;
  if (!/\.pdf$/i.test(f.name) && f.type !== "application/pdf") return aviso("Tiene que ser un PDF.");
  if (f.size > 15e6) return aviso("El PDF pesa demasiado (máx. 15 MB).");
  $("#libro-estado").textContent = `Subiendo ${f.name}…`;
  const fd = new FormData(); fd.append("pdf", f);
  try {
    const res = await fetch(`/api/admin/manual/${nivelAdmin}`, { method: "POST", body: fd, credentials: "same-origin" });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.ok) throw new Error(j.error || "No se pudo subir.");
    aviso("Libro digital actualizado ✓ Los alumnos ya lo ven.");
    cargarContenido();
  } catch (err) { $("#libro-estado").textContent = ""; aviso(err.message, 6000); }
});

document.addEventListener("click", async (e) => {
  const b = e.target.closest("#libro-fabrica");
  if (!b) return;
  if (b.dataset.seguro !== "1") { b.dataset.seguro = "1"; b.textContent = "¿Seguro? Toca otra vez"; return; }
  await api(`/api/admin/manual/${nivelAdmin}`, { metodo: "DELETE" });
  aviso("Listo: los alumnos ven otra vez el manual anterior.");
  cargarContenido();
});

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-nivel-admin]");
  if (!b) return;
  e.preventDefault(); nivelAdmin = b.dataset.nivelAdmin; cargarContenido();
});

/** Stream tarda unos minutos en procesar cada video: se revisa solo cada 20 s mientras el panel esté abierto. */
function revisarProcesando() {
  clearTimeout(revisando);
  const pend = $$("[data-procesando]");
  if (!pend.length) return;
  revisando = setTimeout(async () => {
    let cambio = false;
    for (const el of pend) {
      const e = await api(`/api/admin/videos/${el.dataset.procesando}/estado`, { metodo: "POST" }).catch(() => null);
      if (e?.listo) cambio = true;
      else if (e?.error) el.textContent = `Error: ${e.error}`;
      else if (e?.avance) el.textContent = `Procesando… ${Math.round(e.avance)}%`;
    }
    if (cambio) { aviso("Video listo para tus alumnos ✓"); cargarContenido(); } else revisarProcesando();
  }, 20000);
}

const opcionesModulo = (sel) => modulos.filter((m) => m.nivel === (modulos.find((x) => String(x.id) === String(sel))?.nivel || nivelAdmin))
  .map((m) => `<option value="${m.id}" ${String(m.id) === String(sel) ? "selected" : ""}>${esc(m.titulo)}</option>`).join("");

/** Crear o editar una sección (30 dic 2026). Adentro se arman temas como en cualquier nivel. */
/** 🎥 Espacio de videos (1 ene 2027, Diego: "¿cómo sé cómo va mi límite de minutos para no pasarme?").
 *  Stream cobra por bloques de 1,000 minutos guardados; los videos de YouTube no cuentan. */
let usoStream = null;
async function pintarUsoStream(fresco = false) {
  const caja = $("#stream-uso");
  if (!caja) return;
  try { usoStream = await api(`/api/admin/stream-uso${fresco ? "?fresco=1" : ""}`); } catch { usoStream = null; }
  if (!usoStream?.disponible || !usoStream.limite) { caja.innerHTML = ""; return; }
  const { minutos, limite, videos } = usoStream;
  const pct = Math.min(100, Math.round((minutos / limite) * 100));
  const quedan = Math.max(0, limite - minutos);
  const horas = (n) => (n >= 60 ? `${Math.floor(n / 60)} h${n % 60 ? ` ${n % 60} min` : ""}` : `${n} min`);
  const color = pct >= 95 ? "var(--rojo)" : pct >= 80 ? "#E0A100" : "#2E9E5B";
  caja.innerHTML = `<div class="tarjeta uso-stream">
    <div class="uso-cab"><b>🎥 Espacio de tus videos</b><span><b>${minutos.toLocaleString("es-MX")}</b> de ${limite.toLocaleString("es-MX")} minutos (${pct}%)</span></div>
    <div class="uso-barra"><i style="width:${pct}%;background:${color}"></i></div>
    <div class="ayuda">Te quedan <b>${quedan.toLocaleString("es-MX")} minutos</b> (como ${horas(quedan)}) · ${videos} video${videos === 1 ? "" : "s"} subido${videos === 1 ? "" : "s"} · Los videos de YouTube no cuentan.
      ${pct >= 95 ? "<br><b style=\"color:var(--rojo)\">Ya casi se llena: avísale a Sebas para agregar otro bloque de 1,000 minutos antes de subir más.</b>" : pct >= 80 ? "<br><b>Vas en más del 80%: si vas a subir más clases, avísale a Sebas para agregar otro bloque.</b>" : ""}</div>
  </div>`;
}

function formSeccion(x = null) {
  const acc = x?.acceso || "regalo";
  const con = String(x?.con_niveles || "").split(",");
  dlg(x ? "Editar sección" : "Nueva sección", `<form id="f-sec">
    <p class="ayuda">Adentro le agregas temas, y a cada tema sus clases, actividades, examen, juegos y material.</p>
    <label>Nombre</label><input name="nombre" value="${esc(x?.nombre || "")}" required maxlength="40" placeholder="Patrones">
    <label>Descripción corta (la ven los alumnos)</label><input name="descripcion" value="${esc(x?.descripcion || "")}" maxlength="160" placeholder="Las estructuras que más se usan para armar frases en inglés.">
    <label>¿Quién la puede ver?</label>
    <label class="check"><input type="radio" name="acceso" value="regalo" ${acc === "regalo" ? "checked" : ""}> 🎁 De regalo con cualquier nivel (como Vocabulario)</label>
    <label class="check"><input type="radio" name="acceso" value="todos" ${acc === "todos" ? "checked" : ""}> 🆓 Gratis para todos los alumnos con cuenta, aunque no hayan comprado</label>
    <label class="check"><input type="radio" name="acceso" value="condicion" ${acc === "condicion" ? "checked" : ""}> ⭐ Solo a quien yo habilite (ej. un curso que cobras aparte)</label>
    <div id="sec-con" class="ayuda" style="margin:4px 0 8px 26px;${acc === "condicion" ? "" : "display:none"}">
      Se habilita en la ficha de cada alumno. Y si quieres, también se abre sola si compran:
      ${[["basico", "Básico"], ["intermedio", "Intermedio"], ["avanzado", "Avanzado"]].map(([k, t]) => `<label class="check" style="display:inline-flex;margin-right:10px"><input type="checkbox" name="con_niveles" value="${k}" ${con.includes(k) ? "checked" : ""}> ${t}</label>`).join("")}
    </div>
    <label class="check"><input type="checkbox" name="publicado" ${x && !x.publicado ? "" : "checked"}> Publicada (si la quitas, solo tú la ves mientras la armas)</label>
    <div class="fila-btns"><button class="btn btn-rojo btn-chico">Guardar</button>${x ? `<button type="button" class="btn btn-claro btn-chico" id="borrar-sec">Borrar sección</button>` : ""}</div></form>`);
  $("#f-sec").addEventListener("change", () => { $("#sec-con").style.display = $("#f-sec").querySelector("input[name=acceso]:checked")?.value === "condicion" ? "" : "none"; });
  $("#f-sec").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const datos = { nombre: f.get("nombre"), descripcion: f.get("descripcion"), publicado: f.get("publicado") === "on", acceso: f.get("acceso") || "regalo", con_niveles: f.getAll("con_niveles") };
    try {
      const r = await api(x ? `/api/admin/secciones/${x.clave}` : "/api/admin/secciones", { metodo: x ? "PUT" : "POST", datos });
      if (!x) nivelAdmin = r.clave;
      cerrar(); aviso(x ? "Sección guardada ✓" : "Sección creada ✓ Ahora agrégale temas con “+ Tema”"); cargarContenido();
    } catch (err) { aviso(err.message); }
  });
  $("#borrar-sec")?.addEventListener("click", async () => {
    if (!confirm(`¿Borrar la sección ${x.nombre}? Solo se puede si ya no tiene temas.`)) return;
    try { await api(`/api/admin/secciones/${x.clave}`, { metodo: "DELETE" }); nivelAdmin = "basico"; cerrar(); cargarContenido(); } catch (err) { aviso(err.message); }
  });
}

function formModulo(m = {}) {
  const n = modulos.filter((x) => x.nivel === nivelAdmin).length;
  dlg(m.id ? "Editar tema" : "Nuevo tema", `<form id="f-mod">
    <label>Título</label><input name="titulo" value="${esc(m.titulo || "")}" required placeholder="Tema ${n + 1} · Present simple">
    <label>Descripción corta</label><input name="descripcion" value="${esc(m.descripcion || "")}">
    <div class="dos"><div><label>Nivel</label>${selNivel(m.nivel || nivelAdmin, "nivel", NIVELES_CONT)}</div>
      <div><label>Orden</label><input name="orden" type="number" value="${m.orden ?? n + 1}"></div></div>
    <label class="check"><input type="checkbox" name="publicado" ${m.publicado === 0 ? "" : "checked"}> Publicado</label>
    <label class="check"><input type="checkbox" name="gratis" ${m.gratis ? "checked" : ""}> Gratis: su clase la ve cualquiera, también en la página principal (como “Easy English”)</label>
    <div class="fila-btns"><button class="btn btn-rojo btn-chico">Guardar</button>${m.id ? `<button type="button" class="btn btn-claro btn-chico" id="borrar">Borrar tema</button>` : ""}</div></form>`);
  $("#f-mod").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    try { await api(m.id ? `/api/admin/modulos/${m.id}` : "/api/admin/modulos", { metodo: m.id ? "PUT" : "POST", datos: { ...Object.fromEntries(f), publicado: f.get("publicado") === "on", gratis: f.get("gratis") === "on" } }); nivelAdmin = f.get("nivel"); cerrar(); cargarContenido(); }
    catch (err) { aviso(err.message); }
  });
  $("#borrar")?.addEventListener("click", async () => {
    if (!confirm("¿Borrar este tema?")) return;
    try { await api(`/api/admin/modulos/${m.id}`, { metodo: "DELETE" }); cerrar(); cargarContenido(); } catch (err) { aviso(err.message); }
  });
}

const ligaGuardada = (v) => String(v.vimeo_id).startsWith("yt:") ? `https://youtu.be/${v.vimeo_id.slice(3)}`
  : `https://vimeo.com/${v.vimeo_id}${v.vimeo_h ? `/${v.vimeo_h}` : ""}`;

function formVideo(v = {}) {
  const conVimeo = !!v.vimeo_id && !v.stream_uid;
  // Sin Stream activo, la clase se agrega pegando la liga de YouTube (no listado).
  const campoLiga = `<input name="liga" value="${conVimeo ? esc(ligaGuardada(v)) : ""}" placeholder="https://youtu.be/…" ${streamActivo ? "" : "required"}>
      <p class="ayuda">En YouTube: sube el video como <b>No listado</b>, dale <b>Compartir</b> → <b>Copiar</b> y pega aquí la liga.</p>`;
  dlg(v.id ? "Editar clase" : "Subir clase", `<form id="f-video">
    <label>Título</label><input name="titulo" value="${esc(v.titulo || "")}" required placeholder="Clase · Present simple">
    ${streamActivo ? `
      <label>${v.stream_uid ? "Reemplazar archivo (opcional)" : "Archivo del video"}</label>
      <input type="file" name="archivo" accept="video/*">
      <p class="ayuda">MP4 o MOV, idealmente en 1080p. Puedes subirlo desde el celular; no cierres esta ventana hasta que termine.${usoStream?.disponible && usoStream.limite ? ` <b>Te quedan ${Math.max(0, usoStream.limite - usoStream.minutos).toLocaleString("es-MX")} minutos de espacio.</b>` : ""}</p>
      <div id="progreso" hidden><div style="height:10px;background:var(--perla2);border-radius:99px;overflow:hidden"><div id="barra" style="height:100%;width:0;background:var(--rojo);transition:width .3s"></div></div><p class="ayuda" id="progreso-txt"></p></div>` : ""}
    ${streamActivo ? `<details ${conVimeo ? "open" : ""} style="margin-top:8px"><summary class="ayuda" style="cursor:pointer">O pega una liga de YouTube</summary>
      ${campoLiga}</details>` : `<label>Liga del video en YouTube</label>${campoLiga}`}
    <label>Descripción (opcional)</label><textarea name="descripcion" rows="3">${esc(v.descripcion || "")}</textarea>
    <div class="dos"><div><label>Tema</label><select name="modulo_id">${opcionesModulo(v.modulo_id)}</select></div></div>
    <div class="dos"><div><label>Orden</label><input name="orden" type="number" value="${v.orden ?? 1}"></div><div><label>Minutos${streamActivo ? " (se llena solo)" : ""}</label><input name="minutos" type="number" value="${v.minutos ?? ""}"></div></div>
    <label class="check"><input type="checkbox" name="publicado" ${v.publicado === 0 ? "" : "checked"}> Publicado</label>
    <div class="fila-btns"><button class="btn btn-rojo btn-chico" id="guardar-video">Guardar</button>${v.id ? `<button type="button" class="btn btn-claro btn-chico" id="borrar">Borrar</button>` : ""}</div></form>`);
  $("#f-video").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const archivo = f.get("archivo");
    const datos = { ...Object.fromEntries(f), publicado: f.get("publicado") === "on" };
    delete datos.archivo;
    // 23 dic 2026 (Diego): el archivo ya no es obligatorio; basta el archivo O la liga de YouTube.
    if (!v.id && !(archivo && archivo.size) && !String(f.get("liga") || "").trim()) return aviso("Sube el archivo del video o pega la liga de YouTube.", 5000);
    const btn = $("#guardar-video");
    btn.disabled = true;
    try {
      if (archivo && archivo.size) {
        $("#progreso").hidden = false;
        datos.stream_uid = await subirAStream(archivo, f.get("titulo"), (pct) => {
          $("#barra").style.width = `${pct}%`;
          $("#progreso-txt").textContent = `Subiendo… ${pct}% (${(archivo.size / 1024 ** 2).toFixed(0)} MB)`;
        });
        $("#progreso-txt").textContent = "Subido ✓ Stream lo está procesando (unos minutos).";
      }
      await api(v.id ? `/api/admin/videos/${v.id}` : "/api/admin/videos", { metodo: v.id ? "PUT" : "POST", datos });
      cerrar(); aviso(datos.stream_uid ? "Video subido. En unos minutos queda listo." : "Guardado"); cargarContenido();
    } catch (err) { aviso(err.message, 6000); } finally { btn.disabled = false; }
  });
  $("#borrar")?.addEventListener("click", async () => {
    if (!confirm("¿Borrar este video? Se quita de la plataforma y del almacenamiento.")) return;
    await api(`/api/admin/videos/${v.id}`, { metodo: "DELETE" }); cerrar(); cargarContenido();
  });
}

/** Subida por partes (protocolo tus) directo del navegador a Cloudflare Stream; reintenta cada parte si falla la red. */
async function subirAStream(archivo, nombre, alAvanzar) {
  const { url, uid } = await api("/api/admin/stream/subir", { metodo: "POST", datos: { nombre: nombre || archivo.name, tamano: archivo.size } });
  const PARTE = 50 * 1024 * 1024; // múltiplo de 256 KiB, como pide Stream
  let offset = 0;
  while (offset < archivo.size) {
    const trozo = archivo.slice(offset, offset + PARTE);
    let ok = false;
    for (let intento = 0; intento < 4 && !ok; intento++) {
      try {
        const res = await fetch(url, {
          method: "PATCH",
          headers: { "Tus-Resumable": "1.0.0", "Upload-Offset": String(offset), "Content-Type": "application/offset+octet-stream" },
          body: trozo,
        });
        if (res.status === 204 || res.ok) { offset = Number(res.headers.get("Upload-Offset")) || offset + trozo.size; ok = true; }
        else if (res.status === 409) {
          // El servidor tiene otro avance: preguntamos dónde quedó y seguimos desde ahí.
          const h = await fetch(url, { method: "HEAD", headers: { "Tus-Resumable": "1.0.0" } });
          offset = Number(h.headers.get("Upload-Offset")) || offset; ok = true;
        } else throw new Error(`Stream ${res.status}`);
      } catch (e) {
        if (intento === 3) throw new Error("Se cortó la subida. Revisa tu internet y vuelve a intentar.");
        await new Promise((r) => setTimeout(r, 2000 * (intento + 1)));
      }
    }
    alAvanzar(Math.min(100, Math.round((offset / archivo.size) * 100)));
  }
  return uid;
}

const PLANTILLAS = {
  actividad: `# Actividad 1 · Título
Instrucción corta. Puedes usar **negritas**.

## Elige la opción correcta
? She ___ my friend. | are | *is | am

## Completa
_ I [am] from Mexico.`,
  examen: `# Examen · Tema
Contesta todo y califica. Puedes repetirlo; se guardan todas tus calificaciones.

? She ___ my friend. | are | *is | am
_ They [are] at home.`,
  manual: `# Tema · Título
Explicación breve del tema.

! Tip: una nota que se ve en recuadro.

## Vocabulario
= word = palabra

## Ejemplos
- I am a student.`,
};

async function formLeccion(id, moduloId, tipoNuevo = "actividad") {
  const l = id ? await api(`/api/admin/lecciones/${id}`) : { modulo_id: moduloId, texto: PLANTILLAS[tipoNuevo], tipo: tipoNuevo, publicado: 1 };
  const nombre = TIPO[l.tipo]?.[1] || "Actividad";
  const orden = l.orden ?? (modulos.find((m) => String(m.id) === String(moduloId))?.lecciones.filter((x) => x.tipo === l.tipo).length || 0) + 1;
  dlg(id ? `Editar ${nombre.toLowerCase()}` : `Nueva ${nombre.toLowerCase()}`.replace("Nueva examen", "Nuevo examen").replace("Nueva manual", "Nueva parte del manual").replace("nueva examen", "nuevo examen").replace("nueva manual", "nueva parte del manual"), `<form id="f-lec">
    <div class="dos"><div><label>Título</label><input name="titulo" value="${esc(l.titulo || "")}" required placeholder="${l.tipo === "examen" ? "Examen" : l.tipo === "manual" ? "Manual" : "Actividad 1"}"></div>
      <div class="dos"><div><label>Tema</label><select name="modulo_id">${opcionesModulo(l.modulo_id)}</select></div>
        <div><label>Tipo</label><select name="tipo">${Object.entries(TIPO).map(([k, [, t]]) => `<option value="${k}" ${k === l.tipo ? "selected" : ""}>${t}</option>`).join("")}</select></div></div></div>
    <div class="editor" style="margin-top:14px">
      <div><label>Contenido</label><textarea name="texto" id="texto">${esc(l.texto)}</textarea>
        <div class="chuleta"><b>Cómo se escribe:</b> <code># Título</code> <code>## Subtítulo</code> <code>! nota</code> <code>- lista</code> <code>= word = palabra</code>
        <code>? Pregunta | opción | *correcta</code> <code>_ I [am] here.</code> (completar; varias válidas: <code>[is|'s]</code>) <code>> Pregunta abierta</code></div></div>
      <div><label>Así lo ve el alumno</label><div class="previa"><div class="hoja" id="previa"></div></div></div>
    </div>
    <div class="dos"><div><label>Orden</label><input name="orden" type="number" value="${orden}"></div><div><label class="check"><input type="checkbox" name="publicado" ${l.publicado === 0 ? "" : "checked"}> Publicada</label></div></div>
    <div class="fila-btns"><button class="btn btn-rojo btn-chico">Guardar</button>
      ${id ? `<button type="button" class="btn btn-claro btn-chico" id="ver-resp">Ver respuestas de alumnos</button><button type="button" class="btn btn-claro btn-chico" id="borrar">Borrar</button>` : ""}</div>
  </form>`, true);
  const previa = () => { $("#previa").innerHTML = pintarHoja($("#f-lec [name=titulo]").value || "Sin título", sinRespuestas(parsear($("#texto").value))); };
  $("#texto").addEventListener("input", previa); $("#f-lec [name=titulo]").addEventListener("input", previa); previa();
  $("#f-lec").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    try { await api(id ? `/api/admin/lecciones/${id}` : "/api/admin/lecciones", { metodo: id ? "PUT" : "POST", datos: { ...Object.fromEntries(f), publicado: f.get("publicado") === "on" } }); cerrar(); aviso("Guardado ✓"); cargarContenido(); }
    catch (err) { aviso(err.message); }
  });
  $("#borrar")?.addEventListener("click", async () => {
    if (!confirm("¿Borrar esto y los intentos de los alumnos?")) return;
    await api(`/api/admin/lecciones/${id}`, { metodo: "DELETE" }); cerrar(); cargarContenido();
  });
  $("#ver-resp")?.addEventListener("click", () => respuestas(id));
}

async function respuestas(id) {
  const r = await api(`/api/admin/lecciones/${id}/respuestas`);
  const abiertas = r.bloques.filter((b) => b.t === "abierta");
  dlg(`Respuestas · ${r.leccion.titulo}`, r.respuestas.length ? r.respuestas.map((x) => `
    <div class="tarjeta" style="margin-bottom:12px;box-shadow:none">
      <div class="nom"><b>${esc(x.nombre)}</b> <span class="ayuda">${x.total ? `${x.aciertos}/${x.total} correctas` : ""} · ${fechaCorta(x.actualizado)}</span></div>
      ${abiertas.map((b) => `<p class="ayuda" style="margin:10px 0 2px">${esc(b.q)}</p><p>${esc(x.datos[b.id] || "—")}</p>`).join("")}
    </div>`).join("") : `<div class="vacio">Nadie ha contestado esta lección todavía.</div>`, true);
}

document.addEventListener("click", (e) => {
  let el;
  if ((el = e.target.closest("[data-mod]"))) formModulo(modulos.find((m) => String(m.id) === el.dataset.mod));
  else if ((el = e.target.closest("[data-nuevo-video]"))) formVideo({ modulo_id: el.dataset.nuevoVideo });
  else if ((el = e.target.closest("[data-nueva-leccion]"))) formLeccion(null, el.dataset.nuevaLeccion, el.dataset.tipo);
  else if ((el = e.target.closest("[data-video]"))) formVideo(modulos.flatMap((m) => m.videos).find((v) => String(v.id) === el.dataset.video));
  else if ((el = e.target.closest("[data-leccion]"))) formLeccion(el.dataset.leccion);
});
$("#nuevo-modulo").addEventListener("click", () => formModulo());

// ---------- Minijuegos (30 dic 2026) ----------
let mensajeJuegosGratis = "";
function formJuego(j = {}) {
  dlg(j.id ? "Editar juego" : "Agregar juego", `<form id="f-juego">
    <label>Título</label><input name="titulo" value="${esc(j.titulo || "")}" required placeholder="Atrapa a los desobedientes">
    <label>${j.id ? "Reemplazar archivo (opcional)" : "Archivo del juego (.html)"}</label>
    <input type="file" name="archivo" accept=".html,.htm,text/html" ${j.id ? "" : "required"}>
    <p class="ayuda">Un solo archivo .html, máximo 5 MB. ${j.id ? "Si lo reemplazas, los alumnos conservan sus estrellas y su récord." : ""}</p>
    <div class="dos"><div><label>Tema</label><select name="modulo_id">${opcionesModulo(j.modulo_id)}</select></div><div><label>Orden</label><input name="orden" type="number" value="${j.orden ?? 1}"></div></div>
    <label class="check"><input type="checkbox" name="publicado" ${j.publicado ? "checked" : ""}> Publicado (los alumnos lo ven en Actividades)</label>
    <label class="check"><input type="checkbox" name="gratis" ${j.gratis ? "checked" : ""}> 🎁 Gratis para todos: sale en <b>teacherdiego.com/juegos</b> y cualquiera lo juega sin cuenta (al terminar se le invita al examen de ubicación)</label>
    <div id="jg-msj" style="${j.gratis ? "" : "display:none"}"><label>Mensaje arriba de la página de juegos gratis (opcional, es el mismo para todos)</label><input name="mensaje_gratis" maxlength="160" value="${esc(mensajeJuegosGratis)}" placeholder="🎂 Regalo de cumpleaños: juega gratis y aprende inglés"></div>
    <label class="check"><input type="checkbox" name="en_retos" ${j.en_retos !== 0 ? "checked" : ""}> Se puede jugar en retos (cuando un alumno reta a un amigo, el amigo lo juega gratis y sin cuenta, y al final se le invita al examen de ubicación)</label>
    <p class="ayuda">Tip: súbelo sin publicar, ábrelo con “Probar” y cuando esté bien, márcalo como publicado.</p>
    <div class="fila-btns"><button class="btn btn-rojo btn-chico" id="guardar-juego">Guardar</button>
      ${j.id ? `<a class="btn btn-azul btn-chico" href="/clases#/juego/${j.id}" target="_blank" rel="noopener">Probar</a><button type="button" class="btn btn-claro btn-chico" id="borrar-juego">Borrar</button>` : ""}</div></form>`);
  $("#f-juego").querySelector("[name=gratis]").addEventListener("change", (e) => { $("#jg-msj").style.display = e.target.checked ? "" : "none"; });
  $("#f-juego").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const archivo = f.get("archivo");
    if (archivo && archivo.size > 5e6) return aviso("El juego pesa demasiado (máx. 5 MB).", 5000);
    if (!f.get("publicado")) f.set("publicado", "0");
    if (!f.get("en_retos")) f.set("en_retos", "0");
    if (!f.get("gratis")) { f.set("gratis", "0"); f.delete("mensaje_gratis"); }
    else mensajeJuegosGratis = String(f.get("mensaje_gratis") || "");
    const btn = $("#guardar-juego");
    btn.disabled = true; btn.textContent = archivo && archivo.size ? "Subiendo…" : "Guardando…";
    try {
      const res = await fetch(j.id ? `/api/admin/juegos/${j.id}` : "/api/admin/juegos", { method: "POST", body: f, credentials: "same-origin" });
      const r = await res.json().catch(() => ({}));
      if (!res.ok || !r.ok) throw new Error(r.error || "No se pudo guardar.");
      cerrar(); aviso(j.id ? "Juego guardado ✓" : "Juego subido ✓ Pruébalo antes de publicarlo."); cargarContenido();
    } catch (err) { aviso(err.message, 6000); } finally { btn.disabled = false; btn.textContent = "Guardar"; }
  });
  $("#borrar-juego")?.addEventListener("click", async () => {
    if (!confirm("¿Borrar este juego? También se borran los resultados de los alumnos.")) return;
    await api(`/api/admin/juegos/${j.id}`, { metodo: "DELETE" }); cerrar(); aviso("Juego borrado"); cargarContenido();
  });
}
document.addEventListener("click", (e) => {
  let el;
  if ((el = e.target.closest("[data-nuevo-juego]"))) formJuego({ modulo_id: Number(el.dataset.nuevoJuego) });
  else if ((el = e.target.closest("[data-juego]"))) formJuego(modulos.flatMap((m) => m.juegos || []).find((j) => String(j.id) === el.dataset.juego));
});

// Material descargable por tema (31 dic 2026, Diego): PDF (lista de verbos, hojas para imprimir), imágenes, Word, Excel, PowerPoint o MP3.
function formMaterial(x = {}) {
  dlg(x.id ? "Editar material" : "Agregar material para descargar", `<form id="f-mat">
    <p class="ayuda">Los alumnos lo ven en el tema, en <b>Clase</b> y en <b>Actividades</b>, y lo pueden abrir, descargar e imprimir.</p>
    <label>${x.id ? "Reemplazar archivo (opcional)" : "Archivo"}</label>
    <input type="file" name="archivo" accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.mp3" ${x.id ? "" : "required"}>
    <p class="ayuda">PDF, imagen, Word, Excel, PowerPoint o MP3 · máximo 15 MB.</p>
    <label>Nombre que ven los alumnos</label><input name="titulo" value="${esc(x.titulo || "")}" placeholder="Si lo dejas vacío, se usa el nombre del archivo">
    <div class="dos"><div><label>Tema</label><select name="modulo_id">${opcionesModulo(x.modulo_id)}</select></div><div><label>Orden</label><input name="orden" type="number" value="${x.orden ?? 1}"></div></div>
    <label class="check"><input type="checkbox" name="publicado" ${x.id && !x.publicado ? "" : "checked"}> Publicado</label>
    <div class="fila-btns"><button class="btn btn-rojo btn-chico" id="guardar-mat">Guardar</button>
      ${x.id ? `<a class="btn btn-azul btn-chico" href="/material/${x.id}" target="_blank" rel="noopener">Ver</a><button type="button" class="btn btn-claro btn-chico" id="borrar-mat">Borrar</button>` : ""}</div></form>`);
  $("#f-mat").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const archivo = f.get("archivo");
    if (archivo && archivo.size > 15e6) return aviso("El archivo pesa demasiado (máx. 15 MB).", 5000);
    if (!f.get("publicado")) f.set("publicado", "0");
    const btn = $("#guardar-mat");
    btn.disabled = true; btn.textContent = archivo && archivo.size ? "Subiendo…" : "Guardando…";
    try {
      const res = await fetch(x.id ? `/api/admin/materiales/${x.id}` : "/api/admin/materiales", { method: "POST", body: f, credentials: "same-origin" });
      const r = await res.json().catch(() => ({}));
      if (!res.ok || !r.ok) throw new Error(r.error || "No se pudo guardar.");
      cerrar(); aviso(x.id ? "Material guardado ✓" : "Material subido ✓"); cargarContenido();
    } catch (err) { aviso(err.message, 6000); } finally { btn.disabled = false; btn.textContent = "Guardar"; }
  });
  $("#borrar-mat")?.addEventListener("click", async () => {
    if (!confirm("¿Borrar este material?")) return;
    await api(`/api/admin/materiales/${x.id}`, { metodo: "DELETE" }); cerrar(); aviso("Material borrado"); cargarContenido();
  });
}
document.addEventListener("click", (e) => {
  let el;
  if ((el = e.target.closest("[data-nuevo-material]"))) formMaterial({ modulo_id: Number(el.dataset.nuevoMaterial) });
  else if ((el = e.target.closest("[data-material]"))) formMaterial(modulos.flatMap((m) => m.materiales || []).find((x) => String(x.id) === el.dataset.material));
});

// ---------- Asesorías ----------
async function cargarAsesorias() {
  cargarGrabacionesAdmin();
  const r = await api("/api/admin/asesorias");
  $("#asesorias").innerHTML = r.asesorias.map((a) => `
    <section class="mod-admin">
      <header><div><h3>${NOMBRE[a.nivel]}</h3><div class="ayuda">Próxima: ${fechaCorta(a.proxima)} · ${a.alumnos.length} alumno(s) con asesorías vigentes</div></div></header>
      <form data-asesoria="${a.nivel}" style="padding:4px 18px 16px">
        <div class="dos"><div><label>Día</label><select name="dia">${DIAS.slice(1).map((d, i) => `<option value="${i + 1}" ${a.dia === i + 1 ? "selected" : ""}>${d}</option>`).join("")}</select></div>
          <div class="dos"><div><label>De</label><input type="time" name="hora_ini" value="${a.hora_ini}"></div><div><label>A</label><input type="time" name="hora_fin" value="${a.hora_fin}"></div></div></div>
        <label>Liga de Zoom o Meet (la misma cada semana)</label><input name="liga" value="${esc(a.liga || "")}" placeholder="https://zoom.us/j/…">
        <label>Nota para los alumnos (opcional)</label><input name="nota" value="${esc(a.nota || "")}" placeholder="Ej. Esta semana: repaso del tema 3">
        <div class="fila-btns"><button class="btn btn-rojo btn-chico">Guardar</button></div>
      </form>
      ${a.alumnos.length ? `<div class="lista" style="border-radius:0;border-width:1px 0 0">${a.alumnos.map((x) => `<div class="fila" style="cursor:default"><div><div class="nom">${esc(x.nombre)}</div><div class="sub">${esc(x.correo)} · hasta ${fechaCorta(x.asesorias_hasta)}</div></div><div></div><div>${x.whatsapp ? `<a class="btn btn-wa btn-chico" target="_blank" rel="noopener" href="${wa(x.whatsapp)}">WhatsApp</a>` : ""}</div></div>`).join("")}</div>` : ""}
    </section>`).join("");
}
document.addEventListener("submit", async (e) => {
  const f = e.target.closest("[data-asesoria]");
  if (!f) return;
  e.preventDefault();
  try { await api(`/api/admin/asesorias/${f.dataset.asesoria}`, { metodo: "PUT", datos: Object.fromEntries(new FormData(f)) }); aviso("Asesoría guardada ✓"); cargarAsesorias(); }
  catch (err) { aviso(err.message); }
});

// ---------- Prospectos (examen de ubicación) ----------
const NIVEL_UB = { basico: "→ Básico", basico_intermedio: "→ Básico-Intermedio", intermedio: "→ Intermedio" };
const NIVEL_UB_CSV = { basico: "Básico", basico_intermedio: "Básico y luego Intermedio", intermedio: "Intermedio" };
let prospectos = [];
let precios = {};
let plantillas = plantillasDe(null);
// De dónde llegó (utm_source o la página anterior): "tiktok", "instagram.com"…
const origenCorto = (o) => { try { return new URL(o).hostname.replace(/^www\./, ""); } catch { return o; } };

// ---------- Mensajes de WhatsApp para prospectos (12 dic 2026: Diego los edita) ----------
function llenarSeguimiento() {
  const f = $("#seg-form");
  if (!f || f.dataset.lleno) return pintarVistas();
  for (const k of ["bajo", "medio", "alto", "corte1", "corte2"]) f.elements[k].value = plantillas[k];
  f.dataset.lleno = "1";
  pintarVistas();
}
function leerSeguimiento() {
  const f = $("#seg-form");
  return { bajo: f.elements.bajo.value, medio: f.elements.medio.value, alto: f.elements.alto.value, corte1: Number(f.elements.corte1.value), corte2: Number(f.elements.corte2.value) };
}
function pintarVistas() {
  const f = $("#seg-form");
  if (!f) return;
  const v = leerSeguimiento();
  const p = plantillasDe(v);
  $("[data-hasta='1']").textContent = (v.corte1 || p.corte1) - 1;
  $("[data-hasta='2']").textContent = (v.corte2 || p.corte2) - 1;
  const ej = { bajo: Math.max(0, p.corte1 - 15), medio: Math.round((p.corte1 + p.corte2) / 2), alto: Math.min(100, p.corte2 + 8) };
  for (const k of ["bajo", "medio", "alto"])
    $(`[data-vista='${k}']`).textContent = `Así se ve (ejemplo con ${ej[k]}%): ${mensajeSeguimiento({ nombre: "Ana López", pct: ej[k], precios, plantillas: { ...v, [k]: v[k] || " " } })}`;
}
document.addEventListener("input", (e) => { if (e.target.closest("#seg-form")) pintarVistas(); });
document.addEventListener("submit", async (e) => {
  if (e.target.id !== "seg-form") return;
  e.preventDefault();
  try { plantillas = plantillasDe((await api("/api/admin/seguimiento", { metodo: "PUT", datos: leerSeguimiento() })).plantillas); aviso("Mensajes guardados ✓"); cargarProspectos(); }
  catch (err) { aviso(err.message); }
});
document.addEventListener("click", async (e) => {
  if (e.target.id !== "seg-restaurar") return;
  if (!confirmarSuave()) return;
  try {
    plantillas = plantillasDe((await api("/api/admin/seguimiento", { metodo: "PUT", datos: { restaurar: true } })).plantillas);
    delete $("#seg-form").dataset.lleno; llenarSeguimiento(); aviso("Listo: volvieron los mensajes originales"); cargarProspectos();
  } catch (err) { aviso(err.message); }
});
// Sin ventanas emergentes del navegador: el botón pide un segundo toque para confirmar.
function confirmarSuave() {
  const b = $("#seg-restaurar");
  if (b.dataset.seguro) { delete b.dataset.seguro; b.textContent = "Regresar a los originales"; return true; }
  b.dataset.seguro = "1"; b.textContent = "¿Seguro? Toca otra vez";
  setTimeout(() => { delete b.dataset.seguro; b.textContent = "Regresar a los originales"; }, 4000);
  return false;
}
let registrados = [], pFiltro = "todos";
async function cargarProspectos() {
  const [r, pub, seg] = await Promise.all([api("/api/admin/prospectos"), api("/api/publico").catch(() => ({})), api("/api/admin/seguimiento").catch(() => ({}))]);
  prospectos = r.prospectos;
  registrados = r.registrados || [];
  precios = pub.precios || {};
  plantillas = plantillasDe(seg.plantillas);
  llenarSeguimiento();
  pintarProspectos();
}

// Seguimiento de prospectos (14 dic 2026, Diego): palomita de resultados, estado (amarillo en proceso / rojo cerrado / verde ya es alumno) y notas.
const ESTADO_P = { "": ["Sin estado", "gris"], proceso: ["En proceso", "amarillo"], cerrado: ["Cerrado", "rojo"] };
const estadoDe = (p) => (p.compras ? "alumno" : p.seg_estado || "");
const segProspecto = (p) => `<div class="segs">
    ${p.aciertos == null ? "" : `<button type="button" class="seg${p.seg_resultados ? " hecho" : ""}" data-seg-res="${esc(p.correo)}">${p.seg_resultados ? "✓" : "○"} Ya le mandé sus resultados</button>`}
    ${p.compras ? `<span class="seg estado verde">● Ya es alumno</span>` : `<button type="button" class="seg estado ${ESTADO_P[p.seg_estado || ""][1]}" data-seg-estado="${esc(p.correo)}" title="Toca para cambiar: en proceso → cerrado → sin estado">● ${ESTADO_P[p.seg_estado || ""][0]}</button>`}
    <button type="button" class="seg" data-seg-nota="${esc(p.correo)}">📝 ${p.seg_notas ? "Editar nota" : "Nota"}</button>
  </div>`;
function pasaFiltroP(p) {
  const e = estadoDe(p);
  if (pFiltro === "pendientes") return e === "" && !p.seg_resultados;
  if (pFiltro === "proceso") return e === "proceso";
  if (pFiltro === "cerrado") return e === "cerrado";
  if (pFiltro === "alumno") return e === "alumno";
  return true;
}
function pintarProspectos() {
  const todos = [...prospectos, ...registrados];
  const cuenta = (f) => { const ant = pFiltro; pFiltro = f; const n = new Set(todos.filter(pasaFiltroP).map((p) => String(p.correo).toLowerCase())).size; pFiltro = ant; return n; };
  const filtros = [["todos", "Todos"], ["pendientes", "Por contactar"], ["proceso", "En proceso"], ["cerrado", "Cerrados"], ["alumno", "Ya son alumnos"]];
  const barra = `<div class="filtros-p">${filtros.map(([k, t]) => `<button type="button" class="cifra chica" data-pfiltro="${k}" aria-pressed="${pFiltro === k}"><b>${cuenta(k)}</b><span>${t}</span></button>`).join("")}</div>`;
  const lista = prospectos.filter(pasaFiltroP);
  const filas = lista.length ? lista.map((p) => {
    const pct = Math.round((100 * p.aciertos) / p.total);
    // 12 dic 2026 (Diego): mensaje ya escrito según su resultado (0–39 Básico · 40–79 Básico + Intermedio · 80–100 Intermedio).
    const texto = mensajeSeguimiento({ nombre: p.nombre, pct, precios, plantillas });
    const msg = encodeURIComponent(texto);
    return `<div class="fila" data-examen="${p.id}" title="Ver sus respuestas">
      <div><div class="nom">${esc(p.nombre)}</div><div class="sub">${esc(p.correo)}${p.whatsapp ? ` · ${esc(p.whatsapp)}` : ""} · ${fechaCorta(p.fecha)}${p.origen ? ` · vino de ${esc(origenCorto(p.origen))}` : ""}</div>
        ${p.seg_notas ? `<div class="nota-lista">📝 ${esc(p.seg_notas)}</div>` : ""}${segProspecto(p)}</div>
      <div><b>${pct}%</b> <span class="sub">${NIVEL_UB[p.nivel] || "→ Básico"}</span> <span class="sub" style="text-decoration:underline">ver respuestas</span></div>
      <div>${p.compras ? "" : p.alumno_id ? `<span class="pill gracia">Registrado</span>` : ""}
        ${p.alumno_id ? `<button type="button" class="btn btn-claro btn-chico" data-ver-alumno="${p.alumno_id}">Ver alumno</button>` : `<button type="button" class="btn btn-azul btn-chico" data-hacer-alumno="${p.id}">➕ Hacer alumno</button>`}
        ${p.whatsapp ? `<a class="btn btn-wa btn-chico" target="_blank" rel="noopener" href="https://wa.me/52${p.whatsapp}?text=${msg}">WhatsApp</a>` : `<a class="btn btn-claro btn-chico" href="mailto:${esc(p.correo)}?subject=${encodeURIComponent("Tu examen de ubicación · Teacher Diego")}&body=${msg}">Correo</a>`}</div>
    </div>`;
  }).join("") : `<div class="vacio">${prospectos.length ? "Nadie en esta vista." : "Todavía nadie hace el examen. Comparte teacherdiego.com/ubicacion en tus redes."}</div>`;
  // 14 dic 2026 (Diego): se registraron entrando con su correo, sin examen y sin comprar.
  const regs = registrados.filter(pasaFiltroP);
  const filasReg = regs.length ? `<h3 style="margin:22px 0 4px">Se registraron sin hacer el examen (${regs.length})</h3>
    <p class="ayuda" style="margin:0 0 8px">Entraron con su correo pero no han comprado. Abre su ficha para darle su nivel (Registrar pago o Dar de cortesía).</p>
    ${regs.map((a) => {
      const msg = encodeURIComponent(`¡Hola ${String(a.nombre || "").split(" ")[0]}! Soy Teacher Diego. Vi que te registraste en la plataforma 🙌 ¿Ya hiciste tu examen de ubicación? Es gratis y en minutos te dice qué nivel te toca: teacherdiego.com/ubicacion`);
      return `<div class="fila">
        <div><div class="nom">${esc(a.nombre)}</div><div class="sub">${esc(a.correo)}${a.whatsapp ? ` · ${esc(a.whatsapp)}` : ""} · ${fechaCorta(a.fecha)}</div>
          ${a.seg_notas ? `<div class="nota-lista">📝 ${esc(a.seg_notas)}</div>` : ""}${segProspecto(a)}</div>
        <div><span class="pill gracia">Sin examen</span></div>
        <div><button type="button" class="btn btn-claro btn-chico" data-ver-alumno="${a.alumno_id}">Ver alumno</button>
          ${a.whatsapp ? `<a class="btn btn-wa btn-chico" target="_blank" rel="noopener" href="https://wa.me/52${a.whatsapp}?text=${msg}">WhatsApp</a>` : ""}</div>
      </div>`;
    }).join("")}` : "";
  $("#prospectos").innerHTML = barra + filas + filasReg;
}
async function guardarSegP(correo, datos) {
  const r = await api("/api/admin/prospectos/seguimiento", { metodo: "PUT", datos: { correo, ...datos } });
  for (const p of [...prospectos, ...registrados]) {
    if (String(p.correo).toLowerCase() !== String(correo).toLowerCase()) continue;
    p.seg_resultados = r.resultados; p.seg_estado = r.estado; p.seg_notas = r.notas;
  }
  pintarProspectos();
}
$("#prospectos").addEventListener("click", async (ev) => {
  const f = ev.target.closest("[data-pfiltro]"), res = ev.target.closest("[data-seg-res]"), est = ev.target.closest("[data-seg-estado]"), nota = ev.target.closest("[data-seg-nota]");
  if (!f && !res && !est && !nota) return;
  ev.stopImmediatePropagation();
  try {
    if (f) { pFiltro = f.dataset.pfiltro; return pintarProspectos(); }
    const todos = [...prospectos, ...registrados];
    if (res) { const p = todos.find((x) => x.correo === res.dataset.segRes); return guardarSegP(res.dataset.segRes, { resultados: !(p && p.seg_resultados) }); }
    if (est) { const p = todos.find((x) => x.correo === est.dataset.segEstado); const sig = { "": "proceso", proceso: "cerrado", cerrado: "" }[(p && p.seg_estado) || ""]; return guardarSegP(est.dataset.segEstado, { estado: sig }); }
    if (nota) {
      const p = todos.find((x) => x.correo === nota.dataset.segNota);
      dlg(`Nota · ${p ? p.nombre : nota.dataset.segNota}`, `<form id="f-nota-p">
        <p class="ayuda" style="margin-top:0">Lo que le dijiste, si le interesa o no, cuándo volver a escribirle… Así cualquiera que te ayude con el seguimiento ve todo.</p>
        <textarea name="notas" rows="5" maxlength="1000">${esc((p && p.seg_notas) || "")}</textarea>
        <div class="fila-btns"><button class="btn btn-rojo btn-chico">Guardar nota</button></div></form>`);
      $("#f-nota-p").addEventListener("submit", async (e) => {
        e.preventDefault();
        try { await guardarSegP(nota.dataset.segNota, { notas: new FormData(e.target).get("notas") }); cerrar(); aviso("Nota guardada ✓"); } catch (err) { aviso(err.message); }
      });
    }
  } catch (err) { aviso(err.message); }
}, true);
// Detalle del examen: cada pregunta, lo que contestó y la correcta (solo Diego la ve).
$("#prospectos").addEventListener("click", async (ev) => {
  if (ev.target.closest("a")) return;
  const hacer = ev.target.closest("[data-hacer-alumno]"), ver = ev.target.closest("[data-ver-alumno]");
  if (hacer) { const p = prospectos.find((x) => String(x.id) === hacer.dataset.hacerAlumno); return p && formNuevoAlumno(p); }
  if (ver) return fichaAlumno(ver.dataset.verAlumno);
  const f = ev.target.closest("[data-examen]");
  if (!f) return;
  const r = await api(`/api/admin/prospectos/${f.dataset.examen}`);
  const e = r.examen, pct = Math.round((100 * e.aciertos) / e.total);
  const botonTarjeta = `<div class="fila-btns" style="margin:10px 0 4px"><button type="button" class="btn btn-azul btn-chico" id="bajar-tarjeta">🖼 Descargar imagen del resultado</button></div>`;
  const conTarjeta = () => $("#bajar-tarjeta")?.addEventListener("click", async (ev) => {
    const b = ev.currentTarget; b.disabled = true;
    try { await bajarTarjeta(r.tarjeta, e.nombre || "alumno"); } finally { b.disabled = false; }
  });
  if (!r.preguntas) { dlg(`Examen de ${e.nombre}`, `<p><b>${pct}%</b> (${e.aciertos} de ${e.total}). Este examen se hizo antes de que se guardaran las respuestas (10 dic 2026), así que solo está la calificación.</p>${botonTarjeta}`); return conTarjeta(); }
  const mal = r.preguntas.filter((p) => !p.bien);
  dlg(`Examen de ${e.nombre}`, `
    <p><b>${pct}%</b> · ${e.aciertos} de ${e.total} correctas · ${NIVEL_UB_CSV[e.nivel] || "Básico"} · ${fechaCorta(e.fecha)}</p>
    ${botonTarjeta}
    <h3 style="margin:14px 0 6px">En qué falló (${mal.length})</h3>
    ${mal.length ? mal.map((p) => `<div style="border-left:3px solid var(--rojo);padding:6px 0 6px 12px;margin:8px 0">
      <div><b>${esc(p.q)}</b> <span class="sub">· ${esc(p.tema)}</span></div>
      <div style="color:var(--rojo)">✗ Contestó: ${p.tuya === null ? "sin contestar" : p.tuya === -1 ? "Aún no lo sé" : esc(p.ops[p.tuya])}</div>
      <div style="color:var(--verde)">✓ Correcta: ${esc(p.ops[p.ok])}</div></div>`).join("") : "<p>¡Ninguna! Todo bien.</p>"}
    <details style="margin-top:14px"><summary>Ver las ${r.preguntas.length} preguntas</summary>
      ${r.preguntas.map((p, i) => `<div style="padding:4px 0">${i + 1}. ${p.bien ? "✓" : "✗"} ${esc(p.q)} → <b>${p.tuya === null ? "sin contestar" : p.tuya === -1 ? "Aún no lo sé" : esc(p.ops[p.tuya])}</b></div>`).join("")}
    </details>`, true);
  conTarjeta();
});

$("#bajar-csv").addEventListener("click", () => {
  const col = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const filas = [["Fecha", "Nombre", "Correo", "WhatsApp", "Aciertos", "Total", "Porcentaje", "Recomendado", "Registrado", "Compró", "Origen"],
    ...prospectos.map((p) => [p.fecha.slice(0, 10), p.nombre, p.correo, p.whatsapp, p.aciertos, p.total, Math.round((100 * p.aciertos) / p.total),
      NIVEL_UB_CSV[p.nivel] || "Básico", p.alumno_id ? "Sí" : "No", p.compras ? "Sí" : "No", p.origen])];
  const blob = new Blob(["\ufeff" + filas.map((f) => f.map(col).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = `prospectos-teacher-diego-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
});

// ---------- Pagos ----------
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const mesLargo = (k) => { const [a, m] = k.split("-"); return `${MESES[Number(m) - 1] || m} ${a}`; };
let cuenta = null;
document.addEventListener("click", (e) => {
  if (e.target.id !== "bajar-cuenta" || !cuenta) return;
  const filas = [["Fecha", "Alumno", "Concepto", "Medio", "Monto", "Razón de la cortesía"], ...cuenta.movimientos.map((p) => [String(p.fecha).slice(0, 10), p.nombre || "", concepto(p.concepto), p.medio, p.monto, p.nota || ""])];
  const csv = "\ufeff" + filas.map((f) => f.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = `Teacher Diego - estado de cuenta ${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
});
// ---------- Pagos a Asesor Sebas (12 dic 2026): la comisión del 10% y los abonos a la plataforma, con comprobante ----------
// Candado: se registran con comprobante y ya no se pueden quitar desde el panel.
const p0 = (v) => (v ? pesos(v) : "$0");
// ¿A dónde se fue el dinero? (12 dic 2026, Diego): resumen automático, sin capturar gastos.
// De lo que ha entrado: comisión pagada, comisión por pagar, abonos a la plataforma y lo que queda para Diego.
function destinoDinero(c) {
  const a = c.asesor;
  if (!a || !c.total) return "";
  const o = a.otros || {};
  const usado = a.comision.pagado + a.comision.pendiente + (a.plataforma.abonado - a.plataforma.previo) + (o.suscripcion || 0) + (o.pauta || 0) + (o.varios || 0) + (o.personal || 0);
  const partes = [
    ["Uso personal", o.personal || 0, "#6C97E8"],
    ["Servicios de las suscripciones", o.suscripcion || 0, "#0E8C8C"],
    ["Pauta y campañas", o.pauta || 0, "#7A4FC4"],
    ["Gastos varios", o.varios || 0, "#8A8F99"],
    ["Disponible (sin anotar)", Math.max(0, c.total - usado), "#2148A0"],
    ["Comisión Asesor Sebas (pagada)", a.comision.pagado, "#17804A"],
    ["Comisión Asesor Sebas (por pagar)", a.comision.pendiente, "#E8A93A"],
    ["Abonos a la cuenta de Asesor Sebas", a.plataforma.abonado - a.plataforma.previo, "#C8102E"],
  ].filter(([, v]) => v > 0);
  const suma = partes.reduce((t, [, v]) => t + v, 0) || 1;
  return `<h3>¿A dónde se fue el dinero?</h3>
    <p class="ayuda">De los ${p0(c.total)} que han entrado por la plataforma. Se arma solo con lo que anotas abajo en "Salidas de dinero".</p>
    <div class="destino-barra">${partes.map(([t, v, col]) => `<span style="flex:${v};background:${col}" title="${t}: ${p0(v)}"></span>`).join("")}</div>
    <div class="destino-lista">${partes.map(([t, v, col]) => `<div><i style="background:${col}"></i>${t}<b>${p0(v)}</b><small>${Math.round((100 * v) / suma)}%</small></div>`).join("")}</div>`;
}

const SALIDA = { comision: "Asesor Sebas · comisión", plataforma: "Asesor Sebas · abono a la cuenta", suscripcion: "Servicios de las suscripciones (p. ej. la IA)", pauta: "Pauta y campañas", varios: "Gastos varios", personal: "Uso personal" };
const CANDADO = { comision: true, plataforma: true, suscripcion: true };
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-borrar-salida]");
  if (!b || !confirm("¿Borrar esta salida?")) return;
  try { await api(`/api/admin/pagos-asesor/${b.dataset.borrarSalida}`, { metodo: "DELETE" }); aviso("Borrada"); cargarPagos(); } catch (err) { aviso(err.message); }
});

// Abonos a la plataforma (23 dic 2026, Diego): bloque propio arriba en Pagos para subir el comprobante de cada abono
// a los $5,000 y ver cuánto falta. No tiene que ver con los alumnos: abona lo que quiera, cuando quiera.
function miPlataforma(a) {
  if (!a) return "";
  const p = a.plataforma, pct = Math.min(100, Math.round((100 * p.abonado) / (p.total || 1)));
  const abonos = a.pagos.filter((x) => x.concepto === "plataforma");
  return `<div class="tarjeta mi-plataforma">
    <h3 style="margin-top:0">💳 Tu cuenta con Asesor Sebas · ${p0(p.total)}</h3>
    ${p.desglose ? `<p class="ayuda" style="margin:-4px 0 8px">${esc(p.desglose)}</p>` : ""}
    ${p.restante ? `<p class="mp-cifras"><span>Llevas <b>${p0(p.abonado)}</b></span><span>Te faltan <b>${p0(p.restante)}</b></span></p>` : `<p class="mp-cifras"><b>🎉 ¡Cuenta liquidada!</b></p>`}
    <div class="mp-barra"><span style="width:${pct}%"></span></div>
    <p class="ayuda" style="margin:6px 0 12px">Abona lo que quieras, cuando quieras: sube tu comprobante y el total baja solo. Queda con candado 🔒 y Asesor Sebas lo ve al momento.</p>
    ${p.restante ? `<button class="btn btn-rojo btn-chico" id="abono-plat" data-plat="${p.restante}">+ Subir abono con comprobante</button>` : ""}
    <div class="lista" style="margin-top:12px">
      ${p.previo ? `<div class="fila" style="cursor:default"><div><div class="nom">🔒 Abonos anteriores · ${p0(p.previo)}</div><div class="sub">Los que hiciste antes de que existiera esta sección</div></div><div></div><div></div></div>` : ""}
      ${abonos.map((x) => `<div class="fila" style="cursor:default"><div><div class="nom">🔒 Abono · ${p0(x.monto)}</div><div class="sub">${fechaCorta(x.fecha)}${x.referencia ? ` · ${esc(x.referencia)}` : ""}</div></div>
        <div>${x.archivo_tipo ? `<a class="btn btn-claro btn-chico" href="/api/admin/pagos-asesor/${x.id}/comprobante" target="_blank" rel="noopener">Ver comprobante</a>` : ""}</div><div></div></div>`).join("")}
    </div>
  </div>`;
}

// Descargar en .zip los comprobantes de pagos a Asesor Sebas de un mes (23 dic 2026, para Claridad/Brigthon).
function zipComprobantes(a) {
  const meses = [...new Set(a.pagos.filter((p) => CANDADO[p.concepto] && p.archivo_tipo).map((p) => String(p.fecha).slice(0, 7)))].sort().reverse();
  if (!meses.length) return "";
  return `<div class="fila-btns zip-comp"><select id="zip-mes">${meses.map((m) => `<option value="${m}">${mesLargo(m)}</option>`).join("")}<option value="">Todos los meses</option></select>
    <a class="btn btn-azul btn-chico" id="zip-bajar" href="/api/admin/pagos-asesor/zip?mes=${meses[0]}">⬇ Descargar comprobantes (.zip)</a></div>`;
}
document.addEventListener("change", (e) => { if (e.target.id === "zip-mes") $("#zip-bajar").href = `/api/admin/pagos-asesor/zip${e.target.value ? `?mes=${e.target.value}` : ""}`; });

function seccionAsesor(a) {
  if (!a) return "";
  return `<h3>Salidas de dinero</h3>
    <p class="ayuda">Anota a dónde se va el dinero: pagos a Asesor Sebas (10% o abono a la plataforma), pauta, gastos varios o uso personal. Los pagos a Asesor Sebas llevan comprobante obligatorio, ponen la palomita ✓ del mes y tienen candado 🔒 (no se quitan). Lo demás lo puedes borrar si te equivocas.</p>
    <div class="cifras">
      <div class="cifra"><b>${p0(a.comision.pendiente)}</b><span>Comisión pendiente${a.comision.adelantado ? ` · ${p0(a.comision.adelantado)} pagado por adelantado` : ""}</span></div>
      <div class="cifra"><b>${p0(a.comision.pagado)}</b><span>Comisión pagada</span></div>
      <div class="cifra"><b>${p0(a.plataforma.restante)}</b><span>Falta de la plataforma (llevas ${p0(a.plataforma.abonado)} de ${p0(a.plataforma.total)})</span></div>
    </div>
    ${zipComprobantes(a)}
    <div class="fila-btns" style="margin:10px 0 12px"><button class="btn btn-rojo btn-chico" id="pago-asesor" data-com="${a.comision.pendiente}" data-plat="${a.plataforma.restante}">+ Anotar salida de dinero</button></div>
    <div class="lista" style="margin-bottom:22px">${a.pagos.length ? a.pagos.map((p) => `<div class="fila" style="cursor:default">
      <div><div class="nom">${CANDADO[p.concepto] ? "🔒 " : ""}${SALIDA[p.concepto] || p.concepto} · ${p0(p.monto)}</div><div class="sub">${fechaCorta(p.fecha)}${p.referencia ? ` · ${esc(p.referencia)}` : ""}</div></div>
      <div>${p.archivo_tipo ? `<a class="btn btn-claro btn-chico" href="/api/admin/pagos-asesor/${p.id}/comprobante" target="_blank" rel="noopener">Ver comprobante</a>` : ""}</div>
      <div>${CANDADO[p.concepto] ? "" : `<button class="btn btn-claro btn-chico" data-borrar-salida="${p.id}">Borrar</button>`}</div></div>`).join("") : `<div class="vacio">Todavía no hay salidas anotadas.</div>`}</div>`;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("#pago-asesor, #abono-plat");
  if (!b) return;
  const soloAbono = b.id === "abono-plat";
  const hoyMx = new Date(Date.now() - 6 * 36e5).toISOString().slice(0, 10);
  dlg("Salida de dinero", `<form id="f-asesor">
    <div class="dos"><div><label>¿A dónde se fue?</label><select name="concepto">${Object.entries(SALIDA).map(([k, t]) => `<option value="${k}">${t}</option>`).join("")}</select></div>
      <div><label>Monto</label><input name="monto" type="number" inputmode="numeric" min="1" required value="${Number(b.dataset.com) || ""}"></div></div>
    <div class="dos"><div><label>Fecha del pago</label><input name="fecha" type="date" value="${hoyMx}"></div>
      <div><label>Nota o referencia (opcional)</label><input name="referencia" maxlength="80" placeholder="Folio, anuncio de TikTok, etc."></div></div>
    <label><span id="comp-label">Comprobante (foto o PDF) · obligatorio</span></label><input name="comprobante" type="file" accept="image/*,application/pdf" required>
    <p class="ayuda" id="comp-ayuda">Pagos a Asesor Sebas: sin comprobante no se registran y quedan con candado 🔒.</p>
    <div class="fila-btns"><button class="btn btn-rojo btn-chico">Guardar</button></div></form>`);
  const f = $("#f-asesor");
  if (soloAbono) { $("#dlg-titulo").textContent = "Abono a la plataforma"; f.elements.concepto.value = "plataforma"; f.elements.monto.value = ""; f.elements.monto.placeholder = `Lo que abonaste (faltan ${p0(Number(b.dataset.plat))})`; f.elements.concepto.closest("div").hidden = true; }
  f.elements.concepto.addEventListener("change", () => {
    const c = f.elements.concepto.value, sebas = !!CANDADO[c];
    f.elements.monto.value = c === "comision" ? Number(b.dataset.com) || "" : c === "plataforma" ? Number(b.dataset.plat) || "" : "";
    f.elements.comprobante.required = sebas;
    $("#comp-label").textContent = `Comprobante (foto o PDF) · ${sebas ? "obligatorio" : "opcional"}`;
    $("#comp-ayuda").textContent = c === "suscripcion" ? "Se descuenta de las suscripciones del mes antes de sacar el 20% de Asesor Sebas. Lleva comprobante y queda con candado 🔒." : sebas ? "Pagos a Asesor Sebas: sin comprobante no se registran y quedan con candado 🔒." : "Lo puedes borrar después si te equivocas.";
  });
  f.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const btn = f.querySelector("button"); btn.disabled = true; btn.textContent = "Subiendo…";
    try {
      const datos = new FormData(f);
      const arch = datos.get("comprobante");
      if (arch && !arch.size) datos.delete("comprobante");
      else if (arch && /^image\//.test(arch.type)) datos.set("comprobante", await achicarImagen(arch), "comprobante.jpg");
      const res = await fetch("/api/admin/pagos-asesor", { method: "POST", body: datos, credentials: "same-origin" });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "No se pudo registrar.");
      cerrar(); aviso(soloAbono ? "Abono registrado ✓ Ya bajó tu total" : "Salida anotada ✓"); cargarPagos();
    } catch (err) { aviso(err.message); btn.disabled = false; btn.textContent = "Guardar"; }
  });
});
/** Mensajito con imagen de apoyo opcional (23 dic 2026): con imagen va como multipart, si no como JSON. */
async function mandarMensaje(ruta, datos, imagen) {
  if (!imagen) return api(ruta, { metodo: "POST", datos });
  const fd = new FormData();
  fd.set("texto", datos.texto || ""); fd.set("avisar", datos.avisar ? "1" : "0");
  if (datos.ids) fd.set("ids", JSON.stringify(datos.ids));
  fd.set("imagen", /gif/.test(imagen.type) ? imagen : await achicarImagen(imagen), /gif/.test(imagen.type) ? imagen.name : "imagen.jpg");
  const res = await fetch(ruta, { method: "POST", body: fd, credentials: "same-origin" });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || "No se pudo mandar.");
  return j;
}
/** Fotos del celular: se achican a 1600 px en JPEG para que pesen poco. */
async function achicarImagen(archivo) {
  const img = await createImageBitmap(archivo).catch(() => null);
  if (!img) return archivo;
  const k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return await new Promise((ok) => c.toBlob((b) => ok(b || archivo), "image/jpeg", 0.8));
}

async function cargarPagos() {
  const r = await api("/api/admin/pagos");
  cuenta = r.cuenta;
  $("#pagos").innerHTML = `
    ${!r.mp_listo ? `<div class="banda gracia"><p><b>Mercado Pago aún no está conectado.</b> Falta el Access Token de la cuenta de Diego (Secret <code>MP_ACCESS_TOKEN</code>). Mientras, los alumnos pagan por transferencia (los confirmas aquí abajo) y los pagos en efectivo se registran desde la ficha del alumno.</p></div>` : ""}
    ${r.mp_listo && !r.firma_lista ? `<div class="banda gracia"><p>Falta la clave secreta de webhooks (<code>MP_WEBHOOK_SECRET</code>) para validar los avisos de Mercado Pago.</p></div>` : ""}
    ${r.transferencias.length ? `<h3>Transferencias por confirmar</h3>
    <p class="ayuda">Estos alumnos avisaron que te transfirieron. Revisa en tu app de Nu que te llegó el dinero (concepto TD + su número) y su comprobante en WhatsApp; con <b>Confirmar</b> se abre su acceso al instante.</p>
    <div class="lista" style="margin-bottom:22px">${r.transferencias.map((t) => `<div class="fila transf-pend" style="cursor:default">
      <div><div class="nom">${esc(t.nombre)} · ${pesos(t.monto)}</div><div class="sub">${fechaCorta(t.fecha)} · ${concepto(`${t.concepto}:${t.nivel}`)} · concepto TD${t.alumno_id} · ${esc(t.correo)}</div></div>
      <div class="fila-btns">${t.whatsapp ? `<a class="btn btn-wa btn-chico" href="${wa(t.whatsapp)}?text=${encodeURIComponent(`Hola ${String(t.nombre).split(" ")[0]}, soy Teacher Diego. Vi tu aviso de transferencia por ${pesos(t.monto)}.`)}" target="_blank" rel="noopener">WhatsApp</a>` : ""}
        <button class="btn btn-rojo btn-chico" data-transf="${t.id}" data-acc="confirmar" data-monto="${t.monto}">Confirmar</button>
        <button class="btn btn-claro btn-chico" data-transf="${t.id}" data-acc="descartar">Descartar</button></div>
    </div>`).join("")}</div>` : ""}
    <div class="cifras">
      <div class="cifra"><b>${pesos(r.mes.total)}</b><span>Cobrado este mes</span></div>
      <div class="cifra"><b>${r.mes.cobros}</b><span>Pagos este mes</span></div>
      <div class="cifra"><b>${r.ubicacion.examenes}</b><span>Exámenes de ubicación (30 días)${r.ubicacion.examenes ? ` · promedio ${r.ubicacion.promedio}% · ${r.ubicacion.intermedio} para Intermedio` : ""}</span></div>
    </div>
    ${miPlataforma(r.cuenta.asesor)}
    <h3>Estado de cuenta</h3>
    <p class="ayuda">Todo lo que ha entrado por la plataforma: Mercado Pago, transferencias confirmadas y pagos que registras a mano (efectivo). Las cortesías no suman.</p>
    <div class="cifras">
      <div class="cifra"><b>${pesos(r.cuenta.total)}</b><span>Ha entrado en total</span></div>
      <div class="cifra"><b>${r.cuenta.alumnos}</b><span>Alumnos que han pagado</span></div>
      <div class="cifra"><b>${r.cuenta.cortesias}</b><span>Cortesías dadas</span></div>
    </div>
    ${r.cuenta.meses.length ? `<div class="tabla-cuenta"><table><thead><tr><th>Mes</th><th>Pagos</th><th>Mercado Pago</th><th>Transferencia</th><th>Efectivo</th><th>Total</th><th>Asesor Sebas</th></tr></thead><tbody>
      ${r.cuenta.meses.map((m) => `<tr><td>${mesLargo(m.mes)}</td><td>${m.pagos}</td><td>${m.mercadopago ? pesos(m.mercadopago) : "$0"}</td><td>${m.transferencia ? pesos(m.transferencia) : "$0"}</td><td>${m.efectivo ? pesos(m.efectivo) : "$0"}</td><td><b>${pesos(m.total)}</b></td><td>${m.comision != null ? `${pesos(m.comision)} ${m.comision_estado === "pagado" ? `<span class="pill-ok">✓ pagado</span>` : m.comision_estado === "parcial" ? `<span class="pill-parcial">abonado ${pesos(m.comision_pagada)}</span>` : m.comision ? `<span class="pill-pend">pendiente</span>` : ""}` : `<span class="sub">${m.comision_10 ? pesos(m.comision_10) : "$0"} · aún no aplica</span>`}</td></tr>`).join("")}
    </tbody></table></div>` : ""}
    <p class="ayuda" style="margin-top:6px">Asesor Sebas: ${r.cuenta.comision.porcentaje}% de lo que entra en el mes${r.cuenta.comision.suscripcion_desde ? ` (las suscripciones mensuales, desde ${mesLargo(r.cuenta.comision.suscripcion_desde)}: ${r.cuenta.comision.suscripcion}% de lo que queda después de restar los servicios de las suscripciones)` : ""}${r.cuenta.comision.minimo ? `, mínimo ${pesos(r.cuenta.comision.minimo)}` : ""}, ${r.cuenta.comision.desde ? `desde ${mesLargo(r.cuenta.comision.desde)}` : "en cuanto se liquiden los $5,000 de la plataforma"}. Las cortesías no cuentan.</p>
    ${r.cuenta.lista_cortesias?.length ? `<details class="cortesias-lista"><summary><b>Cortesías y por qué (${r.cuenta.lista_cortesias.length})</b></summary><div class="lista">${r.cuenta.lista_cortesias.map((c) => `<div class="fila" style="cursor:default"><div><div class="nom">${esc(c.nombre || "—")}</div><div class="sub">${fechaCorta(c.fecha)} · ${concepto(c.concepto)}</div></div><div class="sub" style="grid-column:span 2">${c.nota ? `“${esc(c.nota)}”` : "<i>sin razón (anterior al 12 dic)</i>"}</div></div>`).join("")}</div></details>` : ""}
    <div class="fila-btns" style="margin:10px 0 22px"><button class="btn btn-azul btn-chico" id="bajar-cuenta">Descargar estado de cuenta (Excel)</button></div>
    ${destinoDinero(r.cuenta)}
    ${seccionAsesor(r.cuenta.asesor)}
    <h3>Últimos pagos</h3>
    <div class="lista">${r.pagos.length ? r.pagos.map((p) => `<div class="fila" style="cursor:default"><div><div class="nom">${esc(p.nombre || "—")}</div><div class="sub">${fechaCorta(p.fecha)} · ${concepto(p.concepto)} · ${/^(manual|transf):/.test(String(p.mp_id)) ? esc(p.detalle || "manual") : "Mercado Pago"}</div></div><div>${p.monto ? pesos(p.monto) : "$0"}</div><div>${/^(manual|transf):/.test(String(p.mp_id)) ? botonCorregir(p) : ""}</div></div>`).join("") : `<div class="vacio">Aún no hay pagos.</div>`}</div>
    <h3 style="margin-top:26px">Avisos de Mercado Pago</h3>
    <p class="ayuda">Cada vez que alguien paga en Mercado Pago llega un aviso y su nivel se abre solo.</p>
    <div class="lista">${r.avisos.length ? r.avisos.map((a) => `<div class="fila" style="cursor:default"><div><div class="nom">${esc(a.tipo || "—")}</div><div class="sub">${esc(a.recibido.slice(0, 16).replace("T", " "))} UTC</div></div><div class="sub">${esc(a.resultado || "")}</div><div></div></div>`).join("") : `<div class="vacio">Sin avisos todavía.</div>`}</div>`;
}

document.addEventListener("click", async (ev) => {
  const b = ev.target.closest("[data-transf]");
  if (!b) return;
  if (b.dataset.acc === "descartar" && !confirm("¿Descartar este aviso? No se abre ningún acceso.")) return;
  let datos;
  if (b.dataset.acc === "confirmar") {
    // 12 dic 2026: lo que de verdad llegó (si le hiciste descuento, cámbialo aquí).
    const m = prompt("¿Cuánto te llegó? (si le hiciste descuento, cámbialo)", b.dataset.monto || "");
    if (m === null) return;
    datos = { monto: Number(m) };
  }
  b.disabled = true;
  try {
    await api(`/api/admin/transferencias/${b.dataset.transf}/${b.dataset.acc}`, { metodo: "POST", datos });
    aviso(b.dataset.acc === "confirmar" ? "Pago confirmado: ya tiene su acceso" : "Aviso descartado");
    cargarPagos(); contarTransferencias();
  } catch (e) { aviso(e.message); b.disabled = false; }
});

/** Número de transferencias por confirmar en la pestaña Pagos, para que Diego las vea desde cualquier pestaña. */
async function contarTransferencias() {
  const r = await api("/api/admin/pagos").catch(() => null);
  const tab = $("[data-tab=pagos]");
  if (!r || !tab) return;
  tab.querySelector(".cuenta-tab")?.remove();
  if (r.transferencias.length) tab.insertAdjacentHTML("beforeend", ` <span class="cuenta-tab">${r.transferencias.length}</span>`);
}

$("#salir").addEventListener("click", async () => { await api("/api/salir", { metodo: "POST" }).catch(() => {}); location.href = "/"; });

api("/api/yo").then((yo) => {
  if (!yo.admin) { location.replace("/clases"); return; }
  cargarAlumnos();
  contarTransferencias();
}).catch((e) => { if (e.status === 401) location.replace("/entrar"); else aviso(e.message); });

// ---------- Avisos del inicio del alumno (14 dic 2026, Diego) ----------
const ACCION_AVISO = [["", "Sin botón"], ["recomendar", "Recomendar a un amigo (WhatsApp con su liga)"], ["asesoria", "Entrar a la asesoría"], ["whatsapp", "Escribirte por WhatsApp"], ["examen", "Examen de ubicación"], ["liga", "Otra liga (pégala abajo)"]];
const COLOR_AVISO = [["marino", "Marino"], ["azul", "Azul"], ["rojo", "Rojo"], ["perla", "Blanco"]];
let avisosAdmin = [];
async function cargarAvisosAdmin() {
  avisosAdmin = (await api("/api/admin/avisos")).avisos;
  const hoy = new Date().toISOString().slice(0, 10);
  $("#avisos-admin").innerHTML = avisosAdmin.length ? avisosAdmin.map((a) => {
    const vencido = a.hasta && a.hasta < hoy;
    return `<div class="fila" data-editar-aviso="${a.id}">
      <div><div class="nom">${esc(a.titulo)}</div><div class="sub">${esc(a.texto || "")}${a.boton ? ` · botón "${esc(a.boton)}"` : ""}${a.hasta ? ` · hasta ${fechaCorta(a.hasta + "T12:00:00")}` : ""}</div></div>
      <div>${a.imagen ? `<img src="${esc(a.imagen)}" alt="" style="height:44px;border-radius:8px">` : ""}</div>
      <div>${!a.activo ? `<span class="pill gris">Apagado</span>` : vencido ? `<span class="pill gris">Ya pasó</span>` : `<span class="pill normal">Se ve</span>`}</div>
    </div>`;
  }).join("") : `<div class="vacio">Sin avisos. Toca "+ Aviso" para crear el primero.</div>`;
}
function formAviso(a = {}) {
  const sel = (arr, v, name) => `<select name="${name}">${arr.map(([k, t]) => `<option value="${k}" ${k === (v || "") ? "selected" : ""}>${t}</option>`).join("")}</select>`;
  dlg(a.id ? "Editar aviso" : "Nuevo aviso", `<form id="f-aviso">
    <label>Título (lo más importante, corto)</label><input name="titulo" required maxlength="120" value="${esc(a.titulo || "")}" placeholder="🎄 ¡Feliz Navidad, alumnos!">
    <label>Texto (opcional)</label><textarea name="texto" rows="2" maxlength="400">${esc(a.texto || "")}</textarea>
    <label>Imagen (opcional)</label><input type="file" name="imagen" accept="image/*">
    ${a.imagen ? `<label class="check"><input type="checkbox" name="quitar_imagen" value="1"> Quitar la imagen actual</label>` : ""}
    <label>Botón</label>${sel(ACCION_AVISO, a.accion, "accion")}
    <label>Texto del botón</label><input name="boton" maxlength="40" value="${esc(a.boton || "")}" placeholder="Recomendar">
    <div data-liga ${a.accion === "liga" ? "" : "hidden"}><label>Liga</label><input name="liga" value="${esc(a.liga || "")}" placeholder="https://"></div>
    <label>Color</label>${sel(COLOR_AVISO, a.color, "color")}
    <label>Se quita solo el día (opcional)</label><input type="date" name="hasta" value="${esc(a.hasta || "")}">
    <label>Orden (el 1 sale primero)</label><input type="number" name="orden" value="${a.orden ?? 0}">
    <label class="check"><input type="checkbox" name="activo_chk" ${a.id && !a.activo ? "" : "checked"}> Que se vea</label>
    <div class="fila-btns"><button class="btn btn-rojo btn-chico">Guardar</button>${a.id ? `<button type="button" class="btn btn-claro btn-chico" id="borrar-aviso">Borrar</button>` : ""}</div></form>`);
  const f = $("#f-aviso");
  f.accion.addEventListener("change", () => {
    f.querySelector("[data-liga]").hidden = f.accion.value !== "liga";
    if (!f.boton.value) f.boton.value = { recomendar: "Recomendar", asesoria: "Entrar a la asesoría", whatsapp: "Escríbeme", examen: "Hacer el examen" }[f.accion.value] || "";
  });
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(f);
    fd.set("activo", f.activo_chk.checked ? "1" : "0"); fd.delete("activo_chk");
    const arch = f.imagen.files[0];
    fd.delete("imagen");
    if (arch) fd.set("imagen", await achicarImagen(arch), "aviso.jpg");
    try {
      const res = await fetch(a.id ? `/api/admin/avisos/${a.id}` : "/api/admin/avisos", { method: a.id ? "PUT" : "POST", body: fd, credentials: "same-origin" });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "No se pudo guardar.");
      cerrar(); aviso("Aviso guardado ✓"); cargarAvisosAdmin();
    } catch (err) { aviso(err.message); }
  });
  $("#borrar-aviso")?.addEventListener("click", async (e) => {
    if (e.currentTarget.dataset.seguro !== "1") { e.currentTarget.dataset.seguro = "1"; e.currentTarget.textContent = "Toca otra vez para borrar"; return; }
    await api(`/api/admin/avisos/${a.id}`, { metodo: "DELETE" }); cerrar(); aviso("Aviso borrado"); cargarAvisosAdmin();
  });
}
$("#nuevo-aviso").addEventListener("click", () => formAviso());
$("#avisos-admin").addEventListener("click", (e) => {
  const f = e.target.closest("[data-editar-aviso]");
  if (f) formAviso(avisosAdmin.find((x) => String(x.id) === f.dataset.editarAviso));
});

// ---------- Asesorías grabadas (14 dic 2026, Diego) ----------
const NIVEL_GRAB = [["todos", "Todos los niveles"], ["basico", "Básico"], ["intermedio", "Intermedio"], ["avanzado", "Avanzado"]];
let grabaciones = [], revisandoGrab = null;
async function cargarGrabacionesAdmin() {
  const rg = await api("/api/admin/grabaciones");
  grabaciones = rg.grabaciones; streamActivo = !!rg.stream_listo;
  $("#grabaciones-admin").innerHTML = grabaciones.length ? grabaciones.map((g) => `<div class="fila" data-editar-grab="${g.id}">
      <div><div class="nom">${esc(g.titulo)}</div><div class="sub">${fechaCorta(g.fecha + "T12:00:00")} · ${NIVEL_GRAB.find(([k]) => k === g.nivel)?.[1] || ""}${g.minutos ? ` · ${g.minutos} min` : ""}</div></div>
      <div>${g.stream_uid && !g.stream_listo ? `<span class="pill gracia" data-procesando-grab="${g.id}">Procesando…</span>` : ""}</div>
      <div>${g.publicado ? `<span class="pill normal">Publicada</span>` : `<span class="pill gris">Oculta</span>`}</div>
    </div>`).join("") : `<div class="vacio">Todavía no hay asesorías grabadas. Toca "+ Subir asesoría grabada".</div>`;
  clearTimeout(revisandoGrab);
  const pend = $$("[data-procesando-grab]");
  if (pend.length) revisandoGrab = setTimeout(async () => {
    let cambio = false;
    for (const el of pend) { const e = await api(`/api/admin/grabaciones/${el.dataset.procesandoGrab}/estado`, { metodo: "POST" }).catch(() => null); if (e?.listo) cambio = true; }
    if (cambio) aviso("Asesoría lista para tus alumnos ✓");
    cargarGrabacionesAdmin();
  }, 20000);
}
function formGrabacion(g = {}) {
  const conLiga = !!g.vimeo_id && !g.stream_uid;
  const campoLiga = `<input name="liga" value="${conLiga ? esc(ligaGuardada(g)) : ""}" placeholder="https://youtu.be/…" ${streamActivo ? "" : "required"}>
    <p class="ayuda">En YouTube: súbela como <b>No listado</b>, dale <b>Compartir</b> → <b>Copiar</b> y pega aquí la liga.</p>`;
  const hoy = new Date(Date.now() - 6 * 3600e3).toISOString().slice(0, 10);
  dlg(g.id ? "Editar asesoría grabada" : "Subir asesoría grabada", `<form id="f-grab">
    <label>Título</label><input name="titulo" required maxlength="160" value="${esc(g.titulo || "")}" placeholder="Asesoría · Repaso de presente simple">
    <div class="dos"><div><label>Fecha de la asesoría</label><input type="date" name="fecha" value="${esc(g.fecha || hoy)}"></div>
      <div><label>¿Para quién?</label><select name="nivel">${NIVEL_GRAB.map(([k, t]) => `<option value="${k}" ${k === (g.nivel || "todos") ? "selected" : ""}>${t}</option>`).join("")}</select></div></div>
    ${streamActivo ? `<label>${g.stream_uid ? "Reemplazar archivo (opcional)" : "Archivo del video"}</label>
      <input type="file" name="archivo" accept="video/*">
      <div id="progreso" hidden><div style="height:10px;background:var(--perla2);border-radius:99px;overflow:hidden"><div id="barra" style="height:100%;width:0;background:var(--rojo);transition:width .3s"></div></div><p class="ayuda" id="progreso-txt"></p></div>
      <details ${conLiga ? "open" : ""} style="margin-top:8px"><summary class="ayuda" style="cursor:pointer">O pega una liga de YouTube</summary>${campoLiga}</details>`
      : `<label>Liga del video en YouTube</label>${campoLiga}`}
    <label>Descripción (opcional)</label><textarea name="descripcion" rows="2" maxlength="600">${esc(g.descripcion || "")}</textarea>
    <label>Minutos (opcional${streamActivo ? ", se llena solo" : ""})</label><input type="number" name="minutos" value="${g.minutos ?? ""}">
    <label class="check"><input type="checkbox" name="publicado" ${g.publicado === 0 ? "" : "checked"}> Publicada</label>
    <div class="fila-btns"><button class="btn btn-rojo btn-chico" id="guardar-grab">Guardar</button>${g.id ? `<button type="button" class="btn btn-claro btn-chico" id="borrar-grab">Borrar</button>` : ""}</div></form>`);
  $("#f-grab").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const archivo = f.get("archivo");
    const datos = { ...Object.fromEntries(f), publicado: f.get("publicado") === "on" };
    delete datos.archivo;
    const btn = $("#guardar-grab"); btn.disabled = true;
    try {
      if (archivo && archivo.size) {
        $("#progreso").hidden = false;
        datos.stream_uid = await subirAStream(archivo, f.get("titulo"), (pct) => {
          $("#barra").style.width = `${pct}%`;
          $("#progreso-txt").textContent = `Subiendo… ${pct}% (${(archivo.size / 1024 ** 2).toFixed(0)} MB)`;
        });
      }
      await api(g.id ? `/api/admin/grabaciones/${g.id}` : "/api/admin/grabaciones", { metodo: g.id ? "PUT" : "POST", datos });
      cerrar(); aviso(datos.stream_uid ? "Subida. En unos minutos queda lista." : "Asesoría guardada ✓"); cargarGrabacionesAdmin();
    } catch (err) { aviso(err.message, 6000); } finally { btn.disabled = false; }
  });
  $("#borrar-grab")?.addEventListener("click", async (e) => {
    if (e.currentTarget.dataset.seguro !== "1") { e.currentTarget.dataset.seguro = "1"; e.currentTarget.textContent = "Toca otra vez para borrar"; return; }
    await api(`/api/admin/grabaciones/${g.id}`, { metodo: "DELETE" }); cerrar(); aviso("Asesoría borrada"); cargarGrabacionesAdmin();
  });
}
$("#nueva-grabacion").addEventListener("click", () => formGrabacion());
$("#grabaciones-admin").addEventListener("click", (e) => {
  const f = e.target.closest("[data-editar-grab]");
  if (f) formGrabacion(grabaciones.find((x) => String(x.id) === f.dataset.editarGrab));
});
