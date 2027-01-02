// Página de reto (30 dic 2026, Sebas): /reto/<id>/<código>. El amigo juega sin cuenta, ve su resultado contra el de quien
// lo retó y luego: volver a intentar, retarlo de regreso o hacer el examen de ubicación. No se guarda nada en el servidor.
import { montarPantallaCompleta } from "./pantalla-juego.js";
const d = JSON.parse(document.getElementById("reto-datos").textContent);
const marco = document.getElementById("juego");
const fin = document.getElementById("reto-fin");
const intro = document.querySelector(".reto-intro");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const estrellas = (n) => `<span class="reto-est">${"★".repeat(n)}<i>${"★".repeat(3 - n)}</i></span>`;
// Sin emojis en el texto de WhatsApp: desde la compu (WhatsApp Desktop) llegan como "�".
const wa = (texto) => `https://api.whatsapp.com/send?text=${encodeURIComponent(texto)}`;

const ajustar = () => { marco.style.height = `${Math.max(380, window.innerHeight - marco.getBoundingClientRect().top - window.scrollY - 10)}px`; };
ajustar(); window.addEventListener("resize", ajustar);

const pantalla = montarPantallaCompleta(document.getElementById("juego-caja"), document.getElementById("juego-lleno"));
let mejor = 0;
window.addEventListener("message", (e) => {
  if (e.source !== marco.contentWindow) return;
  const m = e.data || {};
  if (m.origen !== "teacherdiego-juego" || m.evento !== "fin") return;
  const pts = Math.max(0, Math.trunc(Number(m.puntos)) || 0);
  const est = Math.min(3, Math.max(0, Math.trunc(Number(m.estrellas)) || 0));
  mejor = Math.max(mejor, pts);
  pantalla.salir(); // para que vea su marcador contra el de quien lo retó
  const liga = location.origin + location.pathname;
  let titular, retoTxt;
  if (d.nombre && d.puntos) {
    const gano = pts > d.puntos;
    titular = gano
      ? `🏆 ¡Le ganaste a ${esc(d.nombre)}!`
      : pts === d.puntos ? `🤝 ¡Empate con ${esc(d.nombre)}!` : `😅 Te faltaron ${d.puntos - pts} puntos para ganarle a ${esc(d.nombre)}`;
    retoTxt = gano
      ? `${d.nombre}, te gané: hice ${pts} puntos en «${d.titulo}» de Teacher Diego. A ver si me alcanzas: ${liga}`
      : `${d.nombre}, hice ${pts} puntos en «${d.titulo}» de Teacher Diego. Ya casi te alcanzo, la revancha va: ${liga}`;
  } else {
    titular = `🎮 ¡Hiciste ${pts} puntos!`;
    retoTxt = `Hice ${pts} puntos en «${d.titulo}» de Teacher Diego. ¿Me superas? Juega gratis aquí: ${liga}`;
  }
  fin.innerHTML = `
    <h2>${titular}</h2>
    <div class="reto-marcador">
      <div><small>Tú</small><b>${pts}</b>${estrellas(est)}</div>
      ${d.nombre && d.puntos ? `<div><small>${esc(d.nombre)}</small><b>${d.puntos}</b>${estrellas(d.estrellas)}</div>` : ""}
    </div>
    <div class="reto-botones">
      <button class="btn btn-claro" id="otra">🔁 Volver a intentar</button>
      <a class="btn btn-wa" target="_blank" rel="noopener" href="${wa(retoTxt)}">💬 ${d.nombre && d.puntos ? `Retar a ${esc(d.nombre)} de regreso` : "Retar a un amigo"}</a>
    </div>
    ${d.mas_juegos ? `<p style="margin:0 0 12px"><a href="/juegos">🎮 Ver más juegos gratis</a></p>` : ""}
    <a class="reto-examen" href="/ubicacion?utm_source=reto">
      <b>Quiero aprender inglés así →</b>
      <span>Haz tu examen de ubicación gratis · 10 minutos · tu resultado al instante</span>
    </a>`;
  fin.hidden = false; intro.hidden = true;
  document.getElementById("otra").addEventListener("click", () => {
    fin.hidden = true; intro.hidden = false;
    marco.src = `/juegos/${d.id}?n=${Date.now()}`;
    setTimeout(ajustar, 50);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
  setTimeout(ajustar, 50);
});
