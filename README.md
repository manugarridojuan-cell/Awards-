# Gala de Premios 2026

Web estática para la gala de fin de año: cada uno vota desde su móvil con un
enlace personal, el organizador reúne los votos en una sala de control y la
gala se proyecta en la tele con sobres, redobles y confeti.

No hay servidor, ni cuentas, ni nada que instalar. Todo es HTML, CSS y
JavaScript servido por GitHub Pages.

| Vista           | Dirección                    | Para quién                    |
| --------------- | ---------------------------- | ----------------------------- |
| Papeleta        | `…/#clave-personal`          | Cada votante, en su móvil     |
| Sala de control | `…/#control`                 | El organizador, en su móvil   |
| Gala            | Se abre desde la sala de control | La tele (16:9)            |

---

## 1. Activar GitHub Pages (una sola vez)

Se hace desde Safari, con la sesión de GitHub iniciada (la app de GitHub no
tiene este ajuste):

1. Abre <https://github.com/manugarridojuan-cell/Awards-/settings/pages>.
   (O, a mano: el repositorio → **Settings** → **Pages**.)
2. En **Build and deployment → Source** elige **Deploy from a branch**.
3. En **Branch** elige **main** y la carpeta **/ (root)**. Pulsa **Save**.
4. Espera uno o dos minutos y recarga. Arriba aparecerá la dirección de la web:

   **<https://manugarridojuan-cell.github.io/Awards-/>**

A partir de ahí, cada cambio que se guarde en la rama `main` se publica solo en
un par de minutos. Si no ves un cambio, recarga la página: el navegador puede
guardar la versión anterior hasta unos diez minutos.

> El repositorio es público (GitHub Pages gratis lo exige), así que las fotos
> que subas y las claves de los enlaces están a la vista de quien encuentre el
> repositorio. Para una gala entre amigos no importa, pero conviene saberlo.

---

## 2. Cambiar fotos y opciones

Todo el contenido está en **`config.js`**, que va comentado paso a paso. Para
editarlo desde el móvil: ábrelo en GitHub, pulsa el lápiz, cambia el texto y
pulsa **Commit changes**.

Tres reglas para no romperlo:

- Cambia solo lo que va **entre comillas**. No borres comillas ni comas.
- Las comillas tienen que ser rectas (`'`), no curvas (`’`). En el iPhone,
  desactiva antes **Ajustes → General → Teclado → Puntuación inteligente**.
- Si algo queda mal, la web lo avisa en pantalla diciendo qué falla. Deshaz el
  último cambio y listo.

### Fotos de las personas

1. En GitHub, entra en la carpeta **`fotos`** → **Add file → Upload files**.
2. Sube una foto por persona con el nombre exacto que le toca, en minúsculas:
   `manu.jpg`, `enok.jpg`, `carmelo.jpg`, `manolo.jpg`, `juanlex.jpg`,
   `marc.jpg`, `perik.jpg`, `yoyu.jpg`, `lucas.jpg`, `claudio.jpg`, `toro.jpg`,
   `carlos.jpg`.
3. Pulsa **Commit changes**.

- Mejor cuadradas y con la cara centrada (se recortan en círculo). Con
  600 × 600 píxeles sobra.
- Si el archivo se sube con otro nombre (el iPhone suele poner
  `IMG_1234.jpeg`), no hace falta renombrarlo: escribe ese nombre en
  `config.js`, en el campo `foto` de esa persona
  (`foto: 'fotos/IMG_1234.jpeg'`). Mayúsculas y minúsculas cuentan.
- Mientras una foto no exista se ve un medallón con las iniciales, así que la
  web funciona igual con todas, con algunas o con ninguna.

### Opciones de las categorías «pendientes»

Las categorías 13 a 18 (Frase del año, Mejor plan, Peor plan, Momento del año,
Foto del año y Mejor mote) llevan opciones de relleno. En `config.js`, busca la
categoría y sustituye la lista:

```js
opciones: ['Pendiente 1', 'Pendiente 2', 'Pendiente 3']
```

por las de verdad, separadas por comas (mínimo dos, las que quieras):

```js
opciones: ['La primera frase', 'La segunda', 'La tercera', 'La cuarta']
```

En **Foto del año** cada opción es una imagen con su título. Sube las imágenes
a `fotos` (`foto-1.jpg`, `foto-2.jpg`…) y edita la lista:

```js
opciones: [
  { imagen: 'fotos/foto-1.jpg', texto: 'Título de la primera' },
  { imagen: 'fotos/foto-2.jpg', texto: 'Título de la segunda' }
]
```

### Importante: sube la versión antes de mandar los enlaces

Cuando las opciones sean las definitivas, sube en uno el número de
`versionPapeleta` en `config.js` (de `1` a `2`). Ese número viaja dentro de cada
código de voto: así, cualquier código generado antes con las opciones de prueba
se rechaza y no se mezcla con los buenos. Hazlo **antes** de enviar los enlaces
y no vuelvas a tocar personas, categorías ni opciones una vez abierta la
votación.

### Otros textos

