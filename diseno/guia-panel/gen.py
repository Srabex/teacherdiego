#!/usr/bin/env python3
"""Guía del panel de Teacher Diego en PDF (diseño de marca + capturas en img/). Uso: python3 gen.py"""
from playwright.sync_api import sync_playwright

logo = open('/tmp/logo.svg').read().strip()
F = '/home/claude/teacherdiego/public/s/fuentes/'


def pasos(*xs):
    return '<ol class="pasos">' + ''.join(f'<li><span class="n">{i+1}</span><div>{x}</div></li>' for i, x in enumerate(xs)) + '</ol>'


def img(f, cap):
    return f'<figure><img src="img/{f}.png"><figcaption>{cap}</figcaption></figure>'


def nota(t, tipo=""):
    return f'<div class="nota {tipo}">{t}</div>'


def tabla(cab, filas):
    h = ''.join(f'<th>{c}</th>' for c in cab)
    b = ''.join('<tr>' + ''.join(f'<td>{c}</td>' for c in f) + '</tr>' for f in filas)
    return f'<table><tr>{h}</tr>{b}</table>'


def sec(num, titulo, intro, cuerpo):
    return f'<section><div class="cab"><span class="num">{num}</span><h2>{titulo}</h2></div><p class="intro">{intro}</p>{cuerpo}</section>'


def btn(t):
    return f'<span class="btn">{t}</span>'


def r(n):
    return f'<span class="r">{n}</span>'


CSS = f'''
@font-face{{font-family:Lora;src:url({F}Lora-Variable.woff);font-weight:400 700}}
@font-face{{font-family:Poppins;src:url({F}Poppins-Regular.woff);font-weight:400}}
@font-face{{font-family:Poppins;src:url({F}Poppins-Medium.woff);font-weight:500}}
@font-face{{font-family:Poppins;src:url({F}Poppins-Bold.woff);font-weight:700}}
@page{{size:letter;margin:16mm 16mm 18mm;@bottom-center{{content:"Guía del panel · Teacher Diego   ·   " counter(page);font:8.5pt Poppins;color:#8A8F99}}}}
@page:first{{margin:0;@bottom-center{{content:none}}}}
*{{box-sizing:border-box}}
body{{margin:0;font:10.5pt/1.55 Poppins,sans-serif;color:#1C2433;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
h1,h2,h3{{font-family:Lora,serif;color:#13233F;margin:0}}
.portada{{height:279.4mm;width:215.9mm;background:#13233F;color:#fff;padding:26mm 22mm;display:flex;flex-direction:column;position:relative;overflow:hidden;page-break-after:always}}
.portada .marca{{display:flex;align-items:center;gap:14px;position:relative}}
.portada .marca svg{{width:86px;height:50px}}
.portada .marca b{{color:#fff;display:block;font-size:20pt;letter-spacing:.04em}}
.portada .marca small{{display:block;color:#E8364A;font-weight:700;letter-spacing:.22em;font-size:8.5pt}}
.portada h1{{color:#fff;font-size:46pt;line-height:1.05;margin-top:auto;position:relative}}
.portada h1 em{{font-style:normal;color:#6C97E8}}
.portada p{{color:#C9D3E6;font-size:13pt;max-width:125mm;margin:18px 0 0;position:relative}}
.portada .pie{{margin-top:30mm;border-top:1px solid rgba(255,255,255,.2);padding-top:14px;display:flex;justify-content:space-between;color:#C9D3E6;font-size:9.5pt;position:relative}}
.portada .flechas{{position:absolute;right:-40mm;top:35mm;opacity:.08;width:170mm;height:100mm}}
section{{page-break-before:always}}
.cab{{display:flex;align-items:center;gap:12px;border-bottom:2px solid #F0E9DC;padding-bottom:8px;margin-bottom:10px}}
.cab .num{{width:34px;height:34px;border-radius:10px;background:#C8102E;color:#fff;display:grid;place-items:center;font-weight:700;font-size:15pt;flex:none}}
.cab h2{{font-size:21pt}}
.intro{{font-size:11.5pt;color:#3A4456;margin:0 0 12px}}
.pasos{{list-style:none;padding:0;margin:0 0 12px}}
.pasos li{{display:flex;gap:10px;margin:0 0 7px;align-items:flex-start}}
.pasos .n{{width:22px;height:22px;border-radius:50%;background:#13233F;color:#fff;font-weight:700;font-size:9pt;display:grid;place-items:center;flex:none;margin-top:1px}}
b{{color:#13233F}}
.btn{{display:inline-block;background:#F6F2EA;border:1px solid #E5DCCB;border-radius:6px;padding:0 6px;font-weight:600;font-size:9.5pt;color:#13233F;white-space:nowrap}}
figure{{margin:6px 0 12px;break-inside:avoid}}
figure img{{width:100%;max-height:92mm;object-fit:cover;object-position:top;border-radius:10px;border:1px solid #E5DCCB}}
.dos figure img{{max-height:80mm}}
img[src*='09-editar']{{max-height:70mm!important}}
figcaption{{font-size:8.5pt;color:#6B7280;margin-top:5px}}
.r{{display:inline-block;width:15px;height:15px;border-radius:50%;background:#C8102E;color:#fff;font-weight:700;font-size:7.5pt;text-align:center;line-height:15px}}
.nota{{background:#F6F2EA;border-left:4px solid #2148A0;border-radius:8px;padding:9px 12px;margin:8px 0 12px;font-size:10pt;break-inside:avoid}}
.nota.roja{{border-color:#C8102E;background:#FDF1F2}}
table{{width:100%;border-collapse:collapse;margin:6px 0 12px;font-size:9.8pt;break-inside:avoid}}
th{{background:#13233F;color:#fff;text-align:left;padding:6px 9px;font-weight:600}}
td{{padding:6px 9px;border-bottom:1px solid #EDE6D8;vertical-align:top}}
tr:nth-child(even) td{{background:#FBF8F2}}
code{{font-family:ui-monospace,Menlo,monospace;font-size:8.8pt;background:#F1EDE4;border-radius:4px;padding:1px 4px}}
.dos{{display:grid;grid-template-columns:1fr 1fr;gap:12px}}
.indice{{columns:2;column-gap:12mm;padding:0;list-style:none;margin:8px 0 18px}}
.indice li{{padding:5px 0;border-bottom:1px dashed #E5DCCB;font-weight:500}}
.indice li span{{color:#C8102E;font-weight:700;margin-right:8px}}
h3{{font-size:14pt;margin:4px 0}}
'''

