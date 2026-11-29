import json, datetime
AZ,RO,MA,PE='#2148A0','#C8102E','#13233F','#F6F2EA'
AZC,ROC='#6C97E8','#E8364A'
def sym(a,r,center=True,op='.5'):
    s=(f'<path d="M6 0H62L67.9 8z" fill="{a}"/><path d="M6 120H62L67.9 112z" fill="{a}"/>'
       f'<path d="M30 30L80.7 25.5 87.3 34.5z" fill="{a}"/><path d="M30 90L87.3 85.5 80.7 94.5z" fill="{a}"/>')
    if center: s+=f'<path d="M22 60L106 55.5V64.5z" fill="{r}" opacity="{op}"/>'
    s+=f'<path d="M62 0h44l44 60-44 60H62l44-60z" fill="{a}"/><path d="M116 0h44l44 60-44 60h-44l44-60z" fill="{r}"/>'
    return s
def logo(w,a=AZ,r=RO,label="Logo Teacher Diego",sx=1,sy=1):
    W=round(w); H=round(w*120/204*sy/sx)
    k=w/204
    return f'<svg aria-label="{label}" viewBox="0 0 {W} {H}" width="{W}" height="{H}" style="width:{W}px;height:{H}px"><g transform="scale({k*1:.4f},{k*sy/sx:.4f})">{sym(a,r)}</g></svg>'
def solo(w,a=AZ,r=RO):
    W=round(w); H=round(w*120/142); k=w/142
    return f'<svg aria-label="Símbolo: dos flechas" viewBox="0 0 {W} {H}" width="{W}" height="{H}" style="width:{W}px;height:{H}px"><g transform="scale({k:.4f})"><path d="M0 0h44l44 60-44 60H0l44-60z" fill="{a}"/><path d="M54 0h44l44 60-44 60H54l44-60z" fill="{r}"/></g></svg>'
def wm(size,color=MA,sub=RO,subsize=None):
    subsize=subsize or max(24,round(size*.24))
    return (f'<div class="wm"><p class="wm-t" style="font-size:{size}px;color:{color}">TEACHER<br>DIEGO</p>'
            f'<p class="wm-s" style="font-size:{subsize}px;color:{sub}">INGLÉS FÁCIL Y RÁPIDO</p></div>')
PIE='<p class="pie">Teacher Diego · Manual de identidad</p>'
def cmyk(h):
    r,g,b=[int(h[i:i+2],16)/255 for i in (1,3,5)]
    k=1-max(r,g,b); c,m,y=[(1-x-k)/(1-k) if k<1 else 0 for x in (r,g,b)]
    return ' '.join(str(round(v*100)) for v in (c,m,y,k)), ', '.join(str(int(h[i:i+2],16)) for i in (1,3,5))
