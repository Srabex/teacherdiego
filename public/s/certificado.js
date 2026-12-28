// Certificado de nivel en PDF (27 dic 2026, idea de Diego). Se dibuja en un canvas carta horizontal y se mete en un
// PDF de una hoja hecho a mano (JPEG adentro), sin librerías. Datos y folio vienen de /api/certificado/<nivel>.

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const fechaLarga = (f) => { const [y, m, d] = String(f).split("-").map(Number); return `${d} de ${MESES[m - 1]} de ${y}`; };

function centro(x, t, y) { x.textAlign = "center"; x.fillText(t, 1100, y); x.textAlign = "left"; }
function ajustar(x, t, max, fuente, tam) { let s = tam; do { x.font = fuente.replace("{t}", s); s -= 2; } while (x.measureText(t).width > max && s > 20); }

// Firma de Diego (27 dic 2026, Sebas): solo "Diego Alejandro" en letra cursiva delgada y elegante (Monsieur La Doulaise, OFL).
async function cargarFirma() {
  if ([...document.fonts].some((f) => f.family === "FirmaTD")) return;
  try { const f = new FontFace("FirmaTD", "url(/s/fuentes/firma.ttf)"); await f.load(); document.fonts.add(f); } catch {}
}

export async function dibujarCertificado(d) {
  await cargarFirma();
  await Promise.all(["700 40px Poppins", "500 30px Poppins", "700 90px Lora", "italic 600 60px Lora"].map((f) => document.fonts.load(f).catch(() => {})));
  await document.fonts.ready;
  const c = document.createElement("canvas");
  c.width = 2200; c.height = 1700; // carta horizontal a 200 dpi
  const x = c.getContext("2d");
  x.fillStyle = "#F6F2EA"; x.fillRect(0, 0, 2200, 1700);
  // marco
  x.strokeStyle = "#13233F"; x.lineWidth = 14; x.strokeRect(60, 60, 2080, 1580);
  x.strokeStyle = "#2148A0"; x.lineWidth = 3; x.strokeRect(92, 92, 2016, 1516);
  x.fillStyle = "#C8102E"; x.fillRect(92, 92, 2016, 10);
  // logo centrado
  const flecha = (dx, dy, color) => { x.fillStyle = color; x.beginPath(); x.moveTo(dx, dy); x.lineTo(dx + 34, dy); x.lineTo(dx + 68, dy + 45); x.lineTo(dx + 34, dy + 90); x.lineTo(dx, dy + 90); x.lineTo(dx + 34, dy + 45); x.closePath(); x.fill(); };
  flecha(905, 175, "#2148A0"); flecha(948, 175, "#C8102E");
  x.fillStyle = "#13233F"; x.font = "700 44px Poppins, sans-serif"; x.fillText("TEACHER DIEGO", 1040, 222);
  x.fillStyle = "#C8102E"; x.font = "700 21px Poppins, sans-serif"; x.fillText("INGLÉS FÁCIL Y RÁPIDO", 1042, 256);
  // título
  x.fillStyle = "#13233F"; x.font = "700 104px Lora, Georgia, serif"; centro(x, "CERTIFICADO", 420);
  x.fillStyle = "#5B6478"; x.font = "500 36px Poppins, sans-serif"; centro(x, "teacherdiego.com certifica que", 500);
  // nombre
  x.fillStyle = "#13233F"; ajustar(x, d.nombre, 1700, "700 {t}px Lora, Georgia, serif", 96); centro(x, d.nombre, 620);
  x.fillStyle = "#C8102E"; x.fillRect(600, 650, 1000, 4);
  // texto
  x.fillStyle = "#13233F"; x.font = "500 36px Poppins, sans-serif";
  centro(x, `ha concluido satisfactoriamente el NIVEL ${d.nombre_nivel.toUpperCase()} del método Teacher Diego,`, 730);
  centro(x, `dominando los siguientes temas con un resultado de ${d.porcentaje}% (mínimo requerido: 80%):`, 784);
  // temas en 3 columnas
  const temas = d.temas.slice(0, 18), cols = temas.length > 8 ? 3 : 2, porCol = Math.ceil(temas.length / cols);
  const anchoCol = 1700 / cols;
  x.font = "500 30px Poppins, sans-serif"; x.fillStyle = "#2B3448";
  temas.forEach((t, i) => {
    const col = Math.floor(i / porCol), fila = i % porCol;
    const tx = 250 + col * anchoCol + 20, ty = 870 + fila * 50;
    x.fillStyle = "#2148A0"; x.beginPath(); x.arc(tx, ty - 10, 7, 0, Math.PI * 2); x.fill();
    x.fillStyle = "#2B3448"; let txt = t; while (x.measureText(txt).width > anchoCol - 60 && txt.length > 4) txt = `${txt.slice(0, -2)}…`;
    x.fillText(txt, tx + 22, ty);
  });
  // firmas
  const yF = 1400;
  const firma = (cx, nombreFirma, nombre, cargo) => {
    x.fillStyle = "#13233F"; x.font = "92px FirmaTD, 'Lora', Georgia, serif"; x.textAlign = "center"; x.fillText(nombreFirma, cx, yF - 22);
    x.strokeStyle = "#13233F"; x.lineWidth = 3; x.beginPath(); x.moveTo(cx - 290, yF); x.lineTo(cx + 290, yF); x.stroke();
    x.font = "700 30px Poppins, sans-serif"; x.fillText(nombre, cx, yF + 48);
    x.fillStyle = "#5B6478"; x.font = "500 26px Poppins, sans-serif"; x.fillText(cargo, cx, yF + 88); x.textAlign = "left";
  };
  firma(560, "Diego Alejandro", "Diego Alejandro Ramírez Tejeda", "Teacher Diego · Coordinador académico");
  // 27 dic 2026 (Sebas y Diego): del otro lado va el logo de Asesor Sebas como la plataforma, sin "avalado por" (no avala el inglés).
  const logo = await new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = "/s/aval-asesor-sebas.png"; });
  if (logo) { const w = 320, h = w * (logo.height / logo.width); x.drawImage(logo, 1640 - w / 2, yF - 8 - h, w, h); }
  else { x.fillStyle = "#0F2A30"; x.font = "500 56px Poppins, sans-serif"; x.textAlign = "center"; x.fillText("Asesor Sebas", 1640, yF - 40); x.textAlign = "left"; }
  x.strokeStyle = "#13233F"; x.lineWidth = 3; x.beginPath(); x.moveTo(1350, yF + 10); x.lineTo(1930, yF + 10); x.stroke();
  x.textAlign = "center"; x.fillStyle = "#13233F"; x.font = "700 30px Poppins, sans-serif"; x.fillText("asesorsebas.com", 1640, yF + 58);
  x.fillStyle = "#5B6478"; x.font = "500 26px Poppins, sans-serif"; x.fillText("Plataforma y tecnología educativa", 1640, yF + 98); x.textAlign = "left";
  // sello central
  x.fillStyle = "#13233F"; x.beginPath(); x.arc(1100, 1395, 92, 0, Math.PI * 2); x.fill();
  x.strokeStyle = "#F6F2EA"; x.lineWidth = 3; x.beginPath(); x.arc(1100, 1395, 78, 0, Math.PI * 2); x.stroke();
  x.fillStyle = "#fff"; x.font = "700 64px Lora, Georgia, serif"; centro(x, `${d.porcentaje}%`, 1410);
  x.font = "700 18px Poppins, sans-serif"; x.fillStyle = "#E8364A"; centro(x, "APROBADO", 1446);
  // pie
  x.fillStyle = "#5B6478"; x.font = "500 24px Poppins, sans-serif";
  centro(x, `Expedido el ${fechaLarga(d.fecha)} · Folio ${d.folio} · Verifícalo en teacherdiego.com/certificado/${d.folio}`, 1580);
  return c;
}