flechas = logo.replace('<svg viewBox="0 0 204 120">', '<svg class="flechas" viewBox="0 0 204 120">')

portada = f'''<div class="portada">{flechas}
  <div class="marca">{logo}<div><b>TEACHER DIEGO</b><small>INGLÉS FÁCIL Y RÁPIDO</small></div></div>
  <h1>Guía de tu <em>panel</em></h1>
  <p>Todo lo que necesitas para manejar tu plataforma en teacherdiego.com: alumnos, pagos, clases, actividades, asesorías y prospectos, paso a paso y con capturas.</p>
  <div class="pie"><span>Diciembre 2026 · Versión 1</span><span>Preparada por Asesor Sebas · asesorsebas.com</span></div>
</div>'''

inicio = f'''<section style="page-break-before:auto">
  <div class="cab"><span class="num">★</span><h2>Antes de empezar</h2></div>
  <p class="intro">Tu panel vive en <b>teacherdiego.com/admin</b> y funciona igual en la compu y en el celular. En las capturas, los números rojos marcan lo que tienes que tocar, en orden.</p>
  <ul class="indice">
    <li><span>1</span>Cómo entrar</li><li><span>2</span>Tu panel de un vistazo</li><li><span>3</span>Alumnos y pagos en efectivo</li>
    <li><span>4</span>Subir una clase grabada</li><li><span>5</span>Corregir actividades y exámenes</li><li><span>6</span>Asesorías en vivo</li>
    <li><span>7</span>Prospectos del examen</li><li><span>8</span>Pagos y Mercado Pago</li><li><span>9</span>Ver como alumno y dudas comunes</li>
  </ul>
  <h3>Ligas que vas a compartir</h3>
  {tabla(["Liga", "Para qué"], [
      ["<b>teacherdiego.com</b>", "Tu página: niveles, clase gratis y examen"],
      ["<b>teacherdiego.com/ubicacion</b>", "Examen de ubicación gratis (te deja sus datos)"],
      ["<b>teacherdiego.com/clase</b>", "Lleva directo a tu Zoom de las clases en vivo"],
      ["<b>teacherdiego.com/entrar</b>", "Entrar o crear cuenta (tú y tus alumnos)"],
      ["<b>hi@teacherdiego.com</b>", "Tu correo: lo que llegue ahí te cae en tu Gmail"]])}
  <h3>Lo que vendes</h3>
  {tabla(["Producto", "Precio", "Qué incluye"], [
      ["<b>Un nivel</b> (Básico, Intermedio o Avanzado)", "$400", "Para siempre: 12 temas con su clase grabada, 3 actividades y examen por tema, y el manual para descargar e imprimir. Más 1 mes de asesorías semanales."],
      ["<b>Otro mes de asesorías</b>", "$199", "4 asesorías semanales en vivo de su nivel."],
      ["<b>Intermedio + Básico</b>", "$600", "Los dos niveles (el Básico a mitad de precio). Se ofrece a quien sale alto en el examen."]])}
</section>'''

