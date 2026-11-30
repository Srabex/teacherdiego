# Teacher Diego — instrucciones para agentes

Cliente: **Diego**, maestro de inglés (cliente de Asesor Sebas desde nov 2026). Marca **"Teacher Diego · El manual"**: la plataforma es su manual de inglés en línea con membresía.
Objetivo: que se registren y paguen solos (pago único por nivel en Mercado Pago), que cada quien vea solo los niveles que compró y que su metodología no circule fuera de la plataforma.

## Estado (30 nov 2026)
- **Básico cargado (30 nov 2026)** desde el audio y el manual de Diego: intro gratis **"Easy English: El inglés es fácil"** + 12 temas (orden de Diego: 1 Estructura del inglés, 2 Personas, 3 Verbos, 4 Simple, 5 Continuo, 6 Perfecto, 7 Negativos, 8 Preguntas sí/no, 9 WH, 10 Contracciones, **11 Verbo VIP (Be)**, **12 The Boss: perfecto continuo**), 3 actividades + 1 examen cada uno (347 ejercicios). Fuente: `worker/contenido-basico.js`; se carga sola UNA vez en la base (`cargarBasico` en db.js, marca `meta.basico_v1`) y quita el "Tema 1 · Ejemplo". Después se edita desde el panel (volver a correr no pisa cambios).
- **Clases**: Diego graba una diaria en vivo (gratis, por promoción) a partir del 1 dic 2026, 8 a 9 pm, empezando por Easy English; se suben al tema correspondiente. Promo de la primera: `diseno/promo/clase-1.html` (post 1080 y `?story` 1080×1920).
- **Clase gratis**: el tema con `modulos.gratis = 1` (Easy English) lo ve cualquiera: en la landing (sección `#clase-gratis`, `/api/clase-gratis`, sin cuenta) y dentro de la plataforma aunque no haya comprado. Sin video aún, la landing invita a la clase en vivo por WhatsApp.
- **Manual PDF original de Diego** (29 hojas, "3a edición oct 2026") descargable en la pestaña Manual (`/api/manual/basico.pdf`) con "Uso personal de <nombre> (<correo>)" al pie de cada hoja. Preparación: `python3 herramientas/preparar-manual.py <pdf> basico` → `worker/manuales/basico.js` (PDF en base64 con un hueco de espacios de largo fijo; `worker/manual-pdf.js` solo escribe esos bytes, no cambia tamaños). Para Intermedio/Avanzado: correr el script con su PDF y agregarlo a `MANUALES` en `manual-pdf.js`. Si un nivel no tiene PDF, la pestaña usa el manual armado con las lecciones `tipo = manual` (`/manual?nivel=`).
- **Examen de ubicación** gratis en `/ubicacion` (`worker/ubicacion.js`): 32 preguntas de opción múltiple sobre todo el Básico, califica el Worker, guarda solo el resultado en la tabla `ubicacion` (sin datos personales). ≥85% → "Puedes entrar al Intermedio" + oferta **Intermedio + Básico a mitad de precio**; si no → Básico. **Nunca Avanzado** (decisión de Diego). Botón para mandarle el resultado a Diego por WhatsApp. Estadísticas de 30 días en el panel → Pagos.
- **Combo** (`concepto = combo`, `PRECIO_NIVEL × 1.5` = $600): abre Intermedio y Básico. Se ofrece en el resultado alto de ubicación y en la tarjeta de compra del Intermedio a quien no tiene el Básico. Diego quiere que todos tomen el Básico.
- Horarios se muestran como "hora del centro de México" (Diego está en Guadalajara; misma hora que Chihuahua).

## Estado (28 nov 2026)
- **Plataforma por niveles publicada en `main` el 28 nov 2026** (decisión de Sebas, para que Diego la vea con su correo). 12 pruebas pasan. Falta: Secrets de Mercado Pago y probar una compra real de $400 (mientras, comprar manda a WhatsApp).
- Landing nueva publicada en `main` (28 nov 2026): niveles Básico/Intermedio/Avanzado a $400. Los botones de cada nivel (`data-nivel`) van a crear cuenta y pagar **si Mercado Pago está conectado**; si no, a WhatsApp (lo decide `sitio.js` con `/api/publico.pago_en_linea`).
- Fotos de "Para quién es": poner `public/s/img/estudiantes.webp`, `trabajo.webp`, `viajes.webp`, `adultos.webp` (stock, 4:3, ~900 px). Si no existen se ve una textura de marca. Las fotos de Diego (`diego-*.webp`) ya no se usan.
- Datos de Diego (28 nov 2026): WhatsApp **52 33 3708 1210** (`WHATSAPP`), correo **teacherdiegoramirez@gmail.com** (en `ADMIN_EMAILS`), asesorías de **8 a 9 pm**.
- **Falta**: temas y manual del Básico (Claude genera 3 actividades + 1 examen por tema), clases grabadas (Zoom), liga de Zoom/Meet de cada asesoría (panel → Asesorías), precio de renovación de asesorías (`PRECIO_ASESORIAS`), Access Token de MP, contratar Stream, nombre completo y domicilio para el aviso de privacidad.

