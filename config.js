/* ==========================================================================
   CONFIGURACIÓN DE LA GALA
   --------------------------------------------------------------------------
   Este es el ÚNICO archivo que hay que tocar para cambiar contenido.

   Reglas para editarlo sin romper nada (sobre todo desde el móvil):
   · Cambia solo el texto que va ENTRE comillas. No borres comillas ni comas.
   · Las comillas tienen que ser rectas ( ' ), no curvas ( ‘ ’ ). Si el
     teclado del iPhone te las cambia, desactiva "Puntuación inteligente" en
     Ajustes > General > Teclado.
   · Si un texto lleva una comilla simple dentro, ponle delante una barra: \'
   · Si algo se rompe, la web te lo dice en pantalla en vez de quedarse en
     blanco. Deshaz el último cambio y vuelve a probar.
   ========================================================================== */

var GALA_CONFIG = {

  /* ------------------------------------------------------------------------
     1. LO BÁSICO
     ------------------------------------------------------------------------ */

  nombreGala: 'Gala de Premios',
  edicion: '2026',

  // A quién le mandan el código por WhatsApp.
  organizador: 'Manu',

  // Texto informativo. No bloquea nada: la papeleta funciona cualquier día.
  textoVotacion: 'Votación abierta del 28 al 30 de diciembre de 2026',

  // VERSIÓN DE LA PAPELETA (número entero del 1 al 255).
  // Va dentro de cada código. Súbela en 1 cuando cierres las opciones
  // definitivas: todos los códigos de prueba generados antes dejan de valer
  // y los borradores a medias se reinician.
  // Súbela también si cambias personas, categorías o el orden de las opciones.
  versionPapeleta: 1,

  /* ------------------------------------------------------------------------
     2. PERSONAS (candidatos y votantes)
     ------------------------------------------------------------------------
     id        Nombre interno, en minúsculas y sin espacios. No lo cambies una
               vez empezada la votación.
     nombre    Como sale en pantalla.
     iniciales Dos letras para el medallón mientras no haya foto. Tienen que
               ser distintas entre sí.
     clave     Lo que va detrás del # en su enlace personal. Si la cambias,
               su enlace anterior deja de funcionar.
     foto      Ruta de su foto. Sube el archivo a la carpeta /fotos con ese
               nombre exacto (mayúsculas y minúsculas cuentan). Mientras no
               exista, se ve el medallón con las iniciales.
     ------------------------------------------------------------------------ */

  personas: [
    { id: 'manu',    nombre: 'Manu',    iniciales: 'MA', clave: 'manu-fxagk',    foto: 'fotos/manu.jpg' },
    { id: 'enok',    nombre: 'Enok',    iniciales: 'EN', clave: 'enok-8wuug',    foto: 'fotos/enok.jpg' },
    { id: 'carmelo', nombre: 'Carmelo', iniciales: 'CM', clave: 'carmelo-3g5e8', foto: 'fotos/carmelo.jpg' },
    { id: 'manolo',  nombre: 'Manolo',  iniciales: 'MO', clave: 'manolo-nzev5',  foto: 'fotos/manolo.jpg' },
    { id: 'juanlex', nombre: 'Juanlex', iniciales: 'JX', clave: 'juanlex-89j5s', foto: 'fotos/juanlex.jpg' },
    { id: 'marc',    nombre: 'Marc',    iniciales: 'MC', clave: 'marc-n6t53',    foto: 'fotos/marc.jpg' },
    { id: 'perik',   nombre: 'Perik',   iniciales: 'PE', clave: 'perik-npjh4',   foto: 'fotos/perik.jpg' },
    { id: 'yoyu',    nombre: 'Yoyu',    iniciales: 'YO', clave: 'yoyu-j49gz',    foto: 'fotos/yoyu.jpg' },
    { id: 'lucas',   nombre: 'Lucas',   iniciales: 'LU', clave: 'lucas-xhzw4',   foto: 'fotos/lucas.jpg' },
    { id: 'claudio', nombre: 'Claudio', iniciales: 'CL', clave: 'claudio-djrdw', foto: 'fotos/claudio.jpg' },
    { id: 'toro',    nombre: 'Toro',    iniciales: 'TO', clave: 'toro-jg5pt',    foto: 'fotos/toro.jpg' },
    { id: 'carlos',  nombre: 'Carlos',  iniciales: 'CA', clave: 'carlos-x729m',  foto: 'fotos/carlos.jpg' }
  ],

  /* ------------------------------------------------------------------------
     3. CATEGORÍAS
     ------------------------------------------------------------------------
     El orden de esta lista es el orden de la PAPELETA. El orden de la gala
     se decide más abajo, en "ordenGala".

     id        Nombre interno. No lo cambies una vez empezada la votación.
     tipo      'persona'  -> se vota entre las 12 personas.
               'opciones' -> se vota entre las opciones de la lista "opciones".
     titulo    Nombre del premio.
     subtitulo Línea pequeña debajo del título (papeleta y gala).
     frase     Frase de presentación que se lee en la gala antes del podio.
     opciones  Solo en tipo 'opciones'. Entre 2 y 5. Dos formas de escribirlas:
                 'Un texto'                                    -> opción de texto
                 { imagen: 'fotos/foto-1.jpg', texto: 'Pie' }  -> opción con imagen
               El texto se muestra tal cual: si quieres comillas en la frase
               del año, escríbelas tú, por ejemplo '«Esto es así»'.
     final     true solo en el último premio de la gala (el Balón de Playa).
     ------------------------------------------------------------------------ */

  categorias: [

    // ---- De persona ------------------------------------------------------

    {
      id: 'apuntado',
      tipo: 'persona',
      titulo: 'El que siempre se apunta a todo',
      subtitulo: 'No pregunta ni adónde vamos',
      frase: 'Le dices «¿vienes?» y ya está en el portal. No sabe adónde, ni con quién, ni cuánto cuesta. Le da exactamente igual.'
    },
    {
      id: 'evolucion',
      tipo: 'persona',
      titulo: 'Mayor evolución del año',
      subtitulo: 'Quién te ha visto y quién te ve',
      frase: 'En enero nadie daba un duro. Ahora tampoco es que nos fiemos del todo, pero hay que reconocerlo: algo ha cambiado.'
    },
    {
      id: 'vestido',
      tipo: 'persona',
      titulo: 'Mejor vestido',
      subtitulo: 'Se mira al espejo antes de salir',
      frase: 'El listón no estaba alto, para qué nos vamos a engañar. Pero alguien lo ha saltado con estilo y con la camisa planchada.'
    },
    {
      id: 'alma',
      tipo: 'persona',
      titulo: 'Alma de la fiesta',
      subtitulo: 'Donde está, hay jaleo',
      frase: 'Si no viene, el plan parece una reunión de la comunidad de vecinos. Si viene, al día siguiente no hay quien se levante.'
    },
    {
      // No sé qué significa "Momo" en vuestro grupo, así que el subtítulo y la
      // frase son neutros a propósito. Cámbialos por los vuestros.
      id: 'momo',
      tipo: 'persona',
      titulo: 'Premio Momo',
      subtitulo: 'Quien lo sabe, lo sabe',
      frase: 'Este premio no se explica: se entrega. Y quien se lo lleva sabe perfectamente por qué.'
    },
    {
      id: 'desaparecido',
      tipo: 'persona',
      titulo: 'Desaparecido del año',
      subtitulo: 'Visto por última vez: ni se sabe',
      frase: 'Doble check azul. «En línea». Y ni una triste respuesta. A día de hoy seguimos sin saber si está vivo o si tiene pareja.'
    },
    {
      id: 'borrachera',
      tipo: 'persona',
      titulo: 'Peor borrachera',
      subtitulo: 'Una noche para olvidar, si pudiera acordarse',
      frase: 'Todos hemos tenido una noche mala. Pero solo una ha pasado a la historia: con testigos, con secuelas y, probablemente, con vídeo.'
    },
    {
      id: 'rata',
      tipo: 'persona',
      titulo: 'El más rata',
      subtitulo: 'El puño más cerrado del grupo',
      frase: 'Divide la cuenta con decimales y te reclama un Bizum de 1,50 €. Un aplauso para su cartera, que sigue con el precinto puesto.'
    },
    {
      id: 'conductor',
      tipo: 'persona',
      titulo: 'Peor conductor',
      subtitulo: 'Mejor que conduzca otro',
      frase: 'El intermitente le parece decorativo y las rotondas, un deporte de riesgo. Quien se ha subido a su coche ha vuelto creyente.'
    },
    {
      id: 'experto',
      tipo: 'persona',
      titulo: 'Premio Experto',
      subtitulo: 'Opina de todo sin tener ni idea',
      frase: 'Geopolítica, nutrición, criptomonedas, fichajes. No ha leído nada de nada, pero tiene una opinión. Y te la va a dar.'
    },
    {
      id: 'detenido',
      tipo: 'persona',
      titulo: 'El que antes acabaría detenido',
      subtitulo: 'Antecedentes, de momento, en potencia',
      frase: 'No decimos que haya hecho nada. Decimos que, si una noche llaman desde comisaría, ninguno va a preguntar «¿quién?».'
    },
    {
      id: 'porculo',
      tipo: 'persona',
      titulo: 'Premio Porculo',
      subtitulo: 'El más pesado con su tema',
      frase: 'Tiene un tema. Uno solo. Lo has oído cuarenta veces y, tranquilo, que esta noche vas a oírlo cuarenta y una.'
    },

    // ---- De opciones fijas (PENDIENTE: pon aquí las opciones reales) ------

    {
      id: 'frase',
      tipo: 'opciones',
      titulo: 'Frase del año',
      subtitulo: 'Dicho queda',
      frase: 'Se dijo sin pensar, que es como mejor salen. Desde entonces no hemos parado de repetirla, venga o no venga a cuento.',
      opciones: ['Pendiente 1', 'Pendiente 2', 'Pendiente 3']
    },
    {
      id: 'mejorplan',
      tipo: 'opciones',
      titulo: 'Mejor plan del año',
      subtitulo: 'El que repetiríamos mañana',
      frase: 'Contra todo pronóstico, alguien propuso algo, se hizo de verdad y encima salió bien. No volverá a pasar.',
      opciones: ['Pendiente 1', 'Pendiente 2', 'Pendiente 3']
    },
    {
      id: 'peorplan',
      tipo: 'opciones',
      titulo: 'Peor plan del año',
      subtitulo: 'El que no repetiríamos ni cobrando',
      frase: 'Sobre el papel ya pintaba regular. En la práctica fue bastante peor. Y aun así, allí que fuimos todos.',
      opciones: ['Pendiente 1', 'Pendiente 2', 'Pendiente 3']
    },
    {
      id: 'momento',
      tipo: 'opciones',
      titulo: 'Momento del año',
      subtitulo: 'Había que estar allí',
      frase: 'Ese instante que hemos contado tantas veces que ya nadie recuerda qué parte es verdad y cuál nos la hemos inventado.',
      opciones: ['Pendiente 1', 'Pendiente 2', 'Pendiente 3']
    },
    {
      // Las opciones de esta categoría son imágenes: sube cada archivo a
      // /fotos con el nombre que pongas aquí. "texto" es el pie de foto
      // (déjalo en '' si no quieres pie). Hasta que subas la imagen se ve
      // un recuadro de "Foto pendiente".
      id: 'foto',
      tipo: 'opciones',
      titulo: 'Foto del año',
      subtitulo: 'La imagen que resume el año',
      frase: 'Una imagen vale más que mil palabras. Esta, además, vale para un chantaje.',
      opciones: [
        { imagen: 'fotos/foto-1.jpg', texto: 'Pendiente 1' },
        { imagen: 'fotos/foto-2.jpg', texto: 'Pendiente 2' },
        { imagen: 'fotos/foto-3.jpg', texto: 'Pendiente 3' }
      ]
    },
    {
      id: 'mote',
      tipo: 'opciones',
      titulo: 'Mejor mote',
      subtitulo: 'El nombre de verdad ya no cuenta',
      frase: 'Sus padres le pusieron un nombre con todo el cariño del mundo. Nosotros se lo hemos mejorado.',
      opciones: ['Pendiente 1', 'Pendiente 2', 'Pendiente 3']
    },

    // ---- Premio final ----------------------------------------------------

    {
      id: 'balon',
      tipo: 'persona',
      final: true,
      titulo: 'Balón de Playa',
      subtitulo: 'Amigo del año',
      frase: 'No se compra, no se hereda y no se pide. Se gana aguantándonos a todos durante un año entero. El premio gordo de la noche.'
    }
  ],

  /* ------------------------------------------------------------------------
     4. ORDEN DE LOS PREMIOS EN LA GALA
     ------------------------------------------------------------------------
     Lista de "id" de categorías, en el orden en que se entregan. Está
     mezclado para dar ritmo: uno bueno, uno de coña, uno de opciones...
     El premio marcado con "final: true" va siempre el último, lo pongas
     donde lo pongas. Si te dejas alguno fuera, se añade antes del final.
     ------------------------------------------------------------------------ */

  ordenGala: [
    'apuntado',      // bueno
    'conductor',     // de coña
    'mote',          // opciones
    'experto',       // de coña
    'vestido',       // bueno
    'rata',          // de coña
    'mejorplan',     // opciones
    'desaparecido',  // de coña
    'frase',         // opciones
    'porculo',       // de coña
    'evolucion',     // bueno
    'peorplan',      // opciones
    'borrachera',    // de coña
    'foto',          // opciones
    'detenido',      // de coña
    'momento',       // opciones
    'momo',          // de coña
    'alma',          // bueno
    'balon'          // final
  ],

  /* ------------------------------------------------------------------------
     5. TEXTOS DE LA GALA
     ------------------------------------------------------------------------ */

  gala: {
    // Apertura: lema bajo el título y líneas de la segunda pantalla.
    lema: 'Doce amigos. Diecinueve premios. Cero vergüenza.',
    apertura: [
      'Los votos han sido secretos.',
      'Los resultados no lo van a ser.',
      'Que nadie se enfade… todavía.'
    ],

    // Lo que se lee en el sobre justo antes de abrirlo.
    textoSobre: 'Y el premio es para…',

    // Cierre.
    cierreTitulo: 'Fin de la gala',
    cierreLineas: [
      'Gracias por otro año aguantándonos.',
      'Nos vemos en la edición de 2027.'
    ]
  }
};

/* No tocar: permite que el script de verificación (Node) lea este archivo. */
if (typeof module !== 'undefined' && module.exports) { module.exports = GALA_CONFIG; }
