// Examen de ubicación gratis: las preguntas vienen del Worker sin respuestas; el Worker califica.
import { $, $$, api, esc, pesos, ligaWA, LOGO } from "./comun.js";
import { RESULTADO, bajarTarjeta } from "./tarjeta-ubicacion.js";

$("#logo").innerHTML = `${LOGO}<span><b>Teacher Diego</b><small>Inglés fácil y rápido</small></span>`;
let preguntas = [];
let publico = { whatsapp: "", pago_en_linea: false, precios: { nivel: 400, combo: 600 } };
api("/api/publico").then((p) => { publico = p; }).catch(() => {});
// 23 dic 2026: si ya entró con su correo, sus datos ya van llenos.
api("/api/yo").then((y) => {
  if ($("#ub-nombre") && !$("#ub-nombre").value) $("#ub-nombre").value = y.nombre_completo || "";
  if ($("#ub-correo") && !$("#ub-correo").value) $("#ub-correo").value = y.correo || "";
  if ($("#ub-wa") && !$("#ub-wa").value) $("#ub-wa").value = y.mi_whatsapp || "";
}).catch(() => {});

// 10 dic 2026 (Diego): para hacer el examen primero se registran (nombre, correo y WhatsApp obligatorios).
let datos = null;
$("#empezar").addEventListener("click", () => {
  $("#inicio").hidden = true; $("#datos").hidden = false; window.scrollTo(0, 0);
  $("#ub-nombre").focus();
});

$("#datos").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  const err = (m) => { $("#error-datos").textContent = m; $("#error-datos").hidden = false; };
  if (String(f.nombre).trim().length < 2) return err("Escribe tu nombre.");
  if (String(f.whatsapp).replace(/\D/g, "").length < 10) return err("Tu WhatsApp debe tener 10 dígitos.");
  $("#error-datos").hidden = true;
  datos = f;
  // Para que al comprar no vuelva a escribir sus datos (11 dic 2026): /entrar los rellena.
  try { sessionStorage.setItem("td_reg", JSON.stringify({ nombre: f.nombre, correo: f.correo, whatsapp: f.whatsapp })); } catch {}
  const btn = e.submitter; btn.disabled = true;
  try {
    preguntas = (await api("/api/ubicacion")).preguntas;
    $("#preguntas").innerHTML = preguntas.map((p, i) => `
      <div class="pregunta"><fieldset>
        <legend><small>Pregunta ${i + 1} de ${preguntas.length}</small>${esc(p.q)}</legend>
        ${p.ops.map((o, j) => `<label><input type="radio" name="${p.id}" value="${j}"> ${esc(o)}</label>`).join("")}
        <label class="no-se"><input type="radio" name="${p.id}" value="-1"> Aún no lo sé</label>
      </fieldset></div>`).join("");
    $("#datos").hidden = true; $("#examen").hidden = false;
    contar(); window.scrollTo(0, 0);
    arrancarReloj();
  } catch (e2) { err(e2.message); btn.disabled = false; }
});

// 14 dic 2026 (Diego): 10 minutos para contestar, para que no les dé tiempo de preguntarle a la IA.
// Al acabarse se manda solo lo que lleve; lo que no contestó cuenta como error. Si recarga la página, el tiempo sigue corriendo.
const MINUTOS = 10;
let relojTimer = null, enviado = false;
function arrancarReloj() {
  const clave = `td_ub_inicio_${String(datos.correo || "").toLowerCase()}`;
  let inicio = Number(sessionStorage.getItem(clave)) || 0;
  if (!inicio || Date.now() - inicio > MINUTOS * 60000 * 3) { inicio = Date.now(); try { sessionStorage.setItem(clave, String(inicio)); } catch {} }
  const fin = inicio + MINUTOS * 60000;
  const tic = () => {
    const quedan = Math.max(0, fin - Date.now());
    const m = Math.floor(quedan / 60000), sg = Math.floor((quedan % 60000) / 1000);
    $("#reloj").textContent = `⏱ Te quedan ${m}:${String(sg).padStart(2, "0")}`;
    $("#reloj").classList.toggle("poco", quedan < 60000);
    if (quedan <= 0) {
      clearInterval(relojTimer);
      if (enviado) return;
      $$("#preguntas input").forEach((x) => { x.disabled = true; });
      $("#faltan").textContent = "⏱ Se acabó el tiempo. Calificamos lo que alcanzaste a contestar.";
      $("#faltan").hidden = false;
      respuestas = Object.fromEntries($$("#preguntas input:checked").map((x) => [x.name, Number(x.value)]));
      enviar($("#examen button[type=submit]"));
    }
  };
  tic(); relojTimer = setInterval(tic, 1000);
}

