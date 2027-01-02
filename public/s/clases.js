// Área del alumno: sus niveles; en cada nivel comprado, sus asesorías en vivo y 3 pestañas (Clase, Actividades, Libro digital).
// Rutas: #/n/<nivel>/<clase|actividades|manual> · #/video/<id> · #/actividad/<id>
import { $, $$, api, esc, aviso, pesos, fechaCorta, ligaWA, marcaDeAgua, LOGO } from "./comun.js";
import { pintarHoja, leerRespuestas, marcar } from "./hoja.js";
import { abrirLibro } from "./libro.js";
import { bajarLogro } from "./tarjeta-logro.js";
import { montarPantallaCompleta } from "./pantalla-juego.js";
import { bajarCertificado } from "./certificado.js";

$("#logo").innerHTML = `${LOGO}<span><b>Teacher Diego</b><small>Inglés fácil y rápido</small></span>`;
let yo = null;
let niveles = [];

export const DIAS = ["", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const DIAS_CORTOS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const PESTANAS = [["clase", "Clase"], ["actividades", "Actividades"], ["manual", "Libro digital"], ["asesorias", "Asesorías"]];
const PARA = {
  basico: "Si empiezas de cero o se te olvidó todo.",
  intermedio: "Si ya te defiendes pero te trabas al hablar.",
  avanzado: "Para pulir tu inglés y comprobarlo.",
  vocabulario: "Las palabras que más vas a usar, en 18 temas.",
};
// "Tema 1 · Colors" → "Colors"; "Examen final" se queda igual.
const nombreTema = (t) => String(t || "").replace(/^\s*★?\s*(tema\s*\d+\s*[·:.\-–]\s*)/i, "").trim() || "mi examen";
const REGALO = "vocabulario"; // 17 dic 2026: de regalo con cualquier nivel, no se vende solo
// 30 dic 2026: las secciones que crea Diego (ej. Patrones) también son de regalo: el catálogo las manda con regalo: true.
const esRegalo = (n) => !!n && (n.nivel === REGALO || n.regalo);

/** "8:00 a 9:00 pm" */
export function horario(ini, fin) {
  const h = (t) => { const [hh, mm] = t.split(":").map(Number); return { t: `${((hh + 11) % 12) + 1}:${String(mm).padStart(2, "0")}`, pm: hh >= 12 }; };
  const a = h(ini), b = h(fin);
  return a.pm === b.pm ? `${a.t} a ${b.t} ${b.pm ? "pm" : "am"}` : `${a.t} ${a.pm ? "pm" : "am"} a ${b.t} ${b.pm ? "pm" : "am"}`;
}
const fechaDia = (f) => { const d = new Date(`${f}T12:00:00Z`); return `${DIAS_CORTOS[d.getUTCDay()]} ${fechaCorta(f)}`; };
const colorNota = (p) => (p == null ? "" : p >= 80 ? "alto" : p >= 60 ? "medio" : "bajo");

async function iniciar() {
  try { yo = await api("/api/yo"); }
  catch (e) { if (e.status === 401) { location.replace("/entrar"); return; } throw e; }
  $("#hola").textContent = `Hi, ${yo.nombre}!`;
  // 14 dic 2026 (Diego): botón verde "Recomendar" hasta arriba (WhatsApp con mensaje y su liga de referido).
  if (yo.ref) { const r = $("#btn-recomendar"); r.href = ligaRecomendar(); r.hidden = false; }

  const q = new URLSearchParams(location.search);
  if (q.get("pago") === "listo") await confirmarPago(q.get("payment_id"));
  if (q.get("pago") === "fallo") { aviso("El pago no se completó. Puedes intentarlo de nuevo.", 6000); history.replaceState(null, "", "/clases"); }

  await cargar();
  $("#cargando").hidden = true;
  pintarEstrellas();
  cargarAvisos();
  revisarMensajes();
  if (location.hash === "#mensajes") abrirMensajes();
  // Viene de la landing con un nivel elegido: lo abrimos directo.
  const quiere = q.get("comprar") || sessionStorage.getItem("td_nivel");
  sessionStorage.removeItem("td_nivel");
  const abrir = quiere === "combo" ? "intermedio" : quiere;
  if (abrir && niveles.some((n) => n.nivel === abrir) && !location.hash) location.hash = `#/n/${abrir}/clase`;
  if (q.has("comprar")) history.replaceState(null, "", `/clases${location.hash}`);
  ruta();
  // Del examen o la portada al pago sin pasos de más (11 dic 2026): si eligió un nivel que no tiene, se abre "¿Cómo quieres pagar?".
  const elegido = niveles.find((n) => n.nivel === abrir);
  if (elegido && (!elegido.comprado || elegido.vencido) && !yo.admin && (elegido.nivel !== "avanzado" || elegido.vencido)) abrirPagar(quiere === "combo" ? "combo" : "nivel", abrir);
}

let juegosGratis = [];
async function cargar() { const c = await api("/api/catalogo"); niveles = c.niveles; juegosGratis = c.juegos_gratis || []; }

/** Juegos gratis (2 ene 2027, Diego): también adentro, para quien entra sin haber comprado. */
function bloqueJuegosGratis() {
  if (!juegosGratis.length) return "";
  return `<div class="tarjeta juegos-gratis-dentro" style="margin-bottom:16px">
    <span class="kicker">🎁 Gratis para ti</span>
    <h2 style="margin:4px 0 6px">🎮 Juegos para practicar</h2>
    <p class="ayuda" style="margin:0 0 8px">Juega gratis y mira cuántos puntos haces.</p>
    <ul class="items">${juegosGratis.map((j) => `<li><a class="item item-juego" href="#/juego/${j.id}">
      <span class="ico juego">🎮</span>
      <span class="titulo">${esc(j.titulo)}<small class="sub" style="display:block">${esc(j.tema || "")}</small></span>
      <span class="meta">${j.veces ? `<span class="estrellas">${"★".repeat(j.estrellas || 0)}<span class="apagada">${"★".repeat(3 - (j.estrellas || 0))}</span></span> · ${j.puntos} pts` : "Jugar →"}</span>
    </a></li>`).join("")}</ul>
  </div>`;
}

/** Al volver de Mercado Pago: preguntamos unas veces hasta que aparezca el pago. */
async function confirmarPago(paymentId) {
  aviso("Estamos confirmando tu pago…", 9000);
  const antes = JSON.stringify(yo.niveles);
  for (let i = 0; i < 5; i++) {
    await api("/api/pago/revisar", { metodo: "POST", datos: { payment_id: paymentId } }).catch(() => {});
    yo = await api("/api/yo");
    if (JSON.stringify(yo.niveles) !== antes) break;
    await new Promise((r) => setTimeout(r, 2500));
  }
  history.replaceState(null, "", "/clases");
  aviso(JSON.stringify(yo.niveles) !== antes ? "¡Listo! Tu nivel ya está abierto. Welcome!" : "Tu pago se está procesando. En unos minutos se abre tu nivel.", 7000);
}

// ---------- Navegación ----------
window.addEventListener("hashchange", ruta);
$("#volver").addEventListener("click", () => { history.length > 1 ? history.back() : (location.hash = ""); });

let moverMarca = null;
let relojLeccion = null;
let ultimoNivel = null;
async function ruta() {
  document.body.classList.remove("en-juego");
  clearInterval(moverMarca); clearInterval(relojLeccion); $("#reloj-ex")?.remove();
  const h = location.hash;
  const v = /^#\/(video|actividad|grabacion|juego)\/(\d+)$/.exec(h);
  $("#inicio").hidden = !!v; $("#vista").hidden = !v;
  window.scrollTo(0, 0);
  if (v) {
    const cont = $("#vista-cont");
    cont.innerHTML = `<p class="ayuda" style="margin-top:16px">Cargando…</p>`;
    try { await (v[1] === "video" ? verVideo(cont, v[2]) : v[1] === "grabacion" ? verGrabacion(cont, v[2]) : v[1] === "juego" ? verJuego(cont, v[2]) : verActividad(cont, v[2])); }
    catch (e) { cont.innerHTML = `<div class="tarjeta" style="margin-top:18px"><p>${esc(e.message)}</p></div>`; }
    return;
  }
  $("#vista-cont").innerHTML = "";
  const n = /^#\/n\/([a-z]+)(?:\/([a-z]+))?$/.exec(h);
  const comprados = niveles.filter((x) => x.comprado);
  const nivel = niveles.find((x) => x.nivel === n?.[1]) || (ultimoNivel && niveles.find((x) => x.nivel === ultimoNivel)) || comprados[0] || null;
  ultimoNivel = nivel?.nivel || null;
  pintarTabs(nivel);
  if (!nivel) return pintarSinNiveles();
  if (!nivel.comprado) return pintarComprar(nivel);
  pintarNivel(nivel, PESTANAS.some(([k]) => k === n?.[2]) ? n[2] : "clase");
}

function pintarTabs(actual) {
  $("#niveles-tabs").innerHTML = niveles.map((n) => `<a href="#/n/${n.nivel}/clase" aria-current="${n === actual}">
    ${esRegalo(n) ? "🎁 " : n.extra && n.acceso === "condicion" ? "⭐ " : ""}${esc(n.nombre)}${n.oculta ? " (oculta)" : ""} ${n.comprado ? "" : `<span class="comprar">${esRegalo(n) ? "Regalo" : n.extra ? "🔒" : n.nivel === "avanzado" && !n.vencido ? "Pronto" : "Comprar"}</span>`}</a>`).join("");
}

// ---------- Sin niveles: elegir el primero ----------
// 23 dic 2026 (Diego, posada): mucha gente entra por "Entrar" en vez del examen. Lo primero que ven es su examen
// de ubicación (botón grande) y, si ya lo hicieron, su resultado con el nivel recomendado; después los paquetes.
const REC = {
  basico: { txt: "Te recomendamos empezar por el <b>Básico</b>.", nivel: "basico" },
  basico_intermedio: { txt: "Te recomendamos el <b>Básico</b> para reforzar y luego el <b>Intermedio</b>.", nivel: "basico" },
  intermedio: { txt: "¡Muy bien! Puedes entrar directo al <b>Intermedio</b>.", nivel: "intermedio" },
};
function bloqueExamen() {
  const ex = yo.examen;
  if (!ex) return `
    <div class="examen-primero">
      <span class="kicker">Paso 1 · Gratis</span>
      <h2>¿Ya hiciste tu examen de ubicación?</h2>
      <p>Antes de elegir, descubre en qué nivel estás. Son 36 preguntas, unos 10 minutos, y te decimos por dónde empezar.</p>
      <a class="btn btn-rojo btn-grande" href="/ubicacion">Hacer mi examen de ubicación</a>
    </div>`;
  const r = REC[ex.nivel] || REC.basico;
  return `
    <div class="examen-primero hecho">
      <span class="kicker">✓ Ya hiciste tu examen</span>
      <h2>Sacaste ${ex.porcentaje}%</h2>
      <p>${r.txt}</p>
      <div class="fila-btns"><a class="btn btn-rojo" href="#/n/${r.nivel}/clase">Ver el ${r.nivel === "intermedio" ? "Intermedio" : "Básico"}</a><a class="btn btn-borde" href="/ubicacion">Repetir mi examen</a></div>
    </div>`;
}

function pintarSinNiveles() {
  $("#niveles-tabs").innerHTML = "";
  const rec = (REC[yo.examen?.nivel] || {}).nivel;
  $("#nivel").innerHTML = `
    ${bloqueExamen()}
    ${bloqueJuegosGratis()}
    <div class="comprar-nivel">
      <span class="kicker">${yo.examen ? "Paso 2" : "Después"} · Empieza en tu nivel</span>
      <h2>${yo.examen ? "Ya sabes tu nivel: compra tu paquete" : "Elige tu nivel y paga solo ese"}</h2>
      <p class="ayuda">Un solo pago por nivel: las clases grabadas, las actividades, los exámenes y tu libro digital por un año. Las asesorías en vivo son una suscripción aparte.</p>
      <div class="planes" style="margin-top:18px">
        ${niveles.filter((n) => !esRegalo(n) && !n.extra).map((n, i) => { const top = rec ? n.nivel === rec : i === 0; return `<article class="plan ${top ? "vip" : ""}">
          ${top ? `<span class="etiqueta">${rec ? "Tu nivel" : "Empieza aquí"}</span>` : ""}
          <h3>${esc(n.nombre)}</h3>
          <div class="precio">${pesos(yo.precios.nivel)} <small>pago único</small></div>
          <div class="nota">${PARA[n.nivel]}</div>
          <a class="btn ${top ? "btn-rojo" : "btn-azul"}" href="#/n/${n.nivel}/clase">Ver el ${esc(n.nombre)}</a>
        </article>`; }).join("")}
      </div>
      <p class="regalo-nota">🎁 <b>De regalo con cualquier nivel:</b> el <b>Manual de Vocabulario</b> (18 temas con actividades y exámenes)${niveles.filter((x) => x.extra && x.regalo && !x.oculta).map((x) => ` y la sección <b>${esc(x.nombre)}</b>`).join("")}.</p>
    </div>`;
}

// ---------- Nivel sin comprar ----------
// Vocabulario sin nivel comprado (17 dic 2026): se explica que es de regalo con cualquier nivel.
function pintarRegalo(n) {
  const temas = n.temas.filter((t) => !esFinal(t) && !soloExamen(t)).map((t) => t.titulo);
  const basico = niveles.find((x) => x.nivel === "basico");
  if (n.extra && n.acceso === "condicion") { // sección especial: solo con permiso de Diego o con ciertos niveles (2 ene 2027)
    const NOMBRES = { basico: "Básico", intermedio: "Intermedio", avanzado: "Avanzado" };
    const con = (n.con_niveles || []).map((k) => NOMBRES[k]).filter(Boolean);
    const clases = n.temas.reduce((s, t) => s + t.videos.length, 0);
    $("#nivel").innerHTML = `
    <div class="comprar-nivel">
      <span class="kicker">⭐ Curso especial</span>
      <h2>${esc(n.nombre)}</h2>
      <p>${n.descripcion ? `${esc(n.descripcion)} ` : ""}${con.length ? `Se abre solo al comprar el ${con.join(" o el ")}, o ` : "Se abre "}con el permiso de Teacher Diego.</p>
      ${clases ? `<ul><li>${clases} clases en video</li></ul>` : ""}
      <div class="fila-btns"><button class="btn btn-rojo" id="pedir-seccion">💬 Pedírselo a Teacher Diego</button>${con.length ? `<a class="btn btn-claro" href="#/n/${(n.con_niveles || [])[0]}/clase">Ver el ${con[0]}</a>` : ""}</div>
      ${temas.length ? `<div class="temas-previa"><b>Lo que vas a ver</b><ol>${temas.map((t) => `<li>${esc(t)}</li>`).join("")}</ol></div>` : ""}
    </div>`;
    $("#pedir-seccion").addEventListener("click", abrirMensajes);
    return;
  }
  if (n.extra && n.acceso !== "regalo") { $("#nivel").innerHTML = `<div class="vacio">Esta sección se abre muy pronto.</div>`; return; }
  if (n.extra) { // sección nueva de Diego (30 dic 2026)
    const clases = n.temas.reduce((s, t) => s + t.videos.length, 0);
    $("#nivel").innerHTML = `
    <div class="comprar-nivel">
      <span class="kicker">🎁 De regalo</span>
      <h2>${esc(n.nombre)} es GRATIS con cualquier nivel</h2>
      <p>${n.descripcion ? `${esc(n.descripcion)} ` : ""}Compra el Básico, el Intermedio o el Avanzado y se te abre solo, sin pagar nada más.</p>
      ${clases ? `<ul><li>${clases} clases en video con su actividad</li></ul>` : ""}
      <div class="fila-btns"><a class="btn btn-rojo" href="#/n/${basico?.comprado ? "intermedio" : "basico"}/clase">Ver el ${basico?.comprado ? "Intermedio" : "Básico"}</a></div>
      ${temas.length ? `<div class="temas-previa"><b>Lo que vas a ver</b><ol>${temas.map((t) => `<li>${esc(t)}</li>`).join("")}</ol></div>` : ""}
    </div>`;
    return;
  }
  $("#nivel").innerHTML = `
    <div class="comprar-nivel">
      <span class="kicker">🎁 De regalo</span>
      <h2>El Manual de Vocabulario es GRATIS con cualquier nivel</h2>
      <p>Compra el Básico, el Intermedio o el Avanzado y se te abre solo, sin pagar nada más.</p>
      <ul>
        <li>${temas.length || 18} temas de vocabulario esencial (colores, comida, familia, trabajo, la casa, el clima, emociones…)</li>
        <li>Examen de diagnóstico, 3 actividades por tema, examen de cada tema y examen final</li>
        <li><b>Tu libro digital</b> de vocabulario para leer y rayar aquí mismo</li>
      </ul>
      <div class="fila-btns"><a class="btn btn-rojo" href="#/n/${basico?.comprado ? "intermedio" : "basico"}/clase">Ver el ${basico?.comprado ? "Intermedio" : "Básico"}</a></div>
      ${temas.length ? `<div class="temas-previa"><b>Lo que vas a ver</b><ol>${temas.map((t) => `<li>${esc(t)}</li>`).join("")}</ol></div>` : ""}
    </div>`;
}

function pintarComprar(n) {
  if (esRegalo(n) || n.extra) return pintarRegalo(n);
  const a = n.asesoria;
  const temas = n.temas.filter((t) => !t.gratis && !esFinal(t) && !soloExamen(t)).map((t) => t.titulo);
  const basico = niveles.find((x) => x.nivel === "basico");
  const combo = n.nivel === "intermedio" && !basico?.comprado && yo.precios.combo;
  const intermedio = niveles.find((x) => x.nivel === "intermedio");
  const cerrado = n.nivel === "avanzado" && !n.vencido; // 12 dic 2026: el Avanzado no se vende en línea todavía
  const tieneAmbos = basico?.comprado && intermedio?.comprado;
  $("#nivel").innerHTML = `
    ${niveles.some((x) => x.comprado && !x.extra) ? "" : bloqueJuegosGratis()}
    <div class="comprar-nivel">
      <span class="kicker">Nivel ${esc(n.nombre)}</span>
      <h2>${PARA[n.nivel]}</h2>
      <div class="precio">${pesos(yo.precios.nivel)} <small>MXN · pago único</small></div>
      ${n.vencido ? `<p class="aviso">Tu acceso a este nivel terminó el ${fechaCorta(n.vence)}. Vuelve a comprarlo y tienes otro año completo.</p>` : ""}
      <ul>
        <li>Tus clases grabadas: ${n.temas.filter((t) => !esIntro(t) && !esFinal(t) && !soloExamen(t)).length || 12} temas${n.temas.some(esIntro) ? " + clase de introducción" : ""}</li>
        <li>3 actividades en cada tema, que se califican solas</li>
        <li>Tu examen parcial de cada tema</li>
        <li>Tu examen final del nivel</li>
        <li>Tu examen de ubicación</li>
        <li><b>Tu manual digital</b>: léelo y ráyalo aquí mismo</li>
        <li><b>1 mes GRATIS</b> de asesorías semanales en vivo con la comunidad</li>
        <li><b>Acceso por un año</b> desde que compras</li>
      </ul>
      ${a ? `<p class="ayuda">Tu mes gratis de asesorías empieza el día que compras: cada ${DIAS[a.dia]} de ${horario(a.hora_ini, a.hora_fin)}.${yo.precios.asesorias ? ` Después, si quieres seguir, ${pesos(yo.precios.asesorias)} al mes.` : ""}</p>` : ""}
      ${cerrado ? `<p class="nota-avanzado">Para el Avanzado primero necesitas el <b>Básico</b> y el <b>Intermedio</b>.${tieneAmbos ? " Ya los tienes: escríbele a Teacher Diego y él te lo abre." : ""}</p>` : ""}
      <div class="fila-btns">
        ${cerrado
          ? (tieneAmbos
            ? (yo.whatsapp ? `<a class="btn btn-rojo" target="_blank" rel="noopener" href="${ligaWA(yo.whatsapp, "Ya tengo el Básico y el Intermedio y quiero el Avanzado.")}">Pedir el Avanzado a Teacher Diego</a>` : "")
            : `<a class="btn btn-rojo" href="#/n/${basico?.comprado ? "intermedio" : "basico"}">Ver el ${basico?.comprado ? "Intermedio" : "Básico"}</a>`)
          : `<button class="btn btn-rojo" data-pagar="nivel" data-nivel="${n.nivel}">${n.vencido ? "Renovar" : "Comprar"} el ${esc(n.nombre)}</button>`}
        ${yo.whatsapp ? `<a class="btn btn-claro" target="_blank" rel="noopener" href="${ligaWA(yo.whatsapp, `Tengo una duda del nivel ${n.nombre}.`)}">Tengo una duda</a>` : ""}
      </div>
      ${combo ? `<div class="combo">
        <b>Recomendado: llévate también el Básico a mitad de precio</b>
        <p>Aunque ya sepas inglés, en el Básico está la estructura de todo el método. Intermedio + Básico por ${pesos(yo.precios.combo)} en lugar de ${pesos(yo.precios.nivel * 2)}.</p>
        <button class="btn btn-marino" data-pagar="combo" data-nivel="intermedio">Quiero los dos · ${pesos(yo.precios.combo)}</button>
      </div>` : ""}
      ${!temas.length ? `<p class="ayuda" style="margin-top:12px"><b>Los temas de este nivel se están grabando.</b> Te van apareciendo aquí conforme se suben, sin pagar de nuevo.</p>` : ""}
      ${cerrado ? "" : `<p class="ayuda" style="margin-top:12px">Pagas con Mercado Pago (tarjeta, OXXO) o por transferencia. Se abre en cuanto se confirma el pago.</p>`}
      ${temas.length ? `<div class="temas-previa"><b>Lo que vas a ver</b><ol>${temas.map((t) => `<li>${esc(t)}</li>`).join("")}</ol></div>` : ""}
    </div>`;
}

// ---------- Nivel comprado ----------
function pintarNivel(n, pestana) {
  $("#nivel").innerHTML = `${bandaAsesoria(n)}
    <nav class="pestanas alumno" role="tablist">${PESTANAS.filter(([k]) => !(esRegalo(n) && k === "asesorias") && !(n.extra && k === "manual" && !n.manual_pdf)).map(([k, t]) => `<a role="tab" href="#/n/${n.nivel}/${k}" aria-selected="${k === pestana}" class="tab">${t}</a>`).join("")}</nav>
    ${esRegalo(n) ? `<p class="ayuda acceso-vence">🎁 De regalo con tu nivel${n.vence ? `: abierto hasta el <b>${fechaCorta(n.vence)}</b>` : ""}.</p>`
      : n.vence ? `<p class="ayuda acceso-vence">Tu acceso al ${esc(n.nombre)} es hasta el <b>${fechaCorta(n.vence)}</b>.</p>` : ""}
    <div id="pestana"></div>`;
  if (esRegalo(n) && pestana === "asesorias") pestana = "clase";
  if (n.extra && pestana === "manual" && !n.manual_pdf) pestana = "clase";
  $("#pestana").innerHTML = { clase: pestanaClase, actividades: pestanaActividades, manual: pestanaManual, asesorias: pestanaAsesorias }[pestana](n);
  if (pestana === "asesorias") cargarGrabaciones(n);
  pintarRelojes();
  const libro = $("#libro-digital");
  if (libro) abrirLibro(libro, { url: `/api/manual/${n.nivel}.pdf`, marca: marcaDeAgua(`${yo.nombre} · ${yo.correo}`), titulo: n.nombre });
}

// Relojito de cuenta regresiva a la próxima asesoría (11 dic 2026, Diego): días, horas, minutos y segundos; "¡En vivo ahora!" durante la sesión.
const relojAsesoria = (a) => `<div class="reloj" data-ini="${a.proxima}T${a.hora_ini}:00-06:00" data-fin="${a.proxima}T${a.hora_fin}:00-06:00" aria-live="off"></div>`;
function pintarRelojes() {
  const ahora = Date.now();
  for (const el of $$(".reloj[data-ini]")) {
    const ini = Date.parse(el.dataset.ini), fin = Date.parse(el.dataset.fin);
    if (ahora >= ini && ahora < fin) { el.innerHTML = `<b class="reloj-vivo">¡En vivo ahora!</b>`; continue; }
    if (ahora >= fin) { el.innerHTML = ""; continue; }
    let s = Math.floor((ini - ahora) / 1000);
    const d = Math.floor(s / 86400); s -= d * 86400;
    const h = Math.floor(s / 3600); s -= h * 3600;
    const m = Math.floor(s / 60); s -= m * 60;
    const caja = (v, t) => `<span><b>${String(v).padStart(2, "0")}</b><small>${t}</small></span>`;
    el.innerHTML = `<small class="reloj-tit">Faltan</small>${caja(d, d === 1 ? "día" : "días")}${caja(h, "horas")}${caja(m, "min")}${caja(s, "seg")}`;
  }
}
setInterval(pintarRelojes, 1000);

function bandaAsesoria(n) {
  const a = n.asesoria;
  if (!a) return "";
  const cuando = `Cada ${DIAS[a.dia]} de ${horario(a.hora_ini, a.hora_fin)} (hora del centro de México)`;
  if (n.asesorias) {
    const hasta = n.asesorias_hasta ? ` · tus asesorías van hasta el ${fechaCorta(n.asesorias_hasta)}` : "";
    return `<div class="asesoria">
      <div><span class="en-vivo">Asesoría en vivo</span><h3>Próxima: ${fechaDia(a.proxima)}</h3><p>${cuando}${hasta}${a.nota ? ` · ${esc(a.nota)}` : ""}</p><p class="comunidad">Es la comunidad Teacher Diego: practicamos en voz alta, platicamos y resolvemos dudas juntos. ¡Te esperamos! 🗣️</p>${relojAsesoria(a)}</div>
      ${a.liga ? `<a class="btn btn-rojo btn-chico" target="_blank" rel="noopener" href="${esc(a.liga)}">Entrar a la asesoría</a>` : `<p>La liga aparece aquí antes de la clase.</p>`}
    </div>${yo.ref && !yo.admin ? `<p class="ayuda escalon">🎁 <b>Invita a un amigo</b> y por cada uno que se inscriba ganas 1 mes gratis de asesorías. <a href="#" data-abrir-cuenta>Ver mi liga</a></p>` : ""}${yo.whatsapp ? `<p class="ayuda escalon">¿Quieres avanzar más rápido? Toma <b>clases particulares</b> con Teacher Diego, a tu ritmo. <a target="_blank" rel="noopener" href="${ligaWA(yo.whatsapp, "Me interesan las clases particulares.")}">Pregúntale aquí</a></p>` : ""}`;
  }
  const renovar = yo.precios.asesorias
    ? `<button class="btn btn-rojo btn-chico" data-pagar="asesorias" data-nivel="${n.nivel}">${n.asesorias_hasta ? "Suscribirme otro mes" : "Suscribirme"} · ${pesos(yo.precios.asesorias)}</button>`
    : yo.whatsapp ? `<a class="btn btn-rojo btn-chico" target="_blank" rel="noopener" href="${ligaWA(yo.whatsapp, `Quiero suscribirme a las asesorías del nivel ${n.nombre}.`)}">Quiero suscribirme</a>` : "";
  const titulo = n.asesorias_hasta ? `Tus asesorías terminaron el ${fechaCorta(n.asesorias_hasta)}: te extrañamos en la comunidad` : "Practica en vivo con Teacher Diego";
  return `<div class="asesoria vencida">
    <div><h3>${titulo}</h3><p>Cada semana nos juntamos a practicar en voz alta, platicar y resolver dudas. Es donde más rápido se avanza. Suscripción a las asesorías en vivo${yo.precios.asesorias ? ` por ${pesos(yo.precios.asesorias)} al mes` : ""}: una asesoría cada semana (4 al mes), ${DIAS[a.dia]} de ${horario(a.hora_ini, a.hora_fin)}. Sin cargos automáticos.</p>${relojAsesoria(a)}</div>
    ${renovar}</div>${yo.ref && !yo.admin ? `<p class="ayuda escalon">🎁 O gánalas gratis: por cada amigo que se inscriba con tu liga, 1 mes de asesorías. <a href="#" data-abrir-cuenta>Ver mi liga</a></p>` : ""}`;
}

const vacio = (txt) => `<div class="vacio">${txt}</div>`;
const conTemas = (n, fn, filtro = () => true) => {
  const temas = n.temas.filter(filtro);
  return temas.length ? temas.map((t) => fn(t)).join("") : vacio("Este nivel se está preparando. Muy pronto verás aquí tus temas.");
};
// Los temas se numeran sin contar la intro gratis ("Easy English"), que lleva una estrella.
// La introducción (Easy English) y el examen final no llevan número; los temas van del 1 al 12.
const esIntro = (t) => /^Introducción/i.test(t.titulo);
const numTema = (n, t) => (t.gratis || esIntro(t) || soloExamen(t) ? "★" : n.temas.filter((x) => !x.gratis && !esIntro(x) && !esFinal(x) && !soloExamen(x)).indexOf(t) + 1);
const cabTema = (n, t) => `<div class="modulo-cab"><div class="modulo-num">${esFinal(t) ? "★" : numTema(n, t)}</div><div><h2>${esc(t.titulo)}</h2>${t.descripcion ? `<p>${esc(t.descripcion)}</p>` : ""}</div></div>`;

const esFinal = (t) => /^Examen final/i.test(t.titulo);
// Temas que solo son examen (ubicación/diagnóstico del nivel, 13 dic 2026): no tienen clase, van solo en Actividades.
const soloExamen = (t) => /^\s*★?\s*examen/i.test(t.titulo) && !t.videos.length;

// Material descargable del tema (31 dic 2026, Diego): el PDF se abre en otra pestaña para verlo, imprimirlo o descargarlo.
const TIPO_MAT = { pdf: "PDF", png: "Imagen", jpg: "Imagen", jpeg: "Imagen", webp: "Imagen", doc: "Word", docx: "Word", xls: "Excel", xlsx: "Excel", ppt: "PowerPoint", pptx: "PowerPoint", mp3: "Audio" };
const pesoMat = (b) => (b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);
const filaMaterial = (m) => `<li><a class="item item-material" href="/material/${m.id}" target="_blank" rel="noopener">
    <span class="ico material">📄</span>
    <span class="titulo">${esc(m.titulo)}<small class="sub" style="display:block">${TIPO_MAT[m.ext] || "Archivo"} · ${pesoMat(m.tamano || 0)}${m.ext === "pdf" ? " · para descargar e imprimir" : ""}</small></span>
    <span class="meta">${["pdf", "png", "jpg", "jpeg", "webp", "mp3"].includes(m.ext) ? "Abrir ↗" : "Descargar ⬇"}</span>
  </a></li>`;

function pestanaClase(n) {
  return conTemas(n, (t) => `<article class="modulo">${cabTema(n, t)}<ul class="items">
    ${t.videos.map((v) => `<li><a class="item" href="#/video/${v.id}"><span class="ico video">▶</span><span class="titulo">${esc(v.titulo)}</span><span class="meta">${v.minutos ? `${v.minutos} min` : "Clase"}</span></a></li>`).join("")
      || `<li class="vacio" style="padding:14px 22px;text-align:left">La clase de este tema se sube muy pronto.</li>`}${(t.materiales || []).map(filaMaterial).join("")}</ul></article>`, (t) => !esFinal(t) && !soloExamen(t));
}

function pestanaActividades(n) {
  const fila = (l) => `<li><a class="item" href="#/actividad/${l.id}">
      <span class="ico ${l.tipo === "examen" ? "examen" : "leccion"}">${l.tipo === "examen" ? "★" : "✍"}</span>
      <span class="titulo">${esc(l.titulo)}</span>
      <span class="meta">${l.intentos ? `<span class="mejor ${colorNota(l.mejor)}">${l.mejor ?? "—"}${l.mejor != null ? "%" : ""}</span> · ${l.intentos} ${l.intentos === 1 ? "intento" : "intentos"}` : l.tipo === "examen" ? "Examen" : "Sin hacer"}</span>
    </a></li>`;
  // Minijuegos (30 dic 2026): después de las actividades y antes del examen. No cuentan para avanzar ni para el examen.
  const filaJuego = (j) => `<li><a class="item item-juego" href="#/juego/${j.id}">
      <span class="ico juego">🎮</span>
      <span class="titulo">${esc(j.titulo)}<small class="sub" style="display:block">Juego</small></span>
      <span class="meta">${j.veces ? `<span class="estrellas" aria-label="${j.estrellas} de 3 estrellas">${"★".repeat(j.estrellas || 0)}<span class="apagada">${"★".repeat(3 - (j.estrellas || 0))}</span></span> · ${j.puntos} pts` : "Sin jugar"}</span>
    </a></li>`;
  return conTemas(n, (t) => {
    const acts = t.actividades.filter((l) => l.tipo !== "examen"), exs = t.actividades.filter((l) => l.tipo === "examen");
    const juegos = t.juegos || [];
    const items = (t.materiales || []).map(filaMaterial).join("") + acts.map(fila).join("") + juegos.map(filaJuego).join("") + exs.map(fila).join("");
    return `<article class="modulo">${cabTema(n, t)}<ul class="items">
    ${items || `<li class="vacio" style="padding:14px 22px;text-align:left">Las actividades de este tema se suben muy pronto.</li>`}</ul></article>`;
  }, (t) => !t.gratis || t.actividades.length > 0);
}

// Asesorías grabadas (14 dic 2026, Diego): solo para quien tiene la suscripción de asesorías vigente.
function pestanaAsesorias() {
  return `<div class="tarjeta" id="grabaciones"><p class="ayuda">Cargando las asesorías…</p></div>`;
}
async function cargarGrabaciones(n) {
  const caja = $("#grabaciones");
  let r;
  try { r = await api(`/api/grabaciones?nivel=${n.nivel}`); } catch (e) { caja.innerHTML = `<p>${esc(e.message)}</p>`; return; }
  if (!r.acceso) {
    const boton = yo.precios?.asesorias
      ? `<button class="btn btn-rojo btn-chico" data-pagar="asesorias" data-nivel="${n.nivel}">Suscribirme · ${pesos(yo.precios.asesorias)} al mes</button>`
      : yo.whatsapp ? `<a class="btn btn-rojo btn-chico" target="_blank" rel="noopener" href="${ligaWA(yo.whatsapp, "Quiero suscribirme a las asesorías.")}">Quiero suscribirme</a>` : "";
    caja.innerHTML = `<h2 style="margin-top:0">🔒 Asesorías grabadas</h2>
      <p>${r.total ? `Hay <b>${r.total} asesoría${r.total === 1 ? "" : "s"}</b> grabada${r.total === 1 ? "" : "s"} esperándote.` : "Aquí van las asesorías en vivo ya grabadas."} Son para quien tiene la <b>suscripción de asesorías</b> vigente: además de entrar en vivo cada semana, puedes ver las que te perdiste cuando quieras.</p>
      <div class="fila-btns">${boton}</div>`;
    return;
  }
  caja.outerHTML = r.grabaciones.length ? `<div class="lista-grab">
      <p class="ayuda">Las asesorías en vivo, grabadas para que las veas cuando quieras (o repases la que te perdiste).</p>
      <ul class="items tarjeta" style="padding:0">${r.grabaciones.map((g) => `<li><a class="item" href="#/grabacion/${g.id}"><span class="ico video">▶</span>
        <span class="titulo">${esc(g.titulo)}<small class="sub" style="display:block">${fechaCorta(g.fecha)}${g.nivel !== "todos" ? ` · ${esc(NOMBRE_N[g.nivel] || "")}` : ""}</small></span>
        <span class="meta">${g.minutos ? `${g.minutos} min` : "Asesoría"}</span></a></li>`).join("")}</ul></div>`
    : `<div class="tarjeta"><p>Todavía no hay asesorías grabadas. Teacher Diego las va subiendo después de cada asesoría en vivo.</p></div>`;
}
const NOMBRE_N = { basico: "Básico", intermedio: "Intermedio", avanzado: "Avanzado" };

function pestanaManual(n) {
  const con = n.temas.filter((t) => t.manual);
  if (n.manual_pdf) {
    return `<div class="libro-cab">
        <div><h2>Libro digital · ${esc(n.nombre)}</h2>
        <p class="ayuda">Tu manual de Teacher Diego: léelo aquí mismo, página por página, y ráyalo para practicar o explicar en clase.</p></div>
      </div>
      <div id="libro-digital"></div>`;
  }
  return `<div class="manual-tab">
    <h2 style="font-size:1.4rem">Manual del nivel ${esc(n.nombre)}</h2>
    <p class="ayuda">La explicación de cada tema, lista para leer aquí. Lleva tu nombre: es para tu uso personal.</p>
    ${con.length ? `<ol>${con.map((t) => `<li>${esc(t.titulo)}</li>`).join("")}</ol>
      <div class="fila-btns"><a class="btn btn-rojo" href="/manual?nivel=${n.nivel}" target="_blank" rel="noopener">Abrir el manual</a></div>`
      : `<p>El manual de este nivel se sube muy pronto.</p>`}
  </div>`;
}

// ---------- Pagar: Mercado Pago (tarjeta, OXXO) o transferencia a la cuenta de Diego + comprobante por WhatsApp ----------
const queCompra = (concepto, nombre) => (concepto === "asesorias" ? `la suscripción de un mes a las asesorías del nivel ${nombre}`
  : concepto === "combo" ? "el nivel Intermedio + el Básico a mitad de precio" : `el nivel ${nombre}`);

async function irAMercadoPago(concepto, nivel, nombre, b) {
  b.disabled = true;
  try {
    const r = await api("/api/pago/crear", { metodo: "POST", datos: { concepto, nivel } });
    location.href = r.liga;
  } catch (e) {
    if (["sin_mp", "sin_precio"].includes(e.codigo) && yo.whatsapp) location.href = ligaWA(yo.whatsapp, `Quiero comprar ${queCompra(concepto, nombre)}.`);
    else aviso(e.message);
    b.disabled = false;
  }
}

function abrirPagar(concepto, nivel) {
  const nombre = niveles.find((x) => x.nivel === nivel)?.nombre || "";
  const monto = yo.precios?.[concepto] || 0;
  const t = yo.transferencia;
  // Sin transferencia configurada: directo a Mercado Pago (o WhatsApp si tampoco hay).
  if (!t) return irAMercadoPago(concepto, nivel, nombre, { disabled: false });
  const cont = $("#pagar-cont");
  cont.innerHTML = `
    <p class="pagar-que">Vas a pagar <b>${esc(queCompra(concepto, nombre))}</b>: <b class="pagar-monto">${pesos(monto)}</b></p>
    ${yo.pago_en_linea ? `<div class="pagar-op">
      <h3>Tarjeta, OXXO o Mercado Pago</h3>
      <p class="ayuda">Pagas en línea y tu acceso se abre en cuanto se aprueba el pago.</p>
      <button class="btn btn-rojo" data-mp>Pagar con Mercado Pago</button>
    </div>` : ""}
    <div class="pagar-op">
      <h3>Transferencia bancaria</h3>
      <p class="ayuda">Transfiere desde la app de tu banco y mándanos tu comprobante por WhatsApp. Teacher Diego confirma tu pago y se abre tu acceso.</p>
      <dl class="datos-banco">
        <dt>Beneficiario</dt><dd>${esc(t.beneficiario)}</dd>
        <dt>CLABE</dt><dd><b class="clabe">${esc(t.clabe.replace(/(\d{4})(?=\d)/g, "$1 "))}</b> <button type="button" class="btn btn-claro btn-chico" data-copiar="${esc(t.clabe)}">Copiar</button></dd>
        <dt>Banco</dt><dd>${esc(t.banco)}</dd>
        <dt>Monto</dt><dd><b>${pesos(monto)}</b></dd>
        <dt>Concepto</dt><dd><b>TD${yo.id}</b> <span class="ayuda">(así sabemos que es tuyo)</span></dd>
      </dl>
      <button class="btn btn-wa" data-ya-transferi>Ya transferí: mandar comprobante por WhatsApp</button>
    </div>`;
  cont.querySelector("[data-mp]")?.addEventListener("click", (ev) => irAMercadoPago(concepto, nivel, nombre, ev.currentTarget));
  cont.querySelector("[data-copiar]").addEventListener("click", async (ev) => {
    try { await navigator.clipboard.writeText(ev.currentTarget.dataset.copiar); aviso("CLABE copiada"); } catch { aviso("Mantén presionada la CLABE para copiarla"); }
  });
  cont.querySelector("[data-ya-transferi]").addEventListener("click", async (ev) => {
    const b = ev.currentTarget;
    b.disabled = true;
    try {
      const r = await api("/api/pago/transferencia", { metodo: "POST", datos: { concepto, nivel } });
      const msg = `Ya transferí ${pesos(r.monto)} por ${queCompra(concepto, nombre)} (concepto ${r.referencia}). Mi cuenta es ${yo.correo}. Te mando mi comprobante:`;
      cont.innerHTML = `<div class="pagar-listo">
        <h3>¡Gracias, ${esc(yo.nombre)}!</h3>
        <p>Manda tu comprobante por WhatsApp. En cuanto Teacher Diego confirme tu pago se abre tu acceso y te llega aquí mismo.</p>
        <a class="btn btn-wa" href="${ligaWA(yo.whatsapp, msg)}" target="_blank" rel="noopener">Abrir WhatsApp y mandar comprobante</a>
      </div>`;
      window.open(ligaWA(yo.whatsapp, msg), "_blank", "noopener");
    } catch (e) { aviso(e.message); b.disabled = false; }
  });
  $("#pagar").showModal();
}

document.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-pagar]");
  if (!b) return;
  abrirPagar(b.dataset.pagar, b.dataset.nivel);
});

