/* ==========================================================================
   VERIFICACIÓN DEL NÚCLEO
   Se ejecuta con:  node tests/verificar.js
   No necesita npm ni dependencias. Usa el config.js real del proyecto.
   ========================================================================== */
'use strict';

var assert = require('assert');
var path = require('path');
var N = require(path.join(__dirname, '..', 'js', 'nucleo.js'));
var config = require(path.join(__dirname, '..', 'config.js'));

var hechas = 0, fallos = 0;
function prueba(nombre, fn) {
  try { fn(); hechas++; console.log('  ✔ ' + nombre); }
  catch (err) { fallos++; console.log('  ✘ ' + nombre + '\n      ' + (err && err.message)); }
}
function copia(o) { return JSON.parse(JSON.stringify(o)); }

// Generador determinista para que las pruebas den siempre lo mismo.
function azar(semilla) {
  var a = semilla >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0; var t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function votoAlAzar(rnd, votante) {
  return {
    votante: votante,
    elecciones: config.categorias.map(function (cat) { return Math.floor(rnd() * N.numOpciones(config, cat)); })
  };
}
// Config mínima para probar el recuento con votos escritos a mano:
// una sola categoría de persona entre 12 candidatos (0..11).
var mini = {
  versionPapeleta: 1,
  personas: config.personas,
  categorias: [{ id: 'x', tipo: 'persona', titulo: 'X' }]
};
function votosMini(elecciones) {
  return elecciones.map(function (e, i) { return { votante: i, elecciones: [e] }; });
}

console.log('\nConfiguración real (config.js)');

prueba('config.js es válido', function () {
  assert.deepStrictEqual(N.validarConfig(config), []);
});
prueba('hay 12 personas con claves e iniciales distintas', function () {
  assert.strictEqual(config.personas.length, 12);
  assert.strictEqual(new Set(config.personas.map(function (p) { return p.clave; })).size, 12);
  assert.strictEqual(new Set(config.personas.map(function (p) { return p.iniciales; })).size, 12);
});
prueba('hay 19 categorías: 13 de persona (12 + final) y 6 de opciones', function () {
  assert.strictEqual(config.categorias.length, 19);
  assert.strictEqual(config.categorias.filter(function (c) { return c.tipo === 'persona'; }).length, 13);
  assert.strictEqual(config.categorias.filter(function (c) { return c.tipo === 'opciones'; }).length, 6);
});
prueba('el orden de la gala incluye los 19 premios, sin repetir, y acaba en el Balón de Playa', function () {
  var orden = N.ordenGala(config);
  assert.strictEqual(orden.length, 19);
  assert.strictEqual(new Set(orden.map(function (c) { return c.id; })).size, 19);
  assert.strictEqual(orden[18].id, 'balon');
  assert.strictEqual(orden[18].final, true);
});
prueba('validarConfig detecta claves repetidas y categorías sin opciones', function () {
  var mala = copia(config);
  mala.personas[1].clave = mala.personas[0].clave;
  mala.categorias[12].opciones = ['solo una'];
  var errores = N.validarConfig(mala);
  assert.ok(errores.length >= 2, 'esperaba al menos 2 errores, hay ' + errores.length);
});

console.log('\nCódigos de voto');

prueba('un código generado se decodifica al mismo voto (12 votantes × 200 papeletas al azar)', function () {
  var rnd = azar(2026), i, v, voto, codigo, r;
  for (v = 0; v < config.personas.length; v++) {
    for (i = 0; i < 200; i++) {
      voto = votoAlAzar(rnd, v);
      codigo = N.codificar(config, voto);
      r = N.decodificar(config, codigo);
      assert.ok(r.ok, 'no se decodifica: ' + codigo + ' (' + r.motivo + ')');
      assert.strictEqual(r.voto.votante, voto.votante);
      assert.strictEqual(r.voto.version, config.versionPapeleta);
      assert.deepStrictEqual(r.voto.elecciones, voto.elecciones);
    }
  }
});
prueba('el código lleva el prefijo GALA- y solo caracteres seguros para WhatsApp', function () {
  var codigo = N.codificar(config, votoAlAzar(azar(7), 3));
  assert.ok(/^GALA(-[0-9A-HJKMNP-TV-Z]{1,6})+$/.test(codigo), codigo);
});
prueba('la misma papeleta da siempre el mismo código; cambiar un solo voto lo cambia entero', function () {
  var voto = votoAlAzar(azar(11), 5);
  var a = N.codificar(config, voto), b = N.codificar(config, copia(voto));
  assert.strictEqual(a, b);
  var otro = copia(voto); otro.elecciones[0] = (otro.elecciones[0] + 1) % 12;
  var c = N.codificar(config, otro);
  var iguales = 0, i;
  for (i = 5; i < a.length; i++) { if (a.charAt(i) === c.charAt(i)) { iguales++; } }
  assert.ok(iguales < a.length / 2, 'los códigos se parecen demasiado: ' + a + ' / ' + c);
});
prueba('el código no deja leer los votos a simple vista (dos votantes con el mismo voto, códigos sin relación)', function () {
  var voto = votoAlAzar(azar(21), 0), otro = copia(voto);
  otro.votante = 1;
  var a = N.codificar(config, voto), b = N.codificar(config, otro), iguales = 0, i;
  for (i = 5; i < a.length; i++) { if (a.charAt(i) === b.charAt(i)) { iguales++; } }
  assert.ok(iguales < a.length / 2);
});
prueba('un código alterado se rechaza: cualquier carácter cambiado por cualquier otro', function () {
  var codigo = N.codificar(config, votoAlAzar(azar(99), 7));
  var probados = 0, i, k, ch, alterado, r;
  for (i = N.PREFIJO.length; i < codigo.length; i++) {
    if (codigo.charAt(i) === '-') { continue; }
    for (k = 0; k < N.ALFABETO.length; k++) {
      ch = N.ALFABETO.charAt(k);
      if (ch === codigo.charAt(i)) { continue; }
      alterado = codigo.slice(0, i) + ch + codigo.slice(i + 1);
      r = N.decodificar(config, alterado);
      assert.ok(!r.ok, 'se ha colado un código alterado: ' + alterado);
      probados++;
    }
  }
  assert.ok(probados > 1000, 'pocas variantes probadas: ' + probados);
});
prueba('un código alterado se rechaza: caracteres intercambiados, recortado, alargado o con basura', function () {
  var codigo = N.codificar(config, votoAlAzar(azar(123), 2));
  var cuerpo = codigo.replace(/-/g, '').slice(4), i, t, cambiados = 0;
  for (i = 0; i < cuerpo.length - 1; i++) {
    if (cuerpo.charAt(i) === cuerpo.charAt(i + 1)) { continue; }
    t = 'GALA' + cuerpo.slice(0, i) + cuerpo.charAt(i + 1) + cuerpo.charAt(i) + cuerpo.slice(i + 2);
    assert.ok(!N.decodificar(config, t).ok, 'intercambio aceptado en la posición ' + i);
    cambiados++;
  }
  assert.ok(cambiados > 20);
  assert.ok(!N.decodificar(config, codigo.slice(0, -1)).ok, 'recortado');
  assert.ok(!N.decodificar(config, codigo.slice(0, -7)).ok, 'sin el último grupo');
  assert.ok(!N.decodificar(config, codigo + '0').ok, 'alargado');
  assert.ok(!N.decodificar(config, codigo + 'A').ok, 'alargado');
  assert.ok(!N.decodificar(config, codigo.replace('GALA-', 'GOLA-')).ok, 'prefijo cambiado');
  assert.ok(!N.decodificar(config, '').ok, 'vacío');
  assert.ok(!N.decodificar(config, 'GALA-').ok, 'solo prefijo');
  assert.ok(!N.decodificar(config, 'hola qué tal').ok, 'texto cualquiera');
  assert.ok(!N.decodificar(config, null).ok, 'null');
});
prueba('copiar y pegar no rompe el código: minúsculas, espacios o guiones de más se toleran', function () {
  var voto = votoAlAzar(azar(5), 9), codigo = N.codificar(config, voto);
  [codigo.toLowerCase(), '  ' + codigo + '\n', codigo.replace(/-/g, ''), codigo.replace(/-/g, ' ')].forEach(function (variante) {
    var r = N.decodificar(config, variante);
    assert.ok(r.ok, 'no acepta: ' + JSON.stringify(variante));
    assert.deepStrictEqual(r.voto.elecciones, voto.elecciones);
  });
});
prueba('subir versionPapeleta invalida los códigos anteriores (y se sabe de qué versión eran)', function () {
  var codigo = N.codificar(config, votoAlAzar(azar(31), 4));
  var nueva = copia(config); nueva.versionPapeleta = config.versionPapeleta + 1;
  var r = N.decodificar(nueva, codigo);
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.motivo, 'version');
  assert.strictEqual(r.detalle, config.versionPapeleta);
  assert.ok(N.decodificar(nueva, N.codificar(nueva, votoAlAzar(azar(32), 4))).ok);
});
prueba('no se puede generar un código con la papeleta incompleta', function () {
  var voto = votoAlAzar(azar(41), 0);
  var incompleto = copia(voto); incompleto.elecciones.pop();
  assert.throws(function () { N.codificar(config, incompleto); });
  var hueco = copia(voto); hueco.elecciones[3] = null;
  assert.throws(function () { N.codificar(config, hueco); });
  var fuera = copia(voto); fuera.elecciones[12] = 99;
  assert.throws(function () { N.codificar(config, fuera); });
});
prueba('se extraen varios códigos de un texto pegado de WhatsApp', function () {
  var rnd = azar(77);
  var c1 = N.codificar(config, votoAlAzar(rnd, 0));
  var c2 = N.codificar(config, votoAlAzar(rnd, 1));
  var c3 = N.codificar(config, votoAlAzar(rnd, 2));
  var texto = '[28/12/26, 10:15:02] Enok: ' + c1 + '\n[28/12/26, 11:40:10] Carmelo: toma, mi voto ' + c2.toLowerCase() +
    '. Gracias\n\n' + c3 + c3;
  var encontrados = N.extraerCodigos(texto);
  assert.strictEqual(encontrados.length, 4);
  encontrados.forEach(function (c) { assert.ok(N.decodificar(config, c).ok, c); });
  assert.deepStrictEqual(N.extraerCodigos('aquí no hay nada'), []);
});

