/* ==========================================================================
   ARRANQUE: decide qué vista se pinta según lo que va detrás del # en la URL.
     #control        -> sala de control
     #gala           -> la gala con los votos guardados en este dispositivo
     #ensayo         -> la gala con votos inventados
     #clave-personal -> la papeleta de esa persona
   ========================================================================== */
(function () {
  'use strict';

  var G = window.Gala, N = window.GalaNucleo, U = G.util, esc = U.esc;
  var app = document.getElementById('app');
  var vista = null;

  function aviso(titulo, parrafos, lista, boton) {
    app.innerHTML =
      '<main class="aviso">' +
        '<div class="aviso-emblema">' + U.emblema() + '</div>' +
        '<h1>' + esc(titulo) + '</h1>' +
        (parrafos || []).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
        (lista && lista.length ? '<ul>' + lista.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>' : '') +
        (boton ? '<a class="btn btn--linea" href="' + esc(boton[1]) + '">' + esc(boton[0]) + '</a>' : '') +
      '</main>';
  }
  G.aviso = aviso;

  function ruta() {
    var h = window.location.hash.replace(/^#\/?/, '');
    try { h = decodeURIComponent(h); } catch (e) { /* se queda como está */ }
    return h.trim().toLowerCase();
  }

  function pintar() {
    var cfg = G.config, errores, h, persona;
    if (vista && vista.destruir) { vista.destruir(); }
    vista = null;
    app.innerHTML = '';
    document.documentElement.removeAttribute('data-vista');
    window.scrollTo(0, 0);

    if (!cfg) {
      aviso('Hay un error en config.js',
        ['El archivo no se ha podido leer. Casi siempre es una coma o una comilla que falta (o una comilla curva) en el último cambio.',
         'Deshaz ese cambio en GitHub y recarga la página.']);
      return;
    }
    errores = N.validarConfig(cfg);
    if (errores.length) {
      aviso('Hay que corregir config.js', ['La web no puede arrancar hasta que se arregle esto:'], errores);
      return;
    }
    document.title = cfg.nombreGala + (cfg.edicion ? ' ' + cfg.edicion : '');

    h = ruta();
    if (h === 'control') {
      document.documentElement.setAttribute('data-vista', 'control');
      vista = G.control.crear(app);
    } else if (h === 'gala' || h === 'ensayo') {
      document.documentElement.setAttribute('data-vista', 'gala');
      vista = G.gala.crear(app, h);
    } else if (!h) {
      aviso(document.title, ['Para votar necesitas tu enlace personal. Pídeselo a ' + cfg.organizador + '.', cfg.textoVotacion]);
    } else {
      persona = cfg.personas.filter(function (p) { return String(p.clave).toLowerCase() === h; })[0];
      if (persona) {
        document.documentElement.setAttribute('data-vista', 'papeleta');
        vista = G.papeleta.crear(app, persona);
      } else {
        aviso('Este enlace no vale', ['No reconozco la clave de este enlace. Pídele a ' + cfg.organizador + ' que te mande otra vez el tuyo.']);
      }
    }
  }

  // La vista en pantalla, a mano para depurar desde la consola.
  G.vistaActual = function () { return vista; };

  window.addEventListener('hashchange', pintar);
  pintar();
})();
