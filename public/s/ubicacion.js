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

$("#examen").addEventListener("submit", async (e) => {
  e.preventDefault();
  const faltan = preguntas.length - contar();
  if (faltan) {
    const primera = preguntas.find((p) => !document.querySelector(`input[name="${p.id}"]:checked`));
    $("#faltan").textContent = `Te ${faltan === 1 ? "falta 1 pregunta" : `faltan ${faltan} preguntas`}. Si no sabes, elige la que creas.`;
    $("#faltan").hidden = false;
    document.querySelector(`input[name="${primera.id}"]`).closest(".pregunta").scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }
  const respuestas = Object.fromEntries($$("#preguntas input:checked").map((x) => [x.name, Number(x.value)]));
  const btn = e.submitter; btn.disabled = true;
  try {
    const r = await api("/api/ubicacion", { metodo: "POST", datos: { respuestas, origen: new URLSearchParams(location.search).get("utm_source") || document.referrer.slice(0, 60) } });
    pintar(r);
  } catch (err) { alert(err.message); btn.disabled = false; }
});

/** Liga para comprar: con Mercado Pago conectado va a crear cuenta y pagar; si no, a WhatsApp. */
function ligaCompra(que, msg) {
  if (!publico.pago_en_linea && publico.whatsapp) return { href: ligaWA(publico.whatsapp, msg), externo: true };
  return { href: `/entrar?registro=1&nivel=${que}`, externo: false };
}
const boton = (clase, texto, l) => `<a class="btn ${clase}" href="${l.href}" ${l.externo ? 'target="_blank" rel="noopener"' : ""}>${texto}</a>`;

function pintar(r) {
  const alto = r.nivel === "intermedio";
  const color = (p) => (p >= 0.8 ? "var(--verde)" : p >= 0.6 ? "var(--ambar)" : "var(--rojo)");
  const resumen = `Hice el examen de ubicación: ${r.aciertos}/${r.total} (${r.porcentaje}%). Me recomendó ${alto ? "el Intermedio + Básico" : "el Básico"}.`;
  const P = publico.precios;
  $("#resultado").innerHTML = `
    <div class="res-cab">
      <span class="kicker">Tu resultado</span>
      <div class="res-num"><b>${r.porcentaje}%</b><span>${r.aciertos} de ${r.total} correctas</span></div>
      <h1>${alto ? "¡Muy bien! Puedes entrar al Intermedio" : r.porcentaje >= 60 ? "Vas bien: tu lugar es el Básico" : "Empieza por el Básico: es justo para ti"}</h1>
      <p>${alto ? "Dominas la mayor parte de la estructura del inglés." : "En el Básico vas a dominar la estructura del inglés paso a paso, con el método Teacher Diego."}</p>
    </div>
    <div class="areas"><h2>Cómo te fue en cada tema</h2>
      ${r.areas.map((a) => `<div class="area"><span>${esc(a.nombre)}</span><span class="b"><i style="width:${(100 * a.aciertos) / a.total}%;background:${color(a.aciertos / a.total)}"></i></span><span>${a.aciertos}/${a.total}</span></div>`).join("")}
      ${r.repasar.length > 4 ? `<p class="ayuda" style="margin:12px 0 0">Te conviene reforzar casi todos los temas: justo lo que ves en el Básico, paso a paso.</p>`
        : r.repasar.length ? `<p class="ayuda" style="margin:12px 0 0">Te conviene reforzar: <b>${r.repasar.map(esc).join(", ")}</b>.</p>` : ""}
    </div>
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
      <p>12 temas con su clase grabada, actividades y examen que puedes repetir, el manual para descargar y un mes de asesorías en vivo.</p>
      <div class="precio">${pesos(P.nivel)} <small style="font:500 .9rem Poppins;color:var(--gris)">pago único</small></div>
      <div class="fila-btns">${boton("btn-rojo", "Empezar el Básico", ligaCompra("basico", "Hice el examen de ubicación y quiero empezar el Básico."))}
        <a class="btn btn-claro" href="/#clase-gratis">Ver la clase gratis</a></div>
    </div>`}
    <div class="res-mas">
      ${publico.whatsapp ? `<a class="btn btn-wa" target="_blank" rel="noopener" href="${ligaWA(publico.whatsapp, resumen)}">Mandarle mi resultado a Teacher Diego</a>` : ""}
      <p class="ayuda" style="margin-top:12px"><a href="/ubicacion">Volver a hacer el examen</a></p>
    </div>`;
  $("#examen").hidden = true; $("#resultado").hidden = false; window.scrollTo(0, 0);
}
