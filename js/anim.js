/* ==========================================================================
   ANIMACIÓN DE LA GALA
   Una sola coreografía y dos motores: GSAP si ha cargado desde el CDN y, si
   no, la API de animaciones del navegador (WAAPI). La gala llama siempre a
   las mismas funciones, así que se comporta igual con uno que con otro.

   Todo son animaciones de ENTRADA: el elemento ya está en su sitio y se anima
   "desde" un estado inicial. Cortar una animación deja el elemento en su
   estado final, que es lo que permite saltar y retroceder sin sorpresas.
   ========================================================================== */
(function () {
  'use strict';

  var G = window.Gala = window.Gala || {};

  // nombre -> [curva de GSAP, curva equivalente en CSS]
  var CURVAS = {
    suave:    ['power2.out',          'cubic-bezier(.22,.61,.36,1)'],
    fuerte:   ['expo.out',            'cubic-bezier(.16,1,.3,1)'],
    rebote:   ['back.out(1.7)',       'cubic-bezier(.34,1.56,.64,1)'],
    elastico: ['elastic.out(1,0.6)',  'cubic-bezier(.3,1.75,.5,1)'],
    entrada:  ['power2.in',           'cubic-bezier(.55,.06,.68,.19)'],
    lineal:   ['none',                'linear']
  };

  var activos = [];   // animaciones en marcha: { terminar: fn }
  var unidad = 1;     // píxeles por unidad de escenario (lo fija la gala al medir)

  function reducido() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function motor() {
    if (window.gsap && typeof window.gsap.from === 'function') { return 'gsap'; }
    if (typeof Element !== 'undefined' && Element.prototype.animate) { return 'waapi'; }
    return 'ninguno';
  }

  function lista(o) {
    if (!o) { return []; }
    if (o.nodeType) { return [o]; }
    return Array.prototype.slice.call(o).filter(Boolean);
  }

  function quitar(reg) {
    var i = activos.indexOf(reg);
    if (i >= 0) { activos.splice(i, 1); }
  }

  function conGsap(el, de, dur, retraso, curva) {
    var gsap = window.gsap, reg = {}, tw;
    var vars = { duration: dur, delay: retraso, ease: curva[0], overwrite: 'auto' };
    function limpiar() { gsap.set(el, { clearProps: 'transform,opacity' }); }
    if (de.opacity != null) { vars.opacity = de.opacity; }
    if (de.x) { vars.x = de.x * unidad; }
    if (de.y) { vars.y = de.y * unidad; }
    if (de.escala != null) { vars.scale = de.escala; }
    if (de.escalaX != null) { vars.scaleX = de.escalaX; }
    if (de.giro) { vars.rotation = de.giro; }
    if (de.giroX) { vars.rotationX = de.giroX; vars.transformPerspective = 900 * unidad; }
    if (de.giroY) { vars.rotationY = de.giroY; vars.transformPerspective = 900 * unidad; }
    vars.onComplete = function () { limpiar(); quitar(reg); };
    tw = gsap.from(el, vars);
    reg.terminar = function () { tw.kill(); limpiar(); };
    activos.push(reg);
  }

  function conWaapi(el, de, dur, retraso, curva) {
    var cs = window.getComputedStyle(el), k0 = {}, k1 = {}, t = [], natural, an, reg = {};
    if (de.opacity != null) { k0.opacity = de.opacity; k1.opacity = cs.opacity; }
    if (de.giroX || de.giroY) { t.push('perspective(' + (900 * unidad) + 'px)'); }
    if (de.x || de.y) { t.push('translate3d(' + ((de.x || 0) * unidad) + 'px,' + ((de.y || 0) * unidad) + 'px,0)'); }
    if (de.giro) { t.push('rotate(' + de.giro + 'deg)'); }
    if (de.giroX) { t.push('rotateX(' + de.giroX + 'deg)'); }
    if (de.giroY) { t.push('rotateY(' + de.giroY + 'deg)'); }
    if (de.escala != null) { t.push('scale(' + de.escala + ')'); }
    if (de.escalaX != null) { t.push('scaleX(' + de.escalaX + ')'); }
    if (t.length) {
      natural = cs.transform && cs.transform !== 'none' ? cs.transform : '';
      k0.transform = (natural + ' ' + t.join(' ')).trim();
      k1.transform = natural || 'none';
    }
    try {
      an = el.animate([k0, k1], { duration: Math.max(1, dur * 1000), delay: retraso * 1000, easing: curva[1], fill: 'backwards' });
    } catch (e) { return; }
    reg.terminar = function () { try { an.cancel(); } catch (e) { /* ya había terminado */ } };
    an.onfinish = function () { quitar(reg); };
    activos.push(reg);
  }

  /* Anima uno o varios elementos DESDE el estado "de" hasta como están.
     de: { opacity, x, y, escala, escalaX, giro, giroX, giroY }  (x e y en unidades de escenario)
     op: { dur (s), retraso (s), escalon (s entre elementos), ease (nombre de CURVAS) } */
  function desde(objetivo, de, op) {
    var els = lista(objetivo), m = motor(), dur, retraso, escalon, curva;
    op = op || {};
    dur = op.dur == null ? 0.7 : op.dur;
    retraso = op.retraso || 0;
    escalon = op.escalon || 0;
    curva = CURVAS[op.ease] || CURVAS.suave;
    if (m === 'ninguno' || !els.length) { return; }
    if (reducido()) {
      // Sin desplazamientos ni giros: solo un fundido corto.
      de = { opacity: 0 };
      dur = Math.min(dur, 0.3);
      curva = CURVAS.lineal;
    }
    els.forEach(function (el, i) {
      var r = retraso + i * escalon;
      if (m === 'gsap') { conGsap(el, de, dur, r, curva); } else { conWaapi(el, de, dur, r, curva); }
    });
  }

  // Cuenta de 0 hasta "hasta" dentro de un elemento (para los votos).
  function contar(el, hasta, dur, retraso) {
    var t0 = null, vivo = true, id = 0, reg = {};
    if (!el) { return; }
    if (reducido() || !window.requestAnimationFrame || hasta <= 1) { el.textContent = String(hasta); return; }
    el.textContent = '0';
    function paso(ts) {
      var p;
      if (!vivo) { return; }
      if (t0 == null) { t0 = ts + (retraso || 0) * 1000; }
      p = Math.max(0, Math.min(1, (ts - t0) / ((dur || 0.7) * 1000)));
      el.textContent = String(Math.round(hasta * (1 - Math.pow(1 - p, 3))));
      if (p < 1) { id = window.requestAnimationFrame(paso); } else { quitar(reg); }
    }
    reg.terminar = function () { vivo = false; window.cancelAnimationFrame(id); el.textContent = String(hasta); };
    activos.push(reg);
    id = window.requestAnimationFrame(paso);
  }

  // Deja todo lo que se esté moviendo en su estado final, ya.
  function terminar() {
    var l = activos.slice();
    activos.length = 0;
    l.forEach(function (reg) { reg.terminar(); });
  }

  G.Anim = {
    desde: desde,
    contar: contar,
    terminar: terminar,
    motor: motor,
    reducido: reducido,
    enMarcha: function () { return activos.length; },
    unidad: function (u) { if (u > 0) { unidad = u; } return unidad; }
  };
})();