// ---------- Video ----------
async function verVideo(cont, id) {
  const v = await api(`/api/video/${id}`);
  ultimoNivel = v.nivel;
  // El Worker manda la URL del reproductor: Stream con permiso firmado, o YouTube/Vimeo.
  const src = v.src;
  cont.innerHTML = `
    <h1 style="margin-top:18px;font-size:1.8rem">${esc(v.titulo)}</h1>
    <div class="reproductor protegido" oncontextmenu="return false">
      <iframe src="${src}" allow="accelerometer; gyroscope; autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen title="${esc(v.titulo)}"></iframe>
      <div class="marca-video" aria-hidden="true">${esc(yo.correo)}</div>
    </div>
    ${v.descripcion ? `<p>${esc(v.descripcion)}</p>` : ""}
    <div class="fila-btns">${niveles.find((x) => x.nivel === v.nivel)?.comprado
      ? `<a class="btn btn-azul btn-chico" href="#/n/${v.nivel}/actividades">Ir a las actividades →</a>`
      : `<a class="btn btn-rojo btn-chico" href="#/n/${v.nivel}/clase">¿Te gustó? Compra el nivel</a>`}
      <a class="btn btn-claro btn-chico" href="#/n/${v.nivel}/clase">Volver a las clases</a>
      ${btnRecomendar()}</div>`;
  // El correo del alumno se mueve sobre el video: si alguien graba la pantalla, se sabe de qué cuenta salió.
  const marca = cont.querySelector(".marca-video");
  const mover = () => { marca.style.top = `${8 + Math.random() * 70}%`; marca.style.left = `${4 + Math.random() * 60}%`; };
  mover(); moverMarca = setInterval(mover, 9000);
}

