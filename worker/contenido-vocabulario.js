// Vocabulario (17 dic 2026): 18 temas sacados de "El Manual de Vocabulario — Teacher Diego".
// Es de REGALO: lo ve gratis quien tenga Básico, Intermedio o Avanzado vigente (no se vende solo).
// Cada tema: 3 actividades (las del manual, con su clave) + 1 examen. Además un examen de diagnóstico
// al inicio (36 preguntas, 10 min) y un examen final (36). Se cargan UNA vez (cargarVocabulario en db.js);
// después Diego los edita desde el panel. Formato: ver public/s/formato.js.

const A = (titulo, texto) => ({ titulo, tipo: "actividad", texto });
const E = (titulo, texto) => ({ titulo, tipo: "examen", texto });

export const VOCABULARIO = [
  // 1 ─────────────────────────────────────────────
  {
    titulo: "Tema 1 · Colors",
    descripcion: "Los colores: primarios, secundarios, neutros y tonos.",
    lecciones: [
      A("Actividad 1 · Mezcla de colores", `# Actividad 1 · Mezcla de colores (Color Math)
Escribe en inglés el color que resulta al combinar cada pareja.

_ Blue + Yellow = [green]
_ Red + Blue = [purple]
_ Red + White = [pink]
_ Black + White = [gray|grey]`),
      A("Actividad 2 · Colores en la vida real", `# Actividad 2 · Colores en la vida real
Completa cada oración con el color más lógico en inglés.

_ Bananas and lemons are usually [yellow].
_ Chocolate and coffee beans are dark [brown].
_ Fresh grass and tree leaves are [green].
_ Snow and milk are pure [white].
_ A ripe strawberry and a stop sign are [red].`),
      A("Actividad 3 · Color + objeto", `# Actividad 3 · Ordena correctamente (Color + Objeto)
! El color va **antes** del objeto y **nunca** lleva plural.

? Una mochila azul oscuro | a backpack dark blue | *a dark blue backpack | a dark backpack blue
? Tres zapatos negros | three shoes black | three blacks shoes | *three black shoes
? Mi camisa blanca favorita | *my favorite white shirt | my white favorite shirt | my shirt white favorite
? ¿Cuál es correcta? | two reds cars | *two red cars | two cars reds`),
      E("Examen · Tema 1", `# Examen · Tema 1: Colors
? "Morado" en inglés es… | pink | *purple | brown
? "Café" (color) en inglés es… | coffee | *brown | orange
? "Azul claro" se dice… | blue light | *light blue | clear blue
? ¿Cuál está bien escrita? | *a red car | a car red | a reds car
? "Plateado" se dice… | golden | gray | *silver
_ The sky is clear and [blue].
_ My new car is [red] (rojo).
_ I always drink [black] coffee (negro).`),
    ],
  },

  // 2 ─────────────────────────────────────────────
  {
    titulo: "Tema 2 · Food",
    descripcion: "Frutas, verduras, proteínas, bebidas y comidas del día.",
    lecciones: [
      A("Actividad 1 · Clasifica los alimentos", `# Actividad 1 · Clasifica los alimentos en su grupo

? Carrot | *Fruits & Vegetables | Proteins & Dairy | Grains
? Chicken | Fruits & Vegetables | *Proteins & Dairy | Grains
? Milk | Fruits & Vegetables | *Proteins & Dairy | Grains
? Apple | *Fruits & Vegetables | Proteins & Dairy | Grains
? Rice | Fruits & Vegetables | Proteins & Dairy | *Grains
? Cheese | Fruits & Vegetables | *Proteins & Dairy | Grains
? Banana | *Fruits & Vegetables | Proteins & Dairy | Grains
? Beef | Fruits & Vegetables | *Proteins & Dairy | Grains`),
      A("Actividad 2 · La comida del día", `# Actividad 2 · Identifica la comida del día
Escribe Breakfast, Lunch, Dinner o Dessert.

_ The first meal you eat in the morning (eggs, coffee, toast): [Breakfast]
_ A sweet food you eat after a meal (cake, ice cream, cookies): [Dessert]
_ The meal you eat in the afternoon around 1:00 or 2:00 PM: [Lunch]
_ The last meal of the day in the evening: [Dinner]`),
      A("Actividad 3 · Ordena en el restaurante", `# Actividad 3 · Ordena tu menú en el restaurante
! Nunca digas "Give me…". Usa **I would like…** o **Can I have…, please?**

_ For breakfast, I usually eat [eggs] (huevos) and drink [orange juice] (jugo de naranja).
_ I would like [chicken] (pollo) with [rice] (arroz).
_ Can I have a bottle of [water] (agua), please?
? ¿Cuál es la forma educada de pedir? | Give me a coffee. | *I would like a coffee, please. | I want coffee now.`),
      E("Examen · Tema 2", `# Examen · Tema 2: Food
? "Jitomate" en inglés es… | potato | *tomato | carrot
? "Cena" se dice… | lunch | breakfast | *dinner
? ¿Cuál es correcta? | I take breakfast at 8. | *I have breakfast at 8. | I do breakfast at 8.
? "Galleta" se dice… | cake | *cookie | bread
? "Mantequilla" se dice… | *butter | cheese | milk
_ "Cebolla" en inglés es [onion].
_ "Pollo" (para comer) es [chicken].
_ Can I [have] a glass of water, please?`),
    ],
  },

  // 3 ─────────────────────────────────────────────
  {
    titulo: "Tema 3 · Animals",
    descripcion: "Mascotas, granja, salvajes, marinos y aves.",
    lecciones: [
      A("Actividad 1 · Adivina el animal", `# Actividad 1 · Adivina el animal (Who am I?)

_ I am very tall, yellow with brown spots, and I have a very long neck: [giraffe|a giraffe]
_ I live in the ocean, I am very intelligent, and I jump out of the water: [dolphin|a dolphin]
_ I am a farm animal, I give milk, and I say "moo": [cow|a cow]
_ I am a popular pet, I bark, and a baby version of me is a puppy: [dog|a dog]
_ I am a big gray wild animal with big ears and a long trunk: [elephant|an elephant]`),
      A("Actividad 2 · Clasifica por hábitat", `# Actividad 2 · Clasifica por hábitat

? Shark | Pet | Farm | Wild | *Sea
? Horse | Pet | *Farm | Wild | Sea
? Lion | Pet | Farm | *Wild | Sea
? Hamster | *Pet | Farm | Wild | Sea
? Whale | Pet | Farm | Wild | *Sea
? Pig | Pet | *Farm | Wild | Sea
? Tiger | Pet | Farm | *Wild | Sea
? Parrot | *Pet | Farm | Wild | Sea`),
      A("Actividad 3 · Plurales irregulares", `# Actividad 3 · Plurales irregulares de animales
! **Fish** y **sheep** no cambian en plural.

_ One fish → Three [fish]
_ One sheep → Ten [sheep]
_ One mouse → Two [mice]
_ One puppy → Four [puppies]`),
      E("Examen · Tema 3", `# Examen · Tema 3: Animals
? "Búho" en inglés es… | eagle | *owl | parrot
? La cría de un gato es… | puppy | *kitten | calf
? "Ballena" se dice… | shark | *whale | dolphin
? Dos peces se dice… | two fishes | *two fish | two fishs
? En inglés un perro dice… | miau | *woof | moo
_ "Oveja" en inglés es [sheep].
_ "Serpiente" es [snake].
_ Max is my dog; [he] is very playful. (pronombre con cariño)`),
    ],
  },

  // 4 ─────────────────────────────────────────────
  {
    titulo: "Tema 4 · Numbers",
    descripcion: "Cardinales del 0 al millón y ordinales.",
    lecciones: [
      A("Actividad 1 · Números con letra", `# Actividad 1 · Escribe los números en inglés con letra
! Ojo con **forty** (sin U), **fifteen**, **twelve** y los guiones en las decenas.

_ 12 → [twelve]
_ 15 → [fifteen]
_ 34 → [thirty-four|thirty four]
_ 40 → [forty]
_ 87 → [eighty-seven|eighty seven]
_ 250 → [two hundred fifty|two hundred and fifty]`),
      A("Actividad 2 · Números ordinales", `# Actividad 2 · Números ordinales (fechas y posiciones)

_ 1st place → [first] place
_ 2nd chance → [second] chance
_ 3rd street → [third] street
_ 5th floor → [fifth] floor
_ 21st century → [twenty-first|twenty first] century
_ May 10th → May [tenth]`),
      A("Actividad 3 · Operaciones en inglés", `# Actividad 3 · Operaciones matemáticas en inglés
Resuelve y escribe el resultado con letra (plus = +, minus = −, times = ×).

_ Twenty plus thirteen equals [thirty-three|thirty three].
_ One hundred minus forty-five equals [fifty-five|fifty five].
_ Eight times nine equals [seventy-two|seventy two].`),
      E("Examen · Tema 4", `# Examen · Tema 4: Numbers
? 40 se escribe… | fourty | *forty | fortie
? "Noveno" se dice… | nineth | *ninth | nineteenth
? ¿Dónde va el acento en "fifteen"? | *Al final: fif-TEEN | Al principio: FIF-teen | No tiene acento
? En inglés, 1,500 significa… | uno punto cinco | *mil quinientos | ciento cincuenta
? El año 2026 se lee… | two thousand twenty-six | *twenty twenty-six | twenty-six twenty
_ 12th → [twelfth]
_ 90 → [ninety]
_ 3rd → [third]`),
    ],
  },

  // 5 ─────────────────────────────────────────────
  {
    titulo: "Tema 5 · Parts of the Body",
    descripcion: "De la cabeza a los pies: salud, deporte y descripción física.",
    lecciones: [
      A("Actividad 1 · Cada parte y su función", `# Actividad 1 · Asocia cada parte del cuerpo con su función

_ You use your [eyes] to see and read books.
_ You use your [ears] to listen to music and podcasts.
_ You use your [nose] to smell flowers and breathe.
_ You brush your [teeth] (dientes) every morning.
_ You wear a watch on your [wrist] and shoes on your [feet] (pies).`),
      A("Actividad 2 · Clasifica las partes", `# Actividad 2 · Clasifica: Head/Face vs. Arms/Hands vs. Legs/Feet

? Elbow | Head & Face | *Arms & Hands | Legs & Feet
? Chin | *Head & Face | Arms & Hands | Legs & Feet
? Ankle | Head & Face | Arms & Hands | *Legs & Feet
? Forehead | *Head & Face | Arms & Hands | Legs & Feet
? Knee | Head & Face | Arms & Hands | *Legs & Feet
? Wrist | Head & Face | *Arms & Hands | Legs & Feet`),
      A("Actividad 3 · Me duele…", `# Actividad 3 · Expresa síntomas con "My ... hurts"

_ (Me duele la espalda) → My [back] hurts after sitting all day.
_ (Me duele el estómago) → My [stomach] hurts because I ate too fast.
_ (Me duele el cuello) → My [neck] hurts when I turn my head.`),
      E("Examen · Tema 5", `# Examen · Tema 5: Parts of the Body
? "Rodilla" se dice… | ankle | *knee | elbow
? Los dedos del pie se llaman… | fingers | *toes | thumbs
? El plural de "tooth" es… | tooths | *teeth | teeths
? ¿Cómo se pronuncia "knee"? | /k-ni/ | */ni:/ | /kéne/
? ¿Cuál es correcta? | She has long hairs. | *She has long hair. | She has longs hair.
_ "Hombro" en inglés es [shoulder].
_ "Corazón" es [heart].
_ El plural de "foot" es [feet].`),
    ],
  },

  // 6 ─────────────────────────────────────────────
  {
    titulo: "Tema 6 · Family",
    descripcion: "Familia nuclear, extendida y política (in-laws).",
    lecciones: [
      A("Actividad 1 · Acertijos familiares", `# Actividad 1 · Resuelve los acertijos familiares

_ My father's brother is my [uncle].
_ My mother's mother is my [grandmother|grandma].
_ My aunt's son or daughter is my [cousin].
_ My sister's son is my [nephew].
_ My sister's daughter is my [niece].
_ My husband's mother is my [mother-in-law|mother in law].`),
      A("Actividad 2 · Masculino ↔ femenino", `# Actividad 2 · Escribe el opuesto femenino o masculino

_ Husband ↔ [wife]
_ Uncle ↔ [aunt]
_ Son ↔ [daughter]
_ Nephew ↔ [niece]`),
      A("Actividad 3 · Presenta a tu familia", `# Actividad 3 · Presenta a tu familia en inglés
Escribe oraciones completas sobre tu propia familia. Teacher Diego las revisa.

> My parents' names are…
> How many siblings do you have? (I have…)
> Who is your favorite relative and why?`),
      E("Examen · Tema 6", `# Examen · Tema 6: Family
? "Parents" significa… | parientes | *papá y mamá | primos
? "Parientes" en general se dice… | parents | *relatives | siblings
? "Cousin" sirve para… | solo primo | solo prima | *primo y prima
? "Cuñado" se dice… | father-in-law | *brother-in-law | stepbrother
? "Siblings" significa… | sobrinos | *hermanos y hermanas | abuelos
_ "Abuelos" (los dos) es [grandparents].
_ "Nieto" es [grandson].
_ "Suegra" es [mother-in-law|mother in law].`),
    ],
  },

  // 7 ─────────────────────────────────────────────
  {
    titulo: "Tema 7 · Occupations",
    descripcion: "Profesiones, oficios, lugares de trabajo y a / an.",
    lecciones: [
      A("Actividad 1 · ¿Quién hace este trabajo?", `# Actividad 1 · ¿Quién hace este trabajo? (Who am I?)
! Siempre lleva **a** o **an** antes de la profesión.

_ I design buildings and houses: I am [an architect].
_ I cook delicious food in a restaurant kitchen: I am [a chef|a cook].
_ I repair cars and engines in a garage: I am [a mechanic].
_ I help sick animals and pets at a clinic: I am [a veterinarian|a vet].
_ I teach English to students online: I am [a teacher].`),
      A("Actividad 2 · Profesión y lugar", `# Actividad 2 · Relaciona la profesión con su lugar de trabajo

? A lawyer works in a… | hospital | school | *court
? A nurse works in a… | *hospital | court | restaurant
? A waiter works in a… | office | *restaurant | school
? An accountant works in an… | *office | hospital | court`),
      A("Actividad 3 · Habla de ti", `# Actividad 3 · Responde sobre ti
Contesta con oraciones completas usando a / an. Teacher Diego las revisa.

> What do you do?
> What is your dream occupation?
> What does your best friend do?`),
      E("Examen · Tema 7", `# Examen · Tema 7: Occupations
? ¿Cuál es correcta? | I am teacher. | *I am a teacher. | I am the teacher of.
? She is ___ engineer. | a | *an | (nada)
? La pregunta natural para "¿A qué te dedicas?" es… | What are you doing? | *What do you do? | What is your work do?
? "Bombero" se dice… | police officer | *firefighter | fireman officer
? "Abogado" se dice… | *lawyer | accountant | manager
_ "Enfermera" en inglés es [nurse].
_ "Contador" es [accountant].
_ He is [an] accountant.`),
    ],
  },

  // 8 ─────────────────────────────────────────────
  {
    titulo: "Tema 8 · Commute",
    descripcion: "Transporte, traslados diarios, verbos y by / on foot.",
    lecciones: [
      A("Actividad 1 · DRIVE, RIDE, TAKE o WALK", `# Actividad 1 · Elige el verbo correcto

? My dad ___ his car to the office every morning. | *drives | rides | takes
? I ___ my bicycle in the park on Sundays. | drive | *ride | walk
? She ___ the subway because there is too much traffic. | drives | rides | *takes
? Our school is very close, so we ___ there in ten minutes. | drive | take | *walk
? Do you know how to ___ a motorcycle? | take | *ride | walk`),
      A("Actividad 2 · BY vs. ON", `# Actividad 2 · Preposiciones de transporte: BY vs. ON
! **by** + transporte (sin artículo) · caminando siempre **on foot**.

_ We traveled to Cancun [by] plane.
_ Carlos goes to the university [on] foot.
_ Many people in London commute [by] train every day.
_ It is faster to go [by] motorcycle during rush hour.`),
      A("Actividad 3 · Tu traslado diario", `# Actividad 3 · Describe tu traslado diario (My Commute)
Teacher Diego las revisa.

> How do you usually commute to work or school?
> How long does your daily commute take?
> Is the traffic in your city heavy or light?`),
      E("Examen · Tema 8", `# Examen · Tema 8: Commute
? "Commute" significa… | cualquier viaje | *el trayecto diario casa–trabajo/escuela | vacaciones
? ¿Cuál es correcta? | I go by foot. | *I go on foot. | I go in foot.
? "Embotellamiento" se dice… | *traffic jam | crosswalk | highway
? "Banqueta" se dice… | crosswalk | *sidewalk | bus stop
? ___ a bike | drive | *ride | take
_ "Parada de autobús" es [bus stop].
_ I go to work [by] car.
_ "Aeropuerto" es [airport].`),
    ],
  },

  // 9 ─────────────────────────────────────────────
  {
    titulo: "Tema 9 · Places in Town",
    descripcion: "Lugares de la ciudad e indicaciones.",
    lecciones: [
      A("Actividad 1 · ¿A dónde vas?", `# Actividad 1 · ¿A qué lugar de la ciudad debes ir?

_ You want to buy fresh bread and cakes early in the morning: [bakery|a bakery|the bakery]
_ You need to borrow three books for free: [library|a library|the library]
_ Your car tank is empty and you need fuel: [gas station|a gas station|the gas station]
_ You want to watch a new action film with popcorn: [movie theater|a movie theater|the movie theater|cinema]
_ You have a headache and need to buy medicine: [pharmacy|drugstore|a pharmacy|a drugstore]`),
      A("Actividad 2 · Indicaciones", `# Actividad 2 · Completa las indicaciones en la calle

? ___ ahead for two blocks, then stop at the traffic light. | *Go straight | Turn left | Across from
? The coffee shop is ___ of Main Street and Oak Avenue. | across from | *on the corner | go straight
? The park is right ___ the museum, on the other side of the street. | *across from | on the corner | turn left
? ___ at the bank; don't turn right. | Go straight | *Turn left | Across from`),
      A("Actividad 3 · Tu vecindario", `# Actividad 3 · Tu vecindario (There is / There are)
Teacher Diego las revisa.

> Near my house, there is a…
> Across from my favorite store, there is a…
> On weekends, I like to go to the…`),
      E("Examen · Tema 9", `# Examen · Tema 9: Places in Town
? "Library" significa… | librería | *biblioteca | laboratorio
? "Librería" (donde compras libros) se dice… | library | *bookstore | bookshelf
? "Gira a la derecha" se dice… | turn left | go straight | *turn right
? "Enfrente de" se dice… | on the corner | *across from | next
? "Gasolinera" se dice… | gas store | *gas station | fuel shop
_ "Oficina de correos" es [post office].
_ "Supermercado" es [supermarket].
_ "Gimnasio" es [gym].`),
    ],
  },

  // 10 ─────────────────────────────────────────────
  {
    titulo: "Tema 10 · Clothes",
    descripcion: "Ropa, calzado, accesorios y WEAR / PUT ON / TAKE OFF.",
    lecciones: [
      A("Actividad 1 · Vístete según la ocasión", `# Actividad 1 · Vístete según el clima o la ocasión

? A very cold winter day | *coat, scarf, gloves | shorts, sandals | T-shirt, sunglasses
? A hot day at the beach | coat, boots | *T-shirt, shorts, sandals | suit, gloves
? A formal job interview | sneakers, shorts | *suit, shirt, shoes | hoodie, cap
? At the gym | suit, tie | *T-shirt, shorts, sneakers | coat, scarf`),
      A("Actividad 2 · WEAR, PUT ON o TAKE OFF", `# Actividad 2 · Elige el verbo correcto
**Wear** = traerlo puesto · **Put on** = ponérselo · **Take off** = quitárselo.

? It is hot inside the house; please ___ your heavy coat. | wear | put on | *take off
? Teacher Diego always ___ a blue or dark shirt in his videos. | *wears | puts on | takes off
? It's raining outside! ___ your waterproof jacket before leaving. | Wear | *Put on | Take off
? Do you ___ sunglasses when you drive? | *wear | use | take off`),
      A("Actividad 3 · Lo que traes hoy", `# Actividad 3 · Describe lo que llevas puesto hoy
Usa **I am wearing…** (recuerda: color + prenda). Teacher Diego las revisa.

> (Parte superior) I am wearing…
> (Parte inferior) I am wearing…
> (Calzado o accesorio) I am wearing…`),
      E("Examen · Tema 10", `# Examen · Tema 10: Clothes
? ¿Cuál es correcta? | I use glasses. | *I wear glasses. | I put glasses.
? "Clothes" es… | singular | *siempre plural | a veces singular
? "Sudadera con capucha" es… | sweater | *hoodie | jacket
? "Unos pantalones" se dice… | a pant | *a pair of pants | one pants
? "Tenis deportivos" se dice… | *sneakers | sandals | boots
_ "Bufanda" en inglés es [scarf].
_ "Cinturón" es [belt].
_ "Calcetines" es [socks].`),
    ],
  },

  // 11 ─────────────────────────────────────────────
  {
    titulo: "Tema 11 · House",
    descripcion: "Habitaciones, muebles y objetos de la casa.",
    lecciones: [
      A("Actividad 1 · ¿En qué cuarto va?", `# Actividad 1 · ¿En qué habitación va cada objeto?

? Refrigerator, stove and microwave | Living room | *Kitchen | Bedroom | Bathroom
? Pillow, blanket and nightstand | Living room | Kitchen | *Bedroom | Bathroom
? Sofa, rug and coffee table | *Living room | Kitchen | Bedroom | Bathroom
? Shower, towel and toothbrush | Living room | Kitchen | Bedroom | *Bathroom`),
      A("Actividad 2 · HOUSE, HOME, ROOF o CEILING", `# Actividad 2 · Completa con HOUSE, HOME, ROOF o CEILING

_ There is a bright white lamp hanging from the [ceiling].
_ Class is over! I am tired and I want to go [home] now.
_ Birds are sitting on top of the [roof] outside.
_ My uncle built a beautiful two-story [house] near the park.`),
      A("Actividad 3 · Tu casa ideal", `# Actividad 3 · Describe tu casa
Teacher Diego las revisa.

> How many bedrooms and bathrooms does your house have?
> What is your favorite room and why?
> What is in your bedroom?`),
      E("Examen · Tema 11", `# Examen · Tema 11: House
? "Techo interior" se dice… | roof | *ceiling | floor
? ¿Cuál es correcta? | I am going to home. | *I am going home. | I go at home.
? "Regadera" se dice… | bathtub | *shower | sink
? "Kitchen" significa… | pollo | *cocina | cuchillo
? "Buró" se dice… | closet | *nightstand | armchair
_ "Almohada" es [pillow].
_ "Escaleras" es [stairs].
_ "Espejo" es [mirror].`),
    ],
  },

  // 12 ─────────────────────────────────────────────
  {
    titulo: "Tema 12 · School / Office",
    descripcion: "Útiles, papelería, equipo de oficina y tecnología.",
    lecciones: [
      A("Actividad 1 · Nombra el objeto", `# Actividad 1 · Nombra el objeto de estudio u oficina

_ You use it to highlight important words in yellow or pink: [highlighter|a highlighter]
_ You plug it into the wall when your laptop battery is low: [charger|a charger]
_ You put them over your ears to listen to online classes quietly: [headphones]
_ The teacher writes on it with dry-erase markers: [whiteboard|a whiteboard|the whiteboard]
_ You use it to join sheets of paper together with metal staples: [stapler|a stapler]`),
      A("Actividad 2 · Papelería o tecnología", `# Actividad 2 · Clasifica: School Stationery vs. Office Tech

? Keyboard | School Stationery | *Office Tech
? Ruler | *School Stationery | Office Tech
? Printer | School Stationery | *Office Tech
? Eraser | *School Stationery | Office Tech
? Charger | School Stationery | *Office Tech
? Scissors | *School Stationery | Office Tech`),
      A("Actividad 3 · Tu escritorio", `# Actividad 3 · Tu escritorio hoy (What is on your desk?)
Teacher Diego las revisa.

> On my desk, I have…
> I always take notes in my… with a…
> I watch Teacher Diego's classes on my…`),
      E("Examen · Tema 12", `# Examen · Tema 12: School / Office
? "Notebook" significa… | computadora portátil | *cuaderno | libreta electrónica
? Una computadora portátil se dice… | notebook | *laptop | desktop
? ¿Cuál es correcta? | I have a lot of homeworks. | *I have a lot of homework. | I have many homework.
? "Tijeras" se dice… | scissor | *scissors | a scissor
? "Regla" se dice… | rule | *ruler | rular
_ "Mochila" es [backpack].
_ "Impresora" es [printer].
_ "Teclado" es [keyboard].`),
    ],
  },

  // 13 ─────────────────────────────────────────────
  {
    titulo: "Tema 13 · Chores",
    descripcion: "Quehaceres del hogar y DO vs. MAKE.",
    lecciones: [
      A("Actividad 1 · El verbo de limpieza", `# Actividad 1 · Completa con el verbo correcto
Banco: Sweep · Make · Water · Take out · Fold · Vacuum

_ Every morning before leaving my bedroom, I [make] the bed.
_ Please [take out] the trash; the bin in the kitchen is full.
_ After washing and drying the clothes, I [fold] them neatly.
_ Don't forget to [water] the plants in the garden twice a week.
_ Use the broom to [sweep] the floor, and then mop it.
_ We [vacuum] the living room rug every Saturday morning.`),
      A("Actividad 2 · DO vs. MAKE", `# Actividad 2 · DO vs. MAKE en el hogar

? ___ the laundry | *do | make
? ___ breakfast | do | *make
? ___ the dishes | *do | make
? ___ your bed | do | *make`),
      A("Actividad 3 · Tu rutina de limpieza", `# Actividad 3 · Tu rutina de limpieza (Saturdays at Home)
Teacher Diego las revisa.

> Every morning, I…
> On weekends, I usually…
> I don't like to…`),
      E("Examen · Tema 13", `# Examen · Tema 13: Chores
? "Tender la cama" se dice… | do the bed | *make the bed | fix the bed
? "Lavar la ropa" se dice… | make the laundry | *do the laundry | wash the laundries
? "Sacar la basura" se dice… | *take out the trash | put out the trash | throw the trash
? "Trapear el piso" se dice… | sweep the floor | *mop the floor | dust the floor
? "Regar las plantas" se dice… | wash the plants | *water the plants | drink the plants
_ "Planchar la ropa" es [iron] the clothes.
_ "Pasear al perro" es [walk] the dog.
_ "Poner la mesa" es [set] the table.`),
    ],
  },

  // 14 ─────────────────────────────────────────────
  {
    titulo: "Tema 14 · Time",
    descripcion: "La hora, días, meses, estaciones y calendario.",
    lecciones: [
      A("Actividad 1 · ¿Qué hora es?", `# Actividad 1 · ¿Qué hora es? (What time is it?)

? 8:00 | *It's eight o'clock. | It's eight hours. | It's eight half.
? 4:30 | It's a quarter past four. | *It's half past four. | It's four and half.
? 6:15 | *It's a quarter past six. | It's a quarter to six. | It's half past six.
? 9:45 | It's a quarter past nine. | *It's a quarter to ten. | It's half past nine.
? 12:00 PM (mediodía) | midnight | *noon | twelve night`),
      A("Actividad 2 · Días y meses", `# Actividad 2 · Secuencia de días y meses (con Mayúscula inicial)

_ Monday → [Tuesday] → Wednesday → [Thursday] → Friday
_ January → [February] → March → April → May → [June]
_ August → [September] → October → [November] → December`),
      A("Actividad 3 · Tu calendario", `# Actividad 3 · Tu calendario personal
Teacher Diego las revisa.

> What day is today?
> When is your birthday month?
> What is your favorite season of the year?`),
      E("Examen · Tema 14", `# Examen · Tema 14: Time
? "Jueves" se dice… | Tuesday | *Thursday | Tursday
? ¿Cómo se escriben los días y meses en inglés? | en minúscula | *con mayúscula inicial | todo en mayúsculas
? 3:45 se dice… | a quarter past three | *a quarter to four | half past three
? "Otoño" se dice… | spring | *fall | winter
? "Fin de semana" se dice… | weekday | *weekend | week off
_ "Medianoche" es [midnight].
_ "Miércoles" es [Wednesday].
_ "Primavera" es [spring].`),
    ],
  },

  // 15 ─────────────────────────────────────────────
  {
    titulo: "Tema 15 · Weather",
    descripcion: "El clima, la temperatura y la fórmula It is + adjetivo.",
    lecciones: [
      A("Actividad 1 · Sustantivo → adjetivo (+Y)", `# Actividad 1 · Convierte el sustantivo en adjetivo del clima (+Y)

_ Sun (Sol) → It is [sunny].
_ Rain (Lluvia) → It is [rainy].
_ Wind (Viento) → It is [windy].
_ Cloud (Nube) → It is [cloudy].
_ Snow (Nieve) → It is [snowy].
_ Fog (Niebla) → It is [foggy].`),
      A("Actividad 2 · De más caliente a más frío", `# Actividad 2 · Ordena la temperatura (1 = más calor, 5 = más frío)
Palabras: Cold · Warm · Freezing · Hot · Cool

_ 1 (más calor): [Hot]
_ 2: [Warm]
_ 3: [Cool]
_ 4: [Cold]
_ 5 (más frío): [Freezing]`),
      A("Actividad 3 · Pronóstico del tiempo", `# Actividad 3 · Pronóstico del tiempo (Weather Forecast)
Usa oraciones completas con **It is…**. Teacher Diego las revisa.

> What's the weather like in your city today?
> What is the weather like in December where you live?
> What kind of weather do you prefer?`),
      E("Examen · Tema 15", `# Examen · Tema 15: Weather
? "Hace calor" se dice… | It has hot. | *It is hot. | Is hot.
? "Relámpago" se dice… | thunder | *lightning | rainbow
? "Cool" en el clima significa… | *fresco agradable | congelado | caluroso
? 32°F equivale a… | 32°C | *0°C | 100°C
? "Granizo" se dice… | snow | *hail | ice
_ "Arcoíris" es [rainbow].
_ "Nublado" es [cloudy].
_ "Húmedo" es [humid].`),
    ],
  },

  // 16 ─────────────────────────────────────────────
  {
    titulo: "Tema 16 · Adjectives",
    descripcion: "Adjetivos por pares de opuestos.",
    lecciones: [
      A("Actividad 1 · El opuesto", `# Actividad 1 · Escribe el adjetivo opuesto

_ Expensive ↔ [cheap]
_ Fast ↔ [slow]
_ Easy ↔ [difficult|hard]
_ Clean ↔ [dirty]
_ Heavy ↔ [light]
_ Hardworking ↔ [lazy]`),
      A("Actividad 2 · Corrige el error", `# Actividad 2 · Corrige el orden y el plural del adjetivo
! El adjetivo va **antes** del sustantivo y **nunca** lleva plural.

? She bought two reds shoes. | She bought two shoes reds. | *She bought two red shoes. | She bought two red shoe.
? That is a house very big. | *That is a very big house. | That is a big very house. | That is a house big.
? They are students very intelligents. | They are intelligents students. | *They are very intelligent students. | They are students intelligent.`),
      A("Actividad 3 · Describe tu mundo", `# Actividad 3 · Describe personas y objetos en tu vida
Usa 2 adjetivos distintos. Teacher Diego las revisa.

> My best friend is…
> Learning English with Teacher Diego is…
> My city is…`),
      E("Examen · Tema 16", `# Examen · Tema 16: Adjectives
? "Fun" significa… | *divertido (la pasas bien) | gracioso (te hace reír) | aburrido
? "Funny" significa… | divertido | *gracioso | serio
? ¿Cuál es correcta? | a car expensive | *an expensive car | an expensives car
? El opuesto de "strong" es… | light | *weak | slow
? El opuesto de "friendly" es… | *rude | funny | lazy
_ El opuesto de "new" es [old].
_ El opuesto de "big" es [small|little].
_ El opuesto de "good" es [bad].`),
    ],
  },

  // 17 ─────────────────────────────────────────────
  {
    titulo: "Tema 17 · Emotions",
    descripcion: "Emociones, estados de ánimo y -ED vs. -ING.",
    lecciones: [
      A("Actividad 1 · ¿Cómo te sientes?", `# Actividad 1 · ¿Cómo te sientes en cada situación?
Banco: Proud · Nervous · Exhausted · Grateful · Scared · Thirsty

_ You just ran 10 km under the hot sun and need water: You feel [thirsty].
_ You worked 12 hours today without stopping: You feel [exhausted].
_ You passed your English final exam with 100%: You feel [proud].
_ You are about to speak in front of 200 people: You feel [nervous].
_ Your friend helped you with a big problem: You feel [grateful].
_ You hear a strange noise in a dark house at midnight: You feel [scared].`),
      A("Actividad 2 · -ED vs. -ING", `# Actividad 2 · Adjetivos con -ED vs. -ING
**-ED** = cómo te sientes · **-ING** = lo que provoca la emoción.

? This book is super ___; I can't stop reading it! | interested | *interesting
? We are very ___ about our vacation next week. | *excited | exciting
? He fell asleep in class because he was ___. | *bored | boring
? Working all weekend without rest is really ___. | tired | *tiring`),
      A("Actividad 3 · Check-in emocional", `# Actividad 3 · Check-in emocional (How are you feeling today?)
Teacher Diego las revisa.

> Today I feel… because…
> When I speak English correctly, I feel…
> When I don't sleep well, I feel…`),
      E("Examen · Tema 17", `# Examen · Tema 17: Emotions
? "Estoy aburrido" se dice… | I am boring. | *I am bored. | I am bore.
? "Excited" significa… | *emocionado / entusiasmado | excitado | enojado
? "Preocupado" se dice… | *worried | scared | tired
? "Decepcionado" se dice… | deceived | *disappointed | sad
? Muy hambriento (súper intenso) se dice… | hungry | *starving | thirsty
_ "Agradecido" es [grateful|thankful].
_ "Con sueño" es [sleepy].
_ "Confundido" es [confused].`),
    ],
  },

  // 18 ─────────────────────────────────────────────
  {
    titulo: "Tema 18 · Time Expressions & Frequency",
    descripcion: "Marcadores de tiempo y adverbios de frecuencia (0% a 100%).",
    lecciones: [
      A("Actividad 1 · El adverbio en su lugar", `# Actividad 1 · Coloca el adverbio de frecuencia
! Va **antes** del verbo principal, pero **después** de TO BE.

? (always) | I drink always coffee in the morning. | *I always drink coffee in the morning. | Always I drink coffee in the morning.
? (never) | She never is late for her English class. | *She is never late for her English class. | She is late never for her English class.
? (usually) | *We usually watch movies on Friday nights. | We watch usually movies on Friday nights. | We watch movies usually on Friday nights.
? (often) | They often are tired after working all day. | *They are often tired after working all day. | They are tired often after working all day.`),
      A("Actividad 2 · Pasado, presente o futuro", `# Actividad 2 · Clasifica: Past vs. Present vs. Future

? Three years ago | *Past | Present | Future
? Next Saturday | Past | Present | *Future
? Every morning | Past | *Present | Future
? Right now | Past | *Present | Future
? Last night | *Past | Present | Future
? The day after tomorrow | Past | Present | *Future`),
      A("Actividad 3 · Tus hábitos", `# Actividad 3 · Tus hábitos y frecuencia (0% a 100%)
Usa un adverbio de frecuencia verdadero para ti. Teacher Diego las revisa.

> How often do you practice your English pronunciation?
> How often do you eat fast food during the week?
> Do you wake up before 7:00 AM on Sundays? (always, sometimes, never…)`),
      E("Examen · Tema 18", `# Examen · Tema 18: Time Expressions & Frequency
? "Rara vez" se dice… | often | *rarely | usually
? ¿Cuál es correcta? | I study always English. | *I always study English. | Always I study English.
? "Hace dos días" se dice… | ago two days | *two days ago | before two days
? "Pasado mañana" se dice… | *the day after tomorrow | after tomorrow day | the next tomorrow
? 50% de frecuencia es… | often | *sometimes | hardly ever
_ "Nunca" (0%) es [never].
_ "Siempre" (100%) es [always].
_ "La próxima semana" es [next week].`),
    ],
  },
];

