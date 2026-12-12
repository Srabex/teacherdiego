// Mensaje de seguimiento para los prospectos del examen de ubicación (12 dic 2026, pedido de Diego).
// El botón de WhatsApp en panel → Prospectos abre la conversación con este mensaje ya escrito, según su resultado:
//   0–39 %  → Básico desde el inicio
//   40–79 % → reforzar con Básico + Intermedio (combo)
//   80–100% → ya casi tiene el Básico: directo al Intermedio
// Diego lo revisa en WhatsApp antes de mandarlo. Se usa en el panel (admin.js) y en las pruebas.

const DOMINIO = "teacherdiego.com";
const pesos = (n) => `$${Number(n).toLocaleString("es-MX")}`;

export function rangoSeguimiento(pct) {
  if (pct >= 80) return "intermedio";
  if (pct >= 40) return "combo";
  return "basico";
}

export function mensajeSeguimiento({ nombre, pct, precios = {} }) {
  const n = String(nombre || "").trim().split(/\s+/)[0] || "";
  const hola = `Hola${n ? ` ${n}` : ""}, soy Teacher Diego 👋 Vi tu examen de ubicación: sacaste ${pct}%.`;
  const nivel = precios.nivel || 400;
  const combo = precios.combo || nivel * 1.5;
  switch (rangoSeguimiento(pct)) {
    case "intermedio":
      return `${hola} ¡Prácticamente ya terminaste el Básico! 💪 Lo que sigue para ti es el Intermedio: 12 temas con clase grabada, actividades, examen y tu manual como libro digital. Es un solo pago de ${pesos(nivel)} y tienes acceso por un año. Vente al Intermedio, aquí te inscribes: ${DOMINIO}/entrar?nivel=intermedio`;
    case "combo":
      return `${hola} ¡Vas muy bien! 🙌 Ya tienes bases, pero todavía hay cosas que se te escapan, así que lo mejor es reforzar los dos niveles: con Básico + Intermedio llenas esos huecos y subes sin batallar. Los dos por ${pesos(combo)} en lugar de ${pesos(nivel * 2)}, con acceso por un año. Aquí te inscribes: ${DOMINIO}/entrar?nivel=combo`;
    default:
      return `${hola} ¡Gracias por hacerlo sin traductor! Vi que te fallaron varias cosas de la base del inglés, y es normal: justo eso es lo que vemos en el Básico, tema por tema, con clase grabada, actividades y examen. Es un solo pago de ${pesos(nivel)} y tienes acceso por un año. ¿Empezamos? Aquí te inscribes: ${DOMINIO}/entrar?nivel=basico`;
  }
}
