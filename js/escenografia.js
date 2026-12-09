/* ==========================================================================
   ESCENOGRAFÍA DE LA GALA (solo imagen: no cambia el guion ni los pasos)

   Capas de fondo con material real:
   · El escenario y el telón cerrado (fotos fijas en medios/).
   · El vídeo del telón que se abre al empezar y se cierra al final.
   · Un ambiente continuo de humo y polvo dorado, mezclado "en pantalla".
   · Una nube de polvo de oro que cae sobre cada ganador.

   Los vídeos se eligen según la pantalla: 4K (HEVC) si es grande y el
   navegador lo admite; si no, 1080p (H.264). Cada capa aparece solo cuando
   su vídeo ya se está reproduciendo, así que si un vídeo no llega la gala
   sigue igual, con las fotos fijas. Con "reducir movimiento" no hay vídeos.
   ========================================================================== */
(function () {
  'use strict';

  var G = window.Gala, Anim = G.Anim;
  var RUTA = 'medios/';
  var APERTURA = 'telon-apertura-1080.mp4', CIERRE = 'telon-cierre-1080.mp4';
  var ESPERA_VIDEO = 1800;   // ms: si el telón no arranca en este tiempo, se funde sin vídeo
  // Fotos y piezas que usa el CSS de la gala: se piden ya para que estén al llegar su escena.
  var IMAGENES = ['escenario.jpg', 'escenario-suave.jpg', 'telon.jpg', 'oro-cepillado.jpg', 'esquina.webp', 'divisor.webp',
    'destello.jpg', 'trofeo.webp', 'sello.webp', 'medalla-oro.webp', 'medalla-plata.webp', 'medalla-bronce.webp'];

  function admiteHevc() {
    try {
      var v = document.createElement('video');
      return !!(v.canPlayType && v.canPlayType('video/mp4; codecs="hvc1"'));
    } catch (e) { return false; }
  }
  // Pantalla grande de 2400 píxeles reales o más (tele 4K o portátil con
  // pantalla de alta densidad). Un móvil (lado corto < 600) va en 1080p.
  function pantallaGrande() {
    var d = window.devicePixelRatio || 1, s = window.screen || {};
    var ancho = s.width || 0, alto = s.height || 0;
    return Math.max(ancho, alto) * d >= 2400 && Math.min(ancho, alto) >= 600;
  }

  function video(clase, bucle) {
    var v = document.createElement('video');
    v.className = 'fx-video ' + clase;
    v.muted = true;
    v.defaultMuted = true;
    v.loop = !!bucle;
    v.playsInline = true;
    v.preload = 'auto';
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', '');
    v.setAttribute('disablepictureinpicture', '');
    v.setAttribute('disableremoteplayback', '');
    v.setAttribute('aria-hidden', 'true');
    v.setAttribute('tabindex', '-1');
    return v;
  }

  function nada() { /* sin efecto */ }

  // Si la descarga de un vídeo se atasca más de un segundo, deja de verse
  // (se funde) en vez de quedarse congelado encima del escenario. Al seguir,
  // su aviso de 'playing' lo vuelve a mostrar.
  function vigilar(v) {
    var reloj = 0;
    v.addEventListener('waiting', function () {
      window.clearTimeout(reloj);
      reloj = window.setTimeout(function () { v.classList.remove('ver'); }, 1200);
    });
    v.addEventListener('playing', function () { window.clearTimeout(reloj); });
  }

  function jugar(v) {
    var p;
    try { p = v.play(); } catch (e) { return { then: function (a, b) { if (b) { b(e); } } }; }
    return p && p.then ? p : { then: function (a) { if (a) { a(); } } };
  }

  function montar(gala) {
    var conVideo = !Anim.reducido() && !!document.createElement('video').canPlayType;
    var sufijo = (pantallaGrande() && admiteHevc()) ? '-2160.mp4' : '-1080.mp4';
    var capa = document.createElement('div');
    var sombra = document.createElement('div');
    var cortina = null, ambiente = null, oro = null;
    var turno = 0, enUso = false, oroPedido = false, desbloqueado = false, vivo = true;

    G.util.precargar(IMAGENES.map(function (n) { return RUTA + n; }));
    capa.className = 'fx-fondo';
    capa.setAttribute('aria-hidden', 'true');
    capa.innerHTML = '<div class="fx-plano fx-escenario"></div><div class="fx-plano fx-suave"></div><div class="fx-plano fx-telon"></div>';
    sombra.className = 'fx-sombra';

    if (conVideo) {
      cortina = video('fx-cortina', false);
      ambiente = video('fx-ambiente', true);
      oro = video('fx-oro', false);
      capa.appendChild(cortina);
      capa.appendChild(sombra);
      capa.appendChild(ambiente);
      ambiente.addEventListener('playing', function () { ambiente.classList.add('ver'); gala.classList.add('fx-con-ambiente'); });
      ambiente.src = RUTA + 'ambiente' + sufijo;
      oro.addEventListener('playing', function () { if (oroPedido) { oro.classList.add('ver'); } });
      oro.addEventListener('ended', function () { oroPedido = false; oro.classList.remove('ver'); });
      vigilar(ambiente);
      vigilar(oro);
      oro.src = RUTA + 'oro' + sufijo;
      // El polvo de oro va por encima del escenario y por debajo del destello y el confeti.
      gala.insertBefore(oro, gala.querySelector('.gala-barrido'));
      jugar(ambiente).then(nada, nada);
    } else {
      capa.appendChild(sombra);
    }
    gala.insertBefore(capa, gala.firstChild);
    gala.classList.add('fx-activa');
    gala.setAttribute('data-telon', 'cerrado');

    // Cambia el telón fijo sin transición (cuando el vídeo lo tapa o no se anima).
    function alInstante(estado) {
      capa.classList.add('al-instante');
      gala.setAttribute('data-telon', estado);
      void capa.offsetWidth;          // aplica el cambio antes de devolver las transiciones
      capa.classList.remove('al-instante');
    }

    function prepararCortina(nombre) {
      if (!cortina || enUso || cortina.getAttribute('data-fuente') === nombre) { return; }
      cortina.setAttribute('data-fuente', nombre);
      cortina.src = RUTA + nombre;
    }

    function pararCortina() {
      turno++;
      enUso = false;
      if (!cortina) { return; }
      cortina.classList.remove('ver', 'fundir');
      try { cortina.pause(); } catch (e) { /* ya parado */ }
    }

    // Reproduce el vídeo del telón y deja el telón fijo en "destino" bajo él.
    function moverTelon(nombre, destino) {
      var t = ++turno, empezado = false, reloj;
      function fallo() {
        if (t !== turno || empezado) { return; }
        pararCortina();
        gala.setAttribute('data-telon', destino);   // fundido suave entre las dos fotos
      }
      // Si el vídeo se atasca o se corta a medias, se retira fundiéndose con la foto fija.
      function acabar() {
        if (t !== turno || !enUso) { return; }
        pararCortina();
        gala.setAttribute('data-telon', destino);
      }
      enUso = true;
      cortina.classList.remove('ver', 'fundir');
      if (cortina.getAttribute('data-fuente') !== nombre) {
        cortina.setAttribute('data-fuente', nombre);
        cortina.src = RUTA + nombre;
      }
      try { cortina.currentTime = 0; } catch (e) { /* aún sin datos */ }
      // El primer fotograma del vídeo es la foto que ya se ve: el corte no se nota.
      // Desde ese momento la foto fija cambia por debajo, tapada por el vídeo.
      cortina.onplaying = function () {
        if (t !== turno) { return; }
        // Vigilante: lo que le queda al vídeo y dos segundos de margen.
        window.clearTimeout(reloj);
        reloj = window.setTimeout(acabar, ((cortina.duration || 6) - (cortina.currentTime || 0) + 2) * 1000);
        if (empezado) { return; }
        empezado = true;
        function mostrar() {
          if (t !== turno || !enUso) { return; }
          if (destino === 'cerrado') {
            // En el cierre la cámara aún vuelve del medallero (ampliada y
            // desenfocada): el vídeo entra fundiéndose y la foto cambia después.
            cortina.classList.add('fundir', 'ver');
            window.setTimeout(function () {
              if (t !== turno || !enUso) { return; }
              cortina.classList.remove('fundir');
              alInstante(destino);
            }, 600);
            return;
          }
          cortina.classList.add('ver');
          alInstante(destino);
        }
        if (cortina.requestVideoFrameCallback) { cortina.requestVideoFrameCallback(mostrar); } else { mostrar(); }
      };
      cortina.onended = function () {
        if (t !== turno) { return; }
        window.clearTimeout(reloj);
        enUso = false;
        if (!cortina.classList.contains('ver')) { gala.setAttribute('data-telon', destino); }
        cortina.classList.remove('ver');            // se funde con la foto fija, que es su último fotograma
      };
      cortina.onerror = function () { if (empezado) { acabar(); } else { fallo(); } };
      // Atascado a medias: si en segundo y medio no sigue, se retira.
      cortina.onwaiting = function () {
        if (t !== turno || !empezado) { return; }
        window.clearTimeout(reloj);
        reloj = window.setTimeout(acabar, 1500);
      };
      reloj = window.setTimeout(fallo, ESPERA_VIDEO);
      jugar(cortina).then(nada, fallo);
    }

    return {
      // Al montar cada escena. El telón, la apertura y el cierre lo mueven sus propios momentos.
      escena: function (tipo) {
        if (tipo === 'telon') { prepararCortina(APERTURA); return; }
        if (tipo === 'apertura' || tipo === 'cierre') { return; }
        if (tipo === 'medallero') { prepararCortina(CIERRE); }
        if (gala.getAttribute('data-telon') !== 'abierto') { pararCortina(); alInstante('abierto'); }
        else if (cortina && enUso && cortina.getAttribute('data-fuente') !== APERTURA) { pararCortina(); }
      },
      // accion: 'cerrado' (quieto), 'abrir' o 'cerrar'.
      telon: function (accion, animado) {
        var destino = accion === 'abrir' ? 'abierto' : 'cerrado';
        if (accion === 'cerrado' || !animado) { pararCortina(); alInstante(destino); return; }
        if (!cortina) { pararCortina(); gala.setAttribute('data-telon', destino); return; }
        moverTelon(accion === 'abrir' ? APERTURA : CIERRE, destino);
      },
      // Al retroceder: la nube de oro del paso deshecho se retira.
      pararOro: function () {
        if (!oro) { return; }
        oroPedido = false;
        oro.classList.remove('ver');
        try { oro.pause(); oro.currentTime = 0; } catch (e) { /* aún sin datos */ }
      },
      // Nube de polvo de oro (solo cuando se ve en directo).
      oro: function () {
        if (!oro) { return; }
        oroPedido = true;
        try { oro.currentTime = 0; } catch (e) { /* aún sin datos */ }
        if (!oro.paused) { oro.classList.add('ver'); }
        jugar(oro).then(nada, function () { oroPedido = false; });
      },
      // En cada toque o tecla: en iOS (y en modo de bajo consumo) un vídeo
      // que se ha pedido reproducir durante un gesto ya puede arrancar después.
      tocar: function () {
        if (!vivo || !conVideo) { return; }
        if (ambiente.paused) { jugar(ambiente).then(nada, nada); }
        if (desbloqueado) { return; }
        desbloqueado = true;
        [cortina, oro].forEach(function (v) {
          if (!v.paused || (v === cortina && enUso)) { return; }
          jugar(v).then(function () {
            if (v === cortina ? enUso : oroPedido) { return; }
            v.pause();
            try { v.currentTime = 0; } catch (e) { /* aún sin datos */ }
          }, nada);
        });
      },
      destruir: function () {
        vivo = false;
        turno++;
        [cortina, ambiente, oro].forEach(function (v) {
          if (!v) { return; }
          v.onplaying = v.onended = v.onerror = v.onwaiting = null;
          try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) { /* ya liberado */ }
        });
      }
    };
  }

  G.Escenografia = { montar: montar };
})();