## Concepto de marca (lo que dijo Diego, 26–27 nov 2026)
- La marca es **"el método Teacher Diego"**, no Diego en persona: sin fotos suyas en la página; alumnos de todas las edades y distintos maestros. Le gusta el nombre Teacher Diego.
- **Eslogan elegido por Diego: "Fácil y rápido"** (el inglés es fácil y rápido). Las dos flechas significan eso: rápido, sencillo, dirigido.
- Colores que le gustan y se respetan: azul, rojo y perla (los de su logo anterior "Aprende inglés"). Propuestas de logo en `diseno/logo-*.html` (flechas planas; favoritas de Sebas: con líneas de velocidad, opción 3 "flecha con cola"). Bocetos de personaje en `diseno/personaje-conceptos.html` (Manu, el manual, recomendado).
- Historia: maestro de inglés desde hace **18 años**. Empezó a hacer TikTok por una tarea de la universidad y se volvió creador de contenido de inglés; quiere hacer muy bien YouTube y TikTok. La plataforma es para monetizar a la gente que llega por redes. Para él es el proyecto central, su siguiente paso.
- **El manual**: lo hizo él (con su conocimiento y ayuda de IA) para venderlo; muy práctico y sencillo: explicación breve de cada tema + práctica. Mucha gente se lo pide.
- Le gusta el concepto de multinivel, pero quiere enfocarse en ser maestro de inglés (posible idea futura: maestros o embajadores que impartan o recomienden el método).
- Oferta: una sola membresía (grabaciones, ejercicios en línea, manual y asesoría semanal); clases personalizadas con él aparte. Hoy tiene ~5 alumnos. Precio de la plataforma pendiente de cerrar con Sebas (Diego esperaba máx. $4,000); videos en Stream a costo real.

## Modelo de venta CONFIRMADO por Diego (audios del 28 nov 2026) — siguiente etapa: rehacer la plataforma
- **3 niveles**: Básico, Intermedio, Avanzado. **$400 cada uno, pago único** (Checkout Pro de Mercado Pago, no suscripción). 12 temas por nivel.
- Al comprar un nivel el alumno tiene **dos accesos**:
  1. **Para siempre** (las 3 pestañas del nivel dentro de la plataforma):
     - **Clase**: la clase grabada de cada tema (las del Básico ya existen, grabadas en Zoom con alumnos reales; Diego las va a buscar y subir).
     - **Actividades**: por cada tema, **3 actividades digitales + 1 examencito**. Se pueden repetir las veces que quiera; **se guardan todos los intentos con su calificación** (no se borra la anterior) para que vea cómo mejora.
     - **Manual**: el manual del nivel **se puede descargar** (decisión de Diego; cambia la regla anterior de "nada se descarga"). Sugerido: PDF con el nombre/correo del alumno estampado.
  2. **Un mes de asesorías en vivo** de su nivel (una por semana). Al terminar el mes las pierde (no los temas); puede pagar otro mes (precio de renovación por definir).
- **Horarios de asesorías** (todas de 8 a 9; falta confirmar si es de la noche): **lunes Básico, miércoles Intermedio, viernes Avanzado**. El alumno se adapta a esos horarios. Se graban.
- **Asesorías personalizadas** → botón para contratar directo a Diego por WhatsApp (ya está en la landing: "Quiero clases particulares").
- **Contenido**: Diego manda los 12 temas del Básico y su manual (hecho con IA). Claude genera las 3 actividades + el examen de cada tema a partir del manual. Intermedio y Avanzado: Diego va a cambiar temas y manuales y aún no graba esas clases; se pueden vender ya las asesorías de esos niveles e ir subiendo las clases conforme las grabe.
- **Voz**: de tú (confirmado).
- **WhatsApp de Diego**: el mismo número del que le escribe a Sebas (falta que Sebas lo pase). Correo de Diego para admin: Sebas ya lo tiene (falta pasarlo).
- Sebas le ofreció: correo **hi@teacherdiego.com** que reenvía a su Gmail y le permite responder como hi@ (Cloudflare Email Routing + "enviar como" con SMTP de Resend), firma de correo con el logo, embudo de ventas; redes (Facebook/Instagram Teacher Diego) y pautas serían un servicio aparte. Plataforma usable en una semana o menos.
- A futuro: app.