s1 = sec(1, "Cómo entrar", "No hay contraseña: entras con un código que te llega al correo.",
         '<div class="dos">' + img("01-entrar-rec", f'{r(1)} Tu correo · {r(2)} Mandarme el código') + img("02-codigo-rec", f'{r(3)} El código de 6 números') + '</div>' +
         pasos('Abre <b>teacherdiego.com/entrar</b>.',
               f'Escribe <b>teacherdiegoramirez@gmail.com</b> y toca {btn("Mandarme el código")}.',
               'Te llega un correo de <b>Teacher Diego &lt;hi@teacherdiego.com&gt;</b>. Escribe los 6 números y entras directo a tu panel.') +
         nota('¿No llega? Búscalo en <b>Spam</b> o <b>Promociones</b>. Tu sesión dura 30 días en ese dispositivo.'))

s2 = sec(2, "Tu panel de un vistazo", "Arriba tienes 5 pestañas y el botón para ver la plataforma como la ve un alumno.",
         img("03-panel", "Las pestañas del panel") +
         tabla(["#", "Pestaña", "Para qué sirve"], [
             [r(1), "<b>Alumnos</b>", "Quién compró qué nivel y hasta cuándo tiene asesorías. Ahí registras pagos en efectivo."],
             [r(2), "<b>Contenido</b>", "Tus temas por nivel: clase, actividades, examen y manual."],
             [r(3), "<b>Asesorías</b>", "Día, hora y liga de Zoom de cada nivel."],
             [r(4), "<b>Prospectos</b>", "Los que hicieron el examen de ubicación, con su WhatsApp."],
             [r(5), "<b>Pagos</b>", "Lo cobrado y los avisos de Mercado Pago."],
             [r(6), "<b>Ver como alumno</b>", "Te enseña la plataforma con los ojos de un alumno."]]) +
         nota('Los cuadros con números de arriba son filtros: toca <b>Básico</b>, <b>Con asesorías vigentes</b> o <b>Registrados sin comprar</b> para ver solo a esos alumnos. A los registrados sin comprar vale la pena escribirles.'))

s3 = sec(3, "Alumnos y pagos en efectivo", "Cuando alguien te paga en efectivo o por transferencia, lo registras tú y su nivel se abre al instante.",
         pasos(f'Pide al alumno que se registre en <b>teacherdiego.com/entrar</b> («¿Primera vez? Crea tu cuenta»). Si no puede, dalo de alta tú con {btn("+ Alumno")}.',
               'En <b>Alumnos</b>, búscalo por nombre o correo y tócalo para abrir su ficha.',
               f'Toca {btn("Registrar pago (efectivo/transferencia)")}.',
               f'Elige <b>qué pagó</b>, el <b>nivel</b>, el <b>monto</b> y <b>cómo pagó</b>, y toca {btn("Registrar")}.') +
         '<div class="dos">' + img("05-ficha", f'{r(1)} Registrar pago, en la ficha del alumno') + img("06-pago", f'{r(1)}–{r(5)} Qué pagó, nivel, monto, cómo y Registrar') + '</div>' +
         tabla(["En su ficha también puedes", "Cuándo"], [
             [btn("Cambiar fecha"), "Mover hasta cuándo tiene asesorías (por ejemplo, si faltó por algo justificado)."],
             [btn("Quitar"), "Quitarle un nivel si le devolviste su dinero."],
             ["<b>Cortesía</b>", f'Que vea los 3 niveles sin pagar (familia, becas, colaboradores). Marca la casilla y {btn("Guardar cambios")}.'],
             ["<b>Dar de baja</b>", "Ya no puede entrar."],
             [btn("Cerrar su sesión"), "Cada cuenta solo puede estar abierta en un dispositivo: si la presta, la otra sesión se cierra sola."]]) +
         nota('El puntito de color en la lista dice cómo va cada alumno: <b style="color:#1E7B4F">verde</b> con asesorías vigentes, <b style="color:#2148A0">azul</b> con nivel pero sin asesorías, <b style="color:#C8102E">rojo</b> registrado sin comprar.'))

