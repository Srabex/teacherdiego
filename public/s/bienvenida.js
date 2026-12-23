// Mensajes de WhatsApp para alumnos (23 dic 2026, pedido de Diego): él edita la bienvenida y el de cortesía en
// panel → Alumnos → "Mensajes de WhatsApp para alumnos" (se guardan en meta.bienvenida), igual que los de prospectos.
// Etiquetas que se cambian solas: {nombre} {correo} {niveles} {liga}
// Se usa en el panel (admin.js), en el Worker (validar) y en las pruebas.

export const BIENVENIDA = {
  bienvenida: "¡Hola {nombre}! 🎉 Ya tienes acceso {niveles} de Teacher Diego: clases grabadas, actividades, exámenes y tu manual digital.\n\nEntra a {liga} con tu correo {correo} y te llega un código para entrar (revisa también spam o promociones).\n\n¡Bienvenido(a), nos vemos adentro!",
  cortesia: "¡Hola {nombre}! 🎉 Felicidades: te acabas de ganar una cortesía de parte de Teacher Diego. Ya tienes acceso {niveles}.\n\nEntra a {liga} con tu correo {correo} y te llega un código para entrar (revisa también spam o promociones).\n\n¡Te esperamos pronto!",
};
export const CLAVES_BIENVENIDA = ["bienvenida", "cortesia"];

export function bienvenidaDe(guardadas) {
  const g = guardadas && typeof guardadas === "object" ? guardadas : {};
  const out = { ...BIENVENIDA };
  for (const k of CLAVES_BIENVENIDA) if (typeof g[k] === "string" && g[k].trim()) out[k] = g[k];
  return out;
}

/** "al nivel Básico" · "a los niveles Básico e Intermedio" · "a toda la plataforma: Básico, Intermedio y Avanzado". */
export function textoNiveles(nombres, total = false) {
  if (total) return "a toda la plataforma: Básico, Intermedio y Avanzado";
  if (!nombres.length) return "a la plataforma";
  if (nombres.length === 1) return `al nivel ${nombres[0]}`;
  const ultimo = nombres.at(-1), y = /^[iI]/.test(ultimo) ? "e" : "y";
  return `a los niveles ${nombres.slice(0, -1).join(", ")} ${y} ${ultimo}`;
}

export function armarMensaje(plantilla, { nombre, correo, niveles = "", liga = "teacherdiego.com/entrar" }) {
  const datos = { nombre: String(nombre || "").trim().split(/\s+/)[0] || "", correo: correo || "", niveles, liga };
  return String(plantilla)
    .replace(/\{(nombre|correo|niveles|liga)\}/gi, (_, k) => datos[k.toLowerCase()])
    .replace(/¡Hola !/g, "¡Hola!").replace(/Hola ,/g, "Hola,");
}
