// Examen de ubicación GRATIS (sin cuenta): /ubicacion. Pedido por Diego el 30 nov 2026.
// Cubre todo el Básico: personas, verbos, los 3 tiempos × presente/pasado/futuro × positivo/negativo/pregunta,
// The Boss (perfecto continuo), WH, contracciones y el verbo VIP (be) en simple.
// Resultado en 3 niveles (10 dic 2026, Diego): mal = Básico, más o menos = Básico-Intermedio (Básico para reforzar
// y luego Intermedio), casi todo bien = Intermedio (directo, o con el Básico de repaso). Nunca Avanzado. Se califica en el servidor.
// Para hacer el examen se registran ANTES (nombre, correo y WhatsApp obligatorios): se guarda como prospecto con
// todas sus respuestas (panel → Prospectos, Diego ve en qué falló cada quien) y se le manda su resultado por correo.
import { json, Publico, leerJson, iso, limpiar, correoValido, whatsapp, esc, sha } from "./util.js";
import { enviarCorreo } from "./correo.js";

const MAX_POR_CORREO_DIA = 5;
const MAX_POR_IP_DIA = 25;

export const AREAS = {
  estructura: "Estructura del inglés",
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

// Dónde se aprende cada área en el Básico (para decirle al prospecto en qué tema lo ve). 10 dic 2026.
export const TEMA_DE_AREA = {
  estructura: "Tema 1 · Estructura del inglés",
  personas: "Tema 2 · Personas", verbos: "Tema 3 · Verbos", simple: "Tema 4 · Simple", continuo: "Tema 5 · Continuo",
  perfecto: "Tema 6 · Perfecto", negativo: "Tema 7 · Negativos", pregunta: "Tema 8 · Preguntas sí/no", wh: "Tema 9 · WH",
  contracciones: "Tema 10 · Contracciones", be: "Tema 11 · Verbo VIP (Be)", boss: "Tema 12 · The Boss",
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

/** "No sé" (11 dic 2026, idea de una alumna): cuenta como error y no deja atinarle al azar. */
export const NO_SE = -1;
// 14 dic 2026 (Diego): 36 preguntas, 3 por cada tema del Básico. Se quitaron u23 y u24 (sobraban en negativos y perfecto)
// y se agregaron u33–u38 (Tema 1 estructura, verbos, preguntas sí/no, contracciones). Los ids viejos no cambian,
// para que las respuestas guardadas de exámenes anteriores se sigan leyendo bien en el panel.
const NUEVAS = {
  u33: ["estructura", "\"She is dancing at the party.\" ¿Qué tiempo es?", ["Simple", "Continuo", "Perfecto", "Futuro"], 1],
  u34: ["estructura", "\"We have seen that movie.\" ¿Qué tiempo es?", ["Simple", "Continuo", "Perfecto", "Pasado"], 2],
  u35: ["estructura", "\"Yo como pizza\" en inglés es…", ["I am eating pizza.", "I eat pizza.", "I have eaten pizza.", "I eating pizza."], 1],
  u36: ["verbos", "El pasado de \"buy\" es…", ["buyed", "bought", "buys", "buying"], 1],
  u37: ["pregunta", "\"¿Ella habla inglés?\"", ["Do she speak English?", "Does she speaks English?", "Does she speak English?", "She speaks English?"], 2],
  u38: ["contracciones", "\"He is not\" contraído es…", ["He isn't", "He amn't", "He not's", "He don't"], 0],
};
const ORIGINALES = Object.fromEntries(P.map((f, i) => [`u${i + 1}`, f]));
const ORDEN = ["u33", "u34", "u35", "u1", "u2", "u3", "u4", "u5", "u6", "u7", "u8", "u36", "u9", "u10", "u11", "u12", "u13", "u14", "u15", "u37",
  "u16", "u17", "u18", "u19", "u20", "u21", "u22", "u25", "u26", "u27", "u28", "u29", "u38", "u30", "u31", "u32"];
export const PREGUNTAS = ORDEN.map((id) => { const [area, q, ops, ok] = NUEVAS[id] || ORIGINALES[id]; return { id, area, q, ops, ok }; });
export const UMBRAL_INTERMEDIO = 0.85; // 85% o más: Intermedio
export const UMBRAL_MEDIO = 0.6; // de 60% a 84%: Básico-Intermedio; menos de 60%: Básico

export function calificarUbicacion(respuestas) {
  const areas = {};
  let aciertos = 0;
  // Errores: la pregunta y lo que contestó, SIN la respuesta correcta (decisión de Sebas y Diego, 10 dic 2026:
  // que sepa en qué falló y en qué tema lo aprende, sin regalar las respuestas del examen).
  const errores = [];
  for (const p of PREGUNTAS) {
    const a = (areas[p.area] ||= { area: p.area, nombre: AREAS[p.area], aciertos: 0, total: 0 });
    a.total++;
    const r = respuestas?.[p.id];
    if (Number(r) === p.ok && r !== null && r !== "" && r !== undefined) { a.aciertos++; aciertos++; }
    else errores.push({ q: p.q, tuya: Number(r) === NO_SE && r !== null && r !== "" ? "Aún no lo sé" : p.ops[Number(r)] ?? null, tema: TEMA_DE_AREA[p.area] });
  }
  const total = PREGUNTAS.length;
  const pct = aciertos / total;
  const nivel = pct >= UMBRAL_INTERMEDIO ? "intermedio" : pct >= UMBRAL_MEDIO ? "basico_intermedio" : "basico";
  const lista = Object.values(areas);
  return {
    aciertos, total, porcentaje: Math.round(pct * 100), nivel,
    areas: lista,
    repasar: lista.filter((a) => a.aciertos / a.total < 0.7).map((a) => a.nombre),
    errores,
  };
}

export async function rutasUbicacion(request, env, url) {
  if (url.pathname !== "/api/ubicacion") return null;
  if (request.method === "GET") {
    return json({ preguntas: PREGUNTAS.map(({ id, q, ops }) => ({ id, q, ops })) }, 200, { "Cache-Control": "public, max-age=300" });
  }
  if (request.method === "POST") {
    const b = await leerJson(request, 5000);
    const nombre = limpiar(b.nombre, 80);
    const correo = correoValido(b.correo);
    if (nombre.length < 2) throw new Publico("Escribe tu nombre para mandarte tu resultado.", 400, "falta_nombre");
    if (!correo) throw new Publico("Revisa tu correo: ahí te mandamos tu resultado.", 400, "falta_correo");
    const wa = whatsapp(b.whatsapp || "");
    if (!wa) throw new Publico("Escribe tu WhatsApp (10 dígitos).", 400, "whatsapp");
    const ip = await sha(`ub:${request.headers.get("CF-Connecting-IP") || "local"}`);
    const desde = iso(-864e5);
    const [porCorreo, porIp] = await Promise.all([
      env.DB.prepare("SELECT COUNT(*) AS n FROM ubicacion WHERE correo = ? AND fecha > ?").bind(correo, desde).first(),
      env.DB.prepare("SELECT COUNT(*) AS n FROM ubicacion WHERE ip = ? AND fecha > ?").bind(ip, desde).first(),
    ]);
    if ((porCorreo?.n || 0) >= MAX_POR_CORREO_DIA || (porIp?.n || 0) >= MAX_POR_IP_DIA) {
      throw new Publico("Ya hiciste el examen varias veces hoy. Vuelve a intentarlo mañana.", 429, "muchos");
    }
    const res = calificarUbicacion(b.respuestas || {});
    const origen = limpiar(b.origen, 60) || null;
    const envio = await enviarCorreo(env, { ...correoResultado(env, nombre, res, url.origin), para: correo }).catch(() => ({ ok: false }));
    const resp = Object.fromEntries(PREGUNTAS.map((p) => [p.id, Number.isInteger(Number(b.respuestas?.[p.id])) && b.respuestas?.[p.id] !== "" && b.respuestas?.[p.id] !== null ? Number(b.respuestas[p.id]) : null]));
    await env.DB.prepare("INSERT INTO ubicacion (fecha, aciertos, total, nivel, areas, origen, nombre, correo, whatsapp, ip, enviado, respuestas) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(iso(), res.aciertos, res.total, res.nivel, JSON.stringify(res.areas.map((a) => [a.area, a.aciertos, a.total])), origen, nombre, correo, wa, ip, envio.ok ? 1 : 0, JSON.stringify(resp)).run();
    return json({ ...res, nombre: nombre.split(" ")[0], correo_enviado: !!envio.ok });
  }
  throw new Publico("Método no permitido.", 405);
}

/** Correo con su resultado: calificación, cada tema con barrita, su recomendación y botones para inscribirse o escribirle a Diego. */
function correoResultado(env, nombre, r, origen) {
  const n = esc(nombre.split(" ")[0]);
  const alto = r.nivel === "intermedio", medio = r.nivel === "basico_intermedio";
  const precio = Number(env.PRECIO_NIVEL) || 400;
  const color = (p) => (p >= 0.8 ? "#1E7B4F" : p >= 0.6 ? "#B7791F" : "#C8102E");
  const filas = r.areas.map((a) => {
    const p = a.aciertos / a.total;
    return `<tr><td style="padding:6px 0;font-size:14px;color:#14254A">${esc(a.nombre)}</td>
      <td style="padding:6px 10px;width:120px"><div style="background:#EDE6D8;border-radius:6px;height:8px"><div style="background:${color(p)};width:${Math.round(p * 100)}%;height:8px;border-radius:6px"></div></div></td>
      <td style="padding:6px 0;text-align:right;font-weight:bold;font-size:14px;color:#14254A">${a.aciertos}/${a.total}</td></tr>`;
  }).join("");
  const cta = alto
    ? { txt: `Quiero el Intermedio ($${precio})`, liga: `${origen}/entrar?registro=1&nivel=intermedio` }
    : medio ? { txt: `Quiero Básico + Intermedio ($${precio + Math.round(precio / 2)})`, liga: `${origen}/entrar?registro=1&nivel=combo` }
    : { txt: `Empezar el Básico ($${precio})`, liga: `${origen}/entrar?registro=1&nivel=basico` };
  const wa = env.WHATSAPP ? `https://wa.me/${env.WHATSAPP}?text=${encodeURIComponent(`Hola Teacher Diego, soy ${nombre}. Hice el examen de ubicación: ${r.aciertos}/${r.total} (${r.porcentaje}%).`)}` : "";
  const titulo = alto ? "¡Muy bien! Puedes entrar al Intermedio" : medio ? "Vas bien: refuerza con el Básico y luego al Intermedio" : "Empieza por el Básico: es justo para ti";
  const html = `<div style="background:#F6F2EA;padding:24px 12px;font-family:Arial,Helvetica,sans-serif">
  <div style="max-width:520px;margin:auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #E5DCCB">
    <div style="background:#13233F;padding:26px 28px;color:#fff">
      <div style="font-weight:bold;letter-spacing:1px;font-size:15px">TEACHER DIEGO</div>
      <div style="color:#E8364A;font-size:11px;letter-spacing:3px;font-weight:bold">INGLÉS FÁCIL Y RÁPIDO</div>
      <p style="margin:22px 0 0;color:#C9D3E6;font-size:14px">Hi ${n}! Este es tu resultado del examen de ubicación:</p>
      <div style="font-size:52px;font-weight:bold;font-family:Georgia,serif;margin:6px 0 0">${r.porcentaje}%</div>
      <div style="color:#C9D3E6;font-size:14px">${r.aciertos} de ${r.total} correctas</div>
      <div style="font-size:21px;font-weight:bold;font-family:Georgia,serif;margin-top:12px">${titulo}</div>
    </div>
    <div style="padding:22px 28px">
      <div style="font-weight:bold;color:#13233F;margin-bottom:6px">Cómo te fue en cada tema</div>
      <table style="width:100%;border-collapse:collapse">${filas}</table>
      ${r.repasar.length > 4 ? `<p style="font-size:13px;color:#5E6677;margin:14px 0 0">Te conviene reforzar casi todos los temas: justo lo que ves en el Básico, paso a paso.</p>`
        : r.repasar.length ? `<p style="font-size:13px;color:#5E6677;margin:14px 0 0">Te conviene reforzar: <b>${r.repasar.map(esc).join(", ")}</b>.</p>` : ""}
      ${r.errores.length ? `<div style="font-weight:bold;color:#13233F;margin:20px 0 6px">En qué te equivocaste</div>
      ${r.errores.slice(0, 12).map((e) => `<div style="border-left:3px solid #C8102E;padding:6px 0 6px 12px;margin:8px 0">
        <div style="font-size:14px;color:#14254A">${esc(e.q)}</div>
        <div style="font-size:13px;color:#C8102E">Tu respuesta: ${e.tuya ? esc(e.tuya) : "sin contestar"}</div>
        <div style="font-size:12px;color:#5E6677">Lo aprendes en el <b>${esc(e.tema)}</b> del Básico</div></div>`).join("")}
      ${r.errores.length > 12 ? `<p style="font-size:13px;color:#5E6677;margin:6px 0 0">…y ${r.errores.length - 12} más. Todo esto lo ves en el Básico.</p>` : ""}` : ""}
      <div style="background:#F6F2EA;border-radius:12px;padding:16px 18px;margin-top:20px">
        <div style="font-weight:bold;color:#13233F;font-size:16px">${alto ? "Recomendación de Teacher Diego: entra directo al Intermedio" : medio ? "Recomendación de Teacher Diego: Básico para reforzar y luego Intermedio" : "Tu siguiente paso: el nivel Básico"}</div>
        <p style="font-size:14px;color:#5E6677;margin:6px 0 0">${alto ? `Ya dominas las bases. Si quieres repasarlas, llévate también el Básico a mitad de precio ($${precio + Math.round(precio / 2)} los dos).` : medio ? "Empieza por el Básico para que las bases queden firmes y luego sigue con el Intermedio. Llévate los dos con el Básico a mitad de precio." : "Te recomendamos empezar desde el inicio para aprender bien las bases: 12 temas + clase de introducción, cada uno con su clase grabada, 3 actividades y examen por tema, tu manual como libro digital y el examen final. Acceso por un año."}</p>
      </div>
      <p style="text-align:center;margin:22px 0 10px"><a href="${cta.liga}" style="background:#C8102E;color:#fff;text-decoration:none;font-weight:bold;padding:13px 24px;border-radius:999px;display:inline-block">${cta.txt}</a></p>
      ${wa ? `<p style="text-align:center;margin:0"><a href="${wa}" style="color:#1F8F4E;font-weight:bold;text-decoration:none">Escríbele a Teacher Diego por WhatsApp</a></p>` : ""}
    </div>
  </div>
  <p style="text-align:center;font-size:11px;color:#8A8F99;margin-top:14px">Recibiste este correo porque hiciste el examen de ubicación en teacherdiego.com · <a href="${origen}/privacidad" style="color:#8A8F99">Aviso de privacidad</a></p>
</div>`;
  const texto = `Hi ${nombre.split(" ")[0]}! Tu resultado del examen de ubicación de Teacher Diego: ${r.porcentaje}% (${r.aciertos} de ${r.total}).
${titulo}.
${r.areas.map((a) => `- ${a.nombre}: ${a.aciertos}/${a.total}`).join("\n")}${r.errores.length ? `\n\nEn qué te equivocaste:\n${r.errores.map((e) => `- ${e.q} Tu respuesta: ${e.tuya || "sin contestar"} (lo aprendes en el ${e.tema} del Básico)`).join("\n")}` : ""}
${cta.txt}: ${cta.liga}${wa ? `\nWhatsApp: ${wa}` : ""}`;
  return { para: null, asunto: `${nombre.split(" ")[0]}, tu resultado: ${r.porcentaje}% · Teacher Diego`, html, texto };
}