// ---------- Asesoría grabada ----------
async function verGrabacion(cont, id) {
  const g = await api(`/api/grabacion/${id}`);
  const nivel = ultimoNivel || "basico";
  cont.innerHTML = `
    <h1 style="margin-top:18px;font-size:1.8rem">${esc(g.titulo)}</h1>
    <p class="ayuda">Asesoría en vivo del ${fechaCorta(g.fecha)}</p>
    <div class="reproductor protegido" oncontextmenu="return false">
      <iframe src="${g.src}" allow="accelerometer; gyroscope; autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen title="${esc(g.titulo)}"></iframe>
      <div class="marca-video" aria-hidden="true">${esc(yo.correo)}</div>
    </div>
    ${g.descripcion ? `<p>${esc(g.descripcion)}</p>` : ""}
    <div class="fila-btns"><a class="btn btn-azul btn-chico" href="#/n/${nivel}/asesorias">Volver a las asesorías</a>
      <a class="btn btn-claro btn-chico" href="/asesoria">Entrar a la asesoría en vivo</a>${btnRecomendar()}</div>`;
  const marca = cont.querySelector(".marca-video");
  const mover = () => { marca.style.top = `${8 + Math.random() * 70}%`; marca.style.left = `${4 + Math.random() * 60}%`; };
  mover(); moverMarca = setInterval(mover, 9000);
}

