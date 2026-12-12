// Imagen de bienvenida / cortesía para mandar por WhatsApp (PNG 1080×1350 con la marca), hecha en el navegador.
// 12 dic 2026 (idea de Sebas): Diego la saca desde la ficha del alumno y se la manda con el mensaje de acceso.

const ESTILO_NIVEL = {
  basico: { fondo: "#F6F2EA", lomo: "#2148A0", texto: "#13233F", sub: "12 temas · el tronco del método" },
  intermedio: { fondo: "#2148A0", lomo: "#6C97E8", texto: "#FFFFFF", sub: "12 temas · para pulirlo" },
  avanzado: { fondo: "#0B172B", lomo: "#E8364A", texto: "#FFFFFF", sub: "para dominarlo" },
};
const NOMBRE_NIVEL = { basico: "Básico", intermedio: "Intermedio", avanzado: "Avanzado" };

/** Parte un texto en líneas que quepan en `ancho` px con la fuente actual. */
function lineas(x, txt, ancho) {
  const out = []; let l = "";
  for (const p of String(txt).split(" ")) {
    const prueba = l ? `${l} ${p}` : p;
    if (x.measureText(prueba).width > ancho && l) { out.push(l); l = p; } else l = prueba;
  }
  if (l) out.push(l);
  return out;
}

function rect(x, X, Y, W, H, r) {
  x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r);
  x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath();
}

/**
 * @param {{nombre:string, correo:string, niveles:string[], cortesia:boolean}} d
 *   cortesia=true → "Tienes una cortesía de Teacher Diego"; si no, bienvenida con su acceso.
 */
export async function bajarTarjetaCortesia(d) {
  await Promise.all(["700 34px Poppins", "500 30px Poppins", "600 30px Poppins", "700 90px Lora", "italic 500 40px Lora"]
    .map((f) => document.fonts.load(f).catch(() => {})));
  await document.fonts.ready;
  const W = 1080, H = 1350, M = 80;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d");
  x.fillStyle = "#13233F"; x.fillRect(0, 0, W, H);
  // brillo suave arriba a la derecha
  const g = x.createRadialGradient(W - 120, 160, 10, W - 120, 160, 620);
  g.addColorStop(0, "rgba(108,151,232,.28)"); g.addColorStop(1, "rgba(108,151,232,0)");
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // confeti
  const conf = [[860, 250, "#E8364A", 0.5], [960, 360, "#6C97E8", -0.4], [790, 380, "#F6F2EA", 0.9], [990, 200, "#F2B544", 0.2], [700, 250, "#F2B544", -0.3], [900, 130, "#6C97E8", 0.7]];
  for (const [cx, cy, col, rot] of conf) { x.save(); x.translate(cx, cy); x.rotate(rot); x.fillStyle = col; x.fillRect(-16, -6, 32, 12); x.restore(); }
  // logo
  const flecha = (dx, color) => { x.fillStyle = color; x.beginPath(); x.moveTo(dx, 70); x.lineTo(dx + 30, 70); x.lineTo(dx + 60, 110); x.lineTo(dx + 30, 150); x.lineTo(dx, 150); x.lineTo(dx + 30, 110); x.closePath(); x.fill(); };
  flecha(M, "#6C97E8"); flecha(M + 38, "#E8364A");
  x.fillStyle = "#fff"; x.font = "700 34px Poppins, sans-serif"; x.fillText("TEACHER DIEGO", M + 120, 108);
  x.fillStyle = "#E8364A"; x.font = "700 17px Poppins, sans-serif"; x.fillText("INGLÉS FÁCIL Y RÁPIDO", M + 120, 136);

  const nombre = String(d.nombre || "").trim().split(/\s+/)[0] || "";
  let y = 300;
  x.fillStyle = "#E8364A"; x.font = "700 30px Poppins, sans-serif";
  x.fillText(d.cortesia ? "🎉  ¡FELICIDADES!" : "🎉  ¡BIENVENIDO(A)!", M, y);
  y += 100;
  x.fillStyle = "#fff"; x.font = "700 90px Lora, Georgia, serif";
  for (const l of lineas(x, nombre || "¡Hola!", W - 2 * M)) { x.fillText(l, M, y); y += 96; }
  y += 6;
  x.fillStyle = "#C9D3E6"; x.font = "500 40px Poppins, sans-serif";
  const frase = d.cortesia
    ? `Tienes una cortesía de Teacher Diego para ${d.niveles.length > 1 ? "estos niveles" : "este nivel"}:`
    : `Ya tienes acceso a ${d.niveles.length > 1 ? "estos niveles" : "este nivel"}:`;
  for (const l of lineas(x, frase, W - 2 * M)) { x.fillText(l, M, y); y += 52; }
  y += 24;

  // niveles como "libros"
  const altoNivel = d.niveles.length > 2 ? 104 : 120;
  for (const n of d.niveles) {
    const e = ESTILO_NIVEL[n] || ESTILO_NIVEL.basico;
    x.fillStyle = e.fondo; rect(x, M, y, W - 2 * M, altoNivel, 18); x.fill();
    if (n === "avanzado") { x.strokeStyle = "rgba(255,255,255,.25)"; x.lineWidth = 2; x.stroke(); }
    x.save(); rect(x, M, y, W - 2 * M, altoNivel, 18); x.clip(); x.fillStyle = e.lomo; x.fillRect(M, y, 22, altoNivel); x.restore();
    x.fillStyle = e.texto; x.font = "700 46px Lora, Georgia, serif"; x.fillText(`Nivel ${NOMBRE_NIVEL[n] || n}`, M + 56, y + altoNivel / 2 + 4);
    x.globalAlpha = 0.75; x.font = "500 24px Poppins, sans-serif"; x.fillText(e.sub, M + 56, y + altoNivel / 2 + 38); x.globalAlpha = 1;
    x.font = "700 44px Poppins, sans-serif"; x.textAlign = "right"; x.fillText("✓", W - M - 36, y + altoNivel / 2 + 16); x.textAlign = "left";
    y += altoNivel + 22;
  }

  // cómo entrar
  y = Math.max(y + 60, 1010);
  x.fillStyle = "#fff"; x.font = "italic 500 40px Lora, Georgia, serif"; x.fillText("Te esperamos pronto.", M, y);
  y += 62;
  x.fillStyle = "#C9D3E6"; x.font = "500 28px Poppins, sans-serif"; x.fillText("Entra en teacherdiego.com/entrar con tu correo:", M, y);
  y += 48;
  x.fillStyle = "#6C97E8"; x.font = "600 30px Poppins, sans-serif";
  let correo = String(d.correo || "");
  while (correo.length > 4 && x.measureText(correo).width > W - 2 * M) correo = `${correo.slice(0, -2)}…`;
  x.fillText(correo, M, y);

  x.fillStyle = "#6C97E8"; x.font = "700 26px Poppins, sans-serif"; x.fillText("TEACHERDIEGO.COM", M, 1290);
  const a = document.createElement("a");
  a.download = `${d.cortesia ? "Cortesia" : "Bienvenida"} Teacher Diego - ${d.nombre}.png`;
  a.href = c.toDataURL("image/png");
  a.click();
}