S={}
S['portada']=f'''<section id="portada" class="claro portada">
<div class="port-l">{logo(560)}</div>
<div class="port-r">{wm(120)}<p class="port-t">Manual de identidad</p><p class="meta">Noviembre 2026 · versión 1</p></div>
<aside>Manual de identidad de Teacher Diego: logo, colores, letras, voz y aplicaciones.</aside>
</section>'''
S['marca']=f'''<section id="marca" class="oscuro">
<p class="kicker kc">La marca</p>
<h1 class="frase">El inglés es <span class="rojo-c">fácil y rápido</span><br>cuando tienes un buen método.</h1>
<div class="tres">
<div class="dato"><p class="dato-n">18</p><p class="dato-t">años enseñando inglés</p></div>
<div class="dato"><p class="dato-n">3</p><p class="dato-t">niveles: Básico, Intermedio y Avanzado</p></div>
<div class="dato"><p class="dato-n">1</p><p class="dato-t">manual que la gente le pedía desde TikTok</p></div>
</div>
<p class="pie pie-c">Teacher Diego · Manual de identidad</p>
</section>'''
S['esencia']=f'''<section id="esencia" class="claro">
<p class="kicker">Esencia</p>
<h2>Qué es Teacher Diego</h2>
<div class="cards3">
<div class="card"><h3>La promesa</h3><p>Aprender inglés sin enredos: explicación corta, práctica y clase grabada en cada tema, con asesoría en vivo cada semana.</p></div>
<div class="card"><h3>La personalidad</h3><p>Cercana, clara y con energía. Un maestro que te habla de tú y te hace sentir que sí puedes.</p></div>
<div class="card"><h3>Lo que no es</h3><p>Una escuela rígida ni teoría de más. La marca es el método, no la persona: Diego da la cara en sus videos.</p></div>
</div>
{PIE}
</section>'''
S['logo']=f'''<section id="logo" class="claro">
<p class="kicker">El logo</p>
<h2>Dos flechas que avanzan</h2>
<div class="dos">
<div class="logo-caja">{logo(640)}</div>
<div class="puntos">
<div class="punto"><p class="pn">1</p><p class="pt"><b>Dos flechas.</b> Avanzar y llegar directo: azul y rojo, los colores que Diego ya usaba.</p></div>
<div class="punto"><p class="pn">2</p><p class="pt"><b>Cinco líneas de estela.</b> La velocidad: las de las orillas van al ras de la flecha.</p></div>
<div class="punto"><p class="pn">3</p><p class="pt"><b>Línea roja desvanecida al centro.</b> Une los dos colores y apunta hacia adelante.</p></div>
<div class="punto"><p class="pn">4</p><p class="pt"><b>TEACHER DIEGO</b> en Poppins Bold y el lema en rojo.</p></div>
</div>
</div>
{PIE}
</section>'''
S['versiones']=f'''<section id="versiones" class="claro">
<p class="kicker">Versiones</p>
<h2>Una para cada espacio</h2>
<div class="grid4">
<div class="ver"><div class="tile t-perla"><div class="h">{logo(200)}{wm(60)}</div></div><p class="cap">Horizontal · la principal</p></div>
<div class="ver"><div class="tile t-blanco"><div class="v">{logo(130)}{wm(34)}</div></div><p class="cap">Apilada · espacios altos</p></div>
<div class="ver"><div class="tile t-marino"><div class="h">{logo(200,AZC,ROC)}{wm(60,PE,ROC)}</div></div><p class="cap">Sobre fondo oscuro</p></div>
<div class="ver"><div class="tile t-blanco"><div class="h">{logo(170)}<div class="sep"></div>{solo(96)}</div></div><p class="cap">Símbolo · y a 32 px o menos, solo flechas</p></div>
</div>
{PIE}
</section>'''
S['proteccion']=f'''<section id="proteccion" class="claro">
<p class="kicker">Espacio y tamaño</p>
<h2>Dale aire al logo</h2>
<div class="dos">
<div class="zona"><div class="h">{logo(260)}{wm(76)}</div></div>
<div class="puntos">
<div class="punto"><p class="pn">↔</p><p class="pt"><b>Zona libre:</b> alrededor deja al menos la mitad de la altura de las flechas, sin textos ni bordes.</p></div>
<div class="punto"><p class="pn">A</p><p class="pt"><b>Logo completo:</b> mínimo 140 px de ancho en pantalla o 35 mm impreso.</p></div>
<div class="punto"><p class="pn">B</p><p class="pt"><b>Símbolo con estela:</b> mínimo 48 px.</p></div>
<div class="punto"><p class="pn">C</p><p class="pt"><b>32 px o menos</b> (favicon, íconos): solo las dos flechas, sin líneas.</p></div>
</div>
</div>
{PIE}
</section>'''
bad=lambda inner,txt,cls="t-perla": f'<div class="ver"><div class="tile {cls}">{inner}<p class="x">✕</p></div><p class="cap">{txt}</p></div>'
S['incorrectos']=f'''<section id="incorrectos" class="claro">
<p class="kicker">Usos incorrectos</p>
<h2>Así no</h2>
<div class="grid4">
{bad(logo(260,'#1E9E5A','#F28C28'),'No cambies los colores')}
{bad(logo(150,sy=1.6),'No lo estires ni lo aplastes')}
{bad(logo(260),'No lo pongas sobre un color que lo pierda','t-azul')}
{bad('<div class="girado">'+logo(240)+'</div>','No lo gires ni le pongas efectos')}
</div>
{PIE}
</section>'''
def sw(name,h,use,dark=False):
    c,rgb=cmyk(h)
    return f'<div class="sw"><div class="sw-c" style="background:{h}"></div><p class="sw-n">{name}</p><p class="sw-d">{h}<br>RGB {rgb}<br>CMYK {c}</p><p class="sw-u">{use}</p></div>'
