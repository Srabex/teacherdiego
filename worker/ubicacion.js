// Examen de ubicación GRATIS (sin cuenta): /ubicacion. Pedido por Diego el 30 nov 2026.
// Cubre todo el Básico: personas, verbos, los 3 tiempos × presente/pasado/futuro × positivo/negativo/pregunta,
// The Boss (perfecto continuo), WH, contracciones y el verbo VIP (be) en simple.
// Resultado: SIEMPRE se recomienda el Básico; con calificación alta se ofrece Intermedio + Básico a mitad de precio.
// Nunca se recomienda Avanzado (decisión de Diego). Se califica en el servidor y solo se guarda el resultado (sin datos personales).
import { json, Publico, leerJson, iso, limpiar } from "./util.js";

export const AREAS = {
  personas: "Personas (pronombres)",
  verbos: "Verbos regulares e irregulares",
  simple: "Tiempo simple",
  continuo: "Tiempo continuo",
  perfecto: "Tiempo perfecto",
  boss: "The Boss (perfecto continuo)",
  negativo: "Negativos",
  pregunta: "Preguntas",
  wh: "Preguntas con WH",
  contracciones: "Contracciones",
  be: "Verbo VIP (be)",
};

// [área, pregunta, opciones, índice correcto]
const P = [
  ["personas", "___ am a student.", ["Me", "My", "I", "Mine"], 2],
  ["personas", "Can you help ___? (a mí)", ["I", "me", "my", "mine"], 1],
  ["personas", "The students are doing ___ homework.", ["they", "them", "their", "theirs"], 2],
  ["be", "She ___ a teacher.", ["are", "is", "am", "be"], 1],
  ["be", "We ___ in Cancun last week.", ["was", "are", "were", "be"], 2],
  ["be", "\"¿Estás cansado?\"", ["Do you tired?", "Are you tired?", "You are tired?", "Does you tired?"], 1],
  ["verbos", "El pasado de \"go\" es…", ["goed", "gone", "went", "going"], 2],
  ["verbos", "¿Cuál es un verbo REGULAR?", ["buy", "eat", "play", "write"], 2],
  ["simple", "He ___ English every day.", ["study", "studies", "studying", "is study"], 1],
  ["simple", "They ___ to Canada last year.", ["travel", "travels", "traveled", "will traveled"], 2],
  ["simple", "\"Nosotros comeremos mañana.\"", ["We eat tomorrow.", "We will eat tomorrow.", "We will to eat tomorrow.", "We ate tomorrow."], 1],
  ["negativo", "She ___ like coffee.", ["don't", "doesn't", "isn't", "not"], 1],
  ["negativo", "\"Yo no fui ayer.\"", ["I didn't went yesterday.", "I don't go yesterday.", "I didn't go yesterday.", "I not went yesterday."], 2],
  ["pregunta", "___ you live in Mexico?", ["Do", "Does", "Are", "Is"], 0],
  ["pregunta", "\"¿Él terminó su tarea?\"", ["Did he finished his homework?", "Did he finish his homework?", "Does he finished his homework?", "He did finish his homework?"], 1],
  ["continuo", "I ___ studying right now.", ["am", "is", "are", "was"], 0],
  ["continuo", "They ___ sleeping when you called.", ["was", "are", "were", "will"], 2],
  ["continuo", "\"Ella estará trabajando mañana.\"", ["She will working tomorrow.", "She will be working tomorrow.", "She is working tomorrow.", "She will be work tomorrow."], 1],
  ["negativo", "\"Ellos no están jugando.\"", ["They don't playing.", "They aren't playing.", "They not playing.", "They isn't playing."], 1],
  ["perfecto", "She ___ finished her homework.", ["have", "has", "is", "had been"], 1],
  ["perfecto", "\"Nosotros habíamos comido.\"", ["We have eaten.", "We had eaten.", "We will have eaten.", "We had eat."], 1],
  ["perfecto", "\"¿Has visto esa película?\"", ["Did you seen that movie?", "Have you saw that movie?", "Have you seen that movie?", "Do you have seen that movie?"], 2],
  ["negativo", "\"Yo no he comido.\"", ["I don't have eaten.", "I haven't eaten.", "I didn't eaten.", "I haven't eat."], 1],
  ["perfecto", "By 2030, I ___ learned English. (habré aprendido)", ["have", "had", "will have", "will"], 2],
  ["wh", "___ do you live? I live in Guadalajara.", ["What", "Where", "When", "Who"], 1],
  ["wh", "\"¿Por qué estás feliz?\"", ["Why you are happy?", "Why are you happy?", "Because are you happy?", "How are you happy?"], 1],
  ["wh", "\"¿Qué comiste?\"", ["What did you ate?", "What you ate?", "What did you eat?", "What do you ate?"], 2],
  ["contracciones", "\"They will not\" contraído es…", ["They willn't", "They won't", "They'll not't", "They wont'"], 1],
  ["contracciones", "En \"She's finished\", she's significa…", ["she is", "she has", "she was", "she will"], 1],
  ["boss", "I ___ working here for five years. (he estado trabajando)", ["have", "am", "have been", "had"], 2],
  ["boss", "\"¿Ella ha estado estudiando?\"", ["Has she been studying?", "Have she been studying?", "Does she been studying?", "Is she been studying?"], 0],
  ["boss", "\"Habíamos estado esperando una hora.\"", ["We have been waiting for an hour.", "We had been waiting for an hour.", "We were waited for an hour.", "We had waiting for an hour."], 1],
];

export const PREGUNTAS = P.map(([area, q, ops, ok], i) => ({ id: `u${i + 1}`, area, q, ops, ok }));
export const UMBRAL_INTERMEDIO = 0.85; // 85% o más: puede ir al Intermedio (con el Básico a mitad de precio)

export function calificarUbicacion(respuestas) {
  const areas = {};
  let aciertos = 0;
  for (const p of PREGUNTAS) {
    const a = (areas[p.area] ||= { area: p.area, nombre: AREAS[p.area], aciertos: 0, total: 0 });
    a.total++;
    if (Number(respuestas?.[p.id]) === p.ok) { a.aciertos++; aciertos++; }
  }
  const total = PREGUNTAS.length;
  const pct = aciertos / total;
  const nivel = pct >= UMBRAL_INTERMEDIO ? "intermedio" : "basico";
  const lista = Object.values(areas);
  return {
    aciertos, total, porcentaje: Math.round(pct * 100), nivel,
    areas: lista,
    repasar: lista.filter((a) => a.aciertos / a.total < 0.7).map((a) => a.nombre),
  };
}

export async function rutasUbicacion(request, env, url) {
  if (url.pathname !== "/api/ubicacion") return null;
  if (request.method === "GET") {
    return json({ preguntas: PREGUNTAS.map(({ id, q, ops }) => ({ id, q, ops })) }, 200, { "Cache-Control": "public, max-age=300" });
  }
  if (request.method === "POST") {
    const b = await leerJson(request, 5000);
    const res = calificarUbicacion(b.respuestas || {});
    const origen = limpiar(b.origen, 60) || null;
    await env.DB.prepare("INSERT INTO ubicacion (fecha, aciertos, total, nivel, areas, origen) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(iso(), res.aciertos, res.total, res.nivel, JSON.stringify(res.areas.map((a) => [a.area, a.aciertos, a.total])), origen).run().catch(() => {});
    return json(res);
  }
  throw new Publico("Método no permitido.", 405);
}
