// Libro digital (9 dic 2026, idea de Diego): el manual del nivel se abre y se lee dentro de la plataforma,
// página por página, y se puede rayar encima para explicarlo en clase (los rayones NO se guardan).
// Usa pdf.js (Apache 2.0) guardado en /s/pdfjs/, sin depender de otro sitio.

const HERR = [
  ["ver", "✋", "Mover"],
  ["lapiz", "✏️", "Lápiz"],
  ["marcador", "🖍️", "Marcador"],
  ["texto", "🔤", "Texto"],
  ["borrador", "🧽", "Borrador"],
];
const COLORES = ["#C8102E", "#2148A0", "#13233F", "#1E8A4C"];

export async function abrirLibro(cont, { url, marca, titulo }) {
  cont.innerHTML = `
    <div class="libro-dig">
      <div class="libro-barra">
        <div class="grupo">
          <button type="button" data-l="ant" title="Página anterior" aria-label="Página anterior">◀</button>
          <span class="pag"><input type="number" min="1" value="1" aria-label="Página"> <span>de <b data-l="total">…</b></span></span>
          <button type="button" data-l="sig" title="Página siguiente" aria-label="Página siguiente">▶</button>
        </div>
        <div class="grupo herramientas">
          ${HERR.map(([k, ico, t]) => `<button type="button" data-h="${k}" title="${t}" aria-pressed="${k === "ver"}">${ico}<span>${t}</span></button>`).join("")}
        </div>
        <div class="grupo colores">
          ${COLORES.map((c, i) => `<button type="button" data-c="${c}" title="Color" aria-pressed="${i === 0}" style="--c:${c}"></button>`).join("")}
          <button type="button" data-l="limpiar" title="Borrar los rayones de esta página">Limpiar</button>
        </div>
        <div class="grupo">
          <button type="button" data-l="zoom-" title="Más chico" aria-label="Más chico">−</button>
          <button type="button" data-l="zoom+" title="Más grande" aria-label="Más grande">+</button>
          <button type="button" data-l="pantalla" title="Pantalla completa (modo clase)">⛶ <span>Modo clase</span></button>
        </div>
      </div>
      <div class="libro-hoja-cont"><div class="libro-hoja">
        <canvas class="libro-pdf"></canvas><canvas class="libro-raya"></canvas>
        <div class="libro-marca" aria-hidden="true"></div>
      </div><div class="libro-cargando">Abriendo tu libro…</div></div>
      <p class="ayuda libro-nota">Con <b>Texto</b> das clic donde quieras escribir y tecleas (Enter para dejarlo). Los rayones y textos son para practicar o explicar y se borran al cerrar la página. Flechas ← → del teclado para cambiar de página.</p>
    </div>`;
  const $ = (s) => cont.querySelector(s);
  const hoja = $(".libro-hoja"), cPdf = $(".libro-pdf"), cRaya = $(".libro-raya"), caja = $(".libro-hoja-cont");
  $(".libro-marca").style.backgroundImage = marca;

  let pdf;
  try {
    const pdfjs = await import("/s/pdfjs/pdf.min.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = "/s/pdfjs/pdf.worker.min.mjs";
    // Hasta 3 intentos: si el servidor tarda o falla una vez, se vuelve a pedir solo.
    let error;
    for (let i = 0; i < 3 && !pdf; i++) {
      try { pdf = await pdfjs.getDocument({ url, disableRange: true, disableStream: true, isEvalSupported: false }).promise; }
      catch (e) { error = e; await new Promise((ok) => setTimeout(ok, 800 * (i + 1))); }
    }
    if (!pdf) throw error;
  } catch (e) {
    console.error("libro", e);
    const det = String(e?.message || e || "").slice(0, 120);
    $(".libro-cargando").innerHTML = `No se pudo abrir el libro. Revisa tu conexión y vuelve a intentar.<br><button class="btn btn-claro btn-chico" type="button" onclick="location.reload()" style="margin-top:10px">Volver a intentar</button><br><small style="opacity:.6">${det.replace(/[<>&]/g, "")}</small>`;
    return;
  }
  $(".libro-cargando").remove();
  $('[data-l="total"]').textContent = pdf.numPages;
  const inp = $(".pag input");
  inp.max = pdf.numPages;

  let pagina = 1, zoom = 1, herramienta = "ver", color = COLORES[0], tarea = null;
  const rayas = new Map(); // página → [{ tipo, color, puntos: [[x,y] 0..1] }]

  async function pintar() {
    const p = await pdf.getPage(pagina);
    const base = p.getViewport({ scale: 1 });
    const ancho = Math.max(280, (caja.clientWidth - 2) * zoom);
    const vp = p.getViewport({ scale: ancho / base.width });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [cPdf, cRaya]) {
      c.width = Math.floor(vp.width * dpr); c.height = Math.floor(vp.height * dpr);
      c.style.width = `${Math.floor(vp.width)}px`; c.style.height = `${Math.floor(vp.height)}px`;
    }
    hoja.style.width = `${Math.floor(vp.width)}px`; hoja.style.height = `${Math.floor(vp.height)}px`;
    if (tarea) tarea.cancel();
    tarea = p.render({ canvasContext: cPdf.getContext("2d"), viewport: p.getViewport({ scale: (ancho / base.width) * dpr }) });
    try { await tarea.promise; } catch { return; } finally { tarea = null; }
    redibujar();
    inp.value = pagina;
    $('[data-l="ant"]').disabled = pagina <= 1;
    $('[data-l="sig"]').disabled = pagina >= pdf.numPages;
  }

  function redibujar() {
    const ctx = cRaya.getContext("2d");
    ctx.clearRect(0, 0, cRaya.width, cRaya.height);
    for (const r of rayas.get(pagina) || []) trazo(ctx, r);
  }
  const TAM = 0.024; // tamaño de letra relativo al ancho de la hoja
  function trazo(ctx, r) {
    const W = cRaya.width, H = cRaya.height;
    if (r.tipo === "texto") {
      ctx.save();
      ctx.font = `600 ${TAM * W}px Poppins, sans-serif`;
      ctx.fillStyle = r.color;
      ctx.textBaseline = "top";
      ctx.fillText(r.texto, r.x * W, r.y * H);
      r.ancho = ctx.measureText(r.texto).width / W;
      ctx.restore();
      return;
    }
    if (r.puntos.length < 1) return;
    ctx.save();
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.strokeStyle = r.color;
    ctx.globalAlpha = r.tipo === "marcador" ? 0.3 : 1;
    ctx.lineWidth = (r.tipo === "marcador" ? 0.022 : 0.004) * W;
    ctx.beginPath();
    r.puntos.forEach(([x, y], i) => (i ? ctx.lineTo(x * W, y * H) : ctx.moveTo(x * W, y * H)));
    if (r.puntos.length === 1) ctx.lineTo(r.puntos[0][0] * W + 0.1, r.puntos[0][1] * H);
    ctx.stroke();
    ctx.restore();
  }

  const punto = (ev) => { const b = cRaya.getBoundingClientRect(); return [(ev.clientX - b.left) / b.width, (ev.clientY - b.top) / b.height]; };
  let actual = null;
  cRaya.addEventListener("pointerdown", (ev) => {
    if (herramienta === "ver") return;
    ev.preventDefault();
    cRaya.setPointerCapture(ev.pointerId);
    if (herramienta === "borrador") { borrarEn(punto(ev)); actual = { borrando: true }; return; }
    if (herramienta === "texto") { escribirEn(punto(ev)); return; }
    actual = { tipo: herramienta, color, puntos: [punto(ev)] };
    if (!rayas.has(pagina)) rayas.set(pagina, []);
    rayas.get(pagina).push(actual);
    redibujar();
  });
  cRaya.addEventListener("pointermove", (ev) => {
    if (!actual) return;
    if (actual.borrando) return borrarEn(punto(ev));
    actual.puntos.push(punto(ev));
    redibujar();
  });
  const soltar = () => { actual = null; };
  cRaya.addEventListener("pointerup", soltar);
  cRaya.addEventListener("pointercancel", soltar);
  cRaya.addEventListener("contextmenu", (e) => e.preventDefault());
  cPdf.addEventListener("contextmenu", (e) => e.preventDefault());

  function escribirEn([x, y]) {
    hoja.querySelector(".libro-escribir")?.blur();
    const inp = document.createElement("input");
    inp.className = "libro-escribir";
    inp.type = "text";
    inp.maxLength = 120;
    inp.setAttribute("aria-label", "Escribe aquí");
    const ancho = cRaya.clientWidth;
    Object.assign(inp.style, { left: `${x * 100}%`, top: `${y * 100}%`, fontSize: `${TAM * ancho}px`, color });
    const pag = pagina, col = color;
    let listo = false;
    const fijar = (guardar) => {
      if (listo) return; listo = true;
      const t = inp.value.trim();
      inp.remove();
      if (guardar && t) {
        if (!rayas.has(pag)) rayas.set(pag, []);
        rayas.get(pag).push({ tipo: "texto", color: col, texto: t, x, y, puntos: [] });
        if (pag === pagina) redibujar();
      }
    };
    inp.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") fijar(true);
      if (e.key === "Escape") fijar(false);
    });
    inp.addEventListener("blur", () => fijar(true));
    hoja.appendChild(inp);
    setTimeout(() => inp.focus({ preventScroll: true }), 0);
  }

  function borrarEn([x, y]) {
    const lista = rayas.get(pagina) || [];
    const r = 0.02, prop = cRaya.width / cRaya.height;
    const toca = (t) => t.tipo === "texto"
      ? x >= t.x - r && x <= t.x + (t.ancho || 0.1) + r && y >= t.y - r && y <= t.y + TAM * prop + r
      : t.puntos.some(([a, b]) => Math.hypot(a - x, (b - y) * (cRaya.height / cRaya.width)) < r);
    const quedan = lista.filter((t) => !toca(t));
    if (quedan.length !== lista.length) { rayas.set(pagina, quedan); redibujar(); }
  }

  function ir(n) {
    hoja.querySelector(".libro-escribir")?.blur();
    const nueva = Math.min(pdf.numPages, Math.max(1, n));
    if (nueva === pagina) { inp.value = pagina; return; }
    pagina = nueva; pintar();
    caja.scrollTop = 0;
  }

  cont.addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b || !cont.contains(b)) return;
    if (b.dataset.h) {
      herramienta = b.dataset.h;
      cont.querySelectorAll("[data-h]").forEach((x) => x.setAttribute("aria-pressed", x === b));
      hoja.dataset.herr = herramienta;
    } else if (b.dataset.c) {
      color = b.dataset.c;
      cont.querySelectorAll("[data-c]").forEach((x) => x.setAttribute("aria-pressed", x === b));
      if (herramienta === "ver" || herramienta === "borrador") $('[data-h="lapiz"]').click();
    } else {
      const l = b.dataset.l;
      if (l === "ant") ir(pagina - 1);
      if (l === "sig") ir(pagina + 1);
      if (l === "limpiar") { rayas.delete(pagina); redibujar(); }
      if (l === "zoom+") { zoom = Math.min(3, zoom + 0.25); pintar(); }
      if (l === "zoom-") { zoom = Math.max(0.5, zoom - 0.25); pintar(); }
      if (l === "pantalla") {
        const el = $(".libro-dig");
        if (document.fullscreenElement) document.exitFullscreen();
        else if (el.requestFullscreen) el.requestFullscreen().catch(() => el.classList.toggle("pantalla"));
        else el.classList.toggle("pantalla");
      }
    }
  });
  inp.addEventListener("change", () => ir(Number(inp.value) || 1));

  const teclas = (ev) => {
    if (!document.body.contains(cont)) return document.removeEventListener("keydown", teclas);
    if (/INPUT|TEXTAREA/.test(document.activeElement?.tagName || "")) return;
    if (ev.key === "ArrowRight" || ev.key === "PageDown") { ev.preventDefault(); ir(pagina + 1); }
    if (ev.key === "ArrowLeft" || ev.key === "PageUp") { ev.preventDefault(); ir(pagina - 1); }
  };
  document.addEventListener("keydown", teclas);

  let espera;
  const reajustar = () => { clearTimeout(espera); espera = setTimeout(() => document.body.contains(cont) && pintar(), 150); };
  window.addEventListener("resize", reajustar);
  document.addEventListener("fullscreenchange", reajustar);

  hoja.dataset.herr = herramienta;
  await pintar();
}
