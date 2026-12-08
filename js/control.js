/* ==========================================================================
   SALA DE CONTROL (móvil)
   Pegar códigos, ver quién ha votado, copiar los enlaces personales y lanzar
   la gala o el ensayo. Aquí nunca se enseñan resultados.
   ========================================================================== */
(function () {
  'use strict';

  var G = window.Gala, N = window.GalaNucleo, U = G.util, esc = U.esc;

  function crear(raiz) {
    var cfg = G.config, total = cfg.personas.length, relojes = [];

    function base() { return window.location.href.split('#')[0]; }
    function enlace(p) { return base() + '#' + p.clave; }

    function listaVotantes(estado) {
      var han = {};
      estado.validos.forEach(function (v) { han[v.votante] = true; });
      return cfg.personas.map(function (p, i) {
        return '<li class="' + (han[i] ? 'si' : 'no') + '">' + U.medallon(p) +
          '<span class="ctl-nombre">' + esc(p.nombre) + '</span>' +
          '<span class="ctl-estado">' + (han[i] ? 'Ha votado' : 'Pendiente') + '</span></li>';
      }).join('');
    }

    function contador(estado) {
      var n = estado.validos.length;
      return '<p class="ctl-num"><b>' + n + '</b> de ' + total + '</p>' +
        '<p class="ctl-num-pie">' + (n === total ? 'Han votado todos' : (n === 1 ? 'ha votado' : 'han votado')) + '</p>' +
        '<div class="pap-barra"><span style="width:' + ((n / total) * 100).toFixed(2) + '%"></span></div>' +
        (estado.caducados
          ? '<p class="ctl-caducados">Hay ' + U.plural(estado.caducados, 'código guardado', 'códigos guardados') +
            ' de otra versión de la papeleta. No ' + (estado.caducados === 1 ? 'cuenta' : 'cuentan') + '.</p>'
          : '');
    }

    function refrescar() {
      var estado = G.votos.leer();
      raiz.querySelector('.ctl-contador').innerHTML = contador(estado);
      raiz.querySelector('.ctl-lista').innerHTML = listaVotantes(estado);
    }

    function pintar() {
      var estado = G.votos.leer();
      var enlaces = cfg.personas.map(function (p, i) {
        return '<li><span class="ctl-enlace-txt"><span class="ctl-nombre">' + esc(p.nombre) + '</span>' +
          '<span class="ctl-url">' + esc(enlace(p)) + '</span></span>' +
          '<button type="button" class="btn btn--mini" data-accion="copiar-enlace" data-i="' + i + '">Copiar</button></li>';
      }).join('');
      raiz.innerHTML =
        '<main class="ctl">' +
          '<header class="ctl-cab">' +
            '<p class="rotulo">' + U.tituloGala() + '</p>' +
            '<h1>Sala de control</h1>' +
          '</header>' +

          '<section class="tarjeta ctl-contador" aria-live="polite">' + contador(estado) + '</section>' +

          '<section class="tarjeta">' +
            '<h2>Añadir votos</h2>' +
            '<p class="ayuda">Pega uno o varios códigos <b>GALA-</b>. Puedes pegar mensajes enteros de WhatsApp: los códigos se sacan solos.</p>' +
            '<textarea class="ctl-pegar" rows="4" placeholder="GALA-…" aria-label="Códigos de voto" ' +
              'autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false"></textarea>' +
            '<button type="button" class="btn" data-accion="anadir">Añadir votos</button>' +
            '<ul class="ctl-avisos" role="status" aria-live="polite"></ul>' +
          '</section>' +

          '<section class="tarjeta">' +
            '<h2>Quién ha votado</h2>' +
            '<ul class="ctl-lista">' + listaVotantes(estado) + '</ul>' +
          '</section>' +

          '<section class="tarjeta">' +
            '<h2>Enlaces personales</h2>' +
            '<p class="ayuda">Cada uno vota con el suyo. Copia el enlace y mándaselo solo a esa persona.</p>' +
            '<ul class="ctl-enlaces">' + enlaces + '</ul>' +
          '</section>' +

          '<section class="tarjeta ctl-gala">' +
            '<h2>La gala</h2>' +
            '<button type="button" class="btn" data-accion="gala">Empezar la gala</button>' +
            '<button type="button" class="btn btn--linea" data-accion="ensayo">Ensayo</button>' +
            '<p class="ayuda">El ensayo usa votos inventados, lleva el rótulo ENSAYO y no toca los votos de verdad. ' +
              'Para proyectar, pon el móvil en horizontal.</p>' +
          '</section>' +

          '<p class="ctl-pie">Papeleta versión ' + cfg.versionPapeleta + '. Los votos se guardan solo en este dispositivo y este navegador: ' +
            'la gala hay que lanzarla desde aquí.</p>' +
        '</main>';
    }

    function motivo(r) {
      if (r.motivo === 'version') {
        return 'es de la versión ' + r.detalle + ' de la papeleta y ahora vale la ' + cfg.versionPapeleta +
          '. Esa persona tiene que volver a votar.';
      }
      if (r.motivo === 'contenido') { return 'no encaja con la papeleta actual. Esa persona tiene que volver a votar.'; }
      return 'está incompleto o alterado. Pide que lo copien otra vez con el botón.';
    }

    function anadir() {
      var area = raiz.querySelector('.ctl-pegar'), avisos = raiz.querySelector('.ctl-avisos');
      var codigos = N.extraerCodigos(area.value), lineas = [], correctos = 0, vistos = {};
      if (!area.value.trim()) {
        lineas.push(['mal', 'Pega primero algún código.']);
      } else if (!codigos.length) {
        lineas.push(['mal', 'No he encontrado ningún código que empiece por GALA- en lo que has pegado.']);
      }
      codigos.forEach(function (codigo) {
        var r = N.decodificar(cfg, codigo), nombre, estado, corto = codigo.slice(0, 11) + '…';
        if (vistos[codigo]) { return; }
        vistos[codigo] = true;
        if (!r.ok) { lineas.push(['mal', 'El código ' + corto + ' ' + motivo(r)]); return; }
        nombre = cfg.personas[r.voto.votante].nombre;
        estado = G.votos.guardar(r.voto, codigo);
        if (estado === 'error') {
          lineas.push(['mal', 'No he podido guardar el voto de ' + nombre + ': este navegador no deja guardar datos (¿navegación privada?).']);
          return;
        }
        correctos++;
        lineas.push(['bien', estado === 'nuevo' ? 'Voto de ' + nombre + ' guardado.'
          : estado === 'igual' ? 'El voto de ' + nombre + ' ya estaba guardado.'
          : 'Voto de ' + nombre + ' actualizado: sustituye al que había.']);
      });
      avisos.innerHTML = lineas.map(function (l) {
        return '<li class="' + l[0] + '">' + esc(l[1]) + '</li>';
      }).join('');
      if (correctos) { area.value = ''; refrescar(); }
    }

    function copiarEnlace(boton) {
      var p = cfg.personas[parseInt(boton.getAttribute('data-i'), 10)];
      if (!p) { return; }
      U.copiar(enlace(p)).then(function (ok) {
        boton.textContent = ok ? 'Copiado' : 'No se pudo';
        boton.classList.toggle('hecho', ok);
        relojes.push(window.setTimeout(function () {
          boton.textContent = 'Copiar';
          boton.classList.remove('hecho');
        }, 1800));
      });
    }

    // Siempre desde el principio, y aprovechando el toque para activar el sonido.
    function lanzar(modo) {
      if (G.gala) { G.gala.reiniciar(); }
      if (G.Sonido) { G.Sonido.desbloquear(); }
      window.location.hash = modo;
    }

    function empezarGala() {
      var estado = G.votos.leer(), han = {}, faltan;
      estado.validos.forEach(function (v) { han[v.votante] = true; });
      faltan = cfg.personas.filter(function (p, i) { return !han[i]; }).map(function (p) { return p.nombre; });
      if (!estado.validos.length) {
        window.alert('Todavía no hay ningún voto guardado en este dispositivo. Añade los códigos o prueba con el ensayo.');
        return;
      }
      if (faltan.length && !window.confirm('Faltan ' + U.plural(faltan.length, 'voto', 'votos') + ' (' + faltan.join(', ') +
          '). ¿Empezar la gala igualmente con los ' + estado.validos.length + ' que hay?')) {
        return;
      }
      lanzar('gala');
    }

    function alPulsar(ev) {
      var b = ev.target.closest ? ev.target.closest('[data-accion]') : null, accion;
      if (!b || !raiz.contains(b)) { return; }
      accion = b.getAttribute('data-accion');
      if (accion === 'anadir') { anadir(); }
      else if (accion === 'copiar-enlace') { copiarEnlace(b); }
      else if (accion === 'gala') { empezarGala(); }
      else if (accion === 'ensayo') { lanzar('ensayo'); }
    }

    raiz.addEventListener('click', alPulsar);
    pintar();

    return {
      destruir: function () {
        raiz.removeEventListener('click', alPulsar);
        relojes.forEach(function (t) { window.clearTimeout(t); });
      }
    };
  }

  G.control = { crear: crear };
})();
