// Mensaje de seguimiento para los prospectos del examen de ubicación (12 dic 2026, pedido de Diego).
// El botón de WhatsApp en panel → Prospectos abre la conversación con el mensaje ya escrito según su resultado.
// Diego edita los 3 mensajes y los cortes en panel → Prospectos → "Mensajes de WhatsApp" (se guardan en meta.seguimiento).
// Etiquetas que se reemplazan solas: {nombre} {porcentaje} {precio} {combo} {liga}
// Se usa en el panel (admin.js), en el Worker (validar) y en las pruebas.

export const DOMINIO = "teacherdiego.com";

export const PLANTILLAS = {
  corte1: 40, // desde aquí: mensaje "medio"
  corte2: 80, // desde aquí: mensaje "alto"
  bajo: "Hola {nombre}, soy Teacher Diego 👋 Vi tu examen de ubicación: sacaste {porcentaje}. ¡Gracias por hacerlo sin traductor! Vi que te fallaron varias cosas de la base del inglés, y es normal: justo eso es lo que vemos en el Básico, tema por tema, con clase grabada, actividades y examen. Es un solo pago de {precio} y tienes acceso por un año. ¿Empezamos? Aquí te inscribes: {liga}",
  medio: "Hola {nombre}, soy Teacher Diego 👋 Vi tu examen de ubicación: sacaste {porcentaje}. ¡Vas muy bien! 🙌 Ya tienes bases, pero todavía hay cosas que se te escapan, así que lo mejor es reforzar los dos niveles: con Básico + Intermedio llenas esos huecos y subes sin batallar. Los dos por {combo} en lugar de {doble}, con acceso por un año. Aquí te inscribes: {liga}",
  alto: "Hola {nombre}, soy Teacher Diego 👋 Vi tu examen de ubicación: sacaste {porcentaje}. ¡Prácticamente ya terminaste el Básico! 💪 Lo que sigue para ti es el Intermedio: 12 temas con clase grabada, actividades, examen y tu manual como libro digital. Es un solo pago de {precio} y tienes acceso por un año. Vente al Intermedio, aquí te inscribes: {liga}",
};

const LIGA = { bajo: "basico", medio: "combo", alto: "intermedio" };
const pesos = (n) => `$${Number(n).toLocaleString("es-MX")}`;

/** Une lo que guardó Diego con lo de fábrica (si falta algo, se usa lo de fábrica). */
export function plantillasDe(guardadas) {
  const g = guardadas && typeof guardadas === "object" ? guardadas : {};
  const out = { ...PLANTILLAS };
  for (const k of ["bajo", "medio", "alto"]) if (typeof g[k] === "string" && g[k].trim()) out[k] = g[k];
  const c1 = Number(g.corte1), c2 = Number(g.corte2);
  if (Number.isInteger(c1) && Number.isInteger(c2) && c1 >= 1 && c2 <= 100 && c1 < c2) { out.corte1 = c1; out.corte2 = c2; }
  return out;
}

export function rangoSeguimiento(pct, p = PLANTILLAS) {
  if (pct >= p.corte2) return "alto";
  if (pct >= p.corte1) return "medio";
  return "bajo";
}

export function mensajeSeguimiento({ nombre, pct, precios = {}, plantillas }) {
  const p = plantillasDe(plantillas);
  const rango = rangoSeguimiento(pct, p);
  const nivel = precios.nivel || 400;
  const combo = precios.combo || nivel * 1.5;
  const datos = {
    nombre: String(nombre || "").trim().split(/\s+/)[0] || "",
    porcentaje: `${pct}%`,
    precio: pesos(nivel),
    combo: pesos(combo),
    doble: pesos(nivel * 2),
    liga: `${DOMINIO}/entrar?nivel=${LIGA[rango]}`,
  };
  return p[rango]
    .replace(/\{(nombre|porcentaje|precio|combo|doble|liga)\}/gi, (_, k) => datos[k.toLowerCase()])
    .replace(/Hola ,/g, "Hola,");
}
