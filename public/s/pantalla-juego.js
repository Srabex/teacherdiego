// Pantalla completa para los minijuegos (30 dic 2026, Diego: "que tengan su botón de pantalla completa como los videos").
// Usa la pantalla completa del navegador; donde no existe (iPhone), el juego se estira a toda la ventana con CSS.
// La caja (.juego-caja) trae el iframe y un botón "✕ Salir" que solo se ve en pantalla completa.
const docLleno = () => document.fullscreenElement || document.webkitFullscreenElement;

export function montarPantallaCompleta(caja, boton) {
  const marcar = (si) => { caja.classList.toggle("lleno", si); document.body.classList.toggle("juego-lleno", si); };
  const salir = () => {
    if (docLleno()) (document.exitFullscreen || document.webkitExitFullscreen).call(document)?.catch?.(() => {});
    marcar(false);
  };
  const abrir = async () => {
    marcar(true); // de una vez, por si el navegador no tiene pantalla completa
    const pedir = caja.requestFullscreen || caja.webkitRequestFullscreen;
    if (pedir) { try { await pedir.call(caja); } catch { /* se queda estirado a la ventana */ } }
    try { caja.querySelector("iframe")?.focus(); } catch {}
  };
  const cambio = () => { if (!docLleno() && caja.classList.contains("lleno") && (document.exitFullscreen || document.webkitExitFullscreen)) marcar(false); };
  document.addEventListener("fullscreenchange", cambio);
  document.addEventListener("webkitfullscreenchange", cambio);
  boton?.addEventListener("click", abrir);
  caja.querySelector(".juego-salir")?.addEventListener("click", salir);
  return { abrir, salir };
}