// ---------- Minijuego (30 dic 2026) ----------
// El juego corre en un iframe con sandbox="allow-scripts" SIN allow-same-origin: no puede tocar la sesión ni la página.
// Al terminar manda postMessage({origen:"teacherdiego-juego", evento:"fin", …}); como el sandbox deja el origen en "null",
// se revisa que venga de NUESTRO iframe (e.source) y el servidor toma alumno y juego de la sesión y de la ruta.
let oyenteJuego = null;
async function verJuego(cont, id) {
  const j = await api(`/api/juego/${id}`);
  ultimoNivel = j.nivel;
  document.body.classList.add("en-juego");
  const resumen = (r) => r ? `Tu mejor: <b>${"★".repeat(r.estrellas || 0)}${"☆".repeat(3 - (r.estrellas || 0))}</b> · ${r.puntos} pts · ${r.veces} ${r.veces === 1 ? "partida" : "partidas"}` : "Primera vez: ¡a jugar!";
  cont.innerHTML = `
    <div class="juego-cab">
      <div class="juego-tit"><b>${esc(j.titulo)}</b><small>${esc(j.tema)}</small></div>
      <span class="juego-mejor" id="juego-mejor">${resumen(j.resultado)}</span>
      <span class="juego-comp" id="juego-comp"></span>
      <button class="btn btn-claro btn-chico" id="juego-lleno">⛶ Pantalla completa</button>
    </div>
    <div class="juego-caja" id="juego-caja">
      <button class="juego-salir" type="button">✕ Salir</button>
      <iframe id="juego" src="/juegos/${j.id}" title="Juego: ${esc(j.titulo)}" sandbox="allow-scripts" allow="autoplay; fullscreen"></iframe>
    </div>`;
  montarPantallaCompleta(document.getElementById("juego-caja"), document.getElementById("juego-lleno"));
  // Que el juego llene lo que queda de pantalla (en celular el encabezado ocupa más).
  const ajustar = () => { const f = document.getElementById("juego"); if (f) f.style.height = `${Math.max(380, window.innerHeight - f.getBoundingClientRect().top - window.scrollY - 10)}px`; };
  ajustar(); window.removeEventListener("resize", window.__ajustarJuego || (() => {})); window.__ajustarJuego = ajustar; window.addEventListener("resize", ajustar);
  // Compartir el récord (30 dic 2026, Sebas): imagen para redes y reto por WhatsApp, los dos con su liga de referido.
  let ultima = null; // { puntos, estrellas, aciertos, total, record } de la partida que acaba de terminar
  const pintarCompartir = (r) => {
    const caja = document.getElementById("juego-comp");
    if (!caja || !r || !r.puntos) { if (caja) caja.innerHTML = ""; return; }
    const pts = ultima?.record ? ultima.puntos : r.puntos, est = ultima?.record ? ultima.estrellas : r.estrellas;
    // La liga del reto deja jugar al amigo sin cuenta y compara con su récord (/reto/<juego>/<código>). Sin emojis en el
    // texto: desde WhatsApp de la compu llegan como "�".
    const ligaReto = yo.ref?.codigo ? `https://teacherdiego.com/reto/${j.id}/${yo.ref.codigo}` : (ligaRef() || "https://teacherdiego.com");
    const texto = `Hice ${pts} puntos (${est || 0} de 3 estrellas) en «${j.titulo}» de Teacher Diego. ¿Me superas? Juega gratis aquí, sin registrarte: ${ligaReto}`;
    caja.innerHTML = `<button class="btn btn-azul btn-chico" id="juego-img">🏆 Compartir mi récord</button>
      <a class="btn btn-wa btn-chico" target="_blank" rel="noopener" href="https://api.whatsapp.com/send?text=${encodeURIComponent(texto)}">💬 Retar a un amigo</a>`;
    document.getElementById("juego-img").addEventListener("click", () => bajarLogro({
      juego: true, titulo: j.titulo, tema: j.tema, seccion: NOMBRE_N[j.nivel] || "", puntos: pts, estrellas: est,
      aciertos: ultima?.record ? ultima.aciertos : undefined, total: ultima?.record ? ultima.total : undefined,
      record: !!ultima?.record, nombre: (yo.nombre || "").split(" ")[0], liga: yo.ref?.liga || "teacherdiego.com", ligaReto,
    }).catch((err) => aviso(err.message, 5000)));
  };
  pintarCompartir(j.resultado);
  if (oyenteJuego) window.removeEventListener("message", oyenteJuego);
  oyenteJuego = async (e) => {
    const marco = document.getElementById("juego");
    if (!marco || e.source !== marco.contentWindow) return; // solo nuestro iframe
    const d = e.data;
    if (d?.origen !== "teacherdiego-juego" || d.evento !== "fin") return;
    try {
      const r = await api(`/api/juegos/${j.id}/resultado`, { metodo: "POST", datos: { completado: d.completado === true, estrellas: d.estrellas, puntos: d.puntos, aciertos: d.aciertos, total: d.total } });
      const caja = document.getElementById("juego-mejor");
      if (caja) caja.innerHTML = resumen(r);
      ultima = { puntos: Math.trunc(Number(d.puntos)) || 0, estrellas: r.record ? Math.min(3, Math.trunc(Number(d.estrellas)) || 0) : r.estrellas, aciertos: Math.trunc(Number(d.aciertos)) || 0, total: Math.trunc(Number(d.total)) || 0, record: r.record };
      pintarCompartir(r);
      aviso(r.record ? "¡Nuevo récord! 🏆 Quedó guardado." : "Partida guardada ✓");
      cargar().catch(() => {});
    } catch (err) { aviso(err.message, 5000); }
  };
  window.addEventListener("message", oyenteJuego);
}

