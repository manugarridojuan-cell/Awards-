/* ==========================================================================
   UTILIDADES COMUNES a las tres vistas: HTML seguro, medallones, fotos,
   almacenamiento local, portapapeles y votos guardados.
   ========================================================================== */
(function () {
  'use strict';

  var G = window.Gala = window.Gala || {};
  var N = window.GalaNucleo;

  G.config = (typeof GALA_CONFIG !== 'undefined') ? GALA_CONFIG : null;

  var ENTIDADES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ENTIDADES[c]; });
  }

  /* ---------- Almacenamiento local --------------------------------------- */

  var almacen = {
    leer: function (clave) {
      try { var v = window.localStorage.getItem(clave); return v == null ? null : JSON.parse(v); }
      catch (e) { return null; }
    },
    guardar: function (clave, valor) {
      try { window.localStorage.setItem(clave, JSON.stringify(valor)); return true; }
      catch (e) { return false; }
    },
    borrar: function (clave) {
      try { window.localStorage.removeItem(clave); } catch (e) { /* sin almacenamiento */ }
    },
    claves: function () {
      var out = [], i;
      try { for (i = 0; i < window.localStorage.length; i++) { out.push(window.localStorage.key(i)); } }
      catch (e) { /* sin almacenamiento */ }
      return out;
    }
  };

  /* ---------- Portapapeles ------------------------------------------------ */

  function copiarAntiguo(texto) {
    var ta = document.createElement('textarea'), ok = false;
    ta.value = texto;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;font-size:16px';
    document.body.appendChild(ta);
    try {
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, texto.length);
      ok = document.execCommand('copy');
    } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  // Devuelve una promesa con true si se ha copiado.
  function copiar(texto) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(texto).then(
        function () { return true; },
        function () { return copiarAntiguo(texto); }
      );
    }
    return Promise.resolve(copiarAntiguo(texto));
  }

  /* ---------- Fotos -------------------------------------------------------
     Cada imagen se intenta cargar una vez. Si no existe (todavía no la has
     subido) se quita y queda a la vista lo que hay debajo: el medallón con
     iniciales o el recuadro de "Foto pendiente". */

  var fotos = {};   // ruta -> 'ok' | 'falla'

  document.addEventListener('load', function (ev) {
    var t = ev.target;
    if (t && t.tagName === 'IMG' && t.hasAttribute('data-foto')) {
      fotos[t.getAttribute('data-foto')] = 'ok';
      t.classList.add('lista');
      if (t.parentNode) { t.parentNode.classList.add('con-foto'); }
    }
  }, true);

  document.addEventListener('error', function (ev) {
    var t = ev.target;
    if (t && t.tagName === 'IMG' && t.hasAttribute('data-foto')) {
      fotos[t.getAttribute('data-foto')] = 'falla';
      if (t.parentNode) { t.parentNode.classList.add('sin-foto'); t.parentNode.removeChild(t); }
    }
  }, true);

  // Pide las imágenes por adelantado (la gala lo hace al arrancar) para que
  // luego aparezcan al instante y se sepa cuáles faltan.
  function precargar(rutas) {
    rutas.forEach(function (ruta) {
      var im;
      if (!ruta || fotos[ruta]) { return; }
      im = new Image();
      im.onload = function () { fotos[ruta] = 'ok'; };
      im.onerror = function () { fotos[ruta] = 'falla'; };
      im.src = ruta;
    });
  }

  function imgHTML(ruta, alt) {
    if (!ruta || fotos[ruta] === 'falla') { return ''; }
    return '<img data-foto="' + esc(ruta) + '" src="' + esc(ruta) + '" alt="' + esc(alt || '') + '"' +
      (fotos[ruta] === 'ok' ? ' class="lista"' : '') + ' draggable="false">';
  }

  // Medallón de una persona: su foto y, debajo, sus iniciales sobre un tono propio.
  function medallon(persona) {
    var cfg = G.config, i = cfg.personas.indexOf(persona);
    var tono = Math.round(18 + (i * 360) / cfg.personas.length) % 360;
    return '<span class="medallon" style="--tono:' + tono + '">' +
      '<span class="medallon-ini" aria-hidden="true">' + esc(persona.iniciales) + '</span>' +
      imgHTML(persona.foto, '') + '</span>';
  }

  // Recuadro de una opción con imagen (Foto del año).
  function fotoOpcion(opcion) {
    var img = imgHTML(opcion.imagen, opcion.texto);
    var estado = img ? (fotos[opcion.imagen] === 'ok' ? ' con-foto' : '') : ' sin-foto';
    return '<span class="foto-op' + estado + '"><span class="foto-op-pend">Foto pendiente</span>' + img + '</span>';
  }

  function emblema() {
    return '<svg class="emblema" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
      '<use href="#emblema" xlink:href="#emblema"/></svg>';
  }

  function tituloGala() {
    var cfg = G.config;
    return esc(cfg.nombreGala) + (cfg.edicion ? ' · ' + esc(cfg.edicion) : '');
  }

  function plural(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }

  /* ---------- Votos guardados en este dispositivo -------------------------
     Se guarda el código tal cual, uno por votante. Al leerlos se vuelven a
     comprobar: así, al subir la versión de la papeleta, los códigos viejos
     dejan de contar sin tener que borrar nada. */

  var CLAVE_VOTOS = 'gala:votos';

  var votos = {
    leer: function () {
      var cfg = G.config, mapa = almacen.leer(CLAVE_VOTOS) || {}, validos = [], caducados = 0;
      cfg.personas.forEach(function (p, i) {
        var r;
        if (!mapa[p.id]) { return; }
        r = N.decodificar(cfg, mapa[p.id]);
        if (r.ok && r.voto.votante === i) { validos.push(r.voto); }
        else { caducados++; }
      });
      return { validos: validos, caducados: caducados };
    },
    // Guarda un código ya comprobado. Devuelve 'nuevo', 'igual' o 'cambiado'.
    guardar: function (voto, codigo) {
      var cfg = G.config, mapa = almacen.leer(CLAVE_VOTOS) || {}, id = cfg.personas[voto.votante].id;
      var previo = mapa[id] ? N.decodificar(cfg, mapa[id]) : null, estado = 'nuevo';
      if (previo && previo.ok) {
        estado = JSON.stringify(previo.voto.elecciones) === JSON.stringify(voto.elecciones) ? 'igual' : 'cambiado';
      }
      mapa[id] = codigo;
      return almacen.guardar(CLAVE_VOTOS, mapa) ? estado : 'error';
    }
  };

  G.util = {
    esc: esc,
    almacen: almacen,
    copiar: copiar,
    medallon: medallon,
    fotoOpcion: fotoOpcion,
    precargar: precargar,
    emblema: emblema,
    tituloGala: tituloGala,
    plural: plural
  };
  G.votos = votos;
})();