En el mismo archivo se cambian el título y la frase con guasa de cada premio,
el orden en que salen en la gala (`ordenGala`) y los textos de apertura y
cierre (`gala`). El subtítulo y la frase del **Premio Momo** son neutros a
propósito: cámbialos por los que tocan.

---

## 3. Los 12 enlaces personales

Cada persona vota con el suyo. La clave que va detrás del `#` es lo que la
identifica, así que cada enlace se manda solo a su dueño.

| Persona | Enlace |
| ------- | ------ |
| Manu    | <https://manugarridojuan-cell.github.io/Awards-/#manu-fxagk> |
| Enok    | <https://manugarridojuan-cell.github.io/Awards-/#enok-8wuug> |
| Carmelo | <https://manugarridojuan-cell.github.io/Awards-/#carmelo-3g5e8> |
| Manolo  | <https://manugarridojuan-cell.github.io/Awards-/#manolo-nzev5> |
| Juanlex | <https://manugarridojuan-cell.github.io/Awards-/#juanlex-89j5s> |
| Marc    | <https://manugarridojuan-cell.github.io/Awards-/#marc-n6t53> |
| Perik   | <https://manugarridojuan-cell.github.io/Awards-/#perik-npjh4> |
| Yoyu    | <https://manugarridojuan-cell.github.io/Awards-/#yoyu-j49gz> |
| Lucas   | <https://manugarridojuan-cell.github.io/Awards-/#lucas-xhzw4> |
| Claudio | <https://manugarridojuan-cell.github.io/Awards-/#claudio-djrdw> |
| Toro    | <https://manugarridojuan-cell.github.io/Awards-/#toro-jg5pt> |
| Carlos  | <https://manugarridojuan-cell.github.io/Awards-/#carlos-x729m> |

Sala de control: <https://manugarridojuan-cell.github.io/Awards-/#control>

La sala de control tiene esta misma lista con un botón de **Copiar** por
persona, que es lo más cómodo para ir pegándolos en WhatsApp.

---

## 4. Cómo funciona, de principio a fin

### Votar (28 al 30 de diciembre)

1. Cada uno abre su enlace, vota una categoría por pantalla y repasa al final.
2. La papeleta le da un código que empieza por `GALA-`. Lo copia y se lo manda
   al organizador por WhatsApp.
3. Si cierra la página a medias no pierde nada: el borrador se queda guardado
   en su móvil. Si cambia de opinión, vuelve a entrar, cambia y manda el código
   nuevo.

Las fechas son solo informativas: la papeleta funciona cualquier día.

### Reunir los votos (sala de control)

1. Abre la sala de control y pega los códigos. Se pueden pegar de uno en uno o
   varios mensajes de golpe: la web encuentra los códigos entre el texto.
2. Verás quién ha votado y el contador (X de 12). **Nunca los resultados.**
3. Si alguien manda un código nuevo, pégalo: sustituye al anterior.
4. Un código mal copiado o alterado se rechaza con un aviso.

Los votos se guardan **solo en ese dispositivo y ese navegador**. Usa siempre
el mismo (y no la navegación privada). No borres los mensajes de WhatsApp: si
pasara algo, se vuelven a pegar los 12 códigos en un minuto, también en otro
dispositivo.

### La gala

- **Ensayo**: lanza la gala con votos inventados y un rótulo rojo de ENSAYO.
  Sirve para probar la tele y el sonido sin destripar nada.
- **Empezar la gala**: la de verdad, con los votos guardados.

La gala tiene que abrirse en el dispositivo que tiene los votos. Dos formas de
llevarla a la tele:

- Desde el iPhone en horizontal, con **Duplicar pantalla** (AirPlay) o un
  adaptador HDMI.
- Desde un portátil conectado a la tele: abre allí la sala de control, pega
  los 12 códigos y pulsa **Empezar la gala**.

Mandos:

| Acción             | Cómo                                              |
| ------------------ | ------------------------------------------------- |
| Avanzar            | Tocar la pantalla, flecha derecha o barra espaciadora |
| Retroceder         | Flecha izquierda o el botón `‹` de arriba a la derecha |
| Silenciar          | Botón del altavoz o tecla `M`                     |
| Pantalla completa  | Botón de las esquinas o tecla `F` (en el iPhone no existe: gira el móvil) |
| Salir              | Botón `×` (pide confirmación)                     |

- El sonido arranca con el primer toque (los navegadores no dejan antes). Sube
  el volumen y, por si acaso, quita el modo silencio del iPhone.
- Durante el redoble no se puede saltar al ganador: hay que esperar al sobre.
- Si se recarga la página por accidente, la gala sigue donde estaba.

### Reglas del recuento

- **Podio**: el oro es para quien tiene más votos, la plata para el siguiente
  número de votos y el bronce para el siguiente. En cada puesto se muestran
  los votos.
- **Empates**: premio compartido. Si dos empatan arriba, los dos se llevan el
  oro, y la plata es para quien venga detrás.
- Si no hay votos suficientes para tres puestos, el podio sale con dos o con
  uno.
- **Medallero**: suma oros, platas y bronces de los premios de persona
  (incluido el Balón de Playa). Las categorías de opciones no cuentan.

---

