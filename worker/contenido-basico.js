// Nivel Básico (orden que pidió Diego el 30 nov 2026): "Introducción · Easy English" (ya no es gratis, 10 dic 2026)
// + 12 temas (Tema 1 = Estructura del inglés, el mapa general). Diego aclaró que la introducción no cuenta como tema.
// Cada tema: 3 actividades + 1 examen, sacados de "Manual Teacher Diego, 3a edición (oct 2026)".
// Se cargan solos UNA vez en la base (ver cargarBasico en db.js). Después Diego los edita desde el panel.
// Formato: ver public/s/formato.js (? opción múltiple con *correcta · _ completar con [respuesta|otra válida]).

const A = (titulo, texto) => ({ titulo, tipo: "actividad", texto });
const E = (titulo, texto) => ({ titulo, tipo: "examen", texto });

export const BASICO = [
  {
    titulo: "Introducción · Easy English: el inglés es fácil",
    descripcion: "Clase de introducción: cómo funciona el método Teacher Diego.",
    lecciones: [],
  },

  // 1 ─────────────────────────────────────────────
  {
    titulo: "Tema 1 · Estructura del inglés",
    descripcion: "El mapa general: Simple, Continuo y Perfecto.",
    lecciones: [
      A("Actividad 1 · ¿Simple, continuo o perfecto?", `# Actividad 1 · ¿Simple, continuo o perfecto?
Clave rápida: si ves **-ING** es continuo. Si ves **HAVE / HAS** es perfecto. Si es una rutina o un hecho, es simple.

? She is cooking dinner right now. | Simple | *Continuo | Perfecto
? They have visited Paris twice. | Simple | Continuo | *Perfecto
? He walks to work every day. | *Simple | Continuo | Perfecto
? We are studying for the exam. | Simple | *Continuo | Perfecto
? I have finished my homework. | Simple | Continuo | *Perfecto
? She plays guitar on weekends. | *Simple | Continuo | Perfecto
? They are swimming in the pool. | Simple | *Continuo | Perfecto
? We traveled to Mexico last year. | *Simple | Continuo | Perfecto`),
      A("Actividad 2 · ¿Qué significa?", `# Actividad 2 · ¿Qué significa?
Elige la traducción correcta. Fíjate en la clave de cada tiempo.

? I eat pizza. | *Yo como pizza. | Yo estoy comiendo pizza. | Yo he comido pizza.
? I am eating pizza. | Yo como pizza. | *Yo estoy comiendo pizza. | Yo he comido pizza.
? I have eaten pizza. | Yo como pizza. | Yo estoy comiendo pizza. | *Yo he comido pizza.
? He is reading a new book. | Él lee un libro nuevo. | *Él está leyendo un libro nuevo. | Él ha leído un libro nuevo.
? She has lived in London. | *Ella ha vivido en Londres. | Ella vive en Londres. | Ella está viviendo en Londres.
? We work every day. | Estamos trabajando todos los días. | *Trabajamos todos los días. | Hemos trabajado todos los días.`),
      A("Actividad 3 · Arma la estructura", `# Actividad 3 · Arma la estructura
Completa con la palabra que falta para que la oración quede en el tiempo que se pide.

_ (Continuo) I am [eating] pizza right now.
_ (Perfecto) I [have] eaten pizza before.
_ (Continuo) She is [reading] a book.
_ (Perfecto) She [has] finished her homework.
_ (Continuo) They [are] playing soccer.
_ (Perfecto) We have [visited] Mexico.`),
      E("Examen · Tema 1", `# Examen · Tema 1: Estructura del inglés
Contesta todo y califica. Puedes repetirlo las veces que quieras.

? ¿Cuáles son los 3 tiempos principales del inglés? | Presente, pasado y futuro | *Simple, continuo y perfecto | Positivo, negativo y pregunta
? ¿Qué palabra clave tiene el tiempo continuo? | HAVE | *-ING | WILL
? ¿Qué auxiliar tiene el tiempo perfecto? | DO / DOES | AM / IS / ARE | *HAVE / HAS
? "I play soccer every Saturday." Es tiempo… | *Simple | Continuo | Perfecto
? "She is dancing at the party." Es tiempo… | Simple | *Continuo | Perfecto
? "We have seen that movie." Es tiempo… | Simple | Continuo | *Perfecto
? "Yo estoy estudiando" en inglés es… | I study. | *I am studying. | I have studied.
? "Yo he estudiado" en inglés es… | I study. | I am studying. | *I have studied.
_ They [are] working right now.
_ He [has] lived here for ten years.`),
    ],
  },

  // 2 ─────────────────────────────────────────────
  {
    titulo: "Tema 2 · Personas: los pronombres",
    descripcion: "Sujeto, objeto y posesivo.",
    lecciones: [
      A("Actividad 1 · Pronombre de sujeto", `# Actividad 1 · Pronombre de sujeto
Cambia la palabra entre paréntesis por la persona correcta: I, You, He, She, It, We, They.

? (Carlos) ___ is a smart student. | *He | She | It | They
? (Maria and I) ___ study English every day. | They | You | *We | I
? (The dog) ___ is playing in the garden. | He | *It | They | She
? (The books) ___ are on the table. | It | We | *They | He
? (Sofia) ___ works at a big hospital. | He | *She | It | We
? (You and Pedro) ___ are my friends. | We | They | *You | He`),
      A("Actividad 2 · Objeto y posesivo", `# Actividad 2 · Objeto y posesivo
Recuerda: el pronombre de **sujeto** va ANTES del verbo; el de **objeto** va DESPUÉS del verbo.

_ I love [my] new car! It is red and fast.
_ Teacher Diego is talking to [us] (nosotros) right now.
_ Give the pencil to [him] (él), please.
_ Sarah forgot [her] jacket in the classroom.
_ The students are doing [their] homework.
_ Can you help [me] (a mí) with this exercise?
_ What is [your] name? My name is Diego.`),
      A("Actividad 3 · Elige el correcto", `# Actividad 3 · Elige el correcto

? ___ am a student. | Me | My | *I
? Call ___ tomorrow. (a mí) | I | *me | my
? This is ___ house. (nuestra) | us | we | *our
? I see ___ every day. (a ellos) | they | their | *them
? The book is ___. (mío) | my | me | *mine
? ___ name is Ana. (de ella) | She | *Her | Hers
? Is this bag ___? (tuya) | your | you | *yours`),
      E("Examen · Tema 2", `# Examen · Tema 2: Personas
? ¿Cuál es el pronombre de sujeto de "nosotros"? | Us | Our | *We
? ¿Cuál es el pronombre de objeto de "él"? | He | His | *Him
? "My" y "mine" son pronombres… | de sujeto | de objeto | *posesivos
? ___ are my brothers. | Them | Their | *They
? She loves ___. (a mí) | I | my | *me
? The dog is eating ___ food. (su, del perro) | it | *its | it's
? This car is ___. (de ellos) | them | they | *theirs
_ [She] is my sister. Her name is Laura.
_ I want to talk to [them] (ellos).
_ We do [our] homework every day.`),
    ],
  },

  // 3 ─────────────────────────────────────────────
  {
    titulo: "Tema 3 · Verbos regulares e irregulares",
    descripcion: "Los que llevan -ED y los que cambian.",
    lecciones: [
      A("Actividad 1 · Regulares: agrega -ED", `# Actividad 1 · Regulares: agrega -ED
Escribe el pasado de estos verbos regulares.

_ Walk → [walked]
_ Listen → [listened]
_ Cook → [cooked]
_ Clean → [cleaned]
_ Study → [studied]
_ Watch → [watched]
_ Play → [played]
_ Work → [worked]`),
      A("Actividad 2 · Irregulares: cambian", `# Actividad 2 · Irregulares: cambian
Escribe el pasado de estos verbos irregulares.

_ Have → [had]
_ See → [saw]
_ Write → [wrote]
_ Buy → [bought]
_ Make → [made]
_ Go → [went]
_ Eat → [ate]
_ Do → [did]`),
      A("Actividad 3 · ¿Regular o irregular?", `# Actividad 3 · ¿Regular o irregular?
Fíjate en el verbo entre paréntesis.

? She (played) soccer yesterday. | *Regular | Irregular
? They (went) to the cinema. | Regular | *Irregular
? He (bought) a new car. | Regular | *Irregular
? We (cleaned) the house. | *Regular | Irregular
? I (wrote) a letter. | Regular | *Irregular
? You (watched) a movie. | *Regular | Irregular
? She (ate) a sandwich. | Regular | *Irregular`),
      E("Examen · Tema 3", `# Examen · Tema 3: Verbos
? Un verbo regular en pasado… | cambia por completo | *solo agrega -ed o -d | no cambia nunca
? El pasado de "go" es… | goed | *went | gone
? El pasado de "work" es… | *worked | wrok | works
? El pasado de "see" es… | seed | seen | *saw
? ¿Cuál es un verbo IRREGULAR? | play | *buy | cook
? ¿Cuál es un verbo REGULAR? | eat | write | *listen
_ Yesterday I [ate] tacos. (eat)
_ Last night she [studied] English. (study)
_ We [had] a great time. (have)
_ They [made] a cake. (make)`),
    ],
  },

  // 4 ─────────────────────────────────────────────
  {
    titulo: "Tema 4 · Tiempo simple",
    descripcion: "Presente, pasado y futuro simple.",
    lecciones: [
      A("Actividad 1 · Presente simple: la -S", `# Actividad 1 · Presente simple: la -S
Regla de oro: **He, She, It** agregan **-S** al verbo.

_ He [runs] in the park every morning. (run)
_ They [live] in Guadalajara. (live)
_ She [speaks] English very well. (speak)
_ We [eat] breakfast at 8:00 AM. (eat)
_ It [works] very well. (work)
_ I [play] video games on Sundays. (play)`),
      A("Actividad 2 · Presente, pasado y futuro", `# Actividad 2 · Presente, pasado y futuro
Presente: verbo (con -s si es he/she/it). Pasado: -ed o irregular. Futuro: **will** + verbo.

_ (Pasado) I [played] video games yesterday.
_ (Futuro) I [will play|'ll play] video games tomorrow.
_ (Presente) She [travels] to Canada every year.
_ (Pasado) She [traveled|travelled] to Canada last year.
_ (Futuro) She [will travel|'ll travel] to Canada next year.
_ (Pasado) They [went] to the beach last summer.`),
      A("Actividad 3 · ¿Cuál es correcta?", `# Actividad 3 · ¿Cuál es correcta?

? (Presente) | She work every day. | *She works every day. | She will works every day.
? (Pasado) | She worked tomorrow. | *She worked yesterday. | She works yesterday.
? (Futuro) | *She will work tomorrow. | She will works tomorrow. | She worked tomorrow.
? (Presente) | They lives in Mexico. | *They live in Mexico. | They living in Mexico.
? (Pasado) | He goed to school. | *He went to school. | He will went to school.
? (Futuro) | We will to eat pizza. | We eat will pizza. | *We will eat pizza.`),
      E("Examen · Tema 4", `# Examen · Tema 4: Tiempo simple
? ¿Qué personas agregan -S en presente simple? | I, You, We | *He, She, It | They, We
? ¿Qué palabra usamos para el futuro simple? | did | *will | have
? "Ella trabajó ayer." | She works yesterday. | *She worked yesterday. | She will work yesterday.
? "Nosotros comeremos mañana." | We eat tomorrow. | We ate tomorrow. | *We will eat tomorrow.
? "Él estudia inglés." | He study English. | *He studies English. | He studied English.
_ My mom [cooks] dinner every night. (cook, presente)
_ I [bought] a new phone last week. (buy, pasado)
_ They [will visit|'ll visit] us next month. (visit, futuro)
_ Diego [teaches] English. (teach, presente)
_ We [watched] a movie yesterday. (watch, pasado)`),
    ],
  },

  // 5 ─────────────────────────────────────────────
  {
    titulo: "Tema 5 · Tiempo continuo",
    descripcion: "Verbo to be + -ING.",
    lecciones: [
      A("Actividad 1 · Forma -ING", `# Actividad 1 · Forma -ING
La fórmula secreta: **TO BE + verbo con -ING** (-ando / -endo).

_ Read → [reading]
_ Write → [writing]
_ Sleep → [sleeping]
_ Run → [running]
_ Dance → [dancing]
_ Listen → [listening]
_ Swim → [swimming]`),
      A("Actividad 2 · Presente continuo", `# Actividad 2 · Presente continuo
Usa am / is / are + -ING.

_ They [are watching|'re watching] TV right now. (watch)
_ She [is eating|'s eating] an apple in the kitchen. (eat)
_ I [am listening|'m listening] to Teacher Diego's class. (listen)
_ We [are playing|'re playing] soccer in the park. (play)
_ Carlos [is working|'s working] late tonight. (work)
_ The kids [are singing|'re singing] a nice song. (sing)`),
      A("Actividad 3 · Presente, pasado y futuro continuo", `# Actividad 3 · Presente, pasado y futuro continuo
Presente: am / is / are. Pasado: was / were. Futuro: will be.

? I ___ studying right now. | *am | was | will be
? I ___ studying yesterday at 5. | am | *was | will be
? I ___ studying tomorrow at 5. | am | was | *will be
? They ___ sleeping when you called. | was | *were | are
? She ___ working when I arrived. | *was | were | will be
? We ___ traveling next week. | was | were | *will be`),
      E("Examen · Tema 5", `# Examen · Tema 5: Tiempo continuo
? La fórmula del continuo es… | HAVE + verbo | *TO BE + verbo con -ING | WILL + verbo
? "Ella está bailando." | She dances. | *She is dancing. | She was dance.
? "Nosotros estábamos comiendo." | We are eating. | *We were eating. | We will be eating.
? "Yo estaré trabajando." | I am working. | I was working. | *I will be working.
? He ___ playing video games now. | are | *is | am
? You ___ sleeping at 10 last night. | was | *were | are
_ I [am reading|'m reading] a book now. (read)
_ They [were running] in the park yesterday. (run, pasado)
_ She [will be traveling|will be travelling|'ll be traveling] tomorrow. (travel, futuro)
_ We [are learning|'re learning] English with Teacher Diego. (learn)`),
    ],
  },

  // 6 ─────────────────────────────────────────────
  {
    titulo: "Tema 6 · Tiempo perfecto",
    descripcion: "HAVE / HAS + pasado participio.",
    lecciones: [
      A("Actividad 1 · ¿HAVE o HAS?", `# Actividad 1 · ¿HAVE o HAS?
I, You, We, They → **HAVE**. He, She, It → **HAS**.

_ She [has] lived in London for two years.
_ I [have] seen that movie three times.
_ We [have] learned a lot of English.
_ Diego [has] taught many students.
_ They [have] bought a new apartment.
_ It [has] rained all day.`),
      A("Actividad 2 · Pasado participio", `# Actividad 2 · Pasado participio
Escribe el verbo en participio (-ado / -ido).

_ I have [eaten] sushi before. (eat)
_ She has [gone] to the supermarket. (go)
_ We have [done] all the exercises! (do)
_ They have [seen] the new movie. (see)
_ He has [written] a letter. (write)
_ I have [worked] here for five years. (work)`),
      A("Actividad 3 · Presente, pasado y futuro perfecto", `# Actividad 3 · Presente, pasado y futuro perfecto
Presente: have / has. Pasado: had. Futuro: will have.

? I ___ finished my homework. (ya terminé) | *have | had | will have
? She ___ left when I arrived. (ya se había ido) | has | *had | will have
? We ___ finished by tomorrow. (habremos terminado) | have | had | *will have
? He ___ visited Cancun twice. | have | *has | will
? They ___ already eaten when we called. | *had | has | will have
? By 2030, I ___ learned English. | had | have | *will have`),
      E("Examen · Tema 6", `# Examen · Tema 6: Tiempo perfecto
? La fórmula del perfecto es… | TO BE + -ING | *HAVE / HAS + participio | WILL + verbo
? "Yo he comido." | I ate. | *I have eaten. | I am eating.
? "Ella ha terminado." | *She has finished. | She have finished. | She is finished.
? "Nosotros habíamos llegado." | We have arrived. | *We had arrived. | We will have arrived.
? "Ellos habrán terminado." | They had finished. | They have finished. | *They will have finished.
? El participio de "go" es… | went | *gone | goed
_ He [has] worked here since 2020.
_ I have [seen] that movie before. (see)
_ They [had] eaten before the class. (pasado perfecto)
_ We [have] visited Paris twice.`),
    ],
  },

  // 7 ─────────────────────────────────────────────
  {
    titulo: "Tema 7 · Oraciones negativas",
    descripcion: "Auxiliar + NOT.",
    lecciones: [
      A("Actividad 1 · DON'T o DOESN'T", `# Actividad 1 · DON'T o DOESN'T
Para negar NUNCA agregamos solo "no": necesitamos **auxiliar + NOT**.

_ I like milk. → I [don't|do not] like milk.
_ She plays tennis. → She [doesn't|does not] play tennis.
_ They live in Paris. → They [don't|do not] live in Paris.
_ He works on Sunday. → He [doesn't|does not] work on Sunday.
_ We eat meat. → We [don't|do not] eat meat.
_ It rains here. → It [doesn't|does not] rain here.`),
      A("Actividad 2 · Pasado, futuro y to be", `# Actividad 2 · Pasado, futuro y to be
Pasado: **didn't** + verbo base. Futuro: **won't** + verbo. To be: am not / isn't / aren't.

_ They visited the museum. → They [didn't|did not] visit the museum.
_ She will buy a new cellphone. → She [won't|will not] buy a new cellphone.
_ We are tired today. → We [aren't|are not|'re not] tired today.
_ I ate meat last night. → I [didn't|did not] eat meat last night.
_ He is a doctor. → He [isn't|is not|'s not] a doctor.
_ You will travel. → You [won't|will not] travel.`),
      A("Actividad 3 · Negativos de los 3 tiempos", `# Actividad 3 · Negativos de los 3 tiempos
En continuo y perfecto el auxiliar ya está: solo agregas NOT.

? (Simple) | She don't work. | *She doesn't work. | She not works.
? (Pasado simple) | I didn't went. | *I didn't go. | I not went.
? (Continuo) | *They aren't playing. | They don't playing. | They not are playing.
? (Pasado continuo) | *He wasn't sleeping. | He didn't sleeping. | He weren't sleeping.
? (Perfecto) | She doesn't have finished. | *She hasn't finished. | She not has finished.
? (Futuro) | *We won't go. | We will don't go. | We don't will go.`),
      E("Examen · Tema 7", `# Examen · Tema 7: Negativos
? Para negar en presente simple con "he" usamos… | don't | *doesn't | didn't
? Después de "didn't" el verbo va… | en pasado | *en forma base | con -ing
? "Ella no fue." | She didn't went. | *She didn't go. | She doesn't went.
? "Nosotros no estamos cansados." | We don't tired. | *We aren't tired. | We isn't tired.
? "Yo no he comido." | I don't have eaten. | *I haven't eaten. | I didn't eaten.
? "Ellos no van a venir (futuro)." | *They won't come. | They don't will come. | They not come.
_ I [don't|do not] speak French.
_ He [didn't|did not] call me yesterday.
_ She [isn't|is not|'s not] working now.
_ We [haven't|have not] seen the movie.`),
    ],
  },

  // 8 ─────────────────────────────────────────────
  {
    titulo: "Tema 8 · Preguntas de sí o no",
    descripcion: "El auxiliar se cruza al inicio.",
    lecciones: [
      A("Actividad 1 · El auxiliar de pregunta", `# Actividad 1 · El auxiliar de pregunta
Fórmula: **AUXILIAR + SUJETO + VERBO + COMPLEMENTO ?**

? ___ you study English with Teacher Diego? | *Do | Does | Is
? ___ she live in Guadalajara? | Do | *Does | Is
? ___ they play soccer yesterday? | Do | Does | *Did
? ___ he your brother? | Do | Does | *Is
? ___ you come tomorrow? | Did | *Will | Does
? ___ we late? | Do | Is | *Are`),
      A("Actividad 2 · Ordena la pregunta", `# Actividad 2 · Ordena la pregunta
¿Cuál está bien ordenada?

? (you / speak / English / Do) | You do speak English? | *Do you speak English? | Speak you English?
? (Is / student / a / she) | She is a student? | *Is she a student? | Is a student she?
? (Did / finish / they / homework / their) | *Did they finish their homework? | Did they finished their homework? | They did finish their homework?
? (Will / come / you / tomorrow) | You will come tomorrow? | Will come you tomorrow? | *Will you come tomorrow?
? (Have / eaten / you) | *Have you eaten? | You have eaten? | Have eaten you?
? (Are / working / they) | They are working? | *Are they working? | Working are they?`),
      A("Actividad 3 · Convierte a pregunta", `# Actividad 3 · Convierte a pregunta
Escribe el auxiliar que va al inicio.

_ You like pizza. → [Do] you like pizza?
_ She is happy. → [Is] she happy?
_ He went to school. → [Did] he go to school?
_ They are playing. → [Are] they playing?
_ She has finished. → [Has] she finished?
_ It works. → [Does] it work?`),
      E("Examen · Tema 8", `# Examen · Tema 8: Preguntas de sí o no
? En una pregunta, el auxiliar va… | al final | *al inicio | después del verbo
? "¿Ella trabaja aquí?" | She works here? | *Does she work here? | Does she works here?
? "¿Fuiste ayer?" | Did you went yesterday? | *Did you go yesterday? | Do you went yesterday?
? "¿Están estudiando?" | Do they studying? | *Are they studying? | They are studying?
? "¿Has visto la película?" | *Have you seen the movie? | Did you seen the movie? | Do you have seen the movie?
? "¿Vendrás mañana?" | *Will you come tomorrow? | Do you will come tomorrow? | Will you to come tomorrow?
_ [Do] they live in Mexico?
_ [Did] you eat breakfast?
_ [Is] he a teacher?
_ [Has] she finished her homework?`),
    ],
  },

  // 9 ─────────────────────────────────────────────
  {
    titulo: "Tema 9 · Preguntas con WH",
    descripcion: "What, where, when, who, why, how.",
    lecciones: [
      A("Actividad 1 · ¿Qué significa?", `# Actividad 1 · ¿Qué significa?
= WHAT = Qué / Cuál
= WHERE = Dónde
= WHEN = Cuándo
= WHO = Quién
= WHY = Por qué (respuesta: because)
= HOW = Cómo
= WHICH = Cuál (entre opciones)

? WHERE significa… | Cuándo | *Dónde | Quién
? WHO significa… | *Quién | Qué | Cómo
? WHY significa… | Cómo | Cuándo | *Por qué
? WHEN significa… | Dónde | *Cuándo | Cuál
? HOW significa… | *Cómo | Qué | Quién`),
      A("Actividad 2 · Elige la WH correcta", `# Actividad 2 · Elige la WH correcta
Fíjate en la respuesta.

? ___ is your name? My name is Diego. | *What | Where | Who
? ___ do you live? I live in Mexico. | What | *Where | When
? ___ is your birthday? It is in May. | Where | Who | *When
? ___ is that boy? He is my brother. | What | *Who | Why
? ___ are you happy? Because it's Friday. | How | *Why | When
? ___ are you? I'm fine, thanks. | *How | Who | Where`),
      A("Actividad 3 · Estructura completa", `# Actividad 3 · Estructura completa
Fórmula: **WH + AUXILIAR + SUJETO + VERBO ?**

? Preguntar por LUGAR | Where you study? | *Where do you study? | Do where you study?
? Preguntar por RAZÓN | *Why are you happy? | Why you are happy? | Are why you happy?
? Preguntar por ACTIVIDAD | What you did eat? | What did you ate? | *What did you eat?
_ [Where] did you go yesterday? I went to the park.
_ What [do] you want? I want pizza.
_ When [will] you travel? I will travel in June.`),
      E("Examen · Tema 9", `# Examen · Tema 9: WH
? Las palabras WH van… | al final de la pregunta | *al inicio de la pregunta | después del verbo
? "¿Dónde vives?" | Where you live? | *Where do you live? | Where does you live?
? "¿Qué comiste?" | What did you ate? | *What did you eat? | What you ate?
? "¿Por qué estás triste?" | *Why are you sad? | Why you are sad? | Because are you sad?
? "¿Quién es ella?" | *Who is she? | What is she? | Who she is?
? "¿Cuándo es tu clase?" | Where is your class? | *When is your class? | When your class is?
? "¿Cómo estás?" | What are you? | *How are you? | Who are you?
_ [What] is your favorite color? Blue.
_ [Where] is the bathroom? It's over there.
_ [Why] do you study English? Because I want a better job.`),
    ],
  },

  // 10 ────────────────────────────────────────────
  {
    titulo: "Tema 10 · Contracciones",
    descripcion: "Habla más fluido: I'm, don't, won't…",
    lecciones: [
      A("Actividad 1 · Escribe la contracción", `# Actividad 1 · Escribe la contracción
! Con Teacher Diego: si usas contracciones, ¡ganas el doble de puntos!

_ You are → [you're]
_ Cannot → [can't]
_ Is not → [isn't]
_ They will → [they'll]
_ We have → [we've]
_ Do not → [don't]
_ I am → [I'm]
_ Will not → [won't]`),
      A("Actividad 2 · ¿Qué significa la contracción?", `# Actividad 2 · ¿Qué significa la contracción?

? doesn't = | do not | *does not | did not
? didn't = | does not | *did not | do not
? won't = | want not | would not | *will not
? she's (She's working) = | she has | *she is | she was
? she's (She's finished) = | *she has | she is | she will
? I've = | I am | I will | *I have
? aren't = | *are not | am not | is not`),
      A("Actividad 3 · Reescribe con contracciones", `# Actividad 3 · Reescribe con contracciones
Escribe la contracción de las palabras que se indican.

_ (She is) [She's] reading a book.
_ I (do not) [don't] understand this exercise.
_ They (will not) [won't] arrive on time.
_ We (have not) [haven't] seen that movie.
_ (I am) [I'm] from Mexico.
_ He (did not) [didn't] come yesterday.`),
      E("Examen · Tema 10", `# Examen · Tema 10: Contracciones
? "I am" contraído es… | *I'm | Im' | I'am
? "They are" contraído es… | they's | *they're | their
? "Does not" contraído es… | don't | *doesn't | didn't
? "Will not" contraído es… | willn't | *won't | wont'
? "We have" contraído es… | we's | *we've | we'll
? "It's raining" significa… | It has raining | *It is raining | It was raining
_ He [isn't] here. (is not)
_ I [can't] swim. (cannot)
_ You [didn't] call me. (did not)
_ [They'll] travel tomorrow. (They will)`),
    ],
  },

  // 11 ────────────────────────────────────────────
  {
    titulo: "Tema 11 · Verbo VIP (Be)",
    descripcion: "Ser o estar en tiempo simple: am, is, are, was, were, will be.",
    lecciones: [
      A("Actividad 1 · AM, IS, ARE, WAS, WERE", `# Actividad 1 · AM, IS, ARE, WAS, WERE
El verbo VIP (**be**) significa **ser o estar**. Es tan importante que NO necesita auxiliares como do o does.

_ She [is] at home right now. (presente)
_ They [were] very tired yesterday. (pasado)
_ I [am] ready for my English exam today. (presente)
_ We [were] in Guadalajara last week. (pasado)
_ He [is] an excellent doctor. (presente)
_ I [was] happy yesterday. (pasado)`),
      A("Actividad 2 · Presente, pasado y futuro", `# Actividad 2 · Presente, pasado y futuro
! Regla de oro: en pasado usa **WAS** para I, He, She, It y **WERE** para You, We, They.

_ They are happy. → (Pasado) They [were] happy.
_ They are happy. → (Futuro) They [will be|'ll be] happy.
_ She is at the school. → (Pasado) She [was] at the school.
_ She is at the school. → (Futuro) She [will be|'ll be] at the school.
_ I am a lawyer. → (Pasado) I [was] a lawyer.
_ You are in Cancun. → (Pasado) You [were] in Cancun.`),
      A("Actividad 3 · Negativo y pregunta con el verbo VIP", `# Actividad 3 · Negativo y pregunta con el verbo VIP
El verbo VIP se niega y pregunta solito: **is not**, **Is she…?**

? "Yo no estoy cansado." | I don't tired. | *I am not tired. | I not am tired.
? "¿Ella es maestra?" | Does she a teacher? | *Is she a teacher? | She is a teacher?
? "Ellos no estaban en casa." | They didn't at home. | *They weren't at home. | They wasn't at home.
? "¿Estabas feliz?" | *Were you happy? | Was you happy? | Did you happy?
? "Él no será doctor." | He doesn't be a doctor. | *He won't be a doctor. | He will not a doctor.
? "¿Estás sentado?" | Do you sitting? | *Are you sitting? | Is you sitting?`),
      E("Examen · Tema 11", `# Examen · Tema 11: Verbo VIP (Be)
? El verbo be significa… | tener | *ser o estar | hacer
? En presente, con "he" usamos… | am | *is | are
? En pasado, con "they" usamos… | was | *were | are
? En futuro usamos… | will | *will be | was be
? "Yo soy Sebastián." | I'm be Sebastián. | *I am Sebastián. | I is Sebastián.
? "Estábamos en Cancún." | We was in Cancun. | We are in Cancun. | *We were in Cancun.
? "¿Él es abogado?" | Does he a lawyer? | *Is he a lawyer? | Is a lawyer he?
_ You [are] my best friend. (presente)
_ It [was] cold yesterday. (pasado)
_ She [won't be|will not be] late. (futuro, negativo)`),
    ],
  },

  // 12 ────────────────────────────────────────────
  {
    titulo: "Tema 12 · The Boss: perfecto continuo",
    descripcion: "El jefe final: have / has been + -ING.",
    lecciones: [
      A("Actividad 1 · HAVE / HAS BEEN + -ING", `# Actividad 1 · HAVE / HAS BEEN + -ING
The Boss junta al perfecto y al continuo: **HAVE / HAS BEEN + verbo con -ING**. Una acción que empezó en el pasado y sigue hasta ahora.

_ I [have been studying|'ve been studying] English for 2 hours. (study)
_ She [has been working|'s been working] at this company since 2020. (work)
_ They [have been waiting|'ve been waiting] for the bus for a long time. (wait)
_ Carlos [has been living] in Guadalajara recently. (live)
_ We [have been playing|'ve been playing] soccer all day. (play)`),
      A("Actividad 2 · Presente, pasado y futuro del Boss", `# Actividad 2 · Presente, pasado y futuro del Boss
Presente: **have / has been**. Pasado: **had been**. Futuro: **will have been**.

? I ___ working here for 5 years. (presente) | *have been | had been | will have been
? She ___ sleeping when I arrived. (pasado) | has been | *had been | will have been
? By June, we ___ living here for a year. (futuro) | have been | had been | *will have been
? He ___ practicing yoga all morning. (presente) | have been | *has been | will been
? They ___ waiting for an hour before the bus came. (pasado) | *had been | have been | has been
? By 8 pm, I ___ studying for 3 hours. (futuro) | had been | *will have been | will been`),
      A("Actividad 3 · Positivo, negativo y pregunta", `# Actividad 3 · Positivo, negativo y pregunta

? (Positivo) | They has been learning English. | *They have been learning English. | They have being learning English.
? (Negativo) | She hasn't be working. | She doesn't have been working. | *She hasn't been working.
? (Pregunta) | *Have you been studying? | Do you have been studying? | Have you being studying?
? (Pasado negativo) | *I hadn't been sleeping. | I didn't had been sleeping. | I hadn't being sleeping.
? (Pasado pregunta) | Did he had been writing? | *Had he been writing? | Has he been wrote?
? (Futuro) | *We will have been playing. | We will been playing. | We will have be playing.`),
      E("Examen · Tema 12 (The Boss)", `# Examen · Tema 12: The Boss
? La fórmula del perfecto continuo es… | HAVE + participio | TO BE + -ING | *HAVE / HAS BEEN + -ING
? "Yo he estado trabajando." | I have worked. | *I have been working. | I am working.
? "Ella ha estado estudiando." | She have been studying. | *She has been studying. | She has studying.
? "Habíamos estado esperando." | *We had been waiting. | We have been waiting. | We were waited.
? "¿Has estado practicando?" | *Have you been practicing? | Do you been practicing? | Are you been practicing?
? "Ellos no han estado durmiendo." | They don't have been sleeping. | *They haven't been sleeping. | They hasn't been sleeping.
? "Para mayo, habré estado viviendo aquí un año." | *By May, I will have been living here for a year. | By May, I will be living here for a year. | By May, I had been living here for a year.
_ He [has been writing|'s been writing] a book this month. (write)
_ They [have been learning|'ve been learning] English with Teacher Diego. (learn)
_ We [had been playing] soccer in the rain. (play, pasado)`),
    ],
  },
];

/**
 * Examen final del Básico (8 dic 2026, lo pidió Diego): 3 preguntas de cada uno de los 12 temas,
 * sacadas de los exámenes por tema (2 de opción múltiple y 1 de completar). Diego lo puede editar en el panel.
 */
export function examenFinalBasico() {
  const partes = ["# Examen final · Nivel Básico", "Repasa los 12 temas. Contesta todo y califica; puedes repetirlo las veces que quieras."];
  for (const t of BASICO.filter((x) => !x.gratis)) {
    const ex = t.lecciones.find((l) => l.tipo === "examen");
    if (!ex) continue;
    const lineas = ex.texto.split("\n");
    const opcion = lineas.filter((l) => l.startsWith("? "));
    const completar = lineas.filter((l) => l.startsWith("_ "));
    const elegidas = [opcion[1], opcion[opcion.length - 2], completar[completar.length - 1] ?? opcion[0]].filter(Boolean);
    partes.push("", `## ${t.titulo.replace(/^Tema (\d+) · /, "Tema $1 · ")}`, ...elegidas);
  }
  return partes.join("\n");
}