S['colores']=f'''<section id="colores" class="claro">
<p class="kicker">Colores</p>
<h2>Los de siempre, afinados</h2>
<div class="sws">
{sw('Perla',PE,'El fondo. Da calidez y aire.')}
{sw('Marino',MA,'Textos y fondos serios.')}
{sw('Azul',AZ,'La flecha y los títulos de nivel.')}
{sw('Rojo',RO,'Botones, precios y lo importante.')}
</div>
<p class="nota-c">Sobre fondo marino se usan sus versiones claras: azul <b>#6C97E8</b> y rojo <b>#E8364A</b>.</p>
{PIE}
</section>'''
S['proporcion']=f'''<section id="proporcion" class="claro">
<p class="kicker">Proporción</p>
<h2>Mucho perla, poco rojo</h2>
<div class="barra"><div style="flex:55;background:{PE}" class="bp"></div><div style="flex:25;background:{MA}"></div><div style="flex:12;background:{AZ}"></div><div style="flex:8;background:{RO}"></div></div>
<div class="barra-l"><p style="flex:55">Perla 55%</p><p style="flex:25">Marino 25%</p><p style="flex:12">Azul 12%</p><p style="flex:8">Rojo 8%</p></div>
<p class="lead">El rojo funciona porque aparece poco: úsalo para lo que debe llamar la atención, como el botón de inscribirse o la palabra clave de un título.</p>
{PIE}
</section>'''
S['tipografia']=f'''<section id="tipografia" class="claro">
<p class="kicker">Tipografía</p>
<h2>Dos letras, cada una con su papel</h2>
<div class="tipos">
<div class="tipo"><p class="aa pop">Aa</p><p class="tn">Poppins</p><p class="tu">Bold para el logo, niveles, botones y frases cortas. Regular para todo el texto.</p><p class="tm pop">Aquí es fácil y rápido.</p></div>
<div class="tipo"><p class="aa lora">Aa</p><p class="tn">Lora</p><p class="tu">Títulos de página y frases que se leen con calma. Da el toque de manual.</p><p class="tm lora">¿Quieres aprender inglés y no has podido?</p></div>
</div>
<p class="nota-c">Las dos son gratis en Google Fonts. Si no están disponibles: Arial para Poppins y Georgia para Lora.</p>
{PIE}
</section>'''
S['voz']=f'''<section id="voz" class="claro">
<p class="kicker">Voz</p>
<h2>Cómo habla Teacher Diego</h2>
<div class="reglas"><p class="regla">Habla de tú</p><p class="regla">Frases cortas</p><p class="regla">Siempre: fácil y rápido</p><p class="regla">Un toque de inglés: Hi! · Let's go!</p></div>
<table class="tabla">
<tr><th style="width:50%">Así sí</th><th>Así no</th></tr>
<tr><td>¿Quieres aprender inglés y no has podido?</td><td>Programa integral de enseñanza del idioma inglés.</td></tr>
<tr><td>Explicación corta, práctica y listo.</td><td>Metodología basada en competencias comunicativas.</td></tr>
<tr><td>Hoy aprendes a presentarte en inglés.</td><td>En esta lección se abordará la presentación personal.</td></tr>
</table>
<aside>Pendiente confirmar con Diego si habla de tú o de usted; en TikTok habla de tú.</aside>
{PIE}
</section>'''
def libro(cls,name,temas,a,r):
    return f'<div class="nv"><div class="libro {cls}"><p class="lb-k">El manual</p><p class="lb-n">{name}</p><p class="lb-t">{temas}</p><div class="lb-logo">{logo(120,a,r)}</div></div></div>'