// ---------- Actividad o examen: cada vez que califica se guarda un intento ----------
async function verActividad(cont, id) {
  const l = await api(`/api/leccion/${id}`);
  ultimoNivel = l.nivel;
  const pintar = () => {
    cont.innerHTML = `
      <p class="ayuda" style="margin:16px 0 0">${esc(l.tema)} · ${l.tipo === "examen" ? "<b>Examen</b>" : "Actividad"}</p>
      <article class="hoja protegido" oncontextmenu="return false" oncopy="return false">
        <div class="marca-agua" style="background-image:${marcaDeAgua(l.marca)}"></div>
        <div class="cuerpo">${pintarHoja(l.titulo, l.bloques)}</div>
        <div class="resultado">
          <span id="calif">Contesta y califica. Puedes repetirlo las veces que quieras.</span>
          <button class="btn btn-rojo btn-chico" id="calificar">Calificar</button>
        </div>
      </article>
      <div id="cert"></div>
      <div id="historial">${historial(l.intentos)}</div>`;
    $("#calificar").addEventListener("click", calificarIntento);
    revisarCertificado();
    if (conTiempo) relojExamen();
  };
  // 27 dic 2026 (Diego): al pasar el examen final con 80%+, su certificado en PDF (el servidor decide si ya lo ganó).
  const esFinalNivel = l.tipo === "examen" && /^Examen final/i.test(l.tema || "") && ["basico", "intermedio", "avanzado"].includes(l.nivel);
  async function revisarCertificado() {
    if (!esFinalNivel || !$("#cert")) return;
    let d = null;
    try { d = await api(`/api/certificado/${l.nivel}`); } catch { d = null; }
    const nomNivel = { basico: "Básico", intermedio: "Intermedio", avanzado: "Avanzado" }[l.nivel];
    if (d && !d.ok) {
      // 27 dic 2026 (Diego, candadito): 80% en el final Y en el examen de cada tema.
      $("#cert").innerHTML = `<div class="cert-falta"><b>🎓 Tu certificado del Nivel ${nomNivel}</b>
        <p>Se desbloquea con <b>80% o más</b> en el examen final <b>y</b> en el examen de cada tema.</p>
        <ul><li>${d.final ? "✅" : "⬜"} Examen final con 80% o más</li>
        <li>${d.faltan.length ? `⬜ Te falta 80% en el examen de: ${d.faltan.map(esc).join(", ")}` : "✅ Exámenes de todos los temas con 80% o más"}</li></ul></div>`;
      return;
    }
    $("#cert").innerHTML = d ? `<div class="presume cert-listo"><b>🎓 ¡Felicidades, ${esc(String(d.nombre).split(" ")[0])}! Ganaste tu certificado</b>
      <p>Terminaste el Nivel ${esc(d.nombre_nivel)} con ${d.porcentaje}%. Descárgalo en PDF para imprimirlo o compartirlo.</p>
      <button class="btn btn-rojo" type="button" id="btn-cert">Descargar mi certificado (PDF)</button></div>`
      : `<p class="ayuda" style="margin-top:12px">🎓 Saca <b>80% o más</b> en este examen final y te ganas tu <b>certificado del Nivel ${esc({ basico: "Básico", intermedio: "Intermedio", avanzado: "Avanzado" }[l.nivel])}</b>.</p>`;
    $("#btn-cert")?.addEventListener("click", () => bajarCertificado(d).catch(() => aviso("No se pudo hacer el certificado; intenta otra vez.")));
  }
  // 14 dic 2026 (Diego): los exámenes de ubicación / diagnóstico dentro de la plataforma tienen 10 minutos.
  const conTiempo = l.tipo === "examen" && /ubicaci[oó]n|diagn[oó]stico/i.test(`${l.titulo} ${l.tema}`);
  function relojExamen() {
    clearInterval(relojLeccion);
    const fin = Date.now() + 10 * 60000;
    $("#reloj-ex")?.remove();
    document.body.insertAdjacentHTML("beforeend", `<div id="reloj-ex" class="reloj-ex" role="timer">⏱ Te quedan 10:00</div>`);
    $("#calif").textContent = "Tienes 10 minutos. Al acabarse se califica solo.";
    const tic = () => {
      const q = Math.max(0, fin - Date.now()), el = $("#reloj-ex");
      if (!el) return clearInterval(relojLeccion);
      el.textContent = `⏱ Te quedan ${Math.floor(q / 60000)}:${String(Math.floor((q % 60000) / 1000)).padStart(2, "0")}`;
      el.classList.toggle("poco", q < 60000);
      if (q <= 0) { clearInterval(relojLeccion); aviso("⏱ Se acabó el tiempo: calificamos lo que alcanzaste a contestar.", 5000); $("#calificar").click(); }
    };
    tic(); relojLeccion = setInterval(tic, 1000);
  }
  async function calificarIntento(e) {
    const btn = e.target;
    if (btn.dataset.otra) { pintar(); window.scrollTo(0, 0); return; }
    btn.disabled = true;
    clearInterval(relojLeccion); $("#reloj-ex")?.remove();
    try {
      const r = await api(`/api/leccion/${id}/respuestas`, { metodo: "POST", datos: { datos: leerRespuestas(cont) } });
      marcar(cont, r.resultado.detalle);
      l.intentos = r.intentos;
      $("#calif").innerHTML = calif(r.resultado);
      // 23 dic 2026 (Diego): al terminar un examen, su imagen para presumirlo en redes (con su liga de referido).
      const res = r.resultado, logro = l.tipo === "examen" && res.total > 0 && !conTiempo;
      $("#historial").innerHTML = empujonAsesoria(res)
        + (logro ? `<div class="presume"><b>📸 ¡Presume tu resultado!</b><p>Descarga tu imagen y súbela a tus historias o estados.</p><button class="btn btn-rojo" type="button" id="btn-logro">Descargar mi imagen para redes</button></div>` : "")
        + `<div class="fila-btns"><a class="btn btn-azul btn-chico" href="#/n/${l.nivel}/actividades">Volver a las actividades</a>${btnRecomendar()}</div>`
        + historial(l.intentos);
      $("#btn-logro")?.addEventListener("click", () => bajarLogro({
        porcentaje: Math.round((100 * res.aciertos) / res.total), aciertos: res.aciertos, total: res.total,
        tema: nombreTema(l.tema || l.titulo), seccion: { ...NOMBRE_N, vocabulario: "Vocabulario" }[l.nivel] || niveles.find((x) => x.nivel === l.nivel)?.nombre || "Teacher Diego",
        nombre: String(yo.nombre || "").trim().split(/\s+/)[0], liga: yo.ref?.liga || "teacherdiego.com/ubicacion",
      }).catch(() => aviso("No se pudo hacer la imagen; intenta otra vez.")));
      revisarCertificado();
      cont.querySelectorAll(".hoja input, .hoja textarea").forEach((x) => { x.disabled = true; });
      btn.textContent = "Intentar de nuevo"; btn.dataset.otra = "1";
      await cargar().catch(() => {});
    } catch (err) { aviso(err.message); } finally { btn.disabled = false; }
  }
  pintar();
}