## Reglas de negocio (modelo por niveles)
- **Niveles**: `basico`, `intermedio`, `avanzado` (`NIVELES` en `worker/db.js`). Cada nivel tiene **temas** (tabla `modulos`, columna `nivel`). En cada tema: la **clase** (`videos`) y lecciones con `tipo`: `actividad` (3), `examen` (1) y `manual` (la parte del manual de ese tema).
- **Compra** (tabla `compras`, una fila por alumno y nivel): el nivel es **para siempre** (clase, actividades, manual) y abre **un mes de asesorías** desde el día de la compra (`asesorias_hasta`). Renovar asesorías (`concepto = asesorias`) suma un mes desde el fin del mes actual (o desde hoy si ya terminó); solo si ya tiene el nivel. `registrarCompra` en `worker/mp.js`, una sola vez por id de pago.
- Precios en `vars`: `PRECIO_NIVEL` (400) y `PRECIO_ASESORIAS` (vacío = renovar manda a WhatsApp).
- `nivelesDe` (db.js) calcula lo que ve cada quien: admins y `cortesia = 1` ven los 3 niveles; `baja = 1` no entra (se le cierra la sesión).
- **Intentos**: cada vez que califica una actividad o examen se guarda una fila en `intentos` (no se borra la anterior); el alumno ve su historial y su mejor calificación. Tope de 60 intentos por actividad al día. `respuestas` guarda solo el último (lo usa el panel para leer las respuestas abiertas).
- **Asesorías** (tabla `asesorias`, una por nivel): día (1 = lunes … 7), hora de inicio y fin, liga de Zoom/Meet y nota. Base: lunes Básico, miércoles Intermedio, viernes Avanzado, 20:00 a 21:00. La liga solo le llega a quien tiene asesorías vigentes. `proximaAsesoria` calcula la siguiente fecha (UTC-6, hora del centro de México = Chihuahua).
- **Manual descargable**: `/manual?nivel=basico` junta las lecciones `tipo = manual` de todos los temas del nivel (en orden) con portada "Preparado para <nombre>", marca de agua con el correo y pie en cada hoja con nombre y correo (`@page @bottom-center`, Chrome/Edge). "Descargar PDF" = imprimir → Guardar como PDF. Es la única página que se deja imprimir (`body.manual-pagina`).
- Pagos en efectivo/transferencia/cortesía: ficha del alumno → "Registrar pago" (nivel o renovar asesorías). En la ficha también: cambiar fecha de fin de asesorías y quitar un nivel (reembolso).
- **Una sola sesión por alumno**: entrar en otro dispositivo cierra la anterior (frena cuentas prestadas). Admins pueden tener varias.
- Login: código de 6 dígitos por correo (Resend), 15 min, 5 intentos, 5 códigos por hora; cookie `td_sesion` de 30 días (en la base solo el hash). Correo nuevo → registro con nombre, correo y WhatsApp. `/entrar?registro=1&nivel=basico` recuerda el nivel y al entrar abre ese nivel para comprarlo.
- Mensajes de WhatsApp: "Hola Teacher Diego, vengo de <dominio>." (+ "vi tu anuncio" con `?utm_source=`).
- Columnas viejas sin uso: `alumnos.plan`, `acceso_hasta`, `mp_suscripcion`, `mp_estado`; `plan_min` en módulos/videos/lecciones.

