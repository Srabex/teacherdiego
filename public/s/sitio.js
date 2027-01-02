// Landing: WhatsApp y si ya se puede pagar en línea salen del Worker (/api/publico), que los lee de wrangler.jsonc.
import { $, $$, api, ligaWA } from "./comun.js";

$("#anio").textContent = new Date().getFullYear();

api("/api/publico").then(({ whatsapp, pago_en_linea, transferencia, clase_en_vivo, tiktok, juegos_gratis }) => {
  // Juegos gratis para todos (2 ene 2027): el botón sale solo si Diego marcó alguno como gratis.
  if (juegos_gratis) for (const a of $$("[data-juegos-gratis]")) a.hidden = false;
  // Botones de TikTok: solo salen si hay liga (var TIKTOK en wrangler.jsonc).
  if (/^https:\/\/(www\.)?tiktok\.com\//.test(tiktok || "")) {
    for (const a of $$("[data-red=tiktok]")) { a.href = tiktok; a.hidden = false; }
    for (const s of $$("[data-red-pie]")) s.hidden = false;
  }
  // Con liga de clase en vivo, el botón de la sección "clase gratis" lleva directo a la clase.
  const enVivo = document.querySelector("#video-gratis [data-wa]");
  if (clase_en_vivo && enVivo) { enVivo.removeAttribute("data-wa"); enVivo.href = "/clase"; enVivo.target = "_blank"; enVivo.rel = "noopener"; enVivo.textContent = "Entrar a la clase en vivo"; }
  for (const a of $$("[data-wa]")) {
    if (whatsapp) { a.href = ligaWA(whatsapp, a.dataset.msg); a.target = "_blank"; a.rel = "noopener"; }
    else if (a.getAttribute("href") === "#") a.hidden = true;
  }
  // Botones de cada nivel: con Mercado Pago conectado van a crear cuenta y pagar; sin él, a WhatsApp.
  if (!pago_en_linea && !transferencia && whatsapp) {
    for (const a of $$("[data-nivel]")) { a.href = ligaWA(whatsapp, a.dataset.msg); a.target = "_blank"; a.rel = "noopener"; }
  }
}).catch(() => {});

// Fotos de "Para quién es" (10 dic 2026): fotos de stock de Unsplash (licencia gratuita de Unsplash, uso comercial,
// sin atribución obligatoria), servidas desde su CDN. Si una no carga, queda la textura de marca.
// Para cambiarlas por fotos propias: poner /s/img/<data-foto>.webp y quitarla de esta lista.
const UNSPLASH = "https://images.unsplash.com/photo-";
const FOTOS = {
  estudiantes: "1758270705317-3ef6142d306f", // Vitaly Gariev · estudiantes alrededor de una laptop
  trabajo: "1758876021772-2684360dfc97", // Vitaly Gariev · mujer trabajando en laptop en oficina
  viajes: "1714235058817-af16a662fe1d", // Eminent Luggage · mujer caminando con maleta
  adultos: "1758612898691-afe3e1d08a0a", // Vitaly Gariev · señor sonriendo frente a su laptop
};
for (const fig of $$("[data-foto]")) {
  const id = FOTOS[fig.dataset.foto];
  const src = id ? `${UNSPLASH}${id}?auto=format&fit=crop&crop=faces,entropy&w=900&h=675&q=70` : `/s/img/${fig.dataset.foto}.webp`;
  const img = new Image();
  img.onload = () => { const f = fig.querySelector(".foto"); f.style.backgroundImage = `url("${src}")`; f.classList.add("con-foto"); };
  img.src = src;
}

// 10 dic 2026 (Diego): ya no hay clase gratis en la portada; el gancho es solo el examen de ubicación.
