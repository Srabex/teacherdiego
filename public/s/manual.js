// Manual del nivel para leer y descargar en PDF (Imprimir → Guardar como PDF), con el nombre y correo del alumno
// en la portada, en una marca de agua y al pie de cada hoja.
import { $, api, esc, fechaCorta, marcaDeAgua, LOGO, LOGO_OSCURO } from "./comun.js";
import { pintarHoja } from "./hoja.js";

$("#logo").innerHTML = `${LOGO}<span><b>Teacher Diego</b><small>Inglés fácil y rápido</small></span>`;
const nivel = new URLSearchParams(location.search).get("nivel") || "";

try {
  const m = await api(`/api/manual/${encodeURIComponent(nivel)}`);
  document.title = `Manual ${m.nombre} · ${m.alumno.nombre} · Teacher Diego`;
  const marca = `${m.alumno.correo} · uso personal`;
  const temas = [...new Set(m.partes.map((p) => p.tema))];
  $("#manual").innerHTML = `
    <section class="portada-manual">
      ${LOGO_OSCURO}
      <span class="nivel-man" style="margin-top:22px">Nivel ${esc(m.nombre)}</span>
      <h1>El manual Teacher Diego</h1>
      <p style="color:#C9D3E6;margin:0">Inglés fácil y rápido</p>
      ${temas.length ? `<div class="indice"><b>Temas</b><ol>${temas.map((t) => `<li>${esc(t)}</li>`).join("")}</ol></div>` : ""}
      <div class="para">Preparado para<b>${esc(m.alumno.nombre)}</b>${esc(m.alumno.correo)} · ${fechaCorta(m.fecha)}<br>Material de uso personal. Prohibido compartirlo o venderlo.</div>
    </section>
    ${m.partes.length ? m.partes.map((p) => `
      <article class="hoja">
        <div class="marca-agua" style="background-image:${marcaDeAgua(marca)}"></div>
        ${p.bloques[0]?.t === "h1" && p.bloques[0].texto === p.tema ? "" : `<p class="ayuda tema-man">${esc(p.tema)}</p>`}
        <div class="cuerpo">${pintarHoja(p.titulo, p.bloques)}</div>
      </article>`).join("") : `<p class="contenedor vacio">El manual de este nivel se sube muy pronto.</p>`}`;
  // Pie de cada hoja impresa con el nombre y correo del alumno (margen de página de Chrome/Edge; además va la marca de agua).
  const pie = `El manual Teacher Diego · Nivel ${m.nombre} · Uso personal de ${m.alumno.nombre} (${m.alumno.correo}) · teacherdiego.com`.replace(/["\\\n]/g, " ");
  const css = document.createElement("style");
  css.textContent = `@page { @bottom-center { content: "${pie}"; font: 8pt Poppins, sans-serif; color: #5E6677; } } @page :first { @bottom-center { content: none; } }`;
  document.head.append(css);
  if (m.partes.length) { $("#descargar").hidden = false; $("#instruccion").hidden = false; }
  $("#descargar").addEventListener("click", () => window.print());
} catch (e) {
  if (e.status === 401) location.replace("/entrar");
  else $("#manual").innerHTML = `<div class="contenedor"><div class="tarjeta" style="margin-top:24px"><p>${esc(e.message)}</p><a class="btn btn-azul btn-chico" href="/clases">Volver</a></div></div>`;
}