## Protección del material
- Las actividades no existen como PDF: se escriben en el panel con un formato sencillo (`public/s/formato.js`, la chuleta está en el editor) y se guardan en D1. Al alumno nunca le llegan las respuestas correctas: califica el Worker.
- Marca de agua en mosaico con el correo del alumno y la fecha sobre la lección; sobre el video, su correo se mueve cada 9 s. Sin seleccionar texto, sin menú contextual, al imprimir sale en blanco (salvo el manual, que Diego decidió que sí se descarga, con el nombre del alumno estampado). Las capturas de pantalla no se pueden evitar: la marca sirve para saber de qué cuenta salió.
- Videos en **Cloudflare Stream** (decisión de Sebas, 25 nov 2026: Vimeo Core con candado de dominio cuesta $900/mes o ~$7,650 de golpe al año; Stream se paga por uso, ~$430–590/mes con 30 alumnos, y lo cobra la cuenta de Sebas, que se lo incluye a Diego en su mensualidad). `worker/stream.js`: Diego sube desde el panel (subida por partes, protocolo tus, del navegador directo a Stream; el Worker solo crea la subida con `requiresignedurls` y máx. 4 h); el panel revisa cada 20 s hasta que Stream termina de procesar (`stream_listo`, minutos automáticos); al alumno solo le llega un iframe con **permiso firmado (JWT RS256) que caduca en 4 h**. La llave de firma se crea sola la primera vez (`meta.stream_llave`). Borrar o reemplazar un video lo borra de Stream (para no pagar almacenamiento). Vimeo sigue soportado como respaldo (pegar liga).
- Config Stream: var `CF_ACCOUNT_ID` (cuenta de Sebas, en `wrangler.jsonc`) + Secret `CF_STREAM_TOKEN` (token de API con permiso **Stream: Edit**). Stream debe estar contratado en la cuenta (mínimo USD 5/mes por 1,000 min guardados; USD 1 por cada 1,000 min vistos).

## Mercado Pago (worker/mp.js) — Checkout Pro, falta probar con cuentas de prueba
- Pago único: `POST /checkout/preferences` con un artículo (`Teacher Diego · Nivel Básico` o `Asesorías en vivo · Básico (1 mes)`), `external_reference = alumno:<id>:<nivel|asesorias>:<nivel>`, `back_urls` a `/clases?pago=listo` (fallo: `?pago=fallo`), `auto_return: approved`, `notification_url = /api/mp/aviso?source_news=webhooks`. Se manda al alumno al `init_point`. Acepta tarjeta, OXXO y saldo de MP.
- Webhook: `POST /api/mp/aviso` (en la app de MP: Webhooks → evento **Pagos**). Valida `x-signature` con `MP_WEBHOOK_SECRET`; consulta `GET /v1/payments/:id` y si está `approved` registra la compra (una sola vez por `pay:<id>`). Todo queda en `mp_avisos` (pestaña Pagos del panel).
- Al volver del checkout, `/clases` llama a `/api/pago/revisar` con el `payment_id` (y busca por `external_reference`) por si el aviso tarda. Un alumno no puede reclamar el pago de otro (se revisa el id en la referencia). En el panel: "Revisar en Mercado Pago".
- No deja comprar dos veces el mismo nivel ni renovar asesorías sin tener el nivel.
- Secrets: `MP_ACCESS_TOKEN` (producción, de la cuenta de Diego), `MP_WEBHOOK_SECRET`. Sin token, los botones de compra mandan a WhatsApp.

