// Examen de ubicación gratis: las preguntas vienen del Worker sin respuestas; el Worker califica.
import { $, $$, api, esc, pesos, ligaWA, LOGO } from "./comun.js";

$("#logo").innerHTML = `${LOGO}<span><b>Teacher Diego</b><small>Inglés fácil y rápido</small></span>`;
let preguntas = [];
let publico = { whatsapp: "", pago_en_linea: false, precios: { nivel: 400, combo: 600 } };
api("/api/publico").then((p) => { publico = p; }).catch(() => {});

$("#empezar").addEventListener("click", async () => {
  $("#empezar").disabled = true;
  try {
    preguntas = (await api("/api/ubicacion")).preguntas;
    $("#preguntas").innerHTML = preguntas.map((p, i) => `
      <div class="pregunta"><fieldset>
        <legend><small>Pregunta ${i + 1} de ${preguntas.length}</small>${esc(p.q)}</legend>
        ${p.ops.map((o, j) => `<label><input type="radio" name="${p.id}" value="${j}"> ${esc(o)}</label>`).join("")}
      </fieldset></div>`).join("");
    $("#inicio").hidden = true; $("#examen").hidden = false;
    contar(); window.scrollTo(0, 0);
  } catch (e) { alert(e.message); $("#empezar").disabled = false; }
});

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
  $("#examen").hidden = true; $("#datos").hidden = false; window.scrollTo(0, 0);
  $("#ub-nombre").focus();
});

$("#datos").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  const btn = e.submitter; btn.disabled = true; $("#error-datos").hidden = true;
  try {
    const q = new URLSearchParams(location.search);
    const r = await api("/api/ubicacion", { metodo: "POST", datos: { ...f, respuestas, origen: q.get("utm_source") || document.referrer.slice(0, 60) } });
    pintar(r, f);
  } catch (err) {
    $("#error-datos").textContent = err.message; $("#error-datos").hidden = false; btn.disabled = false;
  }
});

/** Liga para comprar: con Mercado Pago conectado va a crear cuenta y pagar; si no, a WhatsApp. */
function ligaCompra(que, msg) {
  if (!publico.pago_en_linea && publico.whatsapp) return { href: ligaWA(publico.whatsapp, msg), externo: true };
  return { href: `/entrar?registro=1&nivel=${que}`, externo: false };
}
const boton = (clase, texto, l) => `<a class="btn ${clase}" href="${l.href}" ${l.externo ? 'target="_blank" rel="noopener"' : ""}>${texto}</a>`;

function pintar(r, datos) {
  const alto = r.nivel === "intermedio";
  const color = (p) => (p >= 0.8 ? "var(--verde)" : p >= 0.6 ? "var(--ambar)" : "var(--rojo)");
  const resumen = `Soy ${datos.nombre}. Hice el examen de ubicación: ${r.aciertos}/${r.total} (${r.porcentaje}%). Me recomendó ${alto ? "el Intermedio + Básico" : "el Básico"}.`;
  const P = publico.precios;
  $("#resultado").innerHTML = `
    <div class="res-cab">
      <span class="kicker">Tu resultado</span>
      <div class="res-num"><b>${r.porcentaje}%</b><span>${r.aciertos} de ${r.total} correctas</span></div>
      <h1>${alto ? "¡Muy bien! Puedes entrar al Intermedio" : r.porcentaje >= 60 ? "Vas bien: tu lugar es el Básico" : "Empieza por el Básico: es justo para ti"}</h1>
      <p>${alto ? "Dominas la mayor parte de la estructura del inglés." : "En el Básico vas a dominar la estructura del inglés paso a paso, con el método Teacher Diego."}</p>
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
    ${alto ? `<div class="oferta">
      <span class="kicker">Recomendación de Teacher Diego</span>
      <h2>Intermedio + el Básico a mitad de precio</h2>
      <p>Aunque ya sepas, en el Básico está el tronco de todo el método: 12 temas que te van a dar seguridad para hablar. Llévate los dos.</p>
      <div class="precio">${pesos(P.combo || P.nivel * 1.5)} <s>${pesos(P.nivel * 2)}</s></div>
      <div class="fila-btns">
        ${boton("btn-rojo", "Quiero los dos", ligaCompra("combo", "Hice el examen de ubicación y quiero el Intermedio + el Básico a mitad de precio."))}
        ${boton("btn-claro", `Solo el Intermedio · ${pesos(P.nivel)}`, ligaCompra("intermedio", "Hice el examen de ubicación y quiero el nivel Intermedio."))}
      </div>
    </div>` : `<div class="oferta">
      <span class="kicker">Tu siguiente paso</span>
      <h2>Nivel Básico · el manual Teacher Diego</h2>
      <p>12 temas con su clase grabada, 3 actividades y examen por tema, tu manual como libro digital y el examen final. Tuyo para siempre.</p>
      <div class="precio">${pesos(P.nivel)} <small style="font:500 .9rem Poppins;color:var(--gris)">pago único</small></div>
      <div class="fila-btns">${boton("btn-rojo", "Empezar el Básico", ligaCompra("basico", "Hice el examen de ubicación y quiero empezar el Básico."))}
        <a class="btn btn-claro" href="/#clase-gratis">Ver la clase gratis</a></div>
    </div>`}
    <div class="res-mas">
      <button class="btn btn-claro" id="bajar">Descargar mi resultado (imagen)</button>
      ${publico.whatsapp ? `<a class="btn btn-wa" target="_blank" rel="noopener" href="${ligaWA(publico.whatsapp, resumen)}">Mandarle mi resultado a Teacher Diego</a>` : ""}
      <p class="ayuda" style="margin-top:12px"><a href="/ubicacion">Volver a hacer el examen</a></p>
    </div>`;
  $("#datos").hidden = true; $("#resultado").hidden = false; window.scrollTo(0, 0);
  $("#bajar").addEventListener("click", () => bajarImagen(r, datos.nombre));
}

