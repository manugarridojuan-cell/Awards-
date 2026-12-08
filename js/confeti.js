/* ==========================================================================
   CONFETI dorado sobre un <canvas>. Dos efectos: cañonazo desde las esquinas
   de abajo y lluvia desde arriba. Con "reducir movimiento" no hace nada.
   ========================================================================== */
(function () {
  'use strict';

  var G = window.Gala = window.Gala || {};
  // Láminas de metal: cada color tiene su cara en sombra, su cara normal y su brillo.
  var TONOS = [
    ['#6e5010', '#c9a227', '#fff0b8'],
    ['#7d5f16', '#e2bf55', '#fff7da'],
    ['#5f4a1c', '#b8892a', '#f4dd8c'],
    ['#8d7f5f', '#e9dcb8', '#fffaf0'],
    ['#4a1f22', '#7a2a30', '#c9727a']
  ];
  var PESOS = [0, 0, 0, 1, 1, 1, 2, 2, 3, 4];   // sobre todo oro; algo de marfil y un toque burdeos
  var MAX = 520;

  var lienzo = null, c2d = null, piezas = [], raf = 0;
  var ancho = 0, alto = 0, dpr = 1, escala = 1, lluviaHasta = 0, lluviaRitmo = 0, ultimo = 0;

  function reducido() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function ahora() { return (window.performance && performance.now) ? performance.now() : Date.now(); }

  function medir() {
    if (!lienzo) { return; }
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    ancho = lienzo.clientWidth; alto = lienzo.clientHeight;
    lienzo.width = Math.max(1, Math.round(ancho * dpr));
    lienzo.height = Math.max(1, Math.round(alto * dpr));
    escala = Math.max(0.45, Math.min(ancho / 1920, alto / 1080));
  }

  function montar(canvas) {
    lienzo = canvas;
    c2d = canvas && canvas.getContext ? canvas.getContext('2d') : null;
    piezas = []; lluviaHasta = 0;
    medir();
  }

  function pieza(x, y, vx, vy) {
    return {
      x: x, y: y, vx: vx, vy: vy,
      w: (5 + Math.random() * 6) * escala,
      h: (10 + Math.random() * 12) * escala,
      rot: Math.random() * 6.283, vr: (Math.random() - 0.5) * 0.28,
      fase: Math.random() * 6.283, vf: 0.08 + Math.random() * 0.18,
      tono: TONOS[PESOS[Math.floor(Math.random() * PESOS.length)]],
      redonda: Math.random() < 0.22
    };
  }

  function cuadro() {
    var t = ahora(), dt = Math.min(2.5, (t - ultimo) / 16.67), i, p, n, cx;
    ultimo = t;
    raf = 0;
    if (!c2d) { return; }
    if (t < lluviaHasta && piezas.length < MAX) {
      n = Math.max(1, Math.round(lluviaRitmo * dt));
      for (i = 0; i < n; i++) {
        piezas.push(pieza(Math.random() * ancho, -20 * escala, (Math.random() - 0.5) * 3 * escala, (2 + Math.random() * 4) * escala));
      }
    }
    c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    c2d.clearRect(0, 0, ancho, alto);
    for (i = piezas.length - 1; i >= 0; i--) {
      p = piezas[i];
      p.vy += 0.33 * escala * dt;
      p.vx *= Math.pow(0.985, dt); p.vy *= Math.pow(0.985, dt);
      p.x += (p.vx + Math.sin(p.fase) * 1.1 * escala) * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt; p.fase += p.vf * dt;
      if (p.y > alto + 40 * escala) { piezas.splice(i, 1); continue; }
      cx = Math.cos(p.fase);
      c2d.save();
      c2d.translate(p.x, p.y);
      c2d.rotate(p.rot);
      c2d.scale(1, cx);
      // Al girar, la lámina pasa de la sombra al brillo, como el metal.
      c2d.globalAlpha = 0.94;
      c2d.fillStyle = Math.abs(cx) > 0.86 ? p.tono[2] : (Math.abs(cx) > 0.36 ? p.tono[1] : p.tono[0]);
      if (p.redonda) { c2d.beginPath(); c2d.arc(0, 0, p.w * 0.5, 0, 6.283); c2d.fill(); }
      else { c2d.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
      c2d.restore();
    }
    if (piezas.length || t < lluviaHasta) { raf = window.requestAnimationFrame(cuadro); }
    else { c2d.clearRect(0, 0, ancho, alto); }
  }

  function arrancar() {
    if (!raf && window.requestAnimationFrame) { ultimo = ahora(); raf = window.requestAnimationFrame(cuadro); }
  }

  /* op: { canones: nº de piezas por cañón, lluvia: milisegundos, ritmo: piezas por cuadro } */
  function lanzar(op) {
    var i, n, ang, v;
    if (!c2d || reducido()) { return; }
    op = op || {};
    n = op.canones || 0;
    for (i = 0; i < n && piezas.length < MAX; i++) {
      ang = -Math.PI / 2 + 0.52 + (Math.random() - 0.5) * 0.7;   // hacia arriba y al centro
      v = (20 + Math.random() * 22) * escala;
      piezas.push(pieza(-10, alto * 0.98, Math.cos(ang) * v, Math.sin(ang) * v));
      ang = -Math.PI / 2 - 0.52 + (Math.random() - 0.5) * 0.7;
      v = (20 + Math.random() * 22) * escala;
      piezas.push(pieza(ancho + 10, alto * 0.98, Math.cos(ang) * v, Math.sin(ang) * v));
    }
    if (op.lluvia) {
      lluviaHasta = Math.max(lluviaHasta, ahora() + op.lluvia);
      lluviaRitmo = op.ritmo || 2;
    }
    arrancar();
  }

  // Deja caer lo que ya está en el aire pero no suelta más.
  function cortarLluvia() { lluviaHasta = 0; }

  function parar() {
    piezas = []; lluviaHasta = 0;
    if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
    if (c2d) { c2d.setTransform(1, 0, 0, 1, 0, 0); c2d.clearRect(0, 0, lienzo.width, lienzo.height); }
  }

  G.Confeti = {
    montar: montar,
    medir: medir,
    lanzar: lanzar,
    cortarLluvia: cortarLluvia,
    parar: parar,
    piezas: function () { return piezas.length; }
  };
})();
