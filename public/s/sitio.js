// Landing: WhatsApp y si ya se puede pagar en línea salen del Worker (/api/publico), que los lee de wrangler.jsonc.
import { $, $$, api, ligaWA } from "./comun.js";

$("#anio").textContent = new Date().getFullYear();

api("/api/publico").then(({ whatsapp, pago_en_linea, clase_en_vivo }) => {
  // Con liga de clase en vivo, el botón de la sección "clase gratis" lleva directo a la clase.
  const enVivo = document.querySelector("#video-gratis [data-wa]");
  if (clase_en_vivo && enVivo) { enVivo.removeAttribute("data-wa"); enVivo.href = "/clase"; enVivo.target = "_blank"; enVivo.rel = "noopener"; enVivo.textContent = "Entrar a la clase en vivo"; }
  for (const a of $$("[data-wa]")) {
    if (whatsapp) { a.href = ligaWA(whatsapp, a.dataset.msg); a.target = "_blank"; a.rel = "noopener"; }
    else if (a.getAttribute("href") === "#") a.hidden = true;
  }
  // Botones de cada nivel: con Mercado Pago conectado van a crear cuenta y pagar; sin él, a WhatsApp.
  if (!pago_en_linea && whatsapp) {
    for (const a of $$("[data-nivel]")) { a.href = ligaWA(whatsapp, a.dataset.msg); a.target = "_blank"; a.rel = "noopener"; }
  }
}).catch(() => {});

// Fotos de "Para quién es": si existe /s/img/<data-foto>.webp se pone; si no, queda la textura de marca.
for (const fig of $$("[data-foto]")) {
  const src = `/s/img/${fig.dataset.foto}.webp`, img = new Image();
  img.onload = () => { const f = fig.querySelector(".foto"); f.style.backgroundImage = `url(${src})`; f.classList.add("con-foto"); };
  img.src = src;
}

// Clase gratis (tema "Easy English"): si ya hay video, se muestra; si no, queda la invitación a la clase en vivo.
api("/api/clase-gratis").then(({ video }) => {
  const caja = $("#video-gratis");
  if (!video || !caja) return;
  caja.innerHTML = `<iframe src="${video.src}" allow="accelerometer; gyroscope; autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen title="Clase gratis · Teacher Diego" loading="lazy"></iframe>`;
}).catch(() => {});
