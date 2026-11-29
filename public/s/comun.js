// Ayudas compartidas del front (sin dependencias).

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export async function api(ruta, { metodo = "GET", datos } = {}) {
  const res = await fetch(ruta, {
    method: metodo,
    headers: datos ? { "Content-Type": "application/json" } : {},
    body: datos ? JSON.stringify(datos) : undefined,
    credentials: "same-origin",
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = new Error(j.error || "No se pudo completar. Intenta de nuevo.");
    e.codigo = j.codigo; e.status = res.status;
    throw e;
  }
  return j;
}

let t;
export function aviso(texto, ms = 3200) {
  let el = $(".aviso");
  if (!el) { el = document.createElement("div"); el.className = "aviso"; el.setAttribute("role", "status"); document.body.append(el); }
  el.textContent = texto; el.hidden = false;
  clearTimeout(t); t = setTimeout(() => { el.hidden = true; }, ms);
}

export const pesos = (n) => (Number(n) ? `$${Number(n).toLocaleString("es-MX")}` : "$—");

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
export function fechaCorta(f) {
  if (!f) return "—";
  // Fecha con hora (ISO en UTC) → día local de quien la ve; fecha sola (AAAA-MM-DD) → tal cual.
  if (String(f).length > 10) { const t = new Date(f); if (!isNaN(t)) return `${t.getDate()} ${MESES[t.getMonth()]} ${t.getFullYear()}`; }
  const [y, m, d] = String(f).slice(0, 10).split("-").map(Number);
  return `${d} ${MESES[m - 1]} ${y}`;
}

/** Liga de WhatsApp con el origen del mensaje (modelo Luigi's Clean). */
export function ligaWA(numero, msg) {
  const ref = new URLSearchParams(location.search).get("utm_source");
  const base = ref ? `Hola Teacher Diego, vi tu anuncio y vengo de ${location.hostname}.` : `Hola Teacher Diego, vengo de ${location.hostname}.`;
  return `https://wa.me/${numero}?text=${encodeURIComponent(`${base} ${msg || ""}`.trim())}`;
}

/** Marca de agua en mosaico con el correo del alumno (fondo SVG). */
export function marcaDeAgua(texto) {
  const t = esc(texto);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="200"><text x="20" y="120" transform="rotate(-24 180 100)" font-family="Poppins, sans-serif" font-size="15" font-weight="600" fill="#13233F">${t}</text></svg>`;
  return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;
}

export const LOGO = `<svg viewBox="0 0 204 120" aria-hidden="true"><path d="M6 0H62L67.9 8z" fill="#2148A0"/><path d="M6 120H62L67.9 112z" fill="#2148A0"/><path d="M30 30L80.7 25.5 87.3 34.5z" fill="#2148A0"/><path d="M30 90L87.3 85.5 80.7 94.5z" fill="#2148A0"/><path d="M22 60L106 55.5V64.5z" fill="#C8102E" opacity=".5"/><path d="M62 0h44l44 60-44 60H62l44-60z" fill="#2148A0"/><path d="M116 0h44l44 60-44 60h-44l44-60z" fill="#C8102E"/></svg>`;
export const LOGO_OSCURO = `<svg viewBox="0 0 204 120" aria-hidden="true"><path d="M6 0H62L67.9 8z" fill="#6C97E8"/><path d="M6 120H62L67.9 112z" fill="#6C97E8"/><path d="M30 30L80.7 25.5 87.3 34.5z" fill="#6C97E8"/><path d="M30 90L87.3 85.5 80.7 94.5z" fill="#6C97E8"/><path d="M22 60L106 55.5V64.5z" fill="#E8364A" opacity=".5"/><path d="M62 0h44l44 60-44 60H62l44-60z" fill="#6C97E8"/><path d="M116 0h44l44 60-44 60h-44l44-60z" fill="#E8364A"/></svg>`;
