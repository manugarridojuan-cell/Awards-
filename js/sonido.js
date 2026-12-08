/* ==========================================================================
   SONIDO DE LA GALA
   Todo sintetizado con Web Audio: no hay archivos de audio. En iOS el sonido
   solo arranca tras un toque, así que la gala llama a desbloquear() en cada
   pulsación.
   ========================================================================== */
(function () {
  'use strict';

  var G = window.Gala = window.Gala || {};

  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  /* Monta los instrumentos sobre un AudioContext (el real o uno "offline"
     para pruebas) y devuelve las señales de la gala. */
  function crearMotor(ctx) {
    var VOLUMEN = 0.85;
    var salida = ctx.createGain(), limitador = ctx.createDynamicsCompressor();
    var sala = ctx.createConvolver(), envio = ctx.createGain();
    var buses = [], aplausos = {}, ruidoBuf;

    salida.gain.value = VOLUMEN;
    limitador.threshold.value = -9;
    limitador.knee.value = 8;
    limitador.ratio.value = 14;
    limitador.attack.value = 0.003;
    limitador.release.value = 0.18;
    salida.connect(limitador);
    limitador.connect(ctx.destination);

    // Sala: reverberación con un impulso de ruido que se apaga.
    sala.buffer = (function () {
      var sr = ctx.sampleRate, n = Math.floor(sr * 2.3), b = ctx.createBuffer(2, n, sr), c, i, d;
      for (c = 0; c < 2; c++) {
        d = b.getChannelData(c);
        for (i = 0; i < n; i++) { d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.8); }
      }
      return b;
    })();
    envio.gain.value = 0.26;
    sala.connect(envio);
    envio.connect(salida);

    ruidoBuf = (function () {
      var sr = ctx.sampleRate, n = sr * 2, b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), i;
      for (i = 0; i < n; i++) { d[i] = Math.random() * 2 - 1; }
      return b;
    })();

    // Cada señal suena por su propio bus para poder cortarla con un fundido.
    function bus(dur) {
      var g = ctx.createGain(), ahora = ctx.currentTime;
      g.gain.value = 1;
      g.connect(salida);
      g.connect(sala);
      buses = buses.filter(function (b) {
        if (b.fin < ahora) { try { b.g.disconnect(); } catch (e) { /* ya suelto */ } return false; }
        return true;
      });
      buses.push({ g: g, fin: ahora + (dur || 4) + 3 });
      return g;
    }

    function cortar(fundido) {
      var ahora = ctx.currentTime, f = fundido == null ? 0.2 : fundido;
      buses.forEach(function (b) {
        try {
          b.g.gain.cancelScheduledValues(ahora);
          b.g.gain.setValueAtTime(b.g.gain.value, ahora);
          b.g.gain.linearRampToValueAtTime(0, ahora + f);
        } catch (e) { /* bus ya cerrado */ }
        b.fin = ahora + f + 0.1;
      });
    }

    /* ---------- Instrumentos --------------------------------------------- */

    // Ruido filtrado. Sube en "ataque" segundos y luego se apaga.
    function ruido(b, t, dur, vol, tipo, f0, f1, q, ataque) {
      var src = ctx.createBufferSource(), fil = ctx.createBiquadFilter(), g = ctx.createGain();
      var a = Math.min(ataque || 0.004, dur * 0.9);
      src.buffer = ruidoBuf; src.loop = true;
      fil.type = tipo; fil.Q.value = q || 0.7;
      fil.frequency.setValueAtTime(f0, t);
      if (f1) { fil.frequency.exponentialRampToValueAtTime(f1, t + dur); }
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(fil); fil.connect(g); g.connect(b);
      src.start(t, Math.random() * 1.5);
      src.stop(t + dur + 0.05);
    }

    // Metal: sierras desafinadas con un filtro que se abre al atacar.
    function metal(b, t, nota, dur, vol) {
      var f = midi(nota), g = ctx.createGain(), fil = ctx.createBiquadFilter(), fin = t + dur;
      fil.type = 'lowpass'; fil.Q.value = 1.1;
      fil.frequency.setValueAtTime(f * 1.3, t);
      fil.frequency.linearRampToValueAtTime(Math.min(f * 6.5, 6500), t + 0.06);
      fil.frequency.exponentialRampToValueAtTime(Math.min(f * 3.2, 4200), t + Math.max(0.1, dur));
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.03);
      if (dur > 0.3) { g.gain.linearRampToValueAtTime(vol * 0.8, t + 0.2); }
      g.gain.setValueAtTime(dur > 0.3 ? vol * 0.8 : vol, fin);
      g.gain.exponentialRampToValueAtTime(0.0001, fin + 0.22);
      [-7, 6].forEach(function (cents) {
        var o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = f;
        o.detune.value = cents;
        o.connect(fil); o.start(t); o.stop(fin + 0.3);
      });
      fil.connect(g); g.connect(b);
    }
    function acorde(b, t, notas, dur, vol) { notas.forEach(function (n) { metal(b, t, n, dur, vol); }); }

    function timbal(b, t, nota, vol) {
      var f = midi(nota), o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f * 1.7, t);
      o.frequency.exponentialRampToValueAtTime(f, t + 0.07);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
      o.connect(g); g.connect(b);
      o.start(t); o.stop(t + 1);
      ruido(b, t, 0.09, vol * 0.45, 'lowpass', 1100, 300, 0.7);
    }

    function platilloEn(b, t, vol, dur) {
      ruido(b, t, dur || 2.2, vol, 'highpass', 5200, 0, 0.7);
      ruido(b, t, (dur || 2.2) * 0.6, vol * 0.6, 'bandpass', 8600, 0, 1.4);
    }

    function campana(b, t, nota, vol, largo) {
      var f = midi(nota), l = largo || 1;
      [[1, 1, 1.3], [2.76, 0.42, 0.8], [5.4, 0.22, 0.45], [8.93, 0.1, 0.25]].forEach(function (p) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = f * p[0];
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol * p[1], t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t + p[2] * l);
        o.connect(g); g.connect(b);
        o.start(t); o.stop(t + p[2] * l + 0.05);
      });
    }

    // Redoble de caja: una sola fuente de ruido y una ganancia con un pulso por golpe.
    function cajaEn(b, t, dur, vol0, vol1) {
      var src = ctx.createBufferSource(), fil = ctx.createBiquadFilter(), g = ctx.createGain();
      var cuerpo = ctx.createOscillator(), gc = ctx.createGain();
      var tt = t, p, v, paso, par = 0;
      src.buffer = ruidoBuf; src.loop = true;
      fil.type = 'highpass'; fil.frequency.value = 1100; fil.Q.value = 0.6;
      cuerpo.type = 'triangle'; cuerpo.frequency.value = 196;
      g.gain.setValueAtTime(0.0001, t);
      gc.gain.setValueAtTime(0.0001, t);
      while (tt < t + dur - 0.03) {
        p = (tt - t) / dur;
        v = (vol0 + (vol1 - vol0) * p * p) * (par % 2 ? 0.72 : 1);
        g.gain.setValueAtTime(v, tt);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v * 0.07), tt + 0.027);
        gc.gain.setValueAtTime(v * 0.5, tt);
        gc.gain.exponentialRampToValueAtTime(Math.max(0.0002, v * 0.03), tt + 0.022);
        paso = 0.046 - 0.014 * p;      // el redoble se aprieta según avanza
        tt += paso; par++;
      }
      g.gain.setValueAtTime(0.0001, t + dur);
      gc.gain.setValueAtTime(0.0001, t + dur);
      src.connect(fil); fil.connect(g); g.connect(b);
      cuerpo.connect(gc); gc.connect(b);
      src.start(t); src.stop(t + dur + 0.05);
      cuerpo.start(t); cuerpo.stop(t + dur + 0.05);
    }

    // Aplauso: muchas palmadas sueltas repartidas a lo largo de "dur" segundos.
    function bufferAplauso(dur) {
      var clave = Math.round(dur * 2), sr, n, b, c, d, k, palmadas, ini, largo, amp, j, pos;
      if (aplausos[clave]) { return aplausos[clave]; }
      sr = ctx.sampleRate; n = Math.floor(sr * dur); b = ctx.createBuffer(2, n, sr);
      palmadas = Math.floor(dur * 130);
      for (c = 0; c < 2; c++) {
        d = b.getChannelData(c);
        for (k = 0; k < palmadas; k++) {
          // Más densidad al principio, luego se va apagando.
          pos = Math.pow(Math.random(), 1.6);
          ini = Math.floor(pos * (n - sr * 0.05));
          largo = Math.floor(sr * (0.006 + Math.random() * 0.012));
          amp = (0.25 + Math.random() * 0.75) * (1 - pos * 0.75);
          for (j = 0; j < largo && ini + j < n; j++) {
            d[ini + j] += (Math.random() * 2 - 1) * amp * Math.exp(-j / (largo * 0.3));
          }
        }
      }
      aplausos[clave] = b;
      return b;
    }
    function aplausoEn(b, t, dur, vol) {
      var src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = bufferAplauso(dur);
      bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 0.55;
      hp.type = 'highpass'; hp.frequency.value = 600;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.25);
      g.gain.setValueAtTime(vol, t + dur * 0.55);
      g.gain.linearRampToValueAtTime(0.0001, t + dur);
      src.connect(bp); bp.connect(hp); hp.connect(g); g.connect(b);
      src.start(t); src.stop(t + dur + 0.05);
    }

    function soplo(b, t, dur, vol) { ruido(b, t, dur, vol, 'bandpass', 320, 3600, 0.9, dur * 0.65); }

    /* ---------- Señales de la gala --------------------------------------- */

    var C = {};

    // Apertura (~8 s): cuatro acordes que suben hasta el título.
    C.apertura = function () {
      var b = bus(9), t = ctx.currentTime + 0.05;
      cajaEn(b, t, 1.7, 0.02, 0.1);
      timbal(b, t, 36, 0.55);
      acorde(b, t, [48, 55, 60, 64], 1.65, 0.05); metal(b, t, 67, 1.65, 0.07);
      timbal(b, t + 1.8, 44, 0.5);
      acorde(b, t + 1.8, [44, 51, 56, 60, 63], 1.25, 0.05); metal(b, t + 1.8, 68, 1.25, 0.075);
      timbal(b, t + 3.2, 46, 0.55);
      acorde(b, t + 3.2, [46, 53, 58, 62, 65], 1.25, 0.055); metal(b, t + 3.2, 70, 1.25, 0.08);
      ruido(b, t + 3.5, 1.15, 0.16, 'highpass', 4500, 0, 0.7, 1.05);
      timbal(b, t + 4.6, 36, 0.8);
      platilloEn(b, t + 4.6, 0.26, 2.8);
      acorde(b, t + 4.6, [36, 48, 55, 60, 64, 67], 3.1, 0.055);
      metal(b, t + 4.6, 72, 3.1, 0.085); metal(b, t + 4.6, 76, 3.1, 0.06);
      timbal(b, t + 5.4, 43, 0.5); timbal(b, t + 5.8, 43, 0.55); timbal(b, t + 6.2, 36, 0.75);
    };

    // Segunda pantalla de la apertura: tres campanadas suaves.
    C.aviso = function () {
      var b = bus(4), t = ctx.currentTime + 0.03;
      campana(b, t, 67, 0.12, 1.4); campana(b, t + 0.9, 72, 0.12, 1.4); campana(b, t + 1.8, 76, 0.14, 1.8);
    };

    // Tarjeta de título de un premio: soplo, golpe y dos notas.
    C.titulo = function () {
      var b = bus(3), t = ctx.currentTime + 0.03;
      soplo(b, t, 0.55, 0.2);
      timbal(b, t + 0.38, 36, 0.6);
      acorde(b, t + 0.38, [48, 55], 0.5, 0.05);
      metal(b, t + 0.38, 67, 0.22, 0.07); metal(b, t + 0.62, 72, 0.7, 0.075);
    };

    // Tarjeta del premio final: más larga y sin resolver, para dejar tensión.
    C.tituloFinal = function () {
      var b = bus(7), t = ctx.currentTime + 0.03;
      soplo(b, t, 0.8, 0.22);
      cajaEn(b, t + 0.2, 3.6, 0.02, 0.12);
      timbal(b, t + 0.5, 41, 0.7);
      acorde(b, t + 0.5, [41, 53, 57, 60, 65], 1.5, 0.05); metal(b, t + 0.5, 69, 1.5, 0.07);
      timbal(b, t + 2.1, 43, 0.75);
      acorde(b, t + 2.1, [43, 55, 59, 62, 67], 2.6, 0.055); metal(b, t + 2.1, 74, 2.6, 0.08);
      platilloEn(b, t + 2.1, 0.16, 2.6);
    };

    // Un candidato o una fila que aparece: toque breve que sube con "i".
    C.tic = function (i) {
      var b = bus(1), t = ctx.currentTime + 0.01, escala = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96, 98];
      campana(b, t, escala[(i || 0) % escala.length], 0.12, 0.35);
    };

    // Tercer y segundo puesto.
    C.revelar = function (puesto) {
      var b = bus(3), t = ctx.currentTime + 0.02, alto = puesto === 2;
      soplo(b, t, 0.3, 0.12);
      timbal(b, t + 0.12, alto ? 38 : 36, 0.5);
      campana(b, t + 0.12, alto ? 84 : 79, 0.16, 1.2);
      acorde(b, t + 0.12, alto ? [50, 57, 62, 66] : [48, 55, 60, 64], 0.55, 0.04);
    };

    // Redoble antes de abrir el sobre. Con "largo", además, una nota que sube.
    C.redoble = function (dur, largo) {
      var b = bus(dur + 1), t = ctx.currentTime + 0.02, o, g, fil;
      cajaEn(b, t, dur, 0.06, 0.5);
      if (largo) {
        o = ctx.createOscillator(); g = ctx.createGain(); fil = ctx.createBiquadFilter();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(82, t);
        o.frequency.exponentialRampToValueAtTime(330, t + dur);
        fil.type = 'lowpass'; fil.frequency.setValueAtTime(300, t);
        fil.frequency.exponentialRampToValueAtTime(2600, t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.09, t + dur);
        g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.04);
        o.connect(fil); fil.connect(g); g.connect(b);
        o.start(t); o.stop(t + dur + 0.1);
        timbal(b, t, 36, 0.5);
        timbal(b, t + dur * 0.5, 36, 0.55); timbal(b, t + dur * 0.75, 36, 0.65); timbal(b, t + dur * 0.9, 36, 0.75);
      }
    };

    // El sobre se abre.
    C.platillo = function () {
      var b = bus(3), t = ctx.currentTime + 0.01;
      platilloEn(b, t, 0.3, 2.2);
      timbal(b, t, 36, 0.85);
    };

    // Ganador (~3,5 s): tres notas de llamada, arpegio y acorde mantenido.
    C.fanfarria = function () {
      var b = bus(5), t = ctx.currentTime + 0.03;
      [0, 0.13, 0.26].forEach(function (d) { metal(b, t + d, 67, 0.09, 0.1); metal(b, t + d, 55, 0.09, 0.06); });
      timbal(b, t + 0.4, 36, 0.7);
      metal(b, t + 0.4, 72, 0.26, 0.1); metal(b, t + 0.4, 60, 0.26, 0.06);
      metal(b, t + 0.7, 76, 0.26, 0.1); metal(b, t + 0.7, 64, 0.26, 0.06);
      metal(b, t + 1.0, 79, 0.26, 0.1); metal(b, t + 1.0, 67, 0.26, 0.06);
      timbal(b, t + 1.3, 36, 0.9);
      platilloEn(b, t + 1.3, 0.24, 2.4);
      acorde(b, t + 1.3, [48, 60, 64, 67, 72], 2.0, 0.055);
      metal(b, t + 1.3, 84, 2.0, 0.1);
      timbal(b, t + 1.9, 43, 0.5); timbal(b, t + 2.2, 36, 0.7);
    };

    // Balón de Playa (~9 s): la fanfarria anterior, un puente y un final grande.
    C.fanfarriaFinal = function () {
      var b = bus(11), t = ctx.currentTime + 0.03;
      [0, 0.15, 0.3].forEach(function (d) { metal(b, t + d, 67, 0.1, 0.1); metal(b, t + d, 55, 0.1, 0.06); });
      timbal(b, t + 0.46, 36, 0.8);
      platilloEn(b, t + 0.46, 0.22, 2);
      metal(b, t + 0.46, 72, 0.34, 0.1); metal(b, t + 0.46, 60, 0.34, 0.06);
      metal(b, t + 0.84, 76, 0.34, 0.1); metal(b, t + 0.84, 64, 0.34, 0.06);
      metal(b, t + 1.22, 79, 0.34, 0.1); metal(b, t + 1.22, 67, 0.34, 0.06);
      acorde(b, t + 1.6, [48, 60, 64, 67], 0.95, 0.055); metal(b, t + 1.6, 84, 0.95, 0.1);
      timbal(b, t + 1.6, 36, 0.8);
      // Puente: fa y sol.
      timbal(b, t + 2.7, 41, 0.75);
      acorde(b, t + 2.7, [41, 53, 57, 60, 65], 1.05, 0.055);
      metal(b, t + 2.7, 81, 0.5, 0.09); metal(b, t + 3.22, 84, 0.5, 0.09);
      timbal(b, t + 3.85, 43, 0.75);
      acorde(b, t + 3.85, [43, 55, 59, 62, 67], 1.15, 0.055);
      metal(b, t + 3.85, 86, 0.55, 0.095); metal(b, t + 4.42, 83, 0.55, 0.095);
      cajaEn(b, t + 3.85, 1.2, 0.08, 0.42);
      // Final.
      timbal(b, t + 5.1, 36, 1);
      platilloEn(b, t + 5.1, 0.3, 3.4);
      acorde(b, t + 5.1, [36, 48, 55, 60, 64, 67, 72], 3.7, 0.05);
      metal(b, t + 5.1, 84, 3.7, 0.09); metal(b, t + 5.1, 88, 3.7, 0.07);
      timbal(b, t + 5.9, 43, 0.6); timbal(b, t + 6.25, 43, 0.65); timbal(b, t + 6.6, 36, 0.95);
      platilloEn(b, t + 6.6, 0.22, 2.4);
      campana(b, t + 6.6, 96, 0.1, 2);
    };

    C.aplauso = function (dur, vol) {
      var b = bus(dur + 1);
      aplausoEn(b, ctx.currentTime + 0.05, dur, vol == null ? 0.5 : vol);
    };

    // Latidos del premio final. Se oyen en altavoces pequeños gracias al chasquido.
    C.latidos = function (n, intervalo) {
      var b = bus(n * intervalo + 1), t = ctx.currentTime + 0.03, i;
      function golpe(tt, vol, f) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f * 1.8, tt);
        o.frequency.exponentialRampToValueAtTime(f, tt + 0.09);
        g.gain.setValueAtTime(0.0001, tt);
        g.gain.linearRampToValueAtTime(vol, tt + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.3);
        o.connect(g); g.connect(b);
        o.start(tt); o.stop(tt + 0.35);
        ruido(b, tt, 0.06, vol * 0.3, 'lowpass', 500, 150, 0.7);
      }
      for (i = 0; i < n; i++) {
        golpe(t + i * intervalo, 0.8, 62);
        golpe(t + i * intervalo + 0.22, 0.55, 52);
      }
    };

    // Medallero: podio final.
    C.medalla = function (puesto) {
      var b = bus(3), t = ctx.currentTime + 0.02, nota = puesto === 1 ? 84 : (puesto === 2 ? 79 : 76);
      timbal(b, t, 36, 0.55);
      campana(b, t, nota, 0.16, 1.3);
      acorde(b, t, puesto === 1 ? [48, 60, 64, 67, 72] : [48, 55, 60, 64], puesto === 1 ? 1.4 : 0.5, 0.045);
      if (puesto === 1) { platilloEn(b, t, 0.2, 2); metal(b, t, 84, 1.4, 0.08); }
    };

    // Cierre (~7 s): cadencia tranquila con campanas.
    C.cierre = function () {
      var b = bus(9), t = ctx.currentTime + 0.05;
      timbal(b, t, 41, 0.55);
      acorde(b, t, [41, 53, 57, 60, 65], 1.3, 0.045); metal(b, t, 69, 1.3, 0.06);
      timbal(b, t + 1.45, 43, 0.55);
      acorde(b, t + 1.45, [43, 55, 59, 62, 67], 1.3, 0.045); metal(b, t + 1.45, 71, 1.3, 0.06);
      timbal(b, t + 2.9, 36, 0.8);
      platilloEn(b, t + 2.9, 0.2, 3);
      acorde(b, t + 2.9, [36, 48, 55, 60, 64, 67], 3.6, 0.045); metal(b, t + 2.9, 72, 3.6, 0.07);
      [84, 88, 91, 96].forEach(function (n, i) { campana(b, t + 3.1 + i * 0.28, n, 0.1, 2); });
    };

    C.cortar = cortar;
    C.volumen = function (v) {
      var ahora = ctx.currentTime;
      salida.gain.cancelScheduledValues(ahora);
      salida.gain.setValueAtTime(salida.gain.value, ahora);
      salida.gain.linearRampToValueAtTime(v ? VOLUMEN : 0, ahora + 0.08);
    };
    return C;
  }

  /* ---------- Sonido en directo ------------------------------------------ */

  var ctx = null, motorVivo = null, silenciado = false;
  var SENALES = ['apertura', 'aviso', 'titulo', 'tituloFinal', 'tic', 'revelar', 'redoble', 'platillo',
    'fanfarria', 'fanfarriaFinal', 'aplauso', 'latidos', 'medalla', 'cierre'];

  // Hay que llamarlo dentro de un toque o una tecla: crea o reanuda el audio.
  function desbloquear() {
    var AC = window.AudioContext || window.webkitAudioContext, vacio, src;
    if (!AC) { return; }
    try {
      // En iOS, que el conmutador de silencio del lateral no calle la gala.
      if (navigator.audioSession) { navigator.audioSession.type = 'playback'; }
    } catch (e) { /* no disponible */ }
    try {
      if (!ctx) {
        ctx = new AC();
        motorVivo = crearMotor(ctx);
        if (silenciado) { motorVivo.volumen(false); }
        // Un sonido vacío dentro del toque termina de desbloquear iOS antiguos.
        vacio = ctx.createBuffer(1, 1, 22050);
        src = ctx.createBufferSource();
        src.buffer = vacio; src.connect(ctx.destination); src.start(0);
      }
      if (ctx.state !== 'running' && ctx.resume) { ctx.resume(); }
    } catch (e) { /* sin audio: la gala sigue muda */ }
  }

  var Sonido = {
    desbloquear: desbloquear,
    crearMotor: crearMotor,
    listo: function () { return !!(ctx && ctx.state === 'running'); },
    silenciado: function () { return silenciado; },
    silenciar: function (si) {
      silenciado = !!si;
      if (motorVivo) { try { motorVivo.volumen(!silenciado); } catch (e) { /* sin audio */ } }
    },
    cortar: function (fundido) {
      if (motorVivo) { try { motorVivo.cortar(fundido); } catch (e) { /* sin audio */ } }
    }
  };
  SENALES.forEach(function (nombre) {
    Sonido[nombre] = function () {
      // Si el audio no está en marcha no se programa nada: evita que todo
      // suene de golpe cuando se reanude.
      if (!motorVivo || !ctx || ctx.state !== 'running') { return; }
      try { motorVivo[nombre].apply(null, arguments); } catch (e) { /* un fallo de sonido no para la gala */ }
    };
  });

  G.Sonido = Sonido;
})();
