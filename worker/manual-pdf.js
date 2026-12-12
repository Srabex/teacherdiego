// Manual PDF original de Diego con el nombre y correo del alumno al pie de cada hoja.
// El PDF ya trae un hueco de espacios de largo fijo (herramientas/preparar-manual.py); aquí solo se escriben esos bytes.
import * as basico from "./manuales/basico.js";
import * as intermedio from "./manuales/intermedio.js";

const MANUALES = { basico, intermedio };
const cache = {};

export const hayPdf = (nivel) => !!MANUALES[nivel];

/** Texto → bytes WinAnsi (Latin-1) escapados para un string de PDF; lo que no cabe en Latin-1 se vuelve "?". */
function bytesPdf(texto) {
  const out = [];
  for (const ch of texto) {
    let c = ch.codePointAt(0);
    if (ch === "·") c = 0xb7;
    else if (c > 255 || c < 32) c = 63;
    if (c === 40 || c === 41 || c === 92) out.push(92); // ( ) \ se escapan
    out.push(c);
  }
  return out;
}

export function manualPdf(nivel, nombre, correo) {
  const m = MANUALES[nivel];
  if (!m) return null;
  if (!cache[nivel]) cache[nivel] = Uint8Array.from(atob(m.PDF), (c) => c.charCodeAt(0));
  const pdf = cache[nivel].slice();
  let texto = `Uso personal de ${nombre} (${correo}) · Prohibido compartir · teacherdiego.com`;
  let b = bytesPdf(texto);
  while (b.length > m.LARGO) { texto = texto.slice(0, -1); b = bytesPdf(texto); }
  for (let i = 0; i < m.LARGO; i++) pdf[m.HUECO + i] = i < b.length ? b[i] : 32;
  return pdf;
}