## 5. Archivos

```
index.html        La página (única) que carga todo
config.js         TODO el contenido editable: personas, claves, premios, textos
fotos/            Fotos de las personas y de «Foto del año»
fuentes/          Tipografías Bodoni Moda y Jost (licencia OFL)
medios/           Escenografía de la gala: escenario, telón, trofeo, vídeos…
css/base.css      Colores, tipografías, medallones y botones
css/movil.css     Papeleta y sala de control
css/gala.css      La gala
js/nucleo.js      Códigos de voto, recuento, podios y medallero (sin pantalla)
js/comun.js       Utilidades comunes: fotos, almacenamiento, portapapeles
js/papeleta.js    Vista de la papeleta
js/control.js     Vista de la sala de control
js/anim.js        Animación: GSAP si carga y, si no, la nativa del navegador
js/sonido.js      Fanfarrias, redobles y aplausos sintetizados (Web Audio)
js/confeti.js     Confeti
js/escenografia.js  Escenario, telón y vídeos de fondo de la gala
js/gala.js        Guion y reproductor de la gala
js/app.js         Arranque: decide la vista según lo que va detrás del #
tests/verificar.js  Comprobación automática del núcleo
.nojekyll         Le dice a GitHub Pages que publique los archivos tal cual
```

La única pieza externa es GSAP, que se carga desde un CDN solo en la gala. Si
no llega (sin conexión, por ejemplo), la gala funciona igual con las
animaciones del propio navegador.

## 6. Escenografía y créditos

La gala se monta sobre un escenario de verdad, de líneas rectas y limpias: un
proscenio negro con un filete de oro champán y columnas de luz, con un telón de
terciopelo que se abre al empezar y se cierra al final, humo y polvo de oro en
movimiento, trofeo, sobres con sello de lacre y medallas lisas. Los adornos de
la pantalla son filetes rectos. La papeleta y la sala de control llevan un
fondo de terciopelo con focos.

Cada parte de la gala entra con su propia transición, hecha de paneles negros
de corte recto y filetes de oro: los títulos centrados se abren como una
rendija, los alineados a un lado entran con un barrido en ese sentido, el
premio final se abre despacio en dos hojas, el podio se abre desde un marco en
el centro, los candidatos caen en listones, el medallero pasa por filas y el
cierre funde a negro antes de bajar el telón. Si tocas a media transición, se
termina al instante.

- La papeleta y la sala de control **no descargan** los vídeos ni las imágenes
  de la gala: solo su fondo (unos 250 KB).
- La gala descarga entre 20 y 30 MB la primera vez (los vídeos). Ábrela un rato
  antes con la misma conexión y quedará lista.
- En pantallas de alta resolución (una tele 4K o un portátil con pantalla
  retina) los vídeos de ambiente y de polvo de oro van en 4K; en el iPhone, en
  1080p.
- Si el iPhone tiene activado **Ajustes → Accesibilidad → Movimiento → Reducir
  movimiento**, la gala va sin vídeos, con el escenario quieto. Funciona igual.
- Si un vídeo no carga, el telón se abre y se cierra con un fundido.

Origen de cada recurso, con su resolución real (no hay nada reescalado):

| Archivos de `medios/` | Origen | Resolución |
| --- | --- | --- |
| `escenario.jpg`, `telon.jpg`, `escenario-suave.jpg` | Generados con IA en Runway | 2720 × 1530 |
| `medalla-oro.webp`, `medalla-plata.webp`, `medalla-bronce.webp` | Una medalla lisa generada con IA en Runway, recortada y teñida en plata y bronce | 256 × 256 |
| `trofeo.webp`, `sello.webp`, `oro-cepillado.jpg`, `destello.jpg` | Generados con IA en Runway, recortados y reducidos a su tamaño de uso | Hasta 2400 px |
| `telon-apertura-1080.mp4`, `telon-cierre-1080.mp4` | Vídeo generado con IA en Runway | 1920 × 1080 |
| `ambiente-2160.mp4`, `ambiente-1080.mp4` | Pexels, vídeos 2297636 (humo) y 11945977 (polvo de oro), licencia Pexels | 3840 × 2160 y 1080p |
| `oro-2160.mp4`, `oro-1080.mp4` | Pexels, vídeo 5561389 (polvo de oro), licencia Pexels | 3840 × 2160 y 1080p |
| `terciopelo.jpg`, `focos.jpg` | Generados con IA en Canva | 1672 × 941 y 1920 × 1080 |

La licencia de Pexels permite usar los vídeos gratis, también modificados, sin
atribución obligatoria. Las tipografías Bodoni Moda y Jost son de Google Fonts
con licencia SIL Open Font License (OFL), alojadas en `fuentes/`.

## 7. Verificación

`tests/verificar.js` comprueba la lógica sin navegador. No hace falta para usar
la web; es para quien tenga un ordenador con Node:

```
node tests/verificar.js
```

Comprueba, entre otras cosas, que un código generado se decodifica al mismo
voto, que cualquier código alterado se rechaza, que el recuento resuelve un
empate en el primer puesto y que una categoría con menos de tres puestos sale
bien.