function contar() {
  const n = new Set($$("#preguntas input:checked").map((x) => x.name)).size;
  $("#cuenta").textContent = `${n} / ${preguntas.length}`;
  $("#barra").style.setProperty("--p", `${(100 * n) / preguntas.length}%`);
  return n;
}
$("#preguntas").addEventListener("change", contar);

let respuestas = {};
$("#examen").addEventListener("submit", (e) => {
  e.preventDefault();
  const faltan = preguntas.length - contar();
  if (faltan) {
    const primera = preguntas.find((p) => !document.querySelector(`input[name="${p.id}"]:checked`));
    $("#faltan").textContent = `Te ${faltan === 1 ? "falta 1 pregunta" : `faltan ${faltan} preguntas`}. Si no sabes, elige la que creas.`;
    $("#faltan").hidden = false;
    document.querySelector(`input[name="${primera.id}"]`).closest(".pregunta").scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }
  respuestas = Object.fromEntries($$("#preguntas input:checked").map((x) => [x.name, Number(x.value)]));
  enviar(e.submitter);
});

async function enviar(btn) {
  enviado = true; clearInterval(relojTimer); $("#reloj").hidden = true;
  btn.disabled = true; $("#error-envio").hidden = true;
  try {
    const q = new URLSearchParams(location.search);
    const r = await api("/api/ubicacion", { metodo: "POST", datos: { ...datos, respuestas, origen: q.get("utm_source") || document.referrer.slice(0, 60) } });
    $("#examen").hidden = true;
    pintar(r, datos);
  } catch (err) {
    $("#error-envio").textContent = err.message; $("#error-envio").hidden = false; btn.disabled = false; enviado = false;
  }
}

/** Liga para comprar: con Mercado Pago conectado va a crear cuenta y pagar; si no, a WhatsApp. */
function ligaCompra(que, msg) {
  if (!publico.pago_en_linea && !publico.transferencia && publico.whatsapp) return { href: ligaWA(publico.whatsapp, msg), externo: true };
  return { href: `/entrar?registro=1&nivel=${que}`, externo: false };
}
const boton = (clase, texto, l) => `<a class="btn ${clase}" href="${l.href}" ${l.externo ? 'target="_blank" rel="noopener"' : ""}>${texto}</a>`;

// 3 resultados (10 dic 2026, Diego): mal = Básico, más o menos = Básico-Intermedio, casi todo bien = Intermedio. Nunca Avanzado.