console.log('\nRecuento');

prueba('empate en el primer puesto: premio compartido, y el siguiente es segundo', function () {
  // 0 y 1 empatan a 4 votos; 2 tiene 3; 3 tiene 1.
  var r = N.recuento(mini, votosMini([0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 3])).x;
  assert.strictEqual(r.total, 12);
  assert.strictEqual(r.puestos.length, 3);
  assert.deepStrictEqual(r.puestos[0], { puesto: 1, votos: 4, candidatos: [0, 1], compartido: true });
  assert.deepStrictEqual(r.puestos[1], { puesto: 2, votos: 3, candidatos: [2], compartido: false });
  assert.deepStrictEqual(r.puestos[2], { puesto: 3, votos: 1, candidatos: [3], compartido: false });
});
prueba('empate en segundo y en tercer puesto', function () {
  // 5 gana con 5; 6 y 7 empatan a 2; 8, 9 y 10 empatan a 1.
  var r = N.recuento(mini, votosMini([5, 5, 5, 5, 5, 6, 6, 7, 7, 8, 9, 10])).x;
  assert.deepStrictEqual(r.puestos.map(function (p) { return p.candidatos; }), [[5], [6, 7], [8, 9, 10]]);
  assert.deepStrictEqual(r.puestos.map(function (p) { return p.votos; }), [5, 2, 1]);
  assert.deepStrictEqual(r.puestos.map(function (p) { return p.compartido; }), [false, true, true]);
});
prueba('categoría con menos de tres puestos: solo dos candidatos reciben votos', function () {
  var r = N.recuento(mini, votosMini([4, 4, 4, 4, 4, 4, 4, 9, 9, 9, 9, 9])).x;
  assert.strictEqual(r.puestos.length, 2);
  assert.deepStrictEqual(r.puestos[0], { puesto: 1, votos: 7, candidatos: [4], compartido: false });
  assert.deepStrictEqual(r.puestos[1], { puesto: 2, votos: 5, candidatos: [9], compartido: false });
});
prueba('categoría con menos de tres puestos: unanimidad (un solo puesto)', function () {
  var r = N.recuento(mini, votosMini([3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3])).x;
  assert.strictEqual(r.puestos.length, 1);
  assert.deepStrictEqual(r.puestos[0], { puesto: 1, votos: 12, candidatos: [3], compartido: false });
});
prueba('categoría con menos de tres puestos: empate total (los 12 comparten el primero)', function () {
  var r = N.recuento(mini, votosMini([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])).x;
  assert.strictEqual(r.puestos.length, 1);
  assert.strictEqual(r.puestos[0].candidatos.length, 12);
  assert.strictEqual(r.puestos[0].compartido, true);
});
prueba('categoría con menos de tres puestos: empate a dos y nadie más', function () {
  var r = N.recuento(mini, votosMini([1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2])).x;
  assert.strictEqual(r.puestos.length, 1);
  assert.deepStrictEqual(r.puestos[0].candidatos, [1, 2]);
});
prueba('como mucho hay tres puestos aunque haya más niveles de votos', function () {
  var r = N.recuento(mini, votosMini([0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 3, 4])).x;
  assert.strictEqual(r.puestos.length, 3);
  assert.deepStrictEqual(r.puestos.map(function (p) { return p.candidatos; }), [[0], [1], [2]]);
});
prueba('sin votos no hay podio, y con votos de menos se cuenta lo que hay', function () {
  assert.deepStrictEqual(N.recuento(mini, []).x.puestos, []);
  var r = N.recuento(mini, votosMini([2, 2, 5])).x;
  assert.strictEqual(r.total, 3);
  assert.deepStrictEqual(r.puestos.map(function (p) { return p.candidatos; }), [[2], [5]]);
});
prueba('si un votante aparece dos veces, cuenta solo su último voto', function () {
  var votos = [{ votante: 0, elecciones: [1] }, { votante: 0, elecciones: [2] }, { votante: 1, elecciones: [2] }];
  var r = N.recuento(mini, votos).x;
  assert.strictEqual(r.total, 2);
  assert.deepStrictEqual(r.conteo.slice(0, 3), [0, 0, 2]);
});
prueba('el recuento completo cuadra: cada categoría suma tantos votos como votantes', function () {
  var votos = N.votosDeEnsayo(config, 12345);
  var res = N.recuento(config, votos);
  config.categorias.forEach(function (cat) {
    var suma = res[cat.id].conteo.reduce(function (a, b) { return a + b; }, 0);
    assert.strictEqual(suma, 12, cat.id);
    assert.ok(res[cat.id].puestos.length >= 1 && res[cat.id].puestos.length <= 3, cat.id);
    assert.strictEqual(res[cat.id].conteo.length, N.numOpciones(config, cat));
  });
});
prueba('del código al recuento: 12 códigos reales dan el mismo resultado que los votos originales', function () {
  var votos = N.votosDeEnsayo(config, 777);
  var leidos = votos.map(function (v) { return N.decodificar(config, N.codificar(config, v)).voto; });
  assert.deepStrictEqual(N.recuento(config, leidos), N.recuento(config, votos));
});

