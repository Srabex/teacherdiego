// Nivel Intermedio (12 dic 2026): 12 temas sacados de "El Manual Intermedio — Teacher Diego, 4a edición".
// Cada tema: 3 actividades + 1 examen. Se cargan solos UNA vez en la base (ver cargarIntermedio en db.js).
// Después Diego los edita desde el panel. Formato: ver public/s/formato.js.

const A = (titulo, texto) => ({ titulo, tipo: "actividad", texto });
const E = (titulo, texto) => ({ titulo, tipo: "examen", texto });

export const INTERMEDIO = [
  // 1 ─────────────────────────────────────────────
  {
    titulo: "Tema 1 · a, an, the",
    descripcion: "Artículos: manda el sonido, no la letra.",
    lecciones: [
      A("Actividad 1 · ¿A o AN?", `# Actividad 1 · ¿A o AN?
Fíjate en el **sonido** con el que empieza la palabra, no en la letra escrita.

? ___ doctor | *a | an
? ___ umbrella | a | *an
? ___ university | *a | an
? ___ orange | a | *an
? ___ elephant | a | *an
? ___ house | *a | an
? ___ hour | a | *an
? ___ honest person | a | *an`),
      A("Actividad 2 · A, AN o THE", `# Actividad 2 · A, AN o THE según el contexto
**The** es para algo específico, ya mencionado o único en su tipo.

? I saw ___ moon last night in the sky. | a | an | *the
? She wants to buy ___ new car next week. | *a | an | the
? ___ teacher of this class is very dynamic. | A | An | *The
? He is eating ___ apple for breakfast right now. | a | *an | the
? Can you open ___ door of the kitchen, please? | a | an | *the
? My brother studies at ___ European university. | *a | an | the`),
      A("Actividad 3 · Cazador de errores", `# Actividad 3 · Cazador de errores
Cada oración tenía un artículo incorrecto. Escribe (o elige) el correcto.

_ We waited for [an] hour at the airport yesterday.
_ Look at [the] sun! It is very bright today.
_ She is [a] very intelligent engineer from Guadalajara.
_ I need to buy [an] umbrella because it is raining.
? (Cosas en general) I love ___ coffee in the morning. | the | a | *(sin artículo)`),
      E("Examen · Tema 1", `# Examen · Tema 1: a, an, the
? ¿Qué decide si usas "a" o "an"? | La primera letra escrita | *El sonido inicial | Si es singular o plural
? ___ university | *a | an | the
? ___ hour | a | *an | the
? "The" se usa para… | cualquier cosa de un grupo | *algo específico o único | solo cosas en plural
? Look at ___ stars tonight! | a | an | *the
? ¿Cuál es correcta? | I love the coffee. | *I love coffee. | I love a coffee.
? She speaks ___ English. | the | an | *(sin artículo)
_ He is [an] honest man.
_ I have [a] new phone.
_ Please close [the] window of my room.`),
    ],
  },

  // 2 ─────────────────────────────────────────────
  {
    titulo: "Tema 2 · Demonstrative Pronouns",
    descripcion: "This, that, these, those: distancia y número.",
    lecciones: [
      A("Actividad 1 · Clasifica y completa", `# Actividad 1 · Clasifica y completa el demostrativo
Cerca y singular = **this** · Cerca y plural = **these** · Lejos y singular = **that** · Lejos y plural = **those**.

_ (Cerca · Singular) [This] is my new smartphone.
_ (Lejos · Plural) [Those] are bright stars in the night sky.
_ (Lejos · Singular) [That] is a very tall building over there.
_ (Cerca · Plural) [These] are my house keys right here.
_ (Cerca · Singular) [This] coffee in my mug is still hot.
_ (Lejos · Plural) [Those] mountains in the distance look amazing.`),
      A("Actividad 2 · Elige en contexto", `# Actividad 2 · Elige la opción correcta en contexto

? Look at ___ books right here on my desk. | *these | those
? Who is ___ boy standing over there by the door? | this | *that
? ___ cookies here in my hand are delicious! | *These | Those
? Can you see ___ red car over there in the parking lot? | this | *that
? "Hi Sarah, ___ is Diego calling from Guadalajara." | *this | that
? "Let's study tonight." "___ 's a great idea!" | This | *That`),
      A("Actividad 3 · De singular a plural", `# Actividad 3 · Transforma de singular a plural
Cambia el demostrativo, el verbo y el sustantivo a plural.

_ This apple is fresh. → [These apples are fresh]
_ That student is very smart. → [Those students are very smart]
_ This is my favorite notebook. → [These are my favorite notebooks]
_ That shoe is expensive. → [Those shoes are expensive]`),
      E("Examen · Tema 2", `# Examen · Tema 2: Demonstrative Pronouns
? ¿Cuántas distancias hay en inglés con los demostrativos? | Tres | *Dos | Cuatro
? "Estos" (cerca, plural) es… | This | *These | Those
? "Aquella" (lejos, singular) es… | This | *That | Those
? ___ are my friends over there. | These | *Those | That
? Para presentar a alguien: "Mom, ___ is my friend Carlos." | *this | these | those
? ¿Cuál es correcta? | These is my keys. | *These are my keys. | This are my keys.
_ [This] is my new phone. (cerca, singular)
_ [Those] are bright stars. (lejos, plural)
_ That shoe is expensive. → [Those] shoes are expensive.`),
    ],
  },

  // 3 ─────────────────────────────────────────────
  {
    titulo: "Tema 3 · There is / There are",
    descripcion: "Existencia en singular, plural e incontables.",
    lecciones: [
      A("Actividad 1 · There is o There are", `# Actividad 1 · Completa con There is o There are
Singular o incontable → **There is** · Plural → **There are**.

? ___ a cat sleeping on the roof. | *There is | There are
? ___ five chairs in the kitchen. | There is | *There are
? ___ some cold milk in the fridge. | *There is | There are
? ___ many interesting books on the table. | There is | *There are
? ___ a lot of traffic on the avenue this morning. | *There is | There are
? ___ twelve months in a year. | There is | *There are`),
      A("Actividad 2 · Negativo y pregunta", `# Actividad 2 · Transforma a negativo e interrogativo
En negativo y en pregunta, **some** cambia a **any**.

_ (Negativo) There is a car in front of the house. → There [isn't|is not] a car in front of the house.
_ (Pregunta) There are students in the classroom. → [Are there] students in the classroom?
_ (Negativo) There are apples in the basket. → There [aren't|are not] any apples in the basket.
_ (Pregunta) There is orange juice in the bottle. → [Is there] any orange juice in the bottle?
_ (Respuesta corta) Is there a bank near here? Yes, there [is].`),
      A("Actividad 3 · Describe tu habitación", `# Actividad 3 · Describe tu habitación
Escribe oraciones verdaderas sobre tu cuarto o tu lugar de estudio. Teacher Diego las lee.

> (Afirmativo singular) There is…
> (Afirmativo plural) There are…
> (Negativo singular) There isn't…
> (Negativo plural) There aren't any…`),
      E("Examen · Tema 3", `# Examen · Tema 3: There is / There are
? "Hay" para expresar que algo existe es… | Have | *There is / There are | It is
? ___ some sugar in the kitchen. (incontable) | *There is | There are
? ___ three dogs in the park. | There is | *There are
? ¿Cuál es correcta? | Have many people here. | *There are many people here. | There is many people here.
? En preguntas y negativos con plurales se usa… | some | *any | many
? Is there a bank near here? — No, ___ | there aren't | *there isn't | there not
_ [There are] five chairs in the kitchen.
_ [Is there] any milk in the fridge?
_ There [aren't|are not] any apples left.`),
    ],
  },

  // 4 ─────────────────────────────────────────────
  {
    titulo: "Tema 4 · How much / How many",
    descripcion: "Cuantificadores, incontables y precios.",
    lecciones: [
      A("Actividad 1 · How much o How many", `# Actividad 1 · Elige How much o How many
Contable en plural → **How many** · Incontable o precio → **How much**.

? ___ sugar do you want in your coffee? | *How much | How many
? ___ friends do you have in your city? | How much | *How many
? ___ money does this new laptop cost? | *How much | How many
? ___ cars are parked in the garage? | How much | *How many
? ___ bottles of water did you buy? | How much | *How many
? ___ time do we need to finish the exam? | *How much | How many`),
      A("Actividad 2 · Clasifica", `# Actividad 2 · ¿Contable o incontable?

? Coffee | *Incontable (much) | Contable (many)
? People | Incontable (much) | *Contable (many)
? Time | *Incontable (much) | Contable (many)
? Books | Incontable (much) | *Contable (many)
? Milk | *Incontable (much) | Contable (many)
? Chairs | Incontable (much) | *Contable (many)
? Dollars | Incontable (much) | *Contable (many)
? Rice | *Incontable (much) | Contable (many)`),
      A("Actividad 3 · Escribe la pregunta", `# Actividad 3 · Escribe la pregunta completa
Lee la respuesta y completa la pregunta.

_ [How many] students are there in your English class? — There are twenty students.
_ [How much] does this jacket cost? — It costs $60 dollars.
_ [How much] water do you drink every day? — Two liters.
_ How many [cups] of coffee do you drink? (el truco del recipiente)`),
      E("Examen · Tema 4", `# Examen · Tema 4: How much / How many
? How many se usa con… | incontables | *contables en plural | precios
? Para preguntar un precio usas… | How many | *How much | How long
? ___ water do you need? | *How much | How many
? ___ apples are there? | How much | *How many
? "Money" en inglés es… | contable | *incontable
? How many ___ of coffee do you drink? | coffee | *cups | much
_ [How much] is this laptop? — It's $800.
_ [How many] friends do you have?
_ [How much] time do you have?`),
    ],
  },

  // 5 ─────────────────────────────────────────────
  {
    titulo: "Tema 5 · Regla CVC",
    descripcion: "Cuándo duplicar la consonante con -ING, -ED, -ER y -EST.",
    lecciones: [
      A("Actividad 1 · -ING con la regla CVC", `# Actividad 1 · Aplica la regla CVC con -ING
Duplica la última consonante solo si termina en Consonante + Vocal + Consonante (y no en W, X o Y).

_ Swim → [swimming]
_ Plan → [planning]
_ Cut → [cutting]
_ Shop → [shopping]
_ Fix → [fixing]
_ Get → [getting]
_ Clean → [cleaning]
_ Sit → [sitting]
_ Snow → [snowing]`),
      A("Actividad 2 · Corrige el error", `# Actividad 2 · Identifica y corrige el error ortográfico

_ He is runing in the park every morning. → [running]
_ They are stoping the bus at the corner right now. → [stopping]
_ She is swiming very fast in the Olympic pool. → [swimming]
_ We planed our vacation to Cancun last month. → [planned]
_ The mechanic is fixxing my car today. → [fixing]`),
      A("Actividad 3 · ¿Duplica o no?", `# Actividad 3 · ¿Duplica o no duplica?

? Drop + -ed | *dropped | droped
? Help + -ed | *helped | hellped
? Hot + -er | *hotter | hoter
? Play + -ed | *played | playyed
? Read + -ing | *reading | readding
? Big + -est | *biggest | bigest`),
      E("Examen · Tema 5", `# Examen · Tema 5: Regla CVC
? ¿Qué significa CVC? | Corta, Vocal, Corta | *Consonante, Vocal, Consonante | Cambia, Verbo, Completo
? ¿Qué letras nunca se duplican? | A, E, I | *W, X, Y | B, C, D
? Run + -ing = | runing | *running | runeing
? Eat + -ing = | *eating | eatting | eatng
? Stop + -ed = | stoped | *stopped | stopd
? Big + -er = | biger | *bigger | more big
_ Sit + -ing → [sitting]
_ Plan + -ed → [planned]
_ Fix + -ing → [fixing]`),
    ],
  },

  // 6 ─────────────────────────────────────────────
  {
    titulo: "Tema 6 · Possessive Nouns ('s)",
    descripcion: "Pertenencia sin traducir \"of\": Dueño + 's + objeto.",
    lecciones: [
      A("Actividad 1 · Reescribe con 's", `# Actividad 1 · Reescribe usando el posesivo ('s o ')
Primero el dueño con **'s**, después lo que le pertenece.

_ The book of Maria → [Maria's book]
_ The house of my uncle → [My uncle's house]
_ The phone of Carlos → [Carlos's phone|Carlos' phone]
_ The toys of the kids (plural) → [The kids' toys]
_ The office of my parents (plural) → [My parents' office]`),
      A("Actividad 2 · Selecciona la forma correcta", `# Actividad 2 · Selecciona la forma posesiva correcta

? This is ___ new laptop computer. | *John's | Johns'
? Where is the ___ desk in this room? | teachers | *teacher's
? My ___ name is Alex. | *brother's | brothers
? Those are the ___ favorite video games. | *children's | childrens'
? We are invited to my ___ wedding; both of them are my classmates. | *friends' | friend's`),
      A("Actividad 3 · Traduce con 's", `# Actividad 3 · Traduce al inglés usando 's

_ El perro de mi vecina es muy amigable. → My [neighbor's] dog is very friendly.
_ La clase de Teacher Diego empieza a las 7:00 PM. → [Teacher Diego's] class starts at 7:00 PM.
_ Los zapatos de los hombres están en el segundo piso. → [Men's] shoes are on the second floor.
_ La casa de Ana y Luis (de los dos). → Ana and [Luis's|Luis'] house.`),
      E("Examen · Tema 6", `# Examen · Tema 6: Possessive Nouns
? "El carro de Diego" es… | The car of Diego | *Diego's car | Diegos car
? Plural regular (students): el maestro de los alumnos es… | The students's teacher | *The students' teacher | The student's teachers
? Plural irregular (children): los juguetes de los niños es… | *The children's toys | The childrens' toys | The childrens toys
? En "She's happy", el 's significa… | posesión | *is | has
? En "Maria's book", el 's significa… | *posesión | is | has
? Casa compartida de Ana y Luis: | *Ana and Luis's house | Ana's and Luis's house | Ana and Luis house
_ The book of my sister → My [sister's] book
_ The car of my parents → My [parents'] car
_ The clothes of the men → The [men's] clothes`),
    ],
  },

  // 7 ─────────────────────────────────────────────
  {
    titulo: "Tema 7 · Fonemas y grafemas",
    descripcion: "Pronunciación real de TH, SH, CH, PH.",
    lecciones: [
      A("Actividad 1 · /SH/ o /CH/", `# Actividad 1 · Clasifica el sonido inicial
Lee en voz alta. /SH/ es suave y continuo (como pedir silencio); /CH/ es explosivo.

? Chair | /SH/ | */CH/
? Shoes | */SH/ | /CH/
? Chicken | /SH/ | */CH/
? Shop | */SH/ | /CH/
? Shirt | */SH/ | /CH/
? Cheese | /SH/ | */CH/
? Shower | */SH/ | /CH/
? Chocolate | /SH/ | */CH/`),
      A("Actividad 2 · TH sordo o sonoro", `# Actividad 2 · Práctica del "TH"
Toca tu garganta: si **vibra** es sonoro (como en *this*); si solo sale aire es sordo (como en *think*).

? Thanks | *Sordo (sin vibrar) | Sonoro (vibra)
? Mother | Sordo (sin vibrar) | *Sonoro (vibra)
? Three | *Sordo (sin vibrar) | Sonoro (vibra)
? Brother | Sordo (sin vibrar) | *Sonoro (vibra)
? Math | *Sordo (sin vibrar) | Sonoro (vibra)
? There | Sordo (sin vibrar) | *Sonoro (vibra)
? Thursday | *Sordo (sin vibrar) | Sonoro (vibra)
? Father | Sordo (sin vibrar) | *Sonoro (vibra)`),
      A("Actividad 3 · Completa el grafema", `# Actividad 3 · Completa la palabra con th, sh, ch o ph

_ [ph]one (Teléfono)
_ Bea[ch] (Playa)
_ Wa[sh] (Lavar)
_ Ele[ph]ant (Elefante)
_ [th]ink (Pensar)
_ [sh]irt (Camisa)`),
      E("Examen · Tema 7", `# Examen · Tema 7: Fonemas y grafemas
? Un "grafema" es… | el sonido que pronuncias | *la letra o letras escritas | una regla de gramática
? ¿Cómo suena "PH" en phone? | Como P | *Como F | Como H
? Para el TH, la lengua va… | detrás de los dientes | *entre los dientes | en el paladar
? ¿Cuál tiene sonido /SH/? | chair | *ship | cheap
? "Sheep" y "cheap" significan… | lo mismo | *oveja y barato | barco y fritura
? ¿Cuál tiene TH sonoro (vibra)? | think | three | *mother
_ ele[ph]ant
_ [th]anks
_ bea[ch]`),
    ],
  },

  // 8 ─────────────────────────────────────────────
  {
    titulo: "Tema 8 · In, on, at",
    descripcion: "Tiempo y lugar: de lo general (IN) a lo exacto (AT).",
    lecciones: [
      A("Actividad 1 · IN, ON o AT", `# Actividad 1 · Completa con IN, ON o AT
**IN** amplio (meses, años, ciudades) · **ON** días y superficies · **AT** horas y puntos exactos.

? The English class starts ___ 8:00 AM sharp. | in | on | *at
? My birthday is ___ October. | *in | on | at
? The notebook is ___ the table next to my coffee. | in | *on | at
? She lives ___ Guadalajara, Mexico. | *in | on | at
? We always have a live class ___ Wednesdays. | in | *on | at
? I usually go to sleep late ___ night. | in | on | *at`),
      A("Actividad 2 · Clasifica las expresiones", `# Actividad 2 · ¿Qué preposición necesita?

? ___ 2026 | *in | on | at
? ___ Monday morning | in | *on | at
? ___ 6:30 PM | in | on | *at
? ___ the kitchen | *in | on | at
? ___ the wall | in | *on | at
? ___ night | in | on | *at
? ___ the bus | in | *on | at
? ___ a taxi | *in | on | at`),
      A("Actividad 3 · Corrige la preposición", `# Actividad 3 · Corrige la preposición equivocada

_ I usually wake up in 7:00 AM every day. → I usually wake up [at] 7:00 AM.
_ See you in Friday at the coffee shop! → See you [on] Friday!
_ There is a beautiful painting in the wall. → There is a beautiful painting [on] the wall.
_ We are going to travel to Europe on December. → We are going to travel to Europe [in] December.`),
      E("Examen · Tema 8", `# Examen · Tema 8: In, on, at
? ¿Cuál es la más exacta (horas y puntos)? | in | on | *at
? Días de la semana van con… | in | *on | at
? Decimos "in the morning" pero… | in night | on night | *at night
? Vas sentado en un taxi: | *in a taxi | on a taxi | at a taxi
? Puedes caminar por el pasillo del autobús: | in the bus | *on the bus | at the bus
? My birthday is ___ May 15th. | in | *on | at
_ See you [at] 9:00 PM.
_ She lives [in] Mexico.
_ The keys are [on] the table.`),
    ],
  },

  // 9 ─────────────────────────────────────────────
  {
    titulo: "Tema 9 · Comparative and superlative",
    descripcion: "Comparar dos cosas y destacar la número uno.",
    lecciones: [
      A("Actividad 1 · Comparativo + THAN", `# Actividad 1 · Completa con el comparativo (+ than)
Cortos: **-er than** · Terminados en -y: **-ier than** · Largos: **more … than** · Irregulares: good → **better**.

_ A car is [faster than] (fast) a bicycle.
_ English is [easier than] (easy) Japanese.
_ This book is [more interesting than] (interesting) that movie.
_ My hometown is [smaller than] (small) this big city.
_ Today's weather is [better than] (good) yesterday's weather.`),
      A("Actividad 2 · Superlativo con THE", `# Actividad 2 · Completa con el superlativo

_ Mount Everest is [the highest] (high) mountain in the world.
_ She is [the best] (good) student in our entire class.
_ Yesterday was [the coldest] (cold) day of the winter.
_ That was [the most expensive] (expensive) dress in the whole shop.
_ Traffic on Friday afternoon is [the worst] (bad) traffic of the week.`),
      A("Actividad 3 · Compara con tu criterio", `# Actividad 3 · Compara usando tu propio criterio
Escribe oraciones completas. Teacher Diego las lee.

> (Summer / Winter / hot) Compara el verano y el invierno.
> (A smartphone / A letter / modern) Compara un celular y una carta.
> Tu comida favorita: usa el superlativo con "delicious".`),
      E("Examen · Tema 9", `# Examen · Tema 9: Comparative and superlative
? El comparativo compara… | *2 cosas | todo un grupo
? El superlativo siempre lleva… | than | *the | more
? Big → comparativo | biger | *bigger | more big
? Interesting → superlativo | the interestingest | *the most interesting | the more interesting
? Bad → comparativo | badder | *worse | more bad
? ¿Cuál es correcta? | She is more taller. | *She is taller than me. | She is the most tallest.
_ This is [the easiest] (easy) lesson.
_ July is [the hottest] (hot) month.
_ A car is [faster than] (fast) a bicycle.`),
    ],
  },

  // 10 ─────────────────────────────────────────────
  {
    titulo: "Tema 10 · Going to",
    descripcion: "Planes, intenciones y predicciones.",
    lecciones: [
      A("Actividad 1 · To be + going to + verbo", `# Actividad 1 · Completa con to be + going to + verbo

_ I [am going to buy|'m going to buy] (buy) a new laptop next month.
_ They [are going to play|'re going to play] (play) soccer on Saturday morning.
_ He [is going to cook|'s going to cook] (cook) dinner for us tonight.
_ We [are going to practice|'re going to practice] (practice) our English every single day!
_ Look at those dark clouds! It [is going to rain|'s going to rain] (rain) soon.`),
      A("Actividad 2 · Ordena la pregunta", `# Actividad 2 · Elige la pregunta bien ordenada

? (you / going / to / study / are / tonight) | You are going to study tonight? | *Are you going to study tonight? | Going you are to study tonight?
? (is / he / going / to / call / you) | *Is he going to call you? | He is going to call you? | Is going he to call you?
? (they / going / to / come / are / to the party) | They going to come to the party? | *Are they going to come to the party? | Are going they to come to the party?
? (what / you / are / going / to / do / tomorrow) | What you are going to do tomorrow? | *What are you going to do tomorrow? | What going are you to do tomorrow?`),
      A("Actividad 3 · Tus planes", `# Actividad 3 · Tus planes para esta semana
Escribe oraciones reales. Teacher Diego las lee.

> Un plan que SÍ vas a hacer mañana (I'm going to…)
> Un plan que SÍ vas a hacer el fin de semana
> Algo que NO vas a hacer esta semana (I'm not going to…)`),
      E("Examen · Tema 10", `# Examen · Tema 10: Going to
? "Going to" se usa para… | acciones que pasan ahora | *planes y predicciones con evidencia | cosas del pasado
? ¿Cuál es correcta? | I going to study. | *I am going to study. | I am going to studying.
? Después de "going to" el verbo va… | con -ing | con -ed | *en forma base
? She ___ going to travel this week. (negativo) | don't | *isn't | aren't
? "Gonna" es… | un error | *la forma hablada de going to | un tiempo pasado
? ___ you going to attend the live class? | Is | Do | *Are
_ We [are] going to eat out tonight.
_ He is going to [call] you later.
_ [Is] she going to buy a new laptop?`),
    ],
  },

  // 11 ─────────────────────────────────────────────
  {
    titulo: "Tema 11 · All pronouns",
    descripcion: "Sujeto, objeto, posesivos y reflexivos.",
    lecciones: [
      A("Actividad 1 · Subject vs. Object", `# Actividad 1 · Subject vs. Object Pronouns
Antes del verbo va el de **sujeto**; después del verbo o de una preposición va el de **objeto**.

? ___ is my English teacher. | *She | Her
? I really admire ___. | she | *her
? Can you help ___ with this homework, please? | we | *us
? ___ invited me to their house on Saturday. | *They | Them
? They invited ___ to their house on Saturday. | I | *me
? Please send the PDF file to ___ before noon. | he | *him
? My parents love music; this gift is for ___. | they | *them`),
      A("Actividad 2 · Posesivos", `# Actividad 2 · Possessive adjectives vs. possessive pronouns
Con la cosa → my, your, her… · Sin la cosa → mine, yours, hers…

_ Excuse me, is this [your] pen, or is it [mine]? (tú / yo)
_ Ana forgot [her] backpack; that blue one on the chair is [hers]. (ella)
_ We live in this neighborhood; the house on the corner is [ours]. (nosotros)
_ They brought [their] laptops, so we don't need to share [ours]. (ellos / nosotros)`),
      A("Actividad 3 · Reflexivos", `# Actividad 3 · Reflexive pronouns (a sí mismo)

_ I taught [myself] how to play the guitar watching videos.
_ Be careful with that hot knife! Don't cut [yourself].
_ She looked at [herself] in the mirror before the interview.
_ We enjoyed [ourselves] a lot at the concert last night.
_ They made the cake by [themselves].`),
      E("Examen · Tema 11", `# Examen · Tema 11: All pronouns
? El pronombre de objeto de "we" es… | our | *us | ours
? "It's mine" usa un… | posesivo con sustantivo | *posesivo sin sustantivo | reflexivo
? ¿Cuál es correcta? | The dog wagged it's tail. | *The dog wagged its tail. | The dog wagged its' tail.
? Reflexivo de "they": | theirself | *themselves | theirselves
? Come with ___! (nosotros) | we | our | *us
? This car is ___. (de ellos) | their | *theirs | them
_ [He] calls me every day. (él)
_ This book is [mine]. (mío)
_ She did it by [herself].`),
    ],
  },

  // 12 ─────────────────────────────────────────────
  {
    titulo: "Tema 12 · Prepositions",
    descripcion: "Ubicación, movimiento y dirección.",
    lecciones: [
      A("Actividad 1 · Preposiciones de lugar", `# Actividad 1 · Completa con la preposición de lugar
Banco: under · next to · between · behind · in front of · above.

? The cat is hiding ___ the bed because it is scared. | *under | above | between
? She is sitting ___ Maria and John on the sofa. | among | *between | behind
? My house is located right ___ the main park. | *next to | under | among
? Please don't stand ___ the TV; I can't see the movie! | behind | *in front of | under
? There is a clock hanging on the wall ___ the whiteboard. | under | *above | among
? The parking lot is ___ the supermarket, at the back. | in front of | *behind | above`),
      A("Actividad 2 · Movimiento y contraste", `# Actividad 2 · Preposiciones de movimiento y contraste

? The train went ___ the dark mountain tunnel. | *through | across
? Please divide the pizza equally ___ the five friends. | between | *among
? She walked ___ the classroom and greeted everyone. | *into | under
? Be careful when you walk ___ that busy avenue. | *across | between
? Where does your new neighbor come ___? | *from | to
? He took his phone ___ his bag. | into | *out of`),
      A("Actividad 3 · Ubica tu entorno", `# Actividad 3 · Ubica tu entorno
Escribe 3 oraciones describiendo dónde están las cosas a tu alrededor, usando al menos 3 preposiciones distintas.

> Oración 1
> Oración 2
> Oración 3`),
      E("Examen · Tema 12", `# Examen · Tema 12: Prepositions
? "Between" se usa con… | 3 o más | *2 elementos | ninguno
? "Among" se usa con… | *3 o más | 2 elementos
? "Debajo de" es… | above | *under | behind
? "Hacia adentro" es… | out of | *into | across
? ¿Cuál es más natural en inglés? | From where are you? | *Where are you from? | Where from are you?
? Cruzar la calle de lado a lado: | through the street | *across the street | into the street
_ The cat is sleeping [under] the bed.
_ My house is [next to|beside] the park.
_ He walked [into] the room.`),
    ],
  },
];

/** Examen final del Intermedio: 3 preguntas de cada tema (como el del Básico). Diego lo puede editar en el panel. */
export function examenFinalIntermedio() {
  const partes = ["# Examen final · Nivel Intermedio", "Repasa los 12 temas. Contesta todo y califica; puedes repetirlo las veces que quieras."];
  for (const t of INTERMEDIO) {
    const ex = t.lecciones.find((l) => l.tipo === "examen");
    if (!ex) continue;
    const lineas = ex.texto.split("\n");
    const opcion = lineas.filter((l) => l.startsWith("? "));
    const completar = lineas.filter((l) => l.startsWith("_ "));
    const elegidas = [opcion[1], opcion[opcion.length - 2], completar[completar.length - 1] ?? opcion[0]].filter(Boolean);
    partes.push("", `## ${t.titulo}`, ...elegidas);
  }
  return partes.join("\n");
}