/** Tarjeta de resultado en PNG (1080×1350) con la marca, hecha en el navegador. */
async function bajarImagen(r, nombre) {
  await document.fonts.ready;
  const c = document.createElement("canvas");
  c.width = 1080; c.height = 1350;
  const x = c.getContext("2d");
  const W = 1080, M = 80;
  x.fillStyle = "#13233F"; x.fillRect(0, 0, W, 1350);
  // logo: dos flechas
  const flecha = (dx, color) => { x.fillStyle = color; x.beginPath(); x.moveTo(dx, 70); x.lineTo(dx + 30, 70); x.lineTo(dx + 60, 110); x.lineTo(dx + 30, 150); x.lineTo(dx, 150); x.lineTo(dx + 30, 110); x.closePath(); x.fill(); };
  flecha(M, "#6C97E8"); flecha(M + 38, "#E8364A");
  x.fillStyle = "#fff"; x.font = "700 34px Poppins, sans-serif"; x.fillText("TEACHER DIEGO", M + 120, 108);
  x.fillStyle = "#E8364A"; x.font = "700 17px Poppins, sans-serif"; x.fillText("INGLÉS FÁCIL Y RÁPIDO", M + 120, 136);
  x.fillStyle = "#C9D3E6"; x.font = "500 30px Poppins, sans-serif"; x.fillText(`Examen de ubicación · ${nombre}`.slice(0, 48), M, 240);
  x.fillStyle = "#fff"; x.font = "700 150px Lora, Georgia, serif"; x.fillText(`${r.porcentaje}%`, M, 400);
  x.fillStyle = "#C9D3E6"; x.font = "500 30px Poppins, sans-serif"; x.fillText(`${r.aciertos} de ${r.total} correctas`, M, 450);
  const alto = r.nivel === "intermedio";
  x.fillStyle = "#fff"; x.font = "700 46px Lora, Georgia, serif";
  x.fillText(alto ? "Puedes entrar al Intermedio" : "Tu lugar: el nivel Básico", M, 535);
  // áreas
  let y = 610;
  x.font = "500 27px Poppins, sans-serif";
  for (const a of r.areas) {
    const p = a.aciertos / a.total;
    x.fillStyle = "#E6ECF7"; x.fillText(a.nombre, M, y);
    x.fillStyle = "rgba(255,255,255,.14)"; x.fillRect(640, y - 16, 260, 14);
    x.fillStyle = p >= 0.8 ? "#3CCB7F" : p >= 0.6 ? "#F2B544" : "#E8364A"; x.fillRect(640, y - 16, 260 * p, 14);
    x.fillStyle = "#fff"; x.textAlign = "right"; x.fillText(`${a.aciertos}/${a.total}`, W - M, y); x.textAlign = "left";
    y += 52;
  }
  x.fillStyle = "#6C97E8"; x.font = "700 26px Poppins, sans-serif"; x.fillText("TEACHERDIEGO.COM", M, 1290);
  const a = document.createElement("a");
  a.download = `Resultado examen de ubicacion - ${nombre}.png`;
  a.href = c.toDataURL("image/png");
  a.click();
}