## Arquitectura (sin compilación, sin npm)
- `worker/index.js` (rutas; públicas: `/api/publico`, `/api/ubicacion`, `/api/clase-gratis`) · `ubicacion.js` · `contenido-basico.js` · `manual-pdf.js` + `manuales/` · `db.js` (tablas que se crean solas + acceso) · `auth.js` (código por correo, sesiones) · `contenido.js` (catálogo, video, lección) · `admin.js` (panel) · `mp.js` (Mercado Pago) · `stream.js` (videos) · `util.js`.
- `public/`: `index.html` (landing), `entrar.html`, `clases.html` + `s/clases.js`, `manual.html` + `s/manual.js` + `s/manual.css` (manual descargable), `admin.html` + `s/admin.js`, `s/hoja.js` (pinta lecciones), `s/formato.js` (lo usan Worker y panel), `s/estilos.css`, `s/app.css`, fuentes Lora + Poppins servidas desde `s/fuentes/`.
- D1 `teacherdiego` (ID 42ea061f-a4fb-4c5a-9ed2-57b25c7bee7a, binding `DB`): `alumnos`, `codigos`, `sesiones`, `modulos` (temas), `videos`, `lecciones`, `respuestas`, `intentos`, `compras`, `asesorias`, `pagos` (con `concepto`), `mp_avisos`, `meta`. **Se crean solas** al primer `/api/*` (con un tema de ejemplo). Tablas o columnas nuevas: agregar a `MIGRACIONES` en `db.js` (ahí están las del modelo por niveles).
- Precios, WhatsApp, admins y remitente en `vars` de `wrangler.jsonc` (la landing los lee de `/api/publico`). Secrets: `RESEND_API_KEY` (llave `plataforma` de la cuenta de Resend **propia de Teacher Diego**, registrada con hi@teacherdiego.com, solo dominio teacherdiego.com), `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`. Remitente `Teacher Diego <hi@teacherdiego.com>` (var `REMITENTE`).
- Dominio: **teacherdiego.com** (Cloudflare Registrar, comprado el 28 nov 2026 en la cuenta de Sebas). `routes` en `wrangler.jsonc`: teacherdiego.com, www y el subdominio viejo teacherdiego.asesorsebas.com; www y el subdominio redirigen 301 (`DOMINIO`, `REDIRIGIR`). **Correo (30 nov 2026):** hi@teacherdiego.com con Cloudflare Email Routing (por ahora hi@ y catch-all → srab17.6@gmail.com, porque el Gmail de Diego seguía *Pending*; al verificarlo, cambiar hi@ → teacherdiegoramirez@gmail.com). Resend: cuenta propia de Teacher Diego (la de Sebas llegó al límite de dominios), teacherdiego.com verificado el 30 nov 2026 (Auto configure). Códigos de entrada y resultados del examen salen de hi@; las respuestas llegan a hi@. Gmail de Diego: "Enviar como" hi@ con SMTP de Resend (`smtp.resend.com`, 465 SSL, usuario `resend`, llave `gmail-hi`); ojo, Google lo quita en enero 2027. Pendiente: revisar contacto del registrante y renovación automática.

## Marca
- Colores: marino `#13233F`, azul real `#2148A0`, rojo `#C8102E`, perla `#F6F2EA`; sobre fondo oscuro `#6C97E8` / `#E8364A`. Lora (títulos) + Poppins (texto y logo).
- **Logo elegido (28 nov 2026): "Peine" B con el centro rojo desvanecido (opacidad .5)**: dos flechas (azul y roja) con 5 líneas de velocidad, las de las orillas al ras. Palabra "TEACHER DIEGO" en Poppins Bold mayúsculas + "INGLÉS FÁCIL Y RÁPIDO" en rojo. A 32 px o menos solo las dos flechas (`public/favicon.svg`). Fuentes: `public/logo.svg`, `LOGO` y `LOGO_OSCURO` en `public/s/comun.js`, `diseno/logo-peine.html`. Manual de identidad (15 láminas, 28 nov 2026): https://claude.ai/artifact/BFwnTfpaEj5jz1agj1F9Ec ; copia y generador en `diseno/manual-identidad/` (`python3 gen.py`). Voz "de tú" pendiente de confirmar con Diego.
- Estándar cumplido: OG `public/og.jpg` (fuente `diseno/og.html`), favicon e íconos (fuente `diseno/icono.html`), manifest, `EducationalOrganization`, robots, sitemap, 404 y aviso de privacidad (borrador).
- Regenerar imágenes: `google-chrome --headless=new --window-size=1200,630 --screenshot=/tmp/og.png file://$PWD/diseno/og.html` (y 512×512 para el ícono), luego convertir con PIL.

## Pruebas
- `node --test test/*.test.js` (Node 22+, `node:sqlite` simula D1; Mercado Pago simulado). Correr antes de cada commit.
- `node herramientas/dev.mjs` → http://localhost:8787 con alumnos de prueba (diego@demo.mx admin, ana@demo.mx Básico con asesorías, luis Básico con asesorías vencidas, carla Básico + Intermedio, pedro sin comprar, maría cortesía). El código sale en pantalla. `PRECIO_ASESORIAS=250 node herramientas/dev.mjs` para ver el botón de renovar.

## Siguiente etapa
- Subir las clases del Básico conforme Diego las graba (una diaria desde el 1 dic 2026). Luego Intermedio: Diego hará su manual con más temas.
- Correo hi@teacherdiego.com: Cloudflare Email Routing → Gmail de Diego, "enviar como" con SMTP de Resend, firma con logo.
- Ideas: grabaciones de las asesorías dentro de la plataforma, Diego comenta respuestas abiertas, correo de bienvenida al comprar, aviso antes de que terminen las asesorías, píxel de Meta, constancias de nivel, cupones.