function pintar(r, datos) {
  const R = RESULTADO[r.nivel] || RESULTADO.basico;
  const color = (p) => (p >= 0.8 ? "var(--verde)" : p >= 0.6 ? "var(--ambar)" : "var(--rojo)");
  const resumen = `Soy ${datos.nombre}. Hice el examen de ubicación: ${r.aciertos}/${r.total} (${r.porcentaje}%). Me recomendó ${R.rec}.`;
  const P = publico.precios;
  $("#resultado").innerHTML = `
    <div class="res-cab">
      <span class="kicker">Tu resultado</span>
      <div class="res-num"><b>${r.porcentaje}%</b><span>${r.aciertos} de ${r.total} correctas</span></div>
      <h1>${R.titulo}</h1>
      <p>${R.sub}</p>
    </div>
    <p class="enviado">${r.correo_enviado ? `✓ ${esc(r.nombre)}, te mandamos tu resultado a <b>${esc(datos.correo)}</b> (revisa también en spam o promociones).` : `${esc(r.nombre)}, guarda tu resultado con el botón de abajo.`}</p>
    <div class="areas"><h2>Cómo te fue en cada tema</h2>
      ${r.areas.map((a) => `<div class="area"><span>${esc(a.nombre)}</span><span class="b"><i style="width:${(100 * a.aciertos) / a.total}%;background:${color(a.aciertos / a.total)}"></i></span><span>${a.aciertos}/${a.total}</span></div>`).join("")}
      ${r.repasar.length > 4 ? `<p class="ayuda" style="margin:12px 0 0">Te conviene reforzar casi todos los temas: justo lo que ves en el Básico, paso a paso.</p>`
        : r.repasar.length ? `<p class="ayuda" style="margin:12px 0 0">Te conviene reforzar: <b>${r.repasar.map(esc).join(", ")}</b>.</p>` : ""}
    </div>
    ${r.errores?.length ? `<div class="errores"><h2>En qué te equivocaste</h2>
      <p class="ayuda" style="margin:0 0 10px">Para que sepas qué repasar. Todo esto lo aprendes en el Básico.</p>
      ${r.errores.map((e) => `<div class="error"><div class="q">${esc(e.q)}</div>
        <div class="tuya">✗ Tu respuesta: <b>${e.tuya ? esc(e.tuya) : "sin contestar"}</b></div>
        <div class="tema">📘 Lo aprendes en el <b>${esc(e.tema)}</b> del Básico</div></div>`).join("")}
    </div>` : ""}
    ${r.nivel === "intermedio" ? `<div class="oferta">
      <span class="kicker">Recomendación de Teacher Diego</span>
      <h2>Entra directo al Intermedio</h2>
      <p>Ya dominas las bases. Si quieres repasarlas, llévate también el Básico a mitad de precio: ahí está el tronco de todo el método.</p>
      <div class="fila-btns">
        ${boton("btn-rojo", `Quiero el Intermedio · ${pesos(P.nivel)}`, ligaCompra("intermedio", "Hice el examen de ubicación y quiero el nivel Intermedio."))}
        ${boton("btn-claro", `Intermedio + Básico de repaso · ${pesos(P.combo || P.nivel * 1.5)}`, ligaCompra("combo", "Hice el examen de ubicación y quiero el Intermedio + el Básico a mitad de precio."))}
      </div>
    </div>` : r.nivel === "basico_intermedio" ? `<div class="oferta">
      <span class="kicker">Recomendación de Teacher Diego</span>
      <h2>Básico para reforzar + Intermedio</h2>
      <p>Empieza por el Básico para que las bases queden firmes y, cuando lo termines, sigue con el Intermedio. Llévate los dos con el Básico a mitad de precio.</p>
      <div class="precio">${pesos(P.combo || P.nivel * 1.5)} <s>${pesos(P.nivel * 2)}</s></div>
      <div class="fila-btns">
        ${boton("btn-rojo", "Quiero los dos", ligaCompra("combo", "Hice el examen de ubicación y quiero el Básico + el Intermedio."))}
        ${boton("btn-claro", `Solo el Básico · ${pesos(P.nivel)}`, ligaCompra("basico", "Hice el examen de ubicación y quiero empezar el Básico."))}
      </div>
    </div>` : `<div class="oferta">
      <span class="kicker">Tu siguiente paso</span>
      <h2>Nivel Básico · el método Teacher Diego</h2>
      <p>12 temas + clase de introducción, cada uno con su clase grabada, 3 actividades y examen por tema, tu manual como libro digital y el examen final. Acceso por un año.</p>
      <div class="precio">${pesos(P.nivel)} <small style="font:500 .9rem Poppins;color:var(--gris)">pago único</small></div>
      <div class="fila-btns">${boton("btn-rojo", "Empezar el Básico", ligaCompra("basico", "Hice el examen de ubicación y quiero empezar el Básico."))}</div>
    </div>`}
    <div class="res-mas">
      <button class="btn btn-claro" id="bajar">Descargar mi resultado (imagen)</button>
      ${publico.whatsapp ? `<a class="btn btn-wa" target="_blank" rel="noopener" href="${ligaWA(publico.whatsapp, resumen)}">Mandarle mi resultado a Teacher Diego</a>` : ""}
      <p class="ayuda" style="margin-top:12px"><a href="/ubicacion">Volver a hacer el examen</a></p>
    </div>`;
  $("#datos").hidden = true; $("#resultado").hidden = false; window.scrollTo(0, 0);
  $("#bajar").addEventListener("click", () => bajarTarjeta(r, datos.nombre));
}