console.log('\nMedallero');

prueba('solo cuentan las categorías de persona y los premios compartidos dan medalla a todos', function () {
  var dos = {
    versionPapeleta: 1,
    personas: config.personas,
    categorias: [
      { id: 'a', tipo: 'persona', titulo: 'A' },
      { id: 'b', tipo: 'opciones', titulo: 'B', opciones: ['uno', 'dos', 'tres'] },
      { id: 'c', tipo: 'persona', titulo: 'C', final: true }
    ]
  };
  // a: 0 y 1 comparten oro (4), 2 plata (3), 3 bronce (1).  c: 0 oro (7), 2 plata (5).
  var eleccionesA = [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 3];
  var eleccionesC = [0, 0, 0, 0, 0, 0, 0, 2, 2, 2, 2, 2];
  var votos = eleccionesA.map(function (e, i) { return { votante: i, elecciones: [e, i % 3, eleccionesC[i]] }; });
  var m = N.medallero(dos, N.recuento(dos, votos));
  assert.strictEqual(m.length, 12);
  function fila(p) { return m.filter(function (f) { return f.persona === p; })[0]; }
  assert.deepStrictEqual([fila(0).oro, fila(0).plata, fila(0).bronce], [2, 0, 0]);
  assert.deepStrictEqual([fila(1).oro, fila(1).plata, fila(1).bronce], [1, 0, 0]);
  assert.deepStrictEqual([fila(2).oro, fila(2).plata, fila(2).bronce], [0, 2, 0]);
  assert.deepStrictEqual([fila(3).oro, fila(3).plata, fila(3).bronce], [0, 0, 1]);
  assert.deepStrictEqual(m.slice(0, 4).map(function (f) { return f.persona; }), [0, 1, 2, 3]);
  assert.deepStrictEqual(m.slice(0, 4).map(function (f) { return f.posicion; }), [1, 2, 3, 4]);
  // Los ocho sin medalla empatan en la quinta posición.
  m.slice(4).forEach(function (f) { assert.strictEqual(f.posicion, 5); assert.strictEqual(f.total, 0); });
  var totalMedallas = m.reduce(function (s, f) { return s + f.total; }, 0);
  assert.strictEqual(totalMedallas, 6, 'la categoría de opciones no debe dar medallas');
});

console.log('\nEnsayo');

prueba('los votos de ensayo son 12 papeletas completas y válidas', function () {
  var votos = N.votosDeEnsayo(config, 4242);
  assert.strictEqual(votos.length, 12);
  votos.forEach(function (v, i) {
    assert.strictEqual(v.votante, i);
    assert.ok(N.decodificar(config, N.codificar(config, v)).ok);
  });
});
prueba('con semillas distintas salen ensayos distintos', function () {
  assert.notDeepStrictEqual(N.votosDeEnsayo(config, 1), N.votosDeEnsayo(config, 2));
  assert.deepStrictEqual(N.votosDeEnsayo(config, 3), N.votosDeEnsayo(config, 3));
});

console.log('\n' + (fallos ? '✘ ' + fallos + ' prueba(s) fallan' : '✔ ' + hechas + ' pruebas correctas') + '\n');
process.exit(fallos ? 1 : 0);