// 12 dic 2026 (Diego): invitar sutil pero seguido a la asesoría semanal (la comunidad). /asesoria lleva al Zoom
// si tiene asesorías vigentes; si no, a la plataforma, donde se suscribe.
function empujonAsesoria(r) {
  const p = r?.total ? Math.round((100 * r.aciertos) / r.total) : null;
  const txt = p == null ? "¿Quieres que Teacher Diego te dé su opinión? Tráelo a la"
    : p >= 80 ? "¡Vas muy bien! Ven a practicarlo en voz alta en la"
    : "¿Se te atoró algo? Tráelo a la";
  return `<p class="ayuda escalon">${txt} <a href="/asesoria">asesoría en vivo de esta semana</a> 🗣️</p>`;
}

const calif = (r) => {
  if (!r.total) return "Respuestas guardadas ✓";
  const p = Math.round((100 * r.aciertos) / r.total);
  return `<b>${r.aciertos}/${r.total}</b> correctas · ${p}%${p === 100 ? " · Excellent! 🎉" : p >= 80 ? " · Great job!" : " · Keep practicing!"}`;
};

function historial(ints) {
  if (!ints?.length) return "";
  const pct = (x) => (x.total ? Math.round((100 * x.aciertos) / x.total) : null);
  const mejor = Math.max(...ints.map((x) => pct(x) ?? -1));
  return `<section class="intentos"><h3>Tus intentos${mejor >= 0 ? ` · mejor calificación <span class="mejor ${colorNota(mejor)}">${mejor}%</span>` : ""}</h3>
    ${ints.map((x, i) => `<div class="fila"><div>Intento ${ints.length - i}<div class="sub">${fechaCorta(x.fecha)} · ${new Date(x.fecha).toLocaleTimeString("es-MX", { hour: "numeric", minute: "2-digit" })}</div></div>
      <div>${x.total ? `${x.aciertos}/${x.total}` : "—"}</div><div class="mejor ${colorNota(pct(x))}">${pct(x) ?? "—"}${pct(x) != null ? "%" : ""}</div></div>`).join("")}
  </section>`;
}

