/* ==========================================================================
   NÚCLEO DE LA GALA
   Lógica pura, sin pantalla: códigos de voto, recuento, medallero y votos
   de ensayo. Se usa igual en el navegador (window.GalaNucleo) y en Node
   (tests/verificar.js).
   ========================================================================== */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) { module.exports = fabrica(); }
  else { raiz.GalaNucleo = fabrica(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var PREFIJO = 'GALA-';
  // Base32 de Crockford: sin I, L, O ni U para que no se confundan caracteres.
  var ALFABETO = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  var GRUPO = 6;
  // "gala-premios": se mezcla en la verificación para que no sea un hash de libro.
  var SAL = [0x67, 0x61, 0x6c, 0x61, 0x2d, 0x70, 0x72, 0x65, 0x6d, 0x69, 0x6f, 0x73];
  var RESERVADAS = ['control', 'gala', 'ensayo'];

  /* ---------- Utilidades de bytes ---------------------------------------- */

  function mezclar32(h) {
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
    return h >>> 0;
  }

  // Huella de 32 bits (FNV-1a con sal y mezcla final).
  function huella(bytes) {
    var h = 0x811c9dc5, i;
    for (i = 0; i < SAL.length; i++) { h ^= SAL[i]; h = Math.imul(h, 0x01000193); }
    for (i = 0; i < bytes.length; i++) { h ^= bytes[i]; h = Math.imul(h, 0x01000193); }
    return mezclar32(h >>> 0);
  }

  // Flujo pseudoaleatorio (xorshift32) con el que se ofusca el voto.
  function flujo(semilla, n) {
    var x = (semilla ^ 0x9e3779b9) >>> 0, out = [], i;
    if (x === 0) { x = 0x1234567; }
    for (i = 0; i < n; i++) {
      x ^= x << 13; x >>>= 0;
      x ^= x >>> 17;
      x ^= x << 5; x >>>= 0;
      out.push(x & 0xff);
    }
    return out;
  }

  function aBase32(bytes) {
    var bits = 0, valor = 0, s = '', i;
    for (i = 0; i < bytes.length; i++) {
      valor = (valor << 8) | bytes[i]; bits += 8;
      while (bits >= 5) { s += ALFABETO.charAt((valor >>> (bits - 5)) & 31); bits -= 5; }
      valor &= (1 << bits) - 1;
    }
    if (bits > 0) { s += ALFABETO.charAt((valor << (5 - bits)) & 31); }
    return s;
  }

  // Devuelve null si hay caracteres ajenos al alfabeto o el relleno no es canónico.
  function deBase32(s) {
    var bits = 0, valor = 0, out = [], i, v;
    for (i = 0; i < s.length; i++) {
      v = ALFABETO.indexOf(s.charAt(i));
      if (v < 0) { return null; }
      valor = (valor << 5) | v; bits += 5;
      if (bits >= 8) { out.push((valor >>> (bits - 8)) & 255); bits -= 8; }
      valor &= (1 << bits) - 1;
    }
    if (valor !== 0 || bits >= 5) { return null; }
    return out;
  }

  /* ---------- Lectura de la configuración -------------------------------- */

  // Opciones votables de una categoría, ya normalizadas.
  function opcionesDe(config, cat) {
    if (cat.tipo === 'persona') {
      return config.personas.map(function (p, i) {
        return { tipo: 'persona', indice: i, texto: p.nombre, persona: p };
      });
    }
    return (cat.opciones || []).map(function (o, i) {
      if (o && typeof o === 'object') {
        return { tipo: o.imagen ? 'imagen' : 'texto', indice: i, texto: String(o.texto || ''), imagen: o.imagen || '' };
      }
      return { tipo: 'texto', indice: i, texto: String(o) };
    });
  }

  function numOpciones(config, cat) {
    return cat.tipo === 'persona' ? config.personas.length : (cat.opciones || []).length;
  }

  // Categorías en el orden de la gala: sigue "ordenGala", añade las que
  // falten y deja siempre el premio final en último lugar.
  function ordenGala(config) {
    var porId = {}, usadas = {}, lista = [], finales = [];
    config.categorias.forEach(function (c) { porId[c.id] = c; });
    (config.ordenGala || []).forEach(function (id) {
      if (porId[id] && !usadas[id]) { usadas[id] = true; lista.push(porId[id]); }
    });
    config.categorias.forEach(function (c) { if (!usadas[c.id]) { lista.push(c); } });
    finales = lista.filter(function (c) { return c.final; });
    return lista.filter(function (c) { return !c.final; }).concat(finales);
  }

  // Lista de problemas de config.js en lenguaje llano. Vacía si todo está bien.
  function validarConfig(config) {
    var e = [], vistos;
    if (!config || typeof config !== 'object') { return ['No se ha podido leer config.js.']; }
    if (!(config.versionPapeleta >= 1 && config.versionPapeleta <= 255) || Math.floor(config.versionPapeleta) !== config.versionPapeleta) {
      e.push('"versionPapeleta" tiene que ser un número entero entre 1 y 255.');
    }
    if (!Array.isArray(config.personas) || config.personas.length < 2 || config.personas.length > 250) {
      e.push('"personas" tiene que ser una lista de al menos 2 personas.');
    } else {
      ['id', 'clave', 'iniciales'].forEach(function (campo) {
        vistos = {};
        config.personas.forEach(function (p, i) {
          var v = p && p[campo] ? String(p[campo]).toLowerCase() : '';
          if (!v) { e.push('A la persona n.º ' + (i + 1) + ' le falta "' + campo + '".'); return; }
          if (vistos[v]) { e.push('Hay dos personas con el mismo "' + campo + '": ' + p[campo] + '.'); }
          vistos[v] = true;
          if (campo === 'clave' && (RESERVADAS.indexOf(v) >= 0 || /[\s#/]/.test(v))) {
            e.push('La clave "' + p.clave + '" no vale (sin espacios, sin # y distinta de control, gala y ensayo).');
          }
        });
      });
      config.personas.forEach(function (p, i) {
        if (!p || !p.nombre) { e.push('A la persona n.º ' + (i + 1) + ' le falta "nombre".'); }
      });
    }
    if (!Array.isArray(config.categorias) || !config.categorias.length || config.categorias.length > 200) {
      e.push('"categorias" tiene que ser una lista con al menos una categoría.');
    } else {
      vistos = {};
      config.categorias.forEach(function (c, i) {
        var n = c && c.titulo ? '"' + c.titulo + '"' : 'n.º ' + (i + 1);
        if (!c || !c.id) { e.push('A la categoría ' + n + ' le falta "id".'); return; }
        if (vistos[c.id]) { e.push('Hay dos categorías con el mismo id: ' + c.id + '.'); }
        vistos[c.id] = true;
        if (!c.titulo) { e.push('A la categoría ' + c.id + ' le falta "titulo".'); }
        if (c.tipo !== 'persona' && c.tipo !== 'opciones') {
          e.push('La categoría ' + n + ' tiene un "tipo" que no es ni \'persona\' ni \'opciones\'.');
        } else if (c.tipo === 'opciones' && (!Array.isArray(c.opciones) || c.opciones.length < 2 || c.opciones.length > 250)) {
          e.push('La categoría ' + n + ' necesita al menos 2 opciones.');
        }
      });
      if (config.categorias.filter(function (c) { return c && c.final; }).length > 1) {
        e.push('Solo puede haber una categoría con "final: true".');
      }
      (config.ordenGala || []).forEach(function (id) {
        if (!vistos[id]) { e.push('"ordenGala" nombra una categoría que no existe: ' + id + '.'); }
      });
    }
    return e;
  }

  /* ---------- Códigos de voto -------------------------------------------- */
  /* Formato:  GALA-XXXXXX-XXXXXX-...
     Bytes:    [verificación (4)] + [versión, votante, elección por categoría...]
     La segunda parte va ofuscada con un flujo derivado de la verificación, de
     modo que cambiar un solo voto cambia el código entero y cualquier carácter
     alterado hace fallar la verificación. */

  function codificar(config, voto) {
    var cats = config.categorias, datos, v, ks, bytes, texto, grupos = [], i;
    if (!voto || voto.votante !== Math.floor(voto.votante) || voto.votante < 0 || voto.votante >= config.personas.length) {
      throw new Error('Votante no válido');
    }
    if (!Array.isArray(voto.elecciones) || voto.elecciones.length !== cats.length) {
      throw new Error('La papeleta no está completa');
    }
    datos = [config.versionPapeleta & 255, voto.votante];
    cats.forEach(function (cat, c) {
      var e = voto.elecciones[c];
      if (e !== Math.floor(e) || e < 0 || e >= numOpciones(config, cat)) {
        throw new Error('Falta la categoría: ' + cat.titulo);
      }
      datos.push(e);
    });
    v = huella(datos);
    ks = flujo(v, datos.length);
    bytes = [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];
    for (i = 0; i < datos.length; i++) { bytes.push(datos[i] ^ ks[i]); }
    texto = aBase32(bytes);
    for (i = 0; i < texto.length; i += GRUPO) { grupos.push(texto.substr(i, GRUPO)); }
    return PREFIJO + grupos.join('-');
  }

  // Devuelve { ok: true, voto } o { ok: false, motivo, detalle }.
  // Motivos: 'formato', 'verificacion', 'version', 'contenido'.
  function decodificar(config, texto) {
    var limpio = String(texto == null ? '' : texto).toUpperCase().replace(/[\s-]/g, '');
    var bytes, v, ks, datos = [], i, cats = config.categorias, version, votante, elecciones;
    if (limpio.indexOf('GALA') !== 0) { return { ok: false, motivo: 'formato' }; }
    bytes = deBase32(limpio.slice(4));
    if (!bytes || bytes.length < 7) { return { ok: false, motivo: 'formato' }; }
    v = ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0;
    ks = flujo(v, bytes.length - 4);
    for (i = 4; i < bytes.length; i++) { datos.push(bytes[i] ^ ks[i - 4]); }
    if (huella(datos) !== v) { return { ok: false, motivo: 'verificacion' }; }
    version = datos[0]; votante = datos[1]; elecciones = datos.slice(2);
    if (version !== config.versionPapeleta) { return { ok: false, motivo: 'version', detalle: version }; }
    if (votante >= config.personas.length || elecciones.length !== cats.length) {
      return { ok: false, motivo: 'contenido' };
    }
    for (i = 0; i < cats.length; i++) {
      if (elecciones[i] >= numOpciones(config, cats[i])) { return { ok: false, motivo: 'contenido' }; }
    }
    return { ok: true, voto: { version: version, votante: votante, elecciones: elecciones } };
  }

  // Saca todos los códigos GALA- que haya en un texto cualquiera (por ejemplo,
  // varios mensajes de WhatsApp copiados de golpe). "GALA" no puede aparecer
  // dentro de un código porque la L no está en el alfabeto.
  function extraerCodigos(texto) {
    var trozos = String(texto == null ? '' : texto).split(/GALA/i).slice(1), out = [];
    trozos.forEach(function (t) {
      var m = /^(?:-?[0-9A-HJKMNP-TV-Z])+/i.exec(t);
      if (m) { out.push('GALA' + m[0].toUpperCase()); }
    });
    return out;
  }

  /* ---------- Recuento ---------------------------------------------------- */
  /* Un "puesto" es un nivel de votos. Primer puesto = quien más votos tiene;
     segundo = el siguiente número de votos distinto; tercero, igual. Si varios
     candidatos tienen los mismos votos comparten puesto (premio compartido).
     Sin votos no hay puesto, así que puede haber menos de tres. */

  function podio(conteo) {
    var niveles = [], puestos = [];
    conteo.forEach(function (n) { if (n > 0 && niveles.indexOf(n) < 0) { niveles.push(n); } });
    niveles.sort(function (a, b) { return b - a; });
    niveles.slice(0, 3).forEach(function (n, i) {
      var cands = [];
      conteo.forEach(function (c, idx) { if (c === n) { cands.push(idx); } });
      puestos.push({ puesto: i + 1, votos: n, candidatos: cands, compartido: cands.length > 1 });
    });
    return puestos;
  }

  // votos: lista de { votante, elecciones }. Si un votante aparece dos veces
  // cuenta solo su último voto.
  function recuento(config, votos) {
    var ultimo = {}, lista = [], res = {};
    votos.forEach(function (v) { ultimo[v.votante] = v; });
    Object.keys(ultimo).forEach(function (k) { lista.push(ultimo[k]); });
    config.categorias.forEach(function (cat, c) {
      var conteo = [], i, n = numOpciones(config, cat);
      for (i = 0; i < n; i++) { conteo.push(0); }
      lista.forEach(function (v) {
        var e = v.elecciones[c];
        if (e >= 0 && e < n) { conteo[e]++; }
      });
      res[cat.id] = { conteo: conteo, total: lista.length, puestos: podio(conteo) };
    });
    return res;
  }

  // Oros, platas y bronces por persona. Solo cuentan las categorías de tipo
  // 'persona'. Ordenado por oros, luego platas, luego bronces; "posicion" es
  // la misma para quienes empatan en todo.
  function medallero(config, resultados) {
    var claves = ['oro', 'plata', 'bronce'];
    var filas = config.personas.map(function (p, i) {
      return { persona: i, oro: 0, plata: 0, bronce: 0, total: 0, posicion: 0 };
    });
    config.categorias.forEach(function (cat) {
      var r = resultados[cat.id];
      if (cat.tipo !== 'persona' || !r) { return; }
      r.puestos.forEach(function (p) {
        p.candidatos.forEach(function (c) { filas[c][claves[p.puesto - 1]]++; filas[c].total++; });
      });
    });
    function cmp(a, b) { return (b.oro - a.oro) || (b.plata - a.plata) || (b.bronce - a.bronce); }
    filas.sort(function (a, b) { return cmp(a, b) || (a.persona - b.persona); });
    filas.forEach(function (f, i) {
      f.posicion = (i > 0 && cmp(filas[i - 1], f) === 0) ? filas[i - 1].posicion : i + 1;
    });
    return filas;
  }

  /* ---------- Votos de ensayo -------------------------------------------- */

  function azar(semilla) {
    var a = semilla >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Un voto inventado por persona. Cada categoría tiene favoritos al azar para
  // que salgan podios creíbles (con algún empate de vez en cuando).
  function votosDeEnsayo(config, semilla) {
    var rnd = azar(semilla || 1);
    var votos = config.personas.map(function (p, i) { return { votante: i, elecciones: [] }; });
    config.categorias.forEach(function (cat) {
      var n = numOpciones(config, cat), pesos = [], total = 0, i;
      for (i = 0; i < n; i++) { pesos.push(Math.pow(rnd(), 2.4) + 0.03); total += pesos[i]; }
      votos.forEach(function (v) {
        var r = rnd() * total, k = 0;
        while (k < n - 1 && r >= pesos[k]) { r -= pesos[k]; k++; }
        v.elecciones.push(k);
      });
    });
    return votos;
  }

  return {
    PREFIJO: PREFIJO,
    ALFABETO: ALFABETO,
    RESERVADAS: RESERVADAS,
    opcionesDe: opcionesDe,
    numOpciones: numOpciones,
    ordenGala: ordenGala,
    validarConfig: validarConfig,
    codificar: codificar,
    decodificar: decodificar,
    extraerCodigos: extraerCodigos,
    podio: podio,
    recuento: recuento,
    medallero: medallero,
    votosDeEnsayo: votosDeEnsayo
  };
});