s4 = sec(4, "Subir una clase grabada", "Cada tema lleva su clase. La de Easy English es gratis: también se ve en tu página principal.",
         nota('<b>Por ahora mándale el video a Sebas</b> (o la liga de descarga de Zoom) y él la sube. La subida directa desde el panel se activa cuando contratemos el servicio de videos.', 'roja') +
         pasos('En <b>Contenido</b>, elige el nivel (<b>Básico</b>).',
               f'En el tema que corresponde, toca {btn("+ Clase")}.',
               'Ponle <b>Título</b>, por ejemplo «Clase · Personas: los pronombres».',
               'En <b>Archivo del video</b> elige el MP4 de tu clase. Se puede desde el celular; no cierres la ventana hasta que la barra termine.',
               f'Toca {btn("Guardar")}. Sale «Procesando…» unos minutos; cuando se quita, tus alumnos ya la ven.') +
         '<div class="dos">' + img("07-contenido", f'{r(1)} Nivel · {r(2)} + Clase en el tema') + img("08-subir-clase", f'{r(1)} Título · {r(2)} Archivo del video') + '</div>' +
         nota('Si la clase ya está en Vimeo, abre «O pega una liga de Vimeo» y pégala en lugar de subir el archivo. Sobre el video, al alumno le aparece su correo moviéndose: así sabes de qué cuenta salió si alguien lo graba.'))

s5 = sec(5, "Corregir actividades y exámenes", "Las 3 actividades y el examen de cada tema ya están cargados. Puedes cambiar cualquier cosa.",
         pasos('En <b>Contenido</b>, toca la actividad o el examen.',
               'A la izquierda editas el texto; a la derecha ves <b>cómo lo ve el alumno</b>, en vivo.',
               f'Toca {btn("Guardar")}. El cambio se ve de inmediato.') +
         img("09-editar-actividad", f'{r(1)} Lo que escribes · {r(2)} Así lo ve el alumno') +
         tabla(["Escribes", "El alumno ve"], [
             ["<code># Título</code>", "El título de la actividad"],
             ["<code>! Tip: …</code>", "Una nota en recuadro"],
             ["<code>? She ___ a teacher. | are | *is | am</code>", "Opción múltiple; el <code>*</code> marca la correcta"],
             ["<code>_ I [am] from Mexico.</code>", "Completar: entre corchetes va la respuesta"],
             ["<code>_ I [don't|do not] like milk.</code>", "Varias respuestas válidas, separadas por <code>|</code>"],
             ["<code>&gt; ¿Qué hiciste ayer?</code>", "Pregunta abierta (no se califica; tú la lees)"],
             ["<code>= teacher = maestro</code>", "Vocabulario en dos columnas"]]) +
         nota(f'Para una nueva: en el tema toca {btn("+ Actividad")} o {btn("+ Examen")}. El sistema califica solo; el alumno nunca ve las respuestas correctas, puede repetir y se guardan todos sus intentos. Con {btn("Ver respuestas de alumnos")} lees lo que contestaron en las abiertas.'))

s6 = sec(6, "Asesorías en vivo", "Cada nivel tiene su asesoría semanal (hora del centro de México):",
         tabla(["Nivel", "Día", "Horario"], [["<b>Básico</b>", "Lunes", "8:00 a 9:00 pm"], ["<b>Intermedio</b>", "Miércoles", "8:00 a 9:00 pm"], ["<b>Avanzado</b>", "Viernes", "8:00 a 9:00 pm"]]) +
         pasos('Ve a la pestaña <b>Asesorías</b>.',
               'Si quieres, cambia el <b>Día</b> o la hora (<b>De</b> y <b>A</b>).',
               'Pega tu liga en <b>Liga de Zoom o Meet</b> (la misma cada semana) y, si quieres, una <b>Nota</b>.',
               f'Toca {btn("Guardar")}.') +
         img("10-asesorias", f'{r(1)} Día · {r(2)} Liga de Zoom · {r(3)} Guardar') +
         nota('La liga solo la ven los alumnos con su mes de asesorías vigente: les sale arriba de su nivel con el botón <b>Entrar a la asesoría</b> y la fecha de la próxima. Debajo de cada nivel ves quién la tiene vigente, con botón de WhatsApp. Cuando se les acaba el mes, siguen viendo sus temas y les sale el botón para suscribirse otro mes por $199.'))

