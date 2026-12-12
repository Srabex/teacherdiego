// Tarjeta de resultado del examen de ubicación (PNG 1080×1350 con la marca).
// La usan la página del examen (el prospecto) y el panel de Diego (12 dic 2026: Diego la saca de cualquier prospecto).
export const RESULTADO = {
  basico: { titulo: "Empieza por el Básico: es justo para ti", corto: "Tu lugar: el nivel Básico", sub: "Te recomendamos empezar desde el inicio para aprender bien las bases, paso a paso, con el método Teacher Diego.", rec: "el Básico" },
  basico_intermedio: { titulo: "Vas bien: refuerza con el Básico y luego al Intermedio", corto: "Básico y luego Intermedio", sub: "Ya sabes algo de inglés. Toma el Básico primero para reforzar las bases y después pasa al Intermedio.", rec: "el Básico y luego el Intermedio" },
  intermedio: { titulo: "¡Muy bien! Puedes entrar al Intermedio", corto: "Puedes entrar al Intermedio", sub: "Ya dominas las bases. Puedes tomar el Básico como repaso o saltarte directo al Intermedio.", rec: "el Intermedio" },
};

/** Tarjeta de resultado en PNG (1080×1350) con la marca, hecha en el navegador. */
export async function bajarTarjeta(r, nombre) {
  // Cargar las fuentes aunque la página no las esté usando (en el panel no siempre están).
  await Promise.all(["700 34px Poppins", "500 30px Poppins", "700 150px Lora"].map((f) => document.fonts.load(f).catch(() => {})));
  await document.fonts.ready;
  const c = document.createElement("canvas");
  c.width = 1080; c.height = 1350;
  const x = c.getContext("2d");
  const W = 1080, M = 80;
  x.fillStyle = "#13233F"; x.fillRect(0, 0, W, 1350);
  // logo: dos flechas
  const flecha = (dx, color) => { x.fillStyle = color; x.beginPath(); x.moveTo(dx, 70); x.lineTo(dx + 30, 70); x.lineTo(dx + 60, 110); x.lineTo(dx + 30, 150); x.lineTo(dx, 150); x.lineTo(dx + 30, 110); x.closePath(); x.fill(); };
  flecha(M, "#6C97E8"); flecha(M + 38, "#E8364A");
  x.fillStyle = "#fff"; x.font = "700 34px Poppins, sans-serif"; x.fillText("TEACHER DIEGO", M + 120, 108);
  x.fillStyle = "#E8364A"; x.font = "700 17px Poppins, sans-serif"; x.fillText("INGLÉS FÁCIL Y RÁPIDO", M + 120, 136);
  x.fillStyle = "#C9D3E6"; x.font = "500 30px Poppins, sans-serif"; x.fillText(`Examen de ubicación · ${nombre}`.slice(0, 48), M, 240);
  x.fillStyle = "#fff"; x.font = "700 150px Lora, Georgia, serif"; x.fillText(`${r.porcentaje}%`, M, 400);
  x.fillStyle = "#C9D3E6"; x.font = "500 30px Poppins, sans-serif"; x.fillText(`${r.aciertos} de ${r.total} correctas`, M, 450);
  x.fillStyle = "#fff"; x.font = "700 46px Lora, Georgia, serif";
  x.fillText((RESULTADO[r.nivel] || RESULTADO.basico).corto, M, 535);
  // áreas
  let y = 610;
  x.font = "500 27px Poppins, sans-serif";
  for (const a of r.areas) {
    const p = a.aciertos / a.total;
    x.fillStyle = "#E6ECF7"; x.fillText(a.nombre, M, y);
    x.fillStyle = "rgba(255,255,255,.14)"; x.fillRect(640, y - 16, 260, 14);
    x.fillStyle = p >= 0.8 ? "#3CCB7F" : p >= 0.6 ? "#F2B544" : "#E8364A"; x.fillRect(640, y - 16, 260 * p, 14);
    x.fillStyle = "#fff"; x.textAlign = "right"; x.fillText(`${a.aciertos}/${a.total}`, W - M, y); x.textAlign = "left";
    y += 52;
  }
  x.fillStyle = "#6C97E8"; x.font = "700 26px Poppins, sans-serif"; x.fillText("TEACHERDIEGO.COM", M, 1290);
  const a = document.createElement("a");
  a.download = `Resultado examen de ubicacion - ${nombre}.png`;
  a.href = c.toDataURL("image/png");
  a.click();
}