// ---------- Referidos (12 dic 2026): cada alumno tiene su liga; por cada referido que paga un nivel, 1 mes gratis de asesorías ----------
const ligaRef = () => (yo.ref ? `https://${yo.ref.liga}` : "");
const msjRef = () => `¡Oye! Te recomiendo Teacher Diego para aprender inglés, está bien fácil 🙌 Haz su examen de ubicación gratis y ve en qué nivel estás: ${ligaRef()}`;
const ligaRecomendar = () => `https://wa.me/?text=${encodeURIComponent(msjRef())}`;
// Botón verde "Recomendar" (14 dic 2026, Diego): arriba y al terminar clase, actividad o examen.
const btnRecomendar = () => (yo.ref ? `<a class="btn btn-wa btn-chico" target="_blank" rel="noopener" href="${ligaRecomendar()}" title="Por cada amigo que se inscriba ganas 1 mes gratis de asesorías">💚 Recomendar</a>` : "");
function cajaReferido() {
  if (!yo.ref || yo.admin) return "";
  const n = yo.ref.inscritos;
  return `<div class="referido">
    <b>🎁 Invita y gana asesorías gratis</b>
    <p>Comparte tu liga. Por cada persona que se inscriba a un nivel, ganas <b>1 mes gratis de asesorías en vivo</b>.</p>
    <div class="ref-liga"><code>${esc(yo.ref.liga)}</code><button class="btn btn-claro btn-chico" type="button" data-copiar-ref>Copiar</button></div>
    <div class="fila-btns"><a class="btn btn-wa btn-chico" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msjRef())}">Compartir por WhatsApp</a></div>
    ${n ? `<p class="ayuda">Llevas <b>${n}</b> ${n === 1 ? "amigo inscrito" : "amigos inscritos"} · ${n} ${n === 1 ? "mes ganado" : "meses ganados"} 🙌</p>` : ""}
  </div>`;
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-copiar-ref]");
  if (!b) return;
  try { await navigator.clipboard.writeText(ligaRef()); b.textContent = "¡Copiada!"; } catch { b.textContent = "Mantén presionada la liga"; }
  setTimeout(() => { b.textContent = "Copiar"; }, 2500);
});

