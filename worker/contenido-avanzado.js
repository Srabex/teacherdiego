// Nivel Avanzado (29 dic 2026): 16 temas sacados de "El Manual Avanzado — Teacher Diego, edición 4 final".
// Cada tema: las 3 actividades del manual (calificadas con su clave; las de respuesta libre quedan como preguntas
// abiertas `>` que revisa Diego) + 1 examen. Se cargan solos UNA vez (ver cargarAvanzado en db.js).
// Después Diego los edita desde el panel. Formato: ver public/s/formato.js.

const A = (titulo, texto) => ({ titulo, tipo: "actividad", texto });
const E = (titulo, texto) => ({ titulo, tipo: "examen", texto });

export const AVANZADO = [
  // 1 ─────────────────────────────────────────────
  {
    titulo: "Tema 1 · Future Continuous & Future Perfect",
    descripcion: "Acciones en progreso y completadas en el futuro.",
    lecciones: [
      A("Actividad 1 · Future Continuous", `# Actividad 1 · Completa con Future Continuous (will be + -ING)
Describe acciones **en progreso** en un momento del futuro.

_ This time tomorrow, we [will be relaxing] on the beach in Cancun. (relax)
_ At 8:00 PM tonight, Teacher Diego [will be teaching] the live class. (teach)
_ Don't call me at noon; I [will be having] an important meeting. (have)
_ Next year, my sister [will be studying] medicine at the university. (study)`),
      A("Actividad 2 · Future Perfect", `# Actividad 2 · Completa con Future Perfect (will have + participio)
Acciones **ya terminadas** antes de un plazo.

_ By December, I [will have completed] all 16 lessons of this manual. (complete)
_ By the time the movie starts, they [will have bought] the popcorn. (buy)
_ She [won't have finished|will not have finished] her project by tomorrow morning. (not / finish)
? How many countries ___ by 2030? | will you be visiting | *will you have visited | you will visit`),
      A("Actividad 3 · ¿Proceso o meta cumplida?", `# Actividad 3 · Elige entre proceso (Continuous) o meta cumplida (Perfect)
Fíjate en el marcador: **by** = antes de… (Perfect) · **at** = en ese momento (Continuous).

? By 5:00 PM today, the mechanic ___ my car. | will be repairing | *will have repaired
? At 5:00 PM today, the mechanic ___ my car in the garage. | *will be repairing | will have repaired
? By the time we get home, the kids ___ for two hours. | will be sleeping | *will have slept
? Tomorrow at 10:00 AM, I ___ my final English exam. | *will be taking | will have taken`),
      E("Examen · Tema 1", `# Examen · Tema 1: Future Continuous & Future Perfect
? Future Continuous se forma con… | will have + participio | *will be + -ING | will + verbo base
? Future Perfect se forma con… | *will have + participio | will be + -ING | have + -ING
? "By Friday" casi siempre va con… | Future Continuous | *Future Perfect | Present Continuous
? By the time you ___, I will have cooked dinner. | will arrive | *arrive | arrived
? ¿Cuál suena más amable para preguntar planes? | Will you use the car tonight? | *Will you be using the car tonight?
? I will have ___ it. | finish | *finished | finishing
_ At 9:00 PM tomorrow, I [will be flying] to London. (fly)
_ By 2030, she [will have graduated] from university. (graduate)`),
    ],
  },

  // 2 ─────────────────────────────────────────────
  {
    titulo: "Tema 2 · Modal Verbs — Presente y Futuro",
    descripcion: "Habilidad, permiso, obligación, consejo y probabilidad.",
    lecciones: [
      A("Actividad 1 · El modal adecuado", `# Actividad 1 · Elige el modal adecuado según la intención
Banco: should · might · can · would · could.

? Take an umbrella; the sky is gray and it ___ rain this afternoon. | *might | can | would
? You look exhausted! You ___ go to bed early tonight. | might | *should | can
? Excuse me, ___ you speak a little slower, please? | *could | should | might
? ___ you like a cup of coffee while you wait? | Could | Should | *Would
? My brother ___ play the piano and the guitar very well. | *can | might | would`),
      A("Actividad 2 · MUSTN'T vs. DON'T HAVE TO", `# Actividad 2 · Contraste clave: MUSTN'T vs. DON'T / DOESN'T HAVE TO
**mustn't** = prohibido · **don't have to** = no es necesario.

? Entrance to the museum is free on Sundays, so we ___ buy tickets. | mustn't | *don't have to
? Passengers ___ open the emergency exit during the flight. | *mustn't | don't have to
? Tomorrow is a holiday, so Carlos ___ wake up at 6:00 AM. | mustn't | *doesn't have to
? You ___ tell anyone this secret; it is strictly confidential! | *mustn't | don't have to`),
      A("Actividad 3 · Reescribe con el modal", `# Actividad 3 · Reescribe aplicando el modal indicado

_ It is a good idea for you to read in English every day. (should) → [You should read in English every day]
_ Perhaps she is at the library right now. (might) → [She might be at the library right now]
_ It is necessary for me to renew my passport this month. (have to) → [I have to renew my passport this month]`),
      E("Examen · Tema 2", `# Examen · Tema 2: Modal Verbs
? ¿Cuál es correcta? | She cans swim. | *She can swim. | She can to swim.
? ¿Cuál es correcta? | Do you can help me? | *Can you help me? | You can help me?
? "You mustn't smoke here" significa… | *Está prohibido | No es necesario | Es un consejo
? "You don't have to pay today" significa… | Está prohibido | *No es necesario | Debes pagar
? La forma más formal de pedir permiso es… | Can I…? | Could I…? | *May I…?
? Para deducir que algo es imposible en presente: That ___ be true. | mustn't | *can't | shouldn't
_ You look tired. You [should] rest.
_ It [might|may|could] rain later.`),
    ],
  },

  // 3 ─────────────────────────────────────────────
  {
    titulo: "Tema 3 · Perfect Modals — Modales en Pasado",
    descripcion: "Deducciones, arrepentimientos e hipótesis pasadas.",
    lecciones: [
      A("Actividad 1 · Deducción y arrepentimiento", `# Actividad 1 · Modal + have + participio
Banco: must have · should have · can't have · would have · might have.

_ I failed the test. I [should have studied] more last weekend! (study)
_ Look at Sarah's big smile! She [must have passed] her driving exam. (pass)
_ I [would have come] to your party, but I had to work late. (come)
_ He [can't have stolen] the money; he wasn't even in the city that day! (steal)
_ Where are my keys? I [might have left] them in the car, I'm not sure. (leave)`),
      A("Actividad 2 · Situación y reacción", `# Actividad 2 · Asocia cada situación con su reacción lógica

? I got a terrible sunburn at the beach. | You shouldn't have eaten so much! | They must have gotten stuck in traffic. | We could have taken a taxi instead. | *You should have put on sunscreen.
? My stomach hurts so badly right now. | *You shouldn't have eaten so much! | They must have gotten stuck in traffic. | We could have taken a taxi instead. | You should have put on sunscreen.
? They are 45 minutes late for dinner. | You shouldn't have eaten so much! | *They must have gotten stuck in traffic. | We could have taken a taxi instead. | You should have put on sunscreen.
? We missed the last bus home. | You shouldn't have eaten so much! | They must have gotten stuck in traffic. | *We could have taken a taxi instead. | You should have put on sunscreen.`),
      A("Actividad 3 · Reflexión en pasado", `# Actividad 3 · Reflexión en pasado (producción personal)
Escribe 3 oraciones verdaderas usando I should have…, I shouldn't have… y I would have…

> Algo que debiste haber hecho ayer (I should have…)
> Algo que no debiste haber comprado o dicho (I shouldn't have…)
> Algo que habrías hecho si hubieras tenido tiempo (I would have…)`),
      E("Examen · Tema 3", `# Examen · Tema 3: Perfect Modals
? La fórmula es… | modal + has + participio | *modal + have + participio | modal + had + participio
? ¿Cuál es correcta? | He should has studied. | *He should have studied. | He should had studied.
? ¿Cuál es correcta? | I must have saw it. | *I must have seen it. | I must had seen it.
? The ground is wet; it ___ last night. | *must have rained | should have rained | can't have rained
? "I should have studied" expresa… | una deducción | *un arrepentimiento | una habilidad
? ¿Cómo se escribe bien? | should of | *should have | should had
_ I [would have called] you, but my battery died. (call)
_ You [can't have seen] Tom yesterday; he is in Japan! (see)`),
    ],
  },

  // 4 ─────────────────────────────────────────────
  {
    titulo: "Tema 4 · Used to / Be used to / Get used to",
    descripcion: "Hábitos pasados, costumbre actual y adaptación.",
    lecciones: [
      A("Actividad 1 · Verbo base o -ING", `# Actividad 1 · Elige entre verbo base o verbo -ING
**used to** + base · **be / get used to** + -ING.

? When I was a child, I used to ___ cartoons every Saturday. | *watch | watching
? Carlos lives in Canada now, so he is used to ___ heavy winter coats. | wear | *wearing
? Don't worry; you will quickly get used to ___ the new software. | use | *using
? Did your grandparents use to ___ letters by hand? | *write | writing
? We aren't used to ___ spicy food every single day. | eat | *eating`),
      A("Actividad 2 · USED TO, BE USED TO o GET USED TO", `# Actividad 2 · Completa con USED TO, BE USED TO o GET USED TO

? There ___ be a cinema on this corner, but they closed it years ago. | *used to | is used to | got used to
? At first, working from home felt strange, but I finally ___ it. | used to | *got used to | am used to
? Nurse Laura works night shifts; she ___ sleeping during the day. | used to | *is used to | use to
? I ___ drink tea, but now I love it! | *didn't use to | didn't used to | am not used to`),
      A("Actividad 3 · Tu evolución personal", `# Actividad 3 · Tu evolución personal (producción guiada)

> Un hábito que tenías de niño (used to…)
> Algo a lo que ya estás acostumbrado (I am used to + -ING…)
> Algo nuevo a lo que te estás acostumbrando (I'm getting used to + -ING…)`),
      E("Examen · Tema 4", `# Examen · Tema 4: Used to / Be used to / Get used to
? "Used to" habla de… | *un hábito pasado que ya no ocurre | algo normal para ti hoy | el proceso de adaptarte
? "Be used to" significa… | solía | *estar acostumbrado a | acostumbrarse a
? "Get used to" significa… | solía | estar acostumbrado a | *acostumbrarse a
? ¿Cuál es correcta? | I am used to wake up early. | *I am used to waking up early.
? ¿Cuál es correcta? | Did you used to dance? | *Did you use to dance?
? Para estados (live, have, like) en el pasado usas… | would | *used to
_ I [used to] live in Madrid, but now I live in Mexico.
_ It took me a month to [get used to] driving on the left.`),
    ],
  },

  // 5 ─────────────────────────────────────────────
  {
    titulo: "Tema 5 · Conditionals 0, 1, 2 y 3 (+ Mixed)",
    descripcion: "Causa-efecto, probabilidad real e hipótesis.",
    lecciones: [
      A("Actividad 1 · Identifica el condicional", `# Actividad 1 · ¿Qué condicional es? (0, 1, 2 o 3)

? If I won the lottery, I would buy a house by the ocean. | 0 | 1 | *2 | 3
? If you mix red and yellow, you get orange. | *0 | 1 | 2 | 3
? If she had woken up earlier, she wouldn't have missed the flight. | 0 | 1 | 2 | *3
? If you study with Teacher Diego, you will speak English fluently. | 0 | *1 | 2 | 3`),
      A("Actividad 2 · Las dos mitades", `# Actividad 2 · Conjuga correctamente las dos mitades

_ (1st) If we [leave] now, we [will arrive] on time. (leave / arrive)
_ (2nd) If I [were|was] you, I [would accept] that job offer. (be / accept)
_ (3rd) If they [had saved] money, they [would have traveled|would have travelled] to Europe last year. (save / travel)
_ (Mixed) If I [had gone] to sleep early last night, I [wouldn't be|would not be] tired now. (go / not be)`),
      A("Actividad 3 · Imagina y responde", `# Actividad 3 · Imagina y responde (2nd y 3rd Conditional)

> If I could speak five languages fluently, I…
> If I had been born in another country, I…`),
      E("Examen · Tema 5", `# Examen · Tema 5: Conditionals
? Condicional 0 (siempre pasa): | *If + presente, presente | If + presente, will | If + pasado, would
? Condicional 1 (puede pasar): | If + pasado, would | *If + presente, will | If + had, would have
? Condicional 2 (imaginario hoy): | *If + pasado, would | If + presente, will | If + had, would have
? Condicional 3 (ya no se puede cambiar): | If + pasado, would | *If + had + participio, would have + participio
? ¿Cuál es correcta? | If it will rain, we'll stay. | *If it rains, we'll stay.
? ¿Cuál es correcta? | If I would have known… | *If I had known…
? "Unless" equivale a… | *if… not | even if | because
_ If you heat ice, it [melts]. (melt)`),
    ],
  },

  // 6 ─────────────────────────────────────────────
  {
    titulo: "Tema 6 · Wish / If Only",
    descripcion: "Deseos presentes, quejas y arrepentimientos.",
    lecciones: [
      A("Actividad 1 · Deseos con I WISH", `# Actividad 1 · Transforma la realidad en un deseo
Presente → **pasado simple** · Pasado → **had + participio** · Queja → **would**.

_ I don't know how to swim. → I wish I [knew] how to swim.
_ I ate too much cake last night. → I wish I [hadn't eaten|had not eaten] so much cake.
_ I am very short. → If only I [were|was] taller!
_ We didn't book the hotel early. → We wish we [had booked] the hotel earlier.
_ My neighbor plays loud music at midnight. → I wish my neighbor [would turn] down the music!`),
      A("Actividad 2 · WISH vs. HOPE", `# Actividad 2 · Elige entre WISH y HOPE
**hope** = posible · **wish** = contrario a la realidad.

? Have a great trip to Canada! I ___ you have an amazing time. | wish | *hope
? It's Monday morning, and I ___ today were Friday! | *wish | hope
? I ___ the weather is sunny tomorrow for our picnic. | wish | *hope
? If only I ___ a million dollars right now! | *had | have`),
      A("Actividad 3 · Tus propios deseos", `# Actividad 3 · Tus propios deseos (producción guiada)

> Un deseo sobre tu presente (I wish + pasado)
> Un arrepentimiento pasado (I wish + had + participio)
> Una queja o deseo de cambio (If only + would)`),
      E("Examen · Tema 6", `# Examen · Tema 6: Wish / If Only
? Para un deseo sobre el presente: I wish I ___ more time. | have | *had | will have
? Para un arrepentimiento del pasado: I wish I ___ harder. | studied | *had studied | would study
? "Wish" se usa para algo… | posible | *contrario a la realidad
? "Hope" se usa para algo… | *posible | contrario a la realidad
? Para quejarte de lo que hace otra persona: I wish you ___ interrupting me. | *would stop | stopped | had stopped
? "If only" es… | *una forma más intensa de wish | lo mismo que unless | un condicional 1
_ I wish I [could] speak French. (can)
_ If only I [had listened] to you! (listen, pasado)`),
    ],
  },

  // 7 ─────────────────────────────────────────────
  {
    titulo: "Tema 7 · Passive Voice (Voz Pasiva)",
    descripcion: "Enfoque en la acción y el objeto en 4 tiempos.",
    lecciones: [
      A("Actividad 1 · To Be + participio", `# Actividad 1 · Completa en voz pasiva (to be + participio)

_ (Presente) Millions of smartphones [are sold] every year. (sell)
_ (Pasado) Don Quixote [was written] by Miguel de Cervantes. (write)
_ (Futuro) The new hospital [will be opened] next month. (open)
_ (Presente perfecto) All the cookies [have been eaten] already! (eat)
_ (Modal) Rules [must be followed] by all students. (must / follow)`),
      A("Actividad 2 · De activa a pasiva", `# Actividad 2 · Transforma de voz activa a voz pasiva

_ Chef Marco prepares fresh pasta every morning. → [Fresh pasta is prepared by Chef Marco every morning]
_ Gustave Eiffel built the Eiffel Tower in 1889. → [The Eiffel Tower was built by Gustave Eiffel in 1889]
_ They will deliver the package tomorrow afternoon. → [The package will be delivered tomorrow afternoon]`),
      A("Actividad 3 · Cultura general en pasiva", `# Actividad 3 · Cultura general en voz pasiva
Banco: invented · spoken · painted · grown.

? Portuguese is ___ in Brazil. | invented | *spoken | painted | grown
? The Mona Lisa was ___ by Leonardo da Vinci. | invented | spoken | *painted | grown
? The telephone was ___ in the 19th century. | *invented | spoken | painted | grown
? High-quality coffee is ___ in Mexico and Colombia. | invented | spoken | painted | *grown`),
      E("Examen · Tema 7", `# Examen · Tema 7: Passive Voice
? La voz pasiva se forma con… | have + participio | *to be + participio | to be + -ING
? Usamos la voz pasiva cuando importa más… | quién hace la acción | *la acción o el objeto
? English ___ all over the world. | speaks | *is spoken | is speaking
? The bridge ___ in 1950. | *was built | built | is built
? The results ___ tomorrow. | will announce | *will be announced | are announcing
? Para decir quién hizo la acción en pasiva usamos… | of | *by | from
_ The letters [were sent] yesterday. (send)
_ This room [is cleaned] every day. (clean)`),
    ],
  },

  // 8 ─────────────────────────────────────────────
  {
    titulo: "Tema 8 · Causative Verbs",
    descripcion: "Have/Get something done + Make, Let, Have, Get.",
    lecciones: [
      A("Actividad 1 · Servicios encargados", `# Actividad 1 · Have / Get + objeto + participio

_ A mechanic fixed my car yesterday. → I [got my car fixed] yesterday.
_ A dentist is going to check my teeth tomorrow. → I am going to [have my teeth checked].
_ A photographer took our family photo. → We [had our family photo taken].
_ Someone delivers pizza to our house every Friday. → We [get pizza delivered] every Friday.`),
      A("Actividad 2 · MAKE, LET, HAVE o GET", `# Actividad 2 · Elige entre MAKE, LET, HAVE o GET

? That sad movie always ___ me cry! (obligar / provocar) | *makes | lets | gets
? Please ___ me know when you arrive safely at the airport. (permitir) | make | *let | have
? How did you ___ your kids to eat all their vegetables? (convencer) | make | let | *get
? The manager ___ the technician install the new software. (asignar) | let | *had | got`),
      A("Actividad 3 · Corrige el error", `# Actividad 3 · Corrige el error en el segundo verbo

_ My boss made me to work late on Friday. → [My boss made me work late on Friday]
_ I need to get my eyes testing at the optician. → [I need to get my eyes tested at the optician]`),
      E("Examen · Tema 8", `# Examen · Tema 8: Causative Verbs
? "I had my hair cut" significa que… | yo me corté el pelo | *alguien me cortó el pelo
? ¿Cuál es correcta? | She made me to clean. | *She made me clean.
? ¿Cuál lleva "to" antes del segundo verbo? | make | let | *get
? "Let" significa… | obligar | *permitir | convencer
? I need to ___ my car washed. | make | *get | let
? ¿Cuál es correcta? | They let us leaving early. | *They let us leave early. | They let us to leave early.
_ We [had] our house painted last month.
_ My parents never [let] me stay out late.`),
    ],
  },

  // 9 ─────────────────────────────────────────────
  {
    titulo: "Tema 9 · Reported Speech (Estilo Indirecto)",
    descripcion: "Say vs. tell, cambio de tiempo (backshift) y lugar.",
    lecciones: [
      A("Actividad 1 · SAID o TOLD", `# Actividad 1 · Completa con SAID o TOLD
**told** lleva a la persona justo después (told me) · **said** no.

? Maria ___ me that she was moving to Guadalajara. | said | *told
? Teacher Diego ___ that the live class would start at 7:00 PM. | *said | told
? They ___ us they had already visited the museum. | said | *told
? Carlos ___ he couldn't come to the meeting today. | *said | told`),
      A("Actividad 2 · De directo a indirecto", `# Actividad 2 · Pasa de estilo directo a indirecto
Aplica el retroceso verbal (backshift) y ajusta pronombres y palabras de tiempo.

_ Ana: "I am very happy today." → Ana said that she [was very happy that day]
_ Tom: "I will help you tomorrow." → Tom told me that he [would help me the next day|would help me the following day]
_ Laura: "I saw that movie yesterday." → Laura said she [had seen that movie the day before|had seen that movie the previous day]
_ Doctor: "Drink more water!" → The doctor told me [to drink more water]`),
      A("Actividad 3 · Reporta lo que te dijeron", `# Actividad 3 · Reporta lo que te dijeron esta semana

> My friend told me that…
> Someone said that…`),
      E("Examen · Tema 9", `# Examen · Tema 9: Reported Speech
? ¿Cuál es correcta? | She said me the truth. | *She told me the truth. | She told the truth me.
? "I am tired" → He said he ___ tired. | is | *was | will be
? "I will call you" → She said she ___ call me. | will | *would | can
? "I saw it" → He said he ___ it. | saw | *had seen | has seen
? "tomorrow" en estilo indirecto cambia a… | yesterday | *the next day | today
? "Sit down!" → The teacher told us ___. | sit down | *to sit down | sitting down
_ "I can swim." → She said she [could] swim.
_ "We are studying." → They said they [were studying].`),
    ],
  },

  // 10 ─────────────────────────────────────────────
  {
    titulo: "Tema 10 · Gerunds vs. Infinitives",
    descripcion: "Patrones -ING vs. TO y verbos con doble sentido.",
    lecciones: [
      A("Actividad 1 · -ING o TO + verbo", `# Actividad 1 · Completa con gerundio (-ING) o infinitivo (TO + verbo)

_ She really enjoys [reading] mystery novels on weekends. (read)
_ We decided [to travel] to Canada next summer. (travel)
_ Thank you for [helping] me with my English presentation! (help)
_ [Learning] a second language opens many doors. (learn)
_ Do you mind [closing] the window? It's chilly in here. (close)
_ I went to the supermarket [to buy] fresh fruit. (buy)`),
      A("Actividad 2 · STOP / REMEMBER / FORGET", `# Actividad 2 · Verbos que cambian de significado

? On our road trip, we stopped ___ gas at a station. | getting | *to get
? My dad stopped ___ fast food because his doctor told him to be healthy. | *eating | to eat
? Please remember ___ the front door before you leave! | locking | *to lock
? I will never forget ___ Paris for the very first time. | *visiting | to visit`),
      A("Actividad 3 · Tus gustos y metas", `# Actividad 3 · Completa sobre tus gustos y metas

> I really enjoy…
> This year, I plan…
> I am very good at…`),
      E("Examen · Tema 10", `# Examen · Tema 10: Gerunds vs. Infinitives
? Después de "enjoy" va… | *-ING | to + verbo
? Después de "decide" va… | -ING | *to + verbo
? Después de una preposición (for, at, about) va… | *-ING | to + verbo
? Como sujeto de la oración: ___ is good for your health. | To swimming | *Swimming | Swim
? "I stopped smoking" significa… | *Dejé de fumar | Me detuve para fumar
? Para decir el propósito: I went to the bank ___ money. | getting | *to get | for get
_ I'm interested in [learning] Japanese. (learn)
_ She wants [to be] a doctor. (be)`),
    ],
  },

  // 11 ─────────────────────────────────────────────
  {
    titulo: "Tema 11 · Relative Clauses",
    descripcion: "Who, which, that, whose, where (con y sin comas).",
    lecciones: [
      A("Actividad 1 · WHO, WHICH, WHOSE o WHERE", `# Actividad 1 · Elige el pronombre relativo

? An architect is a professional ___ designs buildings and houses. | *who | which | where
? Guadalajara is the city ___ Teacher Diego lives. | which | whose | *where
? The smartphone ___ is on the desk belongs to Carlos. | who | *which | whose
? That is the student ___ essay won first prize! | who | which | *whose
? Do you remember the café ___ we met last month? | which | who | *where`),
      A("Actividad 2 · Une las dos oraciones", `# Actividad 2 · Une las dos oraciones en una sola

_ I have a friend. She speaks four languages. → [I have a friend who speaks four languages|I have a friend that speaks four languages]
_ He bought a car. The car is electric. → [He bought a car which is electric|He bought a car that is electric]
_ My uncle lives in Monterrey. My uncle is an engineer. (con comas) → [My uncle, who is an engineer, lives in Monterrey]`),
      A("Actividad 3 · Define con tus palabras", `# Actividad 3 · Define con tus propias palabras

> A library is a quiet place where…
> A good friend is someone who…`),
      E("Examen · Tema 11", `# Examen · Tema 11: Relative Clauses
? Para personas usamos… | *who | which | where
? Para cosas usamos… | who | *which | whose
? Para lugares usamos… | which | whose | *where
? Para posesión ("cuyo") usamos… | who | *whose | which
? En una cláusula con comas (non-defining) NO se usa… | who | which | *that
? The woman ___ car was stolen called the police. | who | *whose | which
_ This is the house [where] I was born.
_ The book [which|that] I'm reading is great.`),
    ],
  },

  // 12 ─────────────────────────────────────────────
  {
    titulo: "Tema 12 · Tag Questions & Indirect Questions",
    descripcion: "Confirmación conversacional y cortesía formal.",
    lecciones: [
      A("Actividad 1 · Tag Questions", `# Actividad 1 · Completa la tag question
Espejo: afirmativa → tag negativa · negativa → tag afirmativa.

_ She speaks English very well, [doesn't she]?
_ They weren't at the office yesterday, [were they]?
_ You have finished your homework, [haven't you]?
_ He won't forget to call us, [will he]?
_ I am on the right train, [aren't I]?`),
      A("Actividad 2 · Indirect Questions", `# Actividad 2 · Transforma a pregunta indirecta (sin invertir el orden)

_ What time does the bank close? → Could you tell me [what time the bank closes]?
_ Where is the nearest subway station? → Do you know [where the nearest subway station is]?
_ Did they receive my email? → Could you tell me [if they received my email|whether they received my email]?`),
      A("Actividad 3 · Corrige el orden", `# Actividad 3 · Corrige el error de orden

_ Do you know where does she live? → [Do you know where she lives]?
_ Could you tell me how much costs this jacket? → [Could you tell me how much this jacket costs]?`),
      E("Examen · Tema 12", `# Examen · Tema 12: Tag & Indirect Questions
? You're tired, ___? | are you | *aren't you | don't you
? She can't drive, ___? | *can she | can't she | does she
? They went home, ___? | *didn't they | did they | weren't they
? I'm late, ___? | amn't I | *aren't I | am I
? ¿Cuál es correcta? | Do you know where is the bank? | *Do you know where the bank is?
? En una pregunta indirecta de sí/no usamos… | that | *if / whether | what
_ He likes pizza, [doesn't he]?
_ Could you tell me where the station [is]?`),
    ],
  },

  // 13 ─────────────────────────────────────────────
  {
    titulo: "Tema 13 · Phrasal Verbs Esenciales",
    descripcion: "Verbos compuestos separables e inseparables.",
    lecciones: [
      A("Actividad 1 · El phrasal verb adecuado", `# Actividad 1 · Completa con el phrasal verb adecuado
Banco: give up · look after · run out of · pick up · put off.

? We need to go to the supermarket because we ___ milk and eggs. | *ran out of | gave up | put off
? Learning English takes consistency; don't ___ when a topic feels challenging! | pick up | *give up | look after
? My aunt ___ my little cousins while my uncle is at work. | *looks after | runs out of | puts off
? It was raining heavily, so they ___ the soccer match until Sunday. | gave up | *put off | picked up
? Could you ___ me ___ at the airport tomorrow at noon? | *pick / up | look / after | give / up`),
      A("Actividad 2 · El pronombre en su lugar", `# Actividad 2 · Coloca el pronombre en el lugar correcto
Con pronombre (it / them), el phrasal separable **se parte**: turn it on.

_ Please turn on the air conditioner. → [Please turn it on]
_ I looked up the new words in the dictionary. → [I looked them up in the dictionary]
_ Take off your wet shoes before entering. → [Take them off before entering]`),
      A("Actividad 3 · Significado por contexto", `# Actividad 3 · Adivina el significado por contexto

? I found out the truth yesterday. | Llevarse bien con alguien | *Descubrir / enterarse | Descomponerse
? She gets along with her coworkers. | *Llevarse bien con alguien | Descubrir / enterarse | Descomponerse
? My car broke down on the highway. | Llevarse bien con alguien | Descubrir / enterarse | *Descomponerse / averiarse`),
      E("Examen · Tema 13", `# Examen · Tema 13: Phrasal Verbs
? "Give up" significa… | *rendirse / dejar | recoger | cuidar
? "Look after" significa… | buscar | *cuidar | descubrir
? "Run out of" significa… | salir corriendo | *quedarse sin | posponer
? "Put off" significa… | apagar | *posponer | ponerse
? ¿Cuál es correcta? | Turn on it. | *Turn it on.
? "Find out" significa… | perder | *descubrir / enterarse | salir
_ Please [pick] me up at 5.
_ I need to [look] up this word in the dictionary.`),
    ],
  },

  // 14 ─────────────────────────────────────────────
  {
    titulo: "Tema 14 · Connectors & Linking Words",
    descripcion: "Contraste, causa, consecuencia y condición.",
    lecciones: [
      A("Actividad 1 · ALTHOUGH o DESPITE", `# Actividad 1 · Elige entre ALTHOUGH y DESPITE
**Although** + oración completa · **Despite** + sustantivo o -ING.

? ___ the heavy rain, we enjoyed our walk in the park. | Although | *Despite
? ___ she was very tired, she finished reading the whole chapter. | *Although | Despite
? ___ studying for only three months, he speaks with great confidence. | Although | *Despite
? We decided to buy the house ___ it needed some repairs. | *although | despite`),
      A("Actividad 2 · HOWEVER, THEREFORE, MOREOVER o UNLESS", `# Actividad 2 · El conector con sentido lógico

? You cannot enter the concert ___ you have a valid ticket. | *unless | however | moreover
? The hotel was expensive; ___, the service was excellent. | therefore | *however | unless
? She missed the morning flight; ___, she arrived late to the conference. | however | moreover | *therefore
? Reading in English builds vocabulary. ___, it improves your spelling naturally. | *Moreover | Unless | However`),
      A("Actividad 3 · Reescribe sin cambiar el sentido", `# Actividad 3 · Reescribe usando la palabra entre paréntesis

_ If you don't hurry up, we will miss the bus. (unless) → [Unless you hurry up, we will miss the bus|We will miss the bus unless you hurry up]
_ Although he had a headache, he attended the class. (despite) → [Despite having a headache, he attended the class|Despite his headache, he attended the class]`),
      E("Examen · Tema 14", `# Examen · Tema 14: Connectors
? "However" expresa… | causa | *contraste | condición
? "Therefore" expresa… | contraste | *consecuencia | adición
? "Moreover" expresa… | *adición (además) | contraste | condición
? Después de "despite" va… | una oración completa | *un sustantivo o -ING
? "Unless" significa… | *a menos que | además | por lo tanto
? I stayed home ___ I was sick. | although | *because | unless
_ [Although] it was cold, we went to the beach.
_ [Despite] the traffic, we arrived on time.`),
    ],
  },

  // 15 ─────────────────────────────────────────────
  {
    titulo: "Tema 15 · So / Such / Too / Enough",
    descripcion: "Énfasis, intensidad, exceso y suficiencia.",
    lecciones: [
      A("Actividad 1 · SO o SUCH", `# Actividad 1 · Completa con SO o SUCH (a/an)
**so** + adjetivo · **such (a/an)** + adjetivo + sustantivo.

? Teacher Diego is ___ patient and clear when he explains grammar! | *so | such
? It was ___ interesting movie that we watched it twice. | so | such a | *such an
? Why are you driving ___ slowly today? | *so | such
? They are ___ kind people; they always help everyone. | so | *such
? I was ___ tired after work that I fell asleep at 8:00 PM. | *so | such`),
      A("Actividad 2 · TOO o ENOUGH", `# Actividad 2 · Coloca TOO o ENOUGH
**enough** va después del adjetivo, pero antes del sustantivo.

? This jacket is ___ expensive; I don't have ___ money to buy it. | *too / enough | enough / too
? Is the water warm ___ for swimming, or is it ___ cold? | too / enough | *enough / too
? He didn't run fast ___ to catch the train. | too | *enough
? Don't worry, we have ___ chairs for all the guests. | too | *enough`),
      A("Actividad 3 · De TOO a NOT … ENOUGH", `# Actividad 3 · Transforma de TOO a NOT … ENOUGH (con el adjetivo opuesto)

_ That car is too slow. → That car isn't [fast enough]
_ This exercise is too difficult for beginners. → This exercise isn't [easy enough] for beginners`),
      E("Examen · Tema 15", `# Examen · Tema 15: So / Such / Too / Enough
? It was ___ beautiful day! | so | *such a | such
? She is ___ smart. | *so | such | such a
? "Too" significa… | suficiente | *demasiado | tan
? ¿Cuál es correcta? | He is enough tall. | *He is tall enough.
? ¿Cuál es correcta? | We have money enough. | *We have enough money.
? "The coffee is too hot to drink" significa… | *Está tan caliente que no se puede tomar | Está suficientemente caliente
_ The box is [too] heavy to lift.
_ Are you old [enough] to drive?`),
    ],
  },

  // 16 ─────────────────────────────────────────────
  {
    titulo: "Tema 16 · Still / Yet / Already / Just & Make vs. Do",
    descripcion: "Marcadores temporales y colocaciones clave.",
    lecciones: [
      A("Actividad 1 · STILL, YET, ALREADY o JUST", `# Actividad 1 · Completa con STILL, YET, ALREADY o JUST

? Have you read Teacher Diego's new manual ___? | still | *yet | just
? Don't touch the floor! I have ___ mopped it and it's still wet. | yet | *just | still
? It is 11:00 PM and my brother is ___ working on his laptop. | *still | yet | already
? No need to buy bread; I have ___ bought two loaves this morning. | yet | *already | still
? They haven't announced the winner of the contest ___. | *yet | already | just`),
      A("Actividad 2 · MAKE o DO", `# Actividad 2 · Colocaciones: completa con MAKE o DO

? Don't be afraid to ___ mistakes when you speak English! | *make | do
? Could you ___ me a big favor and send me the link? | make | *do
? We need to ___ a reservation at the restaurant for Saturday night. | *make | do
? If you ___ your best every day, you will ___ amazing progress! | make / do | *do / make`),
      A("Actividad 3 · Cierre del nivel avanzado", `# Actividad 3 · Cierre práctico del nivel avanzado
Escribe 2 oraciones sobre tus logros usando already, just y una colocación con make / do.

> I have already…
> I have just…`),
      E("Examen · Tema 16", `# Examen · Tema 16: Still / Yet / Already / Just & Make vs. Do
? "Yet" se usa normalmente en… | afirmativas | *negativas y preguntas
? "Already" significa… | todavía | *ya | apenas
? "Just" (con perfecto) significa… | todavía no | *acabar de | siempre
? "Still" significa… | *todavía / aún | ya | nunca
? ¿Cuál es correcta? | do a mistake | *make a mistake
? ¿Cuál es correcta? | make your homework | *do your homework
_ I haven't finished [yet].
_ She has [already] left; you just missed her.`),
    ],
  },
];

/** Examen final del Avanzado: 3 preguntas de cada tema (48 en total). Diego lo puede editar en el panel. */
export function examenFinalAvanzado() {
  const partes = ["# Examen final · Nivel Avanzado", "Repasa los 16 temas. Contesta todo y califica; puedes repetirlo las veces que quieras."];
  for (const t of AVANZADO) {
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

/** Examen de diagnóstico del Avanzado (2 por tema = 32): distintas a las del examen final. Lleva 10 min (dice "diagnóstico"). */
export function examenDiagnosticoAvanzado() {
  const partes = ["# Examen de diagnóstico · Avanzado",
    "Descubre qué tanto dominas el Avanzado antes de empezar. Tienes 10 minutos; si algo no lo sabes, déjalo en blanco."];
  for (const t of AVANZADO) {
    const ex = t.lecciones.find((l) => l.tipo === "examen");
    const opcion = ex.texto.split("\n").filter((l) => l.startsWith("? "));
    partes.push("", `## ${t.titulo}`, opcion[0], opcion[2]);
  }
  return partes.join("\n");
}