/** Toma preguntas de los exámenes de cada tema: `cuales(lineasOpcion, lineasCompletar)` regresa las que se usan. */
function armarExamen(titulo, intro, cuales) {
  const partes = [`# ${titulo}`, intro];
  for (const t of VOCABULARIO) {
    const ex = t.lecciones.find((l) => l.tipo === "examen");
    const lineas = ex.texto.split("\n");
    const opcion = lineas.filter((l) => l.startsWith("? "));
    const completar = lineas.filter((l) => l.startsWith("_ "));
    partes.push("", `## ${t.titulo}`, ...cuales(opcion, completar).filter(Boolean));
  }
  return partes.join("\n");
}

/** Diagnóstico al inicio (2 por tema = 36): primeras 2 de opción de cada examen. Lleva 10 min (dice "diagnóstico"). */
export const examenDiagnosticoVocabulario = () => armarExamen("Examen de diagnóstico · Vocabulario",
  "Descubre cuánto vocabulario ya sabes antes de empezar. Tienes 10 minutos; si algo no lo sabes, déjalo en blanco.",
  (op) => [op[0], op[1]]);

/** Examen final (2 por tema = 36): distintas a las del diagnóstico. */
export const examenFinalVocabulario = () => armarExamen("Examen final · Vocabulario",
  "Repasa los 18 temas. Contesta todo y califica; puedes repetirlo las veces que quieras.",
  (op, co) => [op[op.length - 1], co[co.length - 1]]);