S['niveles']=f'''<section id="niveles" class="claro">
<p class="kicker">Los niveles</p>
<h2>Un manual por nivel, un color por manual</h2>
<div class="libros">
<div class="col-l">{libro('lb1','Básico','12 temas',AZ,RO)}<p class="cap">Perla con lomo azul</p></div>
<div class="col-l">{libro('lb2','Intermedio','12 temas',AZC,ROC)}<p class="cap">Azul</p></div>
<div class="col-l">{libro('lb3','Avanzado','+ examen final',AZC,ROC)}<p class="cap">Marino con lomo rojo</p></div>
</div>
{PIE}
</section>'''
S['fotografia']=f'''<section id="fotografia" class="claro">
<p class="kicker">Fotografía</p>
<h2>Gente real aprendiendo</h2>
<div class="grid4 g4b">
<div class="card"><x-icon name="Users" class="ic"></x-icon><h3>Todas las edades</h3><p>Estudiantes, gente que trabaja, viajeros y adultos mayores.</p></div>
<div class="card"><x-icon name="Home" class="ic"></x-icon><h3>Luz natural</h3><p>En casa, la oficina o de viaje; ambientes cálidos y de todos los días.</p></div>
<div class="card"><x-icon name="Play" class="ic"></x-icon><h3>En línea</h3><p>Con celular, compu o audífonos: aprendiendo desde donde estén.</p></div>
<div class="card card-no"><x-icon name="Warning" class="ic ic-r"></x-icon><h3>Evita</h3><p>Salones tradicionales, poses falsas de estudio y clichés de banderas.</p></div>
</div>
<p class="nota-c">Diego aparece en sus videos; en la página y la publicidad, la cara de la marca son los alumnos.</p>
{PIE}
</section>'''
S['aplicaciones']=f'''<section id="aplicaciones" class="claro">
<p class="kicker">Aplicaciones</p>
<h2>La marca en acción</h2>
<div class="apps">
<div class="app"><div class="avatar">{logo(190)}</div><p class="cap">Foto de perfil en redes</p></div>
<div class="app"><div class="vertical"><p class="v-k">Tema 3</p><p class="v-t">Verbo<br>to be</p><p class="v-s">fácil y rápido</p><div class="v-logo">{logo(110,AZC,ROC)}</div></div><p class="cap">Portada de video (TikTok, Reels)</p></div>
<div class="app"><div class="tarjeta"><div class="tj-l"><div class="h tj-h">{logo(110)}<p class="tj-m">TEACHER<br>DIEGO</p></div><p class="tj-t">¿Quieres aprender inglés y no has podido?</p><p class="tj-u">teacherdiego.com</p></div><div class="qr"><p>QR</p></div></div><p class="cap">Tarjeta con QR</p></div>
</div>
{PIE}
</section>'''
S['cierre']=f'''<section id="cierre" class="oscuro cierre">
<div class="cierre-c">{logo(360,AZC,ROC)}<p class="c-t">Inglés fácil y rápido.</p><p class="c-u">teacherdiego.com</p></div>
<p class="pie pie-c">Identidad desarrollada por Asesor Sebas · noviembre 2026</p>
</section>'''
order=list(S)
for k,v in S.items(): open(f'project/slides/{k}.html','w').write(v)
deck={"v":5,"createdOnFiles":{"v":1,"at":datetime.datetime.now(datetime.UTC).strftime('%Y-%m-%dT%H:%M:%SZ')},"lists":"css","format":{"v":1,"shared":["project/deck.css"]},
"title":"Teacher Diego · Manual de identidad","order":order,"cover":"portada",
"sections":{"s1":{"description":"La marca: qué es y qué promete","start":"portada"},"s2":{"description":"El logo, sus versiones y cómo usarlo","start":"logo"},"s3":{"description":"Colores, letras y voz","start":"colores"},"s4":{"description":"Niveles, fotografía y aplicaciones","start":"niveles"}},
"faces":{"poppins":{"family":"Poppins","href":"https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;700&display=swap"},"lora":{"family":"Lora","href":"https://fonts.googleapis.com/css2?family=Lora:wght@500;600;700&display=swap"}},"designSystems":[]}
json.dump(deck,open('project/deck.json','w'),ensure_ascii=False,indent=1)
print(order)