// ---------- Mi cuenta ----------
$("#btn-cuenta").addEventListener("click", () => {
  const mios = niveles.filter((n) => n.comprado);
  $("#cuenta-cont").innerHTML = `
    <dl class="datos">
      <dt>Correo</dt><dd>${esc(yo.correo)}</dd>
      <dt>Mis niveles</dt><dd>${mios.length ? mios.map((n) => esc(n.nombre)).join(", ") : "Ninguno todavía"}</dd>
      ${mios.filter((n) => n.asesorias_hasta).map((n) => `<dt>Asesorías ${esc(n.nombre)}</dt><dd>${n.asesorias ? "Hasta" : "Terminaron el"} ${fechaCorta(n.asesorias_hasta)}</dd>`).join("")}
    </dl>
    ${cajaReferido()}
    <div class="fila-btns">
      ${yo.admin ? `<a class="btn btn-marino btn-chico" href="/admin">Ir al panel</a>` : ""}
      ${yo.whatsapp ? `<a class="btn btn-wa btn-chico" target="_blank" rel="noopener" href="${ligaWA(yo.whatsapp, "Quiero clases particulares.")}">Clases particulares</a>
        <a class="btn btn-claro btn-chico" target="_blank" rel="noopener" href="${ligaWA(yo.whatsapp, "Tengo una duda con mi cuenta.")}">Ayuda por WhatsApp</a>` : ""}
      <button class="btn btn-claro btn-chico" id="salir">Salir</button>
    </div>`;
  $("#cuenta").showModal();
});

document.addEventListener("click", async (e) => {
  if (e.target.id === "salir") { await api("/api/salir", { metodo: "POST" }).catch(() => {}); location.href = "/"; }
});

iniciar().catch((e) => { $("#cargando").textContent = e.message; });

document.addEventListener("click", (e) => { if (e.target.closest("[data-abrir-cuenta]")) { e.preventDefault(); $("#btn-cuenta").click(); } });

// ---------- Avisos (14 dic 2026, Diego): banner arriba de la asesoría; rota cada 5 s. Los da de alta en panel → Avisos. ----------
let avisoTimer = null;
/** ⭐ Estrellas de recompensa (30 dic 2026, Diego): se las da en las asesorías en vivo; aquí ve su total, arriba de los avisos.
 *  Si tiene más que la última vez que entró, se festeja. */
function pintarEstrellas() {
  const e = yo.estrellas; const caja = $("#mis-estrellas");
  if (!e || !caja) return;
  let antes = null;
  try { antes = localStorage.getItem(`td_estrellas_${yo.id}`); localStorage.setItem(`td_estrellas_${yo.id}`, String(e.total)); } catch {}
  const ganadas = antes != null ? e.total - Number(antes) : 0;
  const ult = e.historial?.[0];
  caja.innerHTML = `<div class="num"><span>⭐</span> ${e.total}</div>
    <div><b>${e.total ? `Tienes ${e.total} estrella${e.total === 1 ? "" : "s"} de recompensa` : "Estrellas de recompensa"}</b>
    <p>${ganadas > 0 ? `🎉 ¡Ganaste ${ganadas} nueva${ganadas === 1 ? "" : "s"}${ult?.motivo ? ` · ${esc(ult.motivo)}` : ""}! ` : ""}${e.total ? "Gánalas en tus asesorías en vivo con Teacher Diego y junta más para tus premios." : "Gánalas participando en las asesorías en vivo con Teacher Diego y cámbialas por premios."}</p></div>`;
  caja.classList.toggle("nueva", ganadas > 0);
  caja.hidden = false;
}

async function cargarAvisos() {
  let lista = [];
  try { lista = (await api("/api/avisos")).avisos || []; } catch { return; }
  const caja = $("#avisos");
  if (!lista.length) { caja.hidden = true; return; }
  const destino = (a) => {
    if (a.accion === "recomendar") return yo.ref ? ligaRecomendar() : "";
    if (a.accion === "asesoria") return "/asesoria";
    if (a.accion === "examen") return "/ubicacion";
    if (a.accion === "whatsapp") return yo.whatsapp ? ligaWA(yo.whatsapp, `Hola Teacher Diego, vi el aviso: ${a.titulo}`) : "";
    if (a.accion === "liga") return a.liga;
    return "";
  };
  caja.innerHTML = `<div class="avisos-pista">${lista.map((a, i) => {
    const liga = destino(a), fuera = /^https?:/.test(liga);
    return `<article class="anuncio anuncio-${esc(a.color)}${a.imagen ? " con-img" : ""}" data-i="${i}" ${i ? "hidden" : ""}>
      ${a.imagen ? `<img src="${esc(a.imagen)}" alt="" loading="lazy">` : ""}
      <div class="anuncio-txt"><b>${esc(a.titulo)}</b>${a.texto ? `<p>${esc(a.texto)}</p>` : ""}
        ${liga && a.boton ? `<a class="btn ${a.accion === "recomendar" || a.accion === "whatsapp" ? "btn-wa" : "btn-blanco"} btn-chico" href="${esc(liga)}"${fuera ? ' target="_blank" rel="noopener"' : ""}>${esc(a.boton)}</a>` : ""}</div>
    </article>`;
  }).join("")}</div>${lista.length > 1 ? `<div class="avisos-puntos">${lista.map((_, i) => `<button type="button" aria-label="Aviso ${i + 1}" data-aviso="${i}"${i ? "" : ' aria-current="true"'}></button>`).join("")}</div>` : ""}`;
  caja.hidden = false;
  let actual = 0;
  const ir = (i) => {
    actual = (i + lista.length) % lista.length;
    caja.querySelectorAll(".anuncio").forEach((el) => { el.hidden = Number(el.dataset.i) !== actual; });
    caja.querySelectorAll("[data-aviso]").forEach((b) => b.toggleAttribute("aria-current", Number(b.dataset.aviso) === actual));
  };
  const arrancar = () => { clearInterval(avisoTimer); if (lista.length > 1) avisoTimer = setInterval(() => ir(actual + 1), 5000); };
  caja.onclick = (e) => { const b = e.target.closest("[data-aviso]"); if (b) { ir(Number(b.dataset.aviso)); arrancar(); } };
  caja.onmouseenter = () => clearInterval(avisoTimer);
  caja.onmouseleave = arrancar;
  arrancar();
}

// ---------- Mensajitos con Teacher Diego (14 dic 2026): como correo, no chat en vivo ----------
async function revisarMensajes() {
  try {
    const { sin_leer } = await api("/api/mensajes/sin-leer");
    const b = $("#badge-msj");
    b.hidden = !sin_leer; b.textContent = sin_leer || "";
    if (sin_leer) aviso(`✉️ Tienes ${sin_leer === 1 ? "un mensaje" : `${sin_leer} mensajes`} de Teacher Diego`, 5000);
  } catch {}
}
const pintarHilo = (lista) => (lista.length ? lista.map((m) => `<div class="burbuja ${m.de === "diego" ? "de-diego" : "de-mi"}">
    <div class="quien">${m.de === "diego" ? "Teacher Diego" : "Tú"} · ${fechaCorta(m.creado)}</div>${m.imagen_id ? `<a href="/api/mensajes/imagen/${m.imagen_id}" target="_blank" rel="noopener"><img class="msj-img" src="/api/mensajes/imagen/${m.imagen_id}" alt="Imagen de Teacher Diego" loading="lazy"></a>` : ""}${esc(m.texto)}</div>`).join("")
  : `<p class="ayuda">Aquí verás los mensajes de Teacher Diego. También le puedes escribir tus dudas.</p>`);
async function abrirMensajes() {
  const d = $("#dlg-mensajes");
  $("#hilo-msj").innerHTML = `<p class="ayuda">Cargando…</p>`;
  d.showModal();
  try {
    const r = await api("/api/mensajes");
    $("#hilo-msj").innerHTML = pintarHilo(r.mensajes);
    $("#hilo-msj").scrollTop = 1e6;
    $("#badge-msj").hidden = true;
  } catch (e) { $("#hilo-msj").innerHTML = `<p>${esc(e.message)}</p>`; }
}
$("#btn-mensajes").addEventListener("click", abrirMensajes);
$("#f-msj").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = e.target.querySelector("button"); btn.disabled = true;
  try {
    const r = await api("/api/mensajes", { metodo: "POST", datos: { texto: e.target.texto.value } });
    e.target.reset();
    $("#hilo-msj").innerHTML = pintarHilo(r.mensajes); $("#hilo-msj").scrollTop = 1e6;
    aviso("Mensaje enviado ✓");
  } catch (err) { aviso(err.message); } finally { btn.disabled = false; }
});
