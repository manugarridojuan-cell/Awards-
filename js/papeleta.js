/* ==========================================================================
   PAPELETA (móvil, vertical)
   Saludo -> una categoría por pantalla -> repaso editable -> código.
   El borrador se guarda en este dispositivo a cada toque.
   ========================================================================== */
(function () {
  'use strict';

  var G = window.Gala, N = window.GalaNucleo, U = G.util, esc = U.esc;
  var PAUSA_AVANCE = 430;   // ms que se ve la elección marcada antes de pasar a la siguiente

  function crear(raiz, persona) {
    var cfg = G.config, cats = cfg.categorias, total = cats.length;
    var votante = cfg.personas.indexOf(persona);
    var esOrganizador = persona.nombre === cfg.organizador;
    var CLAVE = 'gala:borrador:v' + cfg.versionPapeleta + ':' + persona.id;
    var est = { elecciones: {}, generado: false };
    var actual = 0, editando = false, bloqueado = false, reloj = null, vivo = true;

    /* ---------- Borrador -------------------------------------------------- */

    function cargar() {
      var g = U.almacen.leer(CLAVE) || {}, el = g.elecciones || {};
      cats.forEach(function (cat) {
        var e = el[cat.id];
        if (typeof e === 'number' && e === Math.floor(e) && e >= 0 && e < N.numOpciones(cfg, cat)) {
          est.elecciones[cat.id] = e;
        }
      });
      est.generado = !!g.generado && hechas() === total;
      // Los borradores de versiones anteriores de la papeleta ya no sirven.
      U.almacen.claves().forEach(function (k) {
        if (k && k.indexOf('gala:borrador:') === 0 && k.indexOf('gala:borrador:v' + cfg.versionPapeleta + ':') !== 0) {
          U.almacen.borrar(k);
        }
      });
    }
    function guardar() { U.almacen.guardar(CLAVE, { elecciones: est.elecciones, generado: est.generado }); }
    function tiene(cat) { return typeof est.elecciones[cat.id] === 'number'; }
    function hechas() { return cats.filter(tiene).length; }
    function primeraPendiente() {
      for (var i = 0; i < total; i++) { if (!tiene(cats[i])) { return i; } }
      return -1;
    }
    function codigo() {
      return N.codificar(cfg, { votante: votante, elecciones: cats.map(function (c) { return est.elecciones[c.id]; }) });
    }

    /* ---------- Pintado --------------------------------------------------- */

    function pintar(html, entrada) {
      raiz.innerHTML = html;
      var main = raiz.firstElementChild;
      if (main && entrada) { main.classList.add('entra-' + entrada); }
      window.scrollTo(0, 0);
      bloqueado = false;
    }

    function cabecera() {
      return '<p class="rotulo pap-gala">' + U.tituloGala() + '</p>';
    }

    function pantallaInicio() {
      var n = hechas(), boton, nota, destino;
      if (est.generado) { boton = 'Ver mi código'; nota = 'Ya tienes tu papeleta completa.'; }
      else if (n === total) { boton = 'Repasar y terminar'; nota = 'Lo tienes todo elegido. Solo falta el código.'; }
      else if (n > 0) { boton = 'Seguir donde lo dejé'; nota = 'Llevas ' + n + ' de ' + total + '. Tu papeleta se guarda sola en este móvil.'; }
      else { boton = 'Empezar a votar'; nota = 'Tu papeleta se va guardando sola en este móvil.'; }
      destino = esOrganizador
        ? 'Al acabar te doy un código: pégalo tú mismo en la sala de control.'
        : 'Al acabar te doy un código para que se lo mandes a <b>' + esc(cfg.organizador) + '</b> por WhatsApp.';
      pintar(
        '<main class="pap pap--inicio">' +
          '<div class="pap-emblema">' + U.emblema() + '</div>' +
          cabecera() +
          '<h1 class="pap-hola">Hola, <span class="oro">' + esc(persona.nombre) + '</span></h1>' +
          '<p class="pap-intro">Te tocan <b>' + U.plural(total, 'premio', 'premios') + '</b>, uno por pantalla. ' +
            'Elige a quien quieras: vale votarse a uno mismo. ' + destino + '</p>' +
          '<p class="pap-fechas">' + esc(cfg.textoVotacion) + '</p>' +
          '<button type="button" class="btn" data-accion="empezar">' + boton + '</button>' +
          '<p class="pap-nota">' + nota + '</p>' +
        '</main>', 'sube');
    }

    function pantallaCategoria(i, entrada) {
      var cat = cats[i], ops = N.opcionesDe(cfg, cat), elegida = est.elecciones[cat.id];
      var hayFotos = ops.some(function (o) { return o.tipo === 'imagen'; });
      var clase = cat.tipo === 'persona' ? 'personas' : (hayFotos ? 'fotos' : 'textos');
      var botones = ops.map(function (o) {
        var sel = elegida === o.indice;
        var abre = '<button type="button" class="cand cand--' + o.tipo + (sel ? ' elegida' : '') +
          '" data-accion="elegir" data-i="' + o.indice + '" aria-pressed="' + (sel ? 'true' : 'false') + '">';
        if (o.tipo === 'persona') {
          return abre + U.medallon(o.persona) + '<span class="cand-nombre">' + esc(o.texto) +
            (o.indice === votante ? ' <i>(tú)</i>' : '') + '</span></button>';
        }
        if (o.tipo === 'imagen') {
          return abre + U.fotoOpcion(o) + (o.texto ? '<span class="cand-pie">' + esc(o.texto) + '</span>' : '') + '</button>';
        }
        return abre + '<span class="cand-texto">' + esc(o.texto) + '</span></button>';
      }).join('');
      var izq, der = '';
      if (editando) {
        izq = '<button type="button" class="nav-btn" data-accion="repaso">‹ Volver al repaso</button>';
      } else {
        izq = '<button type="button" class="nav-btn" data-accion="anterior">‹ ' + (i === 0 ? 'Inicio' : 'Anterior') + '</button>';
        if (typeof elegida === 'number') {
          der = '<button type="button" class="nav-btn nav-btn--sig" data-accion="siguiente">' +
            (i === total - 1 ? 'Repaso' : 'Siguiente') + ' ›</button>';
        }
      }
      actual = i;
      pintar(
        '<main class="pap pap--cat">' +
          '<header class="pap-cab">' +
            '<div class="pap-barra" role="progressbar" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + (i + 1) + '">' +
              '<span style="width:' + (((i + 1) / total) * 100).toFixed(2) + '%"></span></div>' +
            '<span class="pap-paso">' + (i + 1) + ' de ' + total + '</span>' +
          '</header>' +
          '<div class="pap-titulo">' +
            '<h1 class="oro">' + esc(cat.titulo) + '</h1>' +
            (cat.subtitulo ? '<p>' + esc(cat.subtitulo) + '</p>' : '') +
          '</div>' +
          '<div class="rejilla rejilla--' + clase + (typeof elegida === 'number' ? ' hay-elegida' : '') + '">' + botones + '</div>' +
          '<footer class="pap-nav">' + izq + der + '</footer>' +
        '</main>', entrada || 'der');
    }

    function eleccionHTML(cat) {
      var o = N.opcionesDe(cfg, cat)[est.elecciones[cat.id]];
      if (!o) { return '<span class="rep-falta">Sin elegir</span>'; }
      if (o.tipo === 'persona') { return U.medallon(o.persona) + '<span>' + esc(o.texto) + '</span>'; }
      if (o.tipo === 'imagen') { return '<span>' + esc(o.texto || 'Foto ' + (o.indice + 1)) + '</span>'; }
      return '<span>' + esc(o.texto) + '</span>';
    }

    function pantallaRepaso(entrada) {
      var filas = cats.map(function (cat, i) {
        return '<li><button type="button" class="rep-fila" data-accion="editar" data-c="' + i + '">' +
          '<span class="rep-num">' + (i + 1) + '</span>' +
          '<span class="rep-txt"><span class="rep-cat">' + esc(cat.titulo) + '</span>' +
          '<span class="rep-eleccion">' + eleccionHTML(cat) + '</span></span>' +
          '<span class="rep-cambiar">Cambiar</span></button></li>';
      }).join('');
      editando = false;
      pintar(
        '<main class="pap pap--repaso">' +
          cabecera() +
          '<h1 class="pap-h1">Repaso</h1>' +
          '<p class="pap-sub">Esto es lo que has votado. Toca cualquiera para cambiarlo.</p>' +
          '<ol class="rep-lista">' + filas + '</ol>' +
          '<div class="pap-pie-fijo"><button type="button" class="btn" data-accion="generar">Generar mi código</button></div>' +
        '</main>', entrada || 'sube');
    }

    function pantallaCodigo() {
      var texto = codigo();
      est.generado = true;
      guardar();
      pintar(
        '<main class="pap pap--codigo">' +
          '<div class="pap-emblema pap-emblema--mini">' + U.emblema() + '</div>' +
          cabecera() +
          '<h1 class="pap-h1">Tu voto está listo</h1>' +
          (esOrganizador
            ? '<p class="pap-sub">Copia este código y pégalo en la sala de control. Hasta entonces, tu voto no cuenta.</p>'
            : '<p class="pap-sub">Copia este código y mándaselo a <b>' + esc(cfg.organizador) +
              '</b> por WhatsApp. Hasta que no lo reciba, tu voto no cuenta.</p>') +
          '<div class="codigo-caja" id="codigo-voto">' + esc(texto) + '</div>' +
          '<button type="button" class="btn" data-accion="copiar">Copiar código</button>' +
          '<p class="codigo-estado" role="status" aria-live="polite"></p>' +
          '<button type="button" class="btn btn--texto" data-accion="repaso">Cambiar mis votos</button>' +
          '<p class="pap-nota">Si cambias algo, el código cambia y tendrás que mandar el nuevo. Solo cuenta el último que envíes.</p>' +
        '</main>', 'sube');
    }

    /* ---------- Acciones -------------------------------------------------- */

    function continuar() {
      var p = primeraPendiente();
      if (est.generado) { pantallaCodigo(); }
      else if (p < 0) { pantallaRepaso(); }
      else { pantallaCategoria(p, 'der'); }
    }

    function trasElegir() {
      var p;
      if (editando) { pantallaRepaso('izq'); return; }
      if (actual < total - 1) { pantallaCategoria(actual + 1, 'der'); return; }
      p = primeraPendiente();
      if (p < 0) { pantallaRepaso(); } else { pantallaCategoria(p, 'der'); }
    }

    function elegir(boton) {
      var cat = cats[actual], i = parseInt(boton.getAttribute('data-i'), 10), rejilla = boton.parentNode;
      if (isNaN(i)) { return; }
      bloqueado = true;
      est.elecciones[cat.id] = i;
      est.generado = false;
      guardar();
      Array.prototype.forEach.call(rejilla.children, function (b) {
        var sel = b === boton;
        b.classList.toggle('elegida', sel);
        b.setAttribute('aria-pressed', sel ? 'true' : 'false');
      });
      rejilla.classList.add('hay-elegida');
      reloj = window.setTimeout(function () { if (vivo) { trasElegir(); } }, PAUSA_AVANCE);
    }

    function copiarCodigo(boton) {
      var estado = raiz.querySelector('.codigo-estado');
      U.copiar(codigo()).then(function (ok) {
        if (!vivo || !estado) { return; }
        if (ok) {
          boton.textContent = '¡Copiado!';
          estado.textContent = esOrganizador
            ? 'Ahora pégalo en la sala de control.'
            : 'Ahora pégalo en un WhatsApp para ' + cfg.organizador + '.';
        } else {
          estado.textContent = 'No he podido copiarlo solo. Mantén pulsado el código y elige «Copiar».';
        }
      });
    }

    function alPulsar(ev) {
      var b = ev.target.closest ? ev.target.closest('[data-accion]') : null, accion;
      if (!b || !raiz.contains(b) || bloqueado) { return; }
      accion = b.getAttribute('data-accion');
      if (accion === 'empezar') { continuar(); }
      else if (accion === 'elegir') { elegir(b); }
      else if (accion === 'anterior') {
        if (actual === 0) { pantallaInicio(); } else { pantallaCategoria(actual - 1, 'izq'); }
      }
      else if (accion === 'siguiente') {
        if (actual < total - 1) { pantallaCategoria(actual + 1, 'der'); } else { trasElegir(); }
      }
      else if (accion === 'editar') { editando = true; pantallaCategoria(parseInt(b.getAttribute('data-c'), 10), 'der'); }
      else if (accion === 'repaso') {
        if (primeraPendiente() < 0) { pantallaRepaso('izq'); } else { editando = false; continuar(); }
      }
      else if (accion === 'generar') {
        if (primeraPendiente() < 0) { pantallaCodigo(); } else { continuar(); }
      }
      else if (accion === 'copiar') { copiarCodigo(b); }
    }

    cargar();
    raiz.addEventListener('click', alPulsar);
    pantallaInicio();

    return {
      destruir: function () {
        vivo = false;
        window.clearTimeout(reloj);
        raiz.removeEventListener('click', alPulsar);
      }
    };
  }

  G.papeleta = { crear: crear };
})();