s7 = sec(7, "Prospectos del examen", "Todo el que hace el examen gratis deja su nombre, su correo y, si quiere, su WhatsApp. Le llega su resultado por correo y tú lo ves aquí.",
         img("11-prospectos", f'{r(1)} Bajar la lista en Excel · {r(2)} Escribirle por WhatsApp') +
         tabla(["Ves", "Qué significa"], [
             ["<b>66% → Básico</b>", "Su calificación y el nivel que le recomendó el examen. Con 85% o más le ofrece Intermedio + Básico a $600."],
             ["<b>Ya compró / Registrado</b>", "Si ya se hizo alumno."],
             [btn("WhatsApp"), f'Abre el chat con un mensaje listo para ayudarle a elegir nivel. Si no dejó WhatsApp, sale {btn("Correo")}.'],
             [btn("Descargar lista (Excel)"), "Todos en un archivo para tus campañas."]]) +
         nota('Tip: escríbeles el mismo día que hacen el examen; es cuando más ganas tienen de empezar. Y menciona en tus videos: «¿Quieres saber tu nivel de inglés? Haz el examen gratis en teacherdiego.com/ubicacion».'))

s8 = sec(8, "Pagos y Mercado Pago", "En <b>Pagos</b> ves lo cobrado en el mes, cuántos exámenes de ubicación se han hecho y los avisos de Mercado Pago.",
         img("12-pagos", "La pestaña Pagos") +
         tabla(["Hoy", "Cuando conectes Mercado Pago"], [[
             "Cuando alguien toca «Comprar», te escribe por WhatsApp. Tú cobras y lo registras como pago en efectivo (sección 3).",
             "El alumno paga solo con tarjeta, OXXO o saldo de Mercado Pago; su nivel se abre en cuanto se aprueba y el pago aparece aquí sin que hagas nada."]]) +
         nota(f'Para conectarlo, Sebas necesita tu <b>Access Token</b> de Mercado Pago (él te pasa los pasos). Si alguien dice que pagó y no se le abrió, en su ficha toca {btn("Revisar en Mercado Pago")}.'))

s9 = sec(9, "Ver como alumno y dudas comunes", f'Con {btn("Ver como alumno")} entras a la plataforma igual que tus alumnos, con los 3 niveles abiertos.',
         img("13-alumno", f'{r(1)} Sus niveles · {r(2)} Las 3 pestañas: Clase, Actividades y Manual') +
         tabla(["Si te dicen…", "Respuesta"], [
             ["«No me llega el código»", "Que revise Spam y Promociones y que haya escrito bien su correo. Puede pedir otro a los minutos."],
             ["«Me sacó de mi cuenta»", "Entró desde otro dispositivo: cada cuenta solo puede estar abierta en uno. Que vuelva a entrar con su código."],
             ["«Ya pagué y no veo mi nivel»", f'Si fue en efectivo, regístralo tú. Si fue en Mercado Pago, {btn("Revisar en Mercado Pago")} en su ficha.'],
             ["«No veo la liga de la asesoría»", "Se le acabó su mes (renueva por $199) o todavía no pones la liga en Asesorías."],
             ["«¿Cómo bajo el manual?»", "Pestaña <b>Manual</b> de su nivel → <b>Descargar el manual (PDF)</b>. Lleva su nombre en cada hoja."]]) +
         nota('Cualquier otra cosa, o si quieres cambiar algo de la plataforma: WhatsApp a Sebas.'))

html = f'<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Guía del panel · Teacher Diego</title><style>{CSS}</style></head><body>{portada}{inicio}{s1}{s2}{s3}{s4}{s5}{s6}{s7}{s8}{s9}</body></html>'
open('/home/claude/guia/guia.html', 'w').write(html)

with sync_playwright() as p:
    br = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    pg = br.new_page()
    pg.goto("file:///home/claude/guia/guia.html")
    pg.wait_for_timeout(1500)
    pg.pdf(path="/home/claude/guia/guia.pdf", format="Letter", print_background=True, prefer_css_page_size=True)
    br.close()
print("ok")
