// Imagen para redes al terminar un examen de tema (23 dic 2026, idea de Diego: "cada lección terminada es publicidad").
// PNG 1080×1350 con el estilo de sus avisos: marino, confeti, tarjeta perla. Lleva la liga de referido del alumno.

function envolver(x, texto, ancho) {
  const palabras = String(texto).split(/\s+/), lineas = [];
  let l = "";
  for (const p of palabras) { const t = l ? `${l} ${p}` : p; if (x.measureText(t).width > ancho && l) { lineas.push(l); l = p; } else l = t; }
  if (l) lineas.push(l);
  return lineas;
}
function caja(x, X, Y, W, H, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); }

/** d: { porcentaje, aciertos, total, tema, seccion, nombre, liga } · o, para un minijuego (30 dic 2026):
 *  { juego: true, titulo, puntos, estrellas, aciertos?, total?, record, tema, seccion, nombre, liga } */
export async function dibujarLogro(d) {
  await Promise.all(["700 34px Poppins", "500 30px Poppins", "700 96px Lora"].map((f) => document.fonts.load(f).catch(() => {})));
  await document.fonts.ready;
  const c = document.createElement("canvas");
  c.width = 1080; c.height = 1350;
  const x = c.getContext("2d"), W = 1080, M = 80;
  const g = x.createLinearGradient(0, 0, W, 1350); g.addColorStop(0, "#1B2F57"); g.addColorStop(1, "#0F1C34");
  x.fillStyle = g; x.fillRect(0, 0, W, 1350);
  // confeti
  const conf = [[740, 140, "#fff", 0.6], [880, 120, "#6C97E8", -0.6], [980, 210, "#F2B544", 0.1], [700, 260, "#F2B544", -0.2], [860, 300, "#E8364A", 0.5], [960, 400, "#fff", 0.5], [990, 520, "#6C97E8", -0.3], [840, 600, "#E8364A", -0.9], [640, 190, "#E8364A", 0.9]];
  for (const [cx, cy, col, rot] of conf) { x.save(); x.translate(cx, cy); x.rotate(rot); x.fillStyle = col; x.fillRect(-18, -6, 36, 12); x.restore(); }
  // logo
  const flecha = (dx, color) => { x.fillStyle = color; x.beginPath(); x.moveTo(dx, 80); x.lineTo(dx + 30, 80); x.lineTo(dx + 60, 120); x.lineTo(dx + 30, 160); x.lineTo(dx, 160); x.lineTo(dx + 30, 120); x.closePath(); x.fill(); };
  flecha(M, "#6C97E8"); flecha(M + 38, "#E8364A");
  x.fillStyle = "#fff"; x.font = "700 34px Poppins, sans-serif"; x.fillText("TEACHER DIEGO", M + 120, 118);
  x.fillStyle = "#E8364A"; x.font = "700 17px Poppins, sans-serif"; x.fillText("INGLÉS FÁCIL Y RÁPIDO", M + 120, 146);
  // titular
  const p = d.porcentaje;
  x.fillStyle = "#E8364A"; x.font = "700 30px Poppins, sans-serif";
  x.fillText(d.juego ? (d.record ? "🏆 ¡NUEVO RÉCORD!" : "🎮 MI RÉCORD") : p >= 80 ? "¡LO LOGRÉ!" : "¡SIGO AVANZANDO!", M, 300);
  x.fillStyle = "#fff"; x.font = "700 92px Lora, Georgia, serif";
  let y = 405;
  for (const l of envolver(x, d.juego ? `${d.puntos} puntos en ${d.titulo}` : `Saqué ${p}% en ${d.tema}`, W - 2 * M).slice(0, 3)) { x.fillText(l, M, y); y += 104; }
  x.fillStyle = "#C9D3E6"; x.font = "500 34px Poppins, sans-serif";
  x.fillText(`en la sección ${d.seccion.toUpperCase()}`, M, y - 30);
  // tarjeta perla
  const ty = Math.max(y + 30, 690);
  x.fillStyle = "#F6F2EA"; caja(x, M, ty, W - 2 * M, 200, 22); x.fill();
  x.fillStyle = "#2148A0"; x.fillRect(M, ty, 12, 200);
  x.fillStyle = "#13233F"; x.font = "500 28px Poppins, sans-serif"; x.fillText(d.juego ? "Minijuego de Teacher Diego" : p >= 80 ? "Examen aprobado" : "Examen terminado", M + 50, ty + 58);
  x.strokeStyle = "#13233F"; x.lineWidth = 5; x.beginPath(); x.moveTo(W - M - 70, ty + 48); x.lineTo(W - M - 55, ty + 63); x.lineTo(W - M - 30, ty + 35); x.stroke();
  if (d.juego) {
    const e = Math.max(0, Math.min(3, d.estrellas || 0));
    x.font = "700 60px Poppins, sans-serif"; x.fillStyle = "#E0A100"; x.fillText("★".repeat(e), M + 50, ty + 132);
    const we = x.measureText("★".repeat(e)).width;
    x.fillStyle = "#CFC7B8"; x.fillText("★".repeat(3 - e), M + 50 + we, ty + 132);
    if (d.total) { x.fillStyle = "#13233F"; x.font = "700 40px Lora, Georgia, serif"; x.fillText(`${d.aciertos} de ${d.total} aciertos`, M + 300, ty + 128); }
    x.fillStyle = "#13233F";
  } else { x.font = "700 54px Lora, Georgia, serif"; x.fillText(`${d.aciertos} de ${d.total} correctas`, M + 50, ty + 128); }
  x.fillStyle = "#5B6478"; x.font = "500 26px Poppins, sans-serif"; x.fillText(`Tema: ${d.tema}`.slice(0, 50), M + 50, ty + 172);
  // cierre
  let yc = ty + 300;
  x.fillStyle = "#fff"; x.font = "700 44px Poppins, sans-serif"; x.fillText(d.juego ? "¿Me superas?" : "¿Tú cuánto sacarías?", M, yc);
  x.fillStyle = "#C9D3E6"; x.font = "500 30px Poppins, sans-serif";
  x.fillText(d.nombre ? `${d.nombre} está aprendiendo inglés con Teacher Diego.` : "Aprende inglés con el método Teacher Diego.", M, yc + 56);
  x.fillText("Haz tu examen de ubicación gratis:", M, yc + 100);
  x.fillStyle = "#6C97E8"; x.font = "700 36px Poppins, sans-serif"; x.fillText((d.liga || "teacherdiego.com").toUpperCase(), M, Math.min(yc + 160, 1290));
  return c;
}

export async function bajarLogro(d) {
  const c = await dibujarLogro(d);
  const nombre = `${d.juego ? `Mi récord - ${d.titulo}` : `Mi resultado - ${d.tema}`}.png`.replace(/[\\/:*?"<>|]/g, "");
  // En el celular, compartir directo a redes si se puede; si no, descargar.
  const blob = await new Promise((r) => c.toBlob(r, "image/png"));
  const archivo = blob && new File([blob], nombre, { type: "image/png" });
  if (archivo && navigator.canShare?.({ files: [archivo] })) {
    try { await navigator.share({ files: [archivo], text: d.juego ? `Hice ${d.puntos} puntos en «${d.titulo}» de Teacher Diego. ¿Me superas? Juega gratis aquí: ${d.ligaReto || d.liga || "teacherdiego.com"}` : `¡Saqué ${d.porcentaje}% en ${d.tema}! 🎉 Aprende inglés conmigo: ${d.liga || "teacherdiego.com"}` }); return; } catch (e) { if (e?.name === "AbortError") return; }
  }
  const a = document.createElement("a"); a.download = nombre; a.href = c.toDataURL("image/png"); a.click();
}