/** PDF de una hoja carta horizontal con la imagen JPEG del certificado. */
function pdfDeJpeg(jpg, ancho, alto) {
  const enc = new TextEncoder(), partes = [], offs = [];
  let largo = 0;
  const add = (b) => { const u = typeof b === "string" ? enc.encode(b) : b; partes.push(u); largo += u.length; };
  const obj = (n, cuerpo) => { offs[n] = largo; add(`${n} 0 obj\n`); for (const p of [].concat(cuerpo)) add(p); add("\nendobj\n"); };
  const contenido = `q 792 0 0 612 0 0 cm /Im0 Do Q`;
  add("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  obj(3, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 792 612] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>");
  obj(4, [`<< /Type /XObject /Subtype /Image /Width ${ancho} /Height ${alto} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`, jpg, "\nendstream"]);
  obj(5, `<< /Length ${contenido.length} >>\nstream\n${contenido}\nendstream`);
  const xref = largo;
  add(`xref\n0 6\n0000000000 65535 f \n${[1, 2, 3, 4, 5].map((n) => `${String(offs[n]).padStart(10, "0")} 00000 n \n`).join("")}`);
  add(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(partes, { type: "application/pdf" });
}

export async function bajarCertificado(d) {
  const c = await dibujarCertificado(d);
  const b64 = c.toDataURL("image/jpeg", 0.92).split(",")[1];
  const jpg = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
  const pdf = pdfDeJpeg(jpg, c.width, c.height);
  const a = document.createElement("a");
  a.download = `Certificado Teacher Diego - Nivel ${d.nombre_nivel} - ${d.nombre}.pdf`.replace(/[\\/:*?"<>|]/g, "");
  a.href = URL.createObjectURL(pdf); a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
