/* ==========================================================================
   GALA (16:9, para proyectar)

   La gala es una lista de ESCENAS y cada escena tiene uno o varios PASOS.
   Un paso es lo que ocurre con un toque. Cada paso es una lista de momentos
   [milisegundos, función(animado)]: la función deja la pantalla en su estado
   y, solo si "animado" es true, añade animación y sonido.

   Gracias a eso, saltar un paso o volver atrás consiste en ejecutar las
   mismas funciones con animado = false: la pantalla queda siempre igual que
   si se hubiera visto entera.
   ========================================================================== */
(function () {
  'use strict';

  var G = window.Gala, N = window.GalaNucleo, U = G.util, esc = U.esc;
  var Anim = G.Anim, Sonido = G.Sonido, Confeti = G.Confeti;

  var ANCHO = 1920, ALTO = 1080;
  var GSAP_URL = 'https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js';
  var CLAVE_SESION = 'gala:sesion';
  var PAUSA_TOQUES = 320;                 // ms mínimos entre dos avances
  var CADUCA_SESION = 3 * 60 * 60 * 1000; // la gala se retoma donde iba si se recarga en menos de 3 h

  var ICONOS = {
    salir: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    atras: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    sonido: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/></svg>',
    mudo: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9.5l5 5M22 9.5l-5 5"/></svg>',
    completa: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>'
  };

  // GSAP se pide solo al entrar en la gala y sin bloquear nada: si no llega
  // (sin conexión, CDN caído), js/anim.js usa el motor del navegador.
  function cargarGsap() {
    var s;
    if (window.gsap || document.querySelector('script[data-gsap]')) { return; }
    s = document.createElement('script');
    s.src = GSAP_URL;
    s.async = true;
    s.setAttribute('data-gsap', '');
    document.head.appendChild(s);
  }

  /* ---------- Piezas de HTML ---------------------------------------------- */

  function palabras(texto) {
    return String(texto).split(/\s+/).filter(Boolean).map(function (p) {
      return '<span class="pal oculto">' + esc(p) + '</span>';
    }).join(' ');
  }
  function dosCifras(n) { return (n < 10 ? '0' : '') + n; }
  function claseGrupo(n) { return n >= 7 ? 'g-7' : (n >= 4 ? 'g-4' : 'g-' + n); }
  function claseTexto(t) {
    var n = String(t).length;
    return n > 110 ? 't-xl' : (n > 60 ? 't-l' : (n > 28 ? 't-m' : ''));
  }
  function ver(x) {
    if (!x) { return; }
    if (x.nodeType) { x.classList.remove('oculto'); return; }
    Array.prototype.forEach.call(x, function (el) { el.classList.remove('oculto'); });
  }

  function candidato(o) {
    if (o.tipo === 'persona') {
      return '<div class="gc gc--persona">' + U.medallon(o.persona) + '<span class="gc-nombre">' + esc(o.texto) + '</span></div>';
    }
    if (o.tipo === 'imagen') {
      return '<div class="gc gc--imagen">' + U.fotoOpcion(o) + (o.texto ? '<span class="gc-pie">' + esc(o.texto) + '</span>' : '') + '</div>';
    }
    return '<div class="gc gc--texto ' + claseTexto(o.texto) + '">' + esc(o.texto) + '</div>';
  }

  function sobre() {
    return '<div class="sobre">' +
      '<div class="sobre-fondo"></div>' +
      '<div class="sobre-solapa"></div>' +
      '<div class="sobre-carta">' + U.emblema() + '</div>' +
      '<div class="sobre-frente"></div>' +
      '<div class="sobre-sello">' + U.emblema() + '</div>' +
    '</div>';
  }

  /* ---------- Escenas ------------------------------------------------------ */

  function escenaTelon(cfg) {
    return {
      clase: 'escena--telon',
      html: '<div class="g-centro">' +
          '<div class="telon-emblema a">' + U.emblema() + '</div>' +
          '<p class="g-kicker a">' + U.tituloGala() + '</p>' +
          '<p class="telon-toca a"><span>Toca la pantalla para empezar</span></p>' +
          '<p class="telon-nota a">Sube el volumen · un toque avanza · la flecha vuelve atrás</p>' +
        '</div>',
      pasos: [{
        momentos: function (c) {
          return [[0, function (a) {
            c.luz('oscuro');
            c.telon('cerrado', a);
            if (a) { Anim.desde(c.qa('.a'), { opacity: 0, y: 26 }, { dur: 1, escalon: 0.16 }); }
          }]];
        }
      }]
    };
  }

  function escenaApertura(cfg) {
    var titulo = String(cfg.nombreGala), g = cfg.gala || {};
    var lineas = (g.apertura || []).map(function (l) { return '<p class="oculto">' + esc(l) + '</p>'; }).join('');
    var pasos = [{
      momentos: function (c) {
        var pals = c.qa('.ap-titulo .pal');
        var escalon = pals.length > 1 ? Math.min(0.7, 1.4 / (pals.length - 1)) : 0;
        return [
          [0, function (a) {
            c.luz('normal');
            c.telon('abrir', a);
            ver(c.q('.ap-emblema'));
            if (a) {
              Sonido.apertura();
              Anim.desde(c.q('.ap-emblema'), { opacity: 0, escala: 0.62, y: 70 }, { dur: 1.7, ease: 'fuerte' });
            }
          }],
          [1800, function (a) {
            ver(c.q('.ap-kicker')); ver(pals);
            if (a) {
              Anim.desde(c.q('.ap-kicker'), { opacity: 0, y: -18 }, { dur: 0.8 });
              Anim.desde(pals, { opacity: 0, y: 80, giroX: -75 }, { dur: 1.1, escalon: escalon, ease: 'fuerte' });
            }
          }],
          [4600, function (a) {
            c.luz('climax');
            ver(c.q('.ap-linea')); ver(c.q('.ap-lema'));
            if (a) {
              c.destello();
              c.oro();
              Anim.desde(c.q('.ap-linea'), { escalaX: 0, opacity: 0 }, { dur: 1.1, ease: 'fuerte' });
              Anim.desde(c.q('.ap-lema'), { opacity: 0, y: 26 }, { dur: 1.1, retraso: 0.25 });
            }
          }]
        ];
      }
    }];
    if (lineas) {
      pasos.push({
        momentos: function (c) {
          return [[0, function (a) {
            var ps = c.qa('.ap-lineas p');
            c.luz('normal');
            c.el.classList.add('paso-2');
            ver(ps);
            if (a) {
              Sonido.aviso();
              Anim.desde(ps, { opacity: 0, y: 26 }, { dur: 0.9, escalon: 0.9 });
            }
          }]];
        }
      });
    }
    return {
      clase: 'escena--apertura',
      html: '<div class="g-rayos"></div>' +
        '<div class="g-centro">' +
          '<div class="ap-emblema oculto">' + U.emblema() + '</div>' +
          '<p class="g-kicker ap-kicker oculto">' + (cfg.edicion ? 'Edición ' + esc(cfg.edicion) : 'La gala') + '</p>' +
          '<h1 class="ap-titulo' + (titulo.length > 18 ? ' largo' : '') + '">' + palabras(titulo) + '</h1>' +
          '<div class="ap-linea oculto"></div>' +
          '<div class="ap-pie">' +
            '<p class="ap-lema oculto">' + esc(g.lema || '') + '</p>' +
            '<div class="ap-lineas">' + lineas + '</div>' +
          '</div>' +
        '</div>',
      pasos: pasos
    };
  }

  // Tarjeta de título de un premio. Tres composiciones que se van turnando.
  function escenaTitulo(cfg, cat, n, total) {
    var comp = cat.final ? 'a' : ['a', 'b', 'c'][(n - 1) % 3];
    var largo = String(cat.titulo).length;
    var tl = largo > 22 ? 'tl-3' : (largo > 14 ? 'tl-2' : '');
    var lado = comp === 'c' ? 1 : -1;
    return {
      clase: 'escena--titulo comp-' + comp + (cat.final ? ' es-final' : ''),
      html: (cat.final ? '<div class="g-rayos"></div>' : '<div class="tit-num oculto" aria-hidden="true">' + dosCifras(n) + '</div>') +
        '<div class="tit-bloque">' +
          (cat.final ? '<div class="tit-emblema oculto">' + U.emblema() + '</div>' : '') +
          '<p class="g-kicker tit-kicker oculto">' + (cat.final ? 'El último premio de la noche' : 'Premio ' + n + ' de ' + total) + '</p>' +
          '<h1 class="tit-titulo ' + tl + '">' + palabras(cat.titulo) + '</h1>' +
          '<div class="tit-linea oculto"></div>' +
          (cat.subtitulo ? '<p class="tit-sub oculto">' + esc(cat.subtitulo) + '</p>' : '') +
          (cat.frase ? '<p class="tit-frase oculto">' + esc(cat.frase) + '</p>' : '') +
        '</div>',
      pasos: [{
        momentos: function (c) {
          return [
            [0, function (a) {
              c.luz(cat.final ? 'tension' : 'normal');
              ver(c.q('.tit-num')); ver(c.q('.tit-kicker')); ver(c.q('.tit-emblema'));
              if (a) {
                c.barrido();
                if (cat.final) { Sonido.tituloFinal(); } else { Sonido.titulo(); }
                Anim.desde(c.q('.tit-num'), { opacity: 0 }, { dur: 1.8 });
                Anim.desde(c.q('.tit-emblema'), { opacity: 0, escala: 0.62, y: 50 }, { dur: 1.3, ease: 'fuerte' });
                Anim.desde(c.q('.tit-kicker'), { opacity: 0, x: 40 * lado }, { dur: 0.7 });
              }
            }],
            [280, function (a) {
              var pals = c.qa('.tit-titulo .pal');
              ver(pals);
              if (a) { Anim.desde(pals, { opacity: 0, y: 70, giroX: -70 }, { dur: 0.95, escalon: 0.09, ease: 'fuerte' }); }
            }],
            [cat.final ? 2100 : 950, function (a) {
              ver(c.q('.tit-linea')); ver(c.q('.tit-sub'));
              if (a) {
                Anim.desde(c.q('.tit-linea'), { escalaX: 0 }, { dur: 0.8, ease: 'fuerte' });
                Anim.desde(c.q('.tit-sub'), { opacity: 0, y: 16 }, { dur: 0.7, retraso: 0.15 });
              }
            }],
            [cat.final ? 3000 : 1750, function (a) {
              ver(c.q('.tit-frase'));
              if (a) { Anim.desde(c.q('.tit-frase'), { opacity: 0, y: 26 }, { dur: 1 }); }
            }]
          ];
        }
      }]
    };
  }

  // Solo antes del premio final: los candidatos, uno a uno.
  function escenaCandidatos(cfg, cat) {
    var ops = N.opcionesDe(cfg, cat), columnas = Math.ceil(ops.length / 2);
    return {
      clase: 'escena--candidatos',
      html: '<header class="cab-escena"><p class="g-kicker">' + esc(cat.titulo) + '</p>' +
          '<h2>Los candidatos</h2><div class="cab-linea"></div></header>' +
        '<div class="cands-muro" style="grid-template-columns:repeat(' + columnas + ',1fr)">' +
          ops.map(function (o) { return '<div class="oculto muro-celda">' + candidato(o) + '</div>'; }).join('') +
        '</div>',
      pasos: [{
        momentos: function (c) {
          var celdas = c.qa('.muro-celda'), ms = [[0, function (a) {
            c.luz('tension');
            if (a) { Anim.desde(c.qa('.cab-escena > *'), { opacity: 0, y: -24 }, { dur: 0.7, escalon: 0.08 }); }
          }]];
          Array.prototype.forEach.call(celdas, function (celda, i) {
            ms.push([450 + i * 230, function (a) {
              ver(celda);
              if (a) {
                Sonido.tic(i);
                Anim.desde(celda, { opacity: 0, escala: 0.5, y: 30 }, { dur: 0.6, ease: 'rebote' });
              }
            }]);
          });
          return ms;
        }
      }]
    };
  }

  function escenaPodio(cfg, cat, res, n, total) {
    var ops = N.opcionesDe(cfg, cat), puestos = res.puestos, g = cfg.gala || {};
    var p1 = puestos[0], p2 = puestos[1], p3 = puestos[2];
    var esPersona = cat.tipo === 'persona';
    var hayFotos = !esPersona && ops.some(function (o) { return o.tipo === 'imagen'; });
    var final = !!cat.final;
    var ETQ = { 1: ['Oro', 'Premio compartido'], 2: ['Plata', 'Plata compartida'], 3: ['Bronce', 'Bronce compartido'] };
    var NOMBRE = { 2: 'Segundo puesto', 3: 'Tercer puesto' };

    function bloque(p) {
      var etq = p.puesto === 1 && final
        ? (p.compartido ? esc(cat.titulo) + ' compartido' : esc(cat.titulo) + (cfg.edicion ? ' ' + esc(cfg.edicion) : ''))
        : ETQ[p.puesto][p.compartido ? 1 : 0];
      return '<p class="puesto-etq">' + etq + '</p>' +
        '<div class="puesto-cands ' + claseGrupo(p.candidatos.length) + '">' +
          p.candidatos.map(function (i) { return candidato(ops[i]); }).join('') +
        '</div>' +
        '<p class="puesto-votos">' + (p.compartido ? 'Empate a ' : '') + '<b data-votos="' + p.votos + '">' + p.votos + '</b> ' +
          (p.votos === 1 ? 'voto' : 'votos') + '</p>';
    }
    function lateral(p) {
      return '<section class="puesto puesto--' + p.puesto + '">' +
        '<div class="puesto-fantasma"><div class="fantasma-aro">' + p.puesto + '</div>' +
          '<div class="fantasma-etq">' + NOMBRE[p.puesto] + '</div></div>' +
        '<div class="puesto-contenido">' + bloque(p) + '</div></section>';
    }

    var html =
      '<div class="g-rayos podio-rayos"></div>' +
      '<header class="cab-escena"><p class="g-kicker">' + (final ? 'El último premio de la noche' : 'Premio ' + n + ' de ' + total) + '</p>' +
        '<h2 class="oro">' + esc(cat.titulo) + '</h2><div class="cab-linea"></div></header>' +
      (final ? '<div class="final-suspense"><p class="g-kicker">El último sobre</p>' +
        '<p class="fs-texto">' + esc(g.textoSobre || 'Y el premio es para…') + '</p></div>' : '') +
      '<div class="podio-zona">' +
        (p2 ? lateral(p2) : '') +
        '<section class="puesto puesto--1">' +
          '<div class="sobre-zona">' + sobre() + '<p class="sobre-pie oculto">' + esc(g.textoSobre || 'Y el premio es para…') + '</p></div>' +
          '<div class="puesto-contenido">' + (final ? '<div class="ganador-trofeo">' + U.emblema() + '</div>' : '') + bloque(p1) + '</div>' +
        '</section>' +
        (p3 ? lateral(p3) : '') +
      '</div>';

    function animarBloque(el, grande) {
      var votos = el.querySelector('.puesto-votos b');
      Anim.desde(el.querySelector('.puesto-etq'), { opacity: 0, y: -16 }, { dur: 0.5 });
      Anim.desde(el.querySelector('.ganador-trofeo'), { opacity: 0, escala: 0.62, y: 50 }, { dur: 1.2, ease: 'fuerte' });
      Anim.desde(el.querySelectorAll('.gc'), { opacity: 0, escala: grande ? 0.3 : 0.55, y: 34 },
        { dur: grande ? 1.1 : 0.8, ease: grande ? 'elastico' : 'rebote', escalon: 0.14 });
      Anim.desde(el.querySelector('.puesto-votos'), { opacity: 0, y: 16 }, { dur: 0.6, retraso: grande ? 0.7 : 0.45 });
      Anim.contar(votos, parseInt(votos.getAttribute('data-votos'), 10), 0.8, grande ? 0.7 : 0.45);
    }

    function entrada(c) {
      return [[0, function (a) {
        c.luz('normal');
        if (a) {
          Anim.desde(c.qa('.cab-escena > *'), { opacity: 0, y: -24 }, { dur: 0.7, escalon: 0.08 });
          // Se animan los interiores: .puesto ya tiene su propia transición de opacidad.
          Anim.desde(c.qa('.puesto-fantasma, .sobre-zona'), { opacity: 0, y: 44 }, { dur: 0.8, escalon: 0.12 });
        }
      }]];
    }

    function revelar(c, p, t0) {
      return [[t0, function (a) {
        var el = c.q('.puesto--' + p.puesto);
        el.classList.add('revelado');
        if (a) { Sonido.revelar(p.puesto); animarBloque(el, false); }
      }]];
    }

    function ganador(c, t0) {
      var el = c.q('.puesto--1'), env = c.q('.sobre');
      function descubrir(a) {
        c.el.classList.remove('fase-latido'); c.el.classList.remove('fase-redoble');
        c.el.classList.add('ganado');
        env.classList.remove('temblando'); env.classList.add('abierto');
        el.classList.add('revelado');
        c.luz('climax');
        if (a) {
          c.destello();
          c.oro();
          animarBloque(el, true);
          if (final) {
            Confeti.lanzar({ canones: 150, lluvia: 9000, ritmo: 3 });
            Sonido.fanfarriaFinal(); Sonido.aplauso(11, 0.55);
          } else {
            Confeti.lanzar({ canones: 85, lluvia: 1600, ritmo: 2 });
            Sonido.fanfarria(); Sonido.aplauso(5.5, 0.45);
          }
        }
      }
      if (!final) {
        return [
          [t0, function (a) {
            c.el.classList.add('fase-redoble');
            c.luz('tension');
            ver(c.q('.sobre-pie'));
            if (a) {
              env.classList.add('temblando');
              Sonido.redoble(2.7, false);
              Anim.desde(c.q('.sobre-pie'), { opacity: 0, y: 18 }, { dur: 0.6 });
            }
          }],
          [t0 + 2700, function (a) {
            env.classList.remove('temblando'); env.classList.add('abierto');
            if (a) { Sonido.platillo(); }
          }],
          [t0 + 3450, descubrir],
          [t0 + 5200, function () { /* fin del tramo protegido */ }]
        ];
      }
      // Premio final: latidos, redoble largo, un silencio y, entonces sí, el sobre.
      return [
        [t0, function (a) {
          c.el.classList.add('fase-latido');
          c.luz('oscuro');
          if (a) {
            Sonido.latidos(4, 0.85);
            Anim.desde(c.q('.final-suspense'), { opacity: 0, y: -20 }, { dur: 1 });
          }
        }],
        [t0 + 3400, function (a) {
          c.el.classList.remove('fase-latido'); c.el.classList.add('fase-redoble');
          c.luz('tension');
          if (a) { env.classList.add('temblando'); Sonido.redoble(4.4, true); }
        }],
        [t0 + 7800, function () {
          env.classList.remove('temblando');
          c.luz('oscuro');
        }],
        [t0 + 8800, function (a) {
          c.luz('tension');
          env.classList.add('abierto');
          if (a) { Sonido.platillo(); }
        }],
        [t0 + 9650, descubrir],
        [t0 + 14500, function () { /* fin del tramo protegido */ }]
      ];
    }

    // Reparto de toques: el primero trae el podio y lo primero que haya que revelar.
    var pasos = [];
    if (p3) {
      pasos.push({ momentos: function (c) { return entrada(c).concat(revelar(c, p3, 1000)); } });
      pasos.push({ momentos: function (c) { return revelar(c, p2, 0); } });
      pasos.push({ protegido: true, momentos: function (c) { return ganador(c, 0); } });
    } else if (p2) {
      pasos.push({ momentos: function (c) { return entrada(c).concat(revelar(c, p2, 1000)); } });
      pasos.push({ protegido: true, momentos: function (c) { return ganador(c, 0); } });
    } else {
      pasos.push({ protegido: true, momentos: function (c) { return entrada(c).concat(ganador(c, 1100)); } });
    }

    return {
      clase: 'escena--podio ' + (esPersona ? 'podio--columnas' : 'podio--tarjetas' + (hayFotos ? ' podio--fotos' : '')) +
        ' puestos-' + puestos.length + (final ? ' es-final' : ''),
      html: html,
      pasos: pasos
    };
  }

  function escenaMedallero(cfg, filas) {
    function medallas(f) {
      return '<span class="med-medallas">' + ['oro', 'plata', 'bronce'].map(function (m) {
        return '<span class="mm mm--' + m + (f[m] ? '' : ' cero') + '" title="' + m + '"><i></i>' + f[m] + '</span>';
      }).join('') + '</span>';
    }
    function fila(f, lider) {
      var p = cfg.personas[f.persona];
      return '<div class="med-fila oculto' + (lider ? ' es-lider' : '') + '">' +
        '<span class="med-pos">' + f.posicion + '</span>' + U.medallon(p) +
        '<span class="med-nombre">' + esc(p.nombre) + '</span>' + medallas(f) + '</div>';
    }
    var top = filas.slice(0, 3), resto = filas.slice(3);
    return {
      clase: 'escena--medallero',
      html: '<header class="cab-escena"><p class="g-kicker">Solo premios de persona</p>' +
          '<h2 class="oro">Medallero</h2><div class="cab-linea"></div></header>' +
        '<div class="med-zona">' +
          '<div class="med-top">' + top.map(function (f, i) { return fila(f, i === 0); }).join('') + '</div>' +
          '<div class="med-resto">' + resto.map(function (f) { return fila(f, false); }).join('') + '</div>' +
        '</div>',
      pasos: [
        {
          momentos: function (c) {
            var fs = c.qa('.med-resto .med-fila'), n = fs.length, ms = [[0, function (a) {
              c.luz('normal');
              if (a) { c.barrido(); Sonido.titulo(); Anim.desde(c.qa('.cab-escena > *'), { opacity: 0, y: -24 }, { dur: 0.7, escalon: 0.08 }); }
            }]];
            // De abajo arriba: el último clasificado aparece primero.
            Array.prototype.forEach.call(fs, function (f, i) {
              ms.push([700 + (n - 1 - i) * 190, function (a) {
                ver(f);
                if (a) { Sonido.tic(n - 1 - i); Anim.desde(f, { opacity: 0, x: 60 }, { dur: 0.55 }); }
              }]);
            });
            return ms;
          }
        },
        {
          momentos: function (c) {
            var fs = c.qa('.med-top .med-fila'), ms = [], tiempos = [0, 1100, 2400];
            [2, 1, 0].forEach(function (idx, orden) {
              if (!fs[idx]) { return; }
              ms.push([tiempos[orden], function (a) {
                ver(fs[idx]);
                if (idx === 0) { c.luz('climax'); }
                if (a) {
                  Sonido.medalla(idx + 1);
                  Anim.desde(fs[idx], { opacity: 0, x: -80, escala: 0.9 }, { dur: 0.8, ease: 'rebote' });
                  if (idx === 0) { c.destello(); c.oro(); Confeti.lanzar({ canones: 70, lluvia: 1200, ritmo: 2 }); Sonido.aplauso(5, 0.4); }
                }
              }]);
            });
            return ms;
          }
        }
      ]
    };
  }

  function escenaCierre(cfg) {
    var g = cfg.gala || {};
    // Los nombres, repartidos en filas parejas (12 personas: dos filas de 6).
    var nFilas = Math.ceil(cfg.personas.length / 6);
    var porFila = Math.ceil(cfg.personas.length / nFilas);
    var filasNombres = '';
    for (var i = 0; i < cfg.personas.length; i += porFila) {
      filasNombres += '<span class="cn-fila">' + cfg.personas.slice(i, i + porFila).map(function (p) {
        return esc(p.nombre);
      }).join(' · ') + '</span>';
    }
    return {
      clase: 'escena--cierre',
      html: '<div class="g-rayos"></div>' +
        '<div class="g-centro">' +
          '<div class="cierre-emblema oculto">' + U.emblema() + '</div>' +
          '<p class="g-kicker cierre-kicker oculto">' + U.tituloGala() + '</p>' +
          '<h1 class="cierre-titulo">' + palabras(g.cierreTitulo || 'Fin') + '</h1>' +
          '<div class="cierre-lineas">' + (g.cierreLineas || []).map(function (l) { return '<p class="oculto">' + esc(l) + '</p>'; }).join('') + '</div>' +
          '<p class="cierre-nombres oculto">' + filasNombres + '</p>' +
        '</div>',
      pasos: [{
        momentos: function (c) {
          return [
            [0, function (a) {
              c.luz('climax');
              c.telon('cerrar', a);
              ver(c.q('.cierre-emblema')); ver(c.q('.cierre-kicker'));
              if (a) {
                Sonido.cierre();
                Anim.desde(c.q('.cierre-emblema'), { opacity: 0, escala: 0.62, y: 70 }, { dur: 1.6, ease: 'fuerte' });
                Anim.desde(c.q('.cierre-kicker'), { opacity: 0, y: -16 }, { dur: 0.8, retraso: 0.5 });
              }
            }],
            [1450, function (a) {
              var pals = c.qa('.cierre-titulo .pal');
              ver(pals);
              if (a) { Anim.desde(pals, { opacity: 0, y: 70, giroX: -70 }, { dur: 1, escalon: 0.16, ease: 'fuerte' }); }
            }],
            [2900, function (a) {
              var ps = c.qa('.cierre-lineas p');
              ver(ps);
              if (a) {
                Confeti.lanzar({ lluvia: 7000, ritmo: 2 });
                Sonido.aplauso(8, 0.4);
                Anim.desde(ps, { opacity: 0, y: 24 }, { dur: 0.9, escalon: 0.7 });
              }
            }],
            [4600, function (a) {
              ver(c.q('.cierre-nombres'));
              if (a) { Anim.desde(c.q('.cierre-nombres'), { opacity: 0 }, { dur: 1.4 }); }
            }]
          ];
        }
      }]
    };
  }

  function construirGuion(cfg, resultados) {
    var orden = N.ordenGala(cfg), total = orden.length;
    var escenas = [escenaTelon(cfg), escenaApertura(cfg)];
    orden.forEach(function (cat, i) {
      var r = resultados[cat.id];
      escenas.push(escenaTitulo(cfg, cat, i + 1, total));
      if (!r || !r.puestos.length) { return; }
      if (cat.final && cat.tipo === 'persona') { escenas.push(escenaCandidatos(cfg, cat)); }
      escenas.push(escenaPodio(cfg, cat, r, i + 1, total));
    });
    escenas.push(escenaMedallero(cfg, N.medallero(cfg, resultados)));
    escenas.push(escenaCierre(cfg));
    return escenas;
  }

  /* ---------- Transiciones entre escenas ------------------------------------
     Cada parte de la gala entra a su manera, con paneles negros de corte recto
     y filetes de oro (css/gala.css, «Transiciones»). Tiempos en ms: a los
     «tapa» la cortinilla ya lo cubre todo y una animación CSS, que arranca en
     el mismo fotograma que ella, cambia la escena vieja por la nueva; a los
     «entra» empieza el contenido; a los «fin» se retira la capa. */
  var TRANSICIONES = {
    rendija:       { tapa: 400, entra: 500, fin: 1350, piezas: '<i class="cp cp-n"></i><i class="cp cp-s"></i><i class="cf cf-h"></i>' },
    barrido:       { tapa: 440, entra: 480, fin: 1250, piezas: '<i class="cp cp-x"></i>' },
    'barrido-inv': { tapa: 440, entra: 480, fin: 1250, piezas: '<i class="cp cp-x"></i>' },
    final:         { tapa: 560, entra: 1150, fin: 2400, piezas: '<i class="cp cp-o"></i><i class="cp cp-e"></i><i class="cf cf-v"></i>' },
    marco:         { tapa: 440, entra: 440, fin: 1400, piezas: '<i class="cp cp-n"></i><i class="cp cp-s"></i><i class="cp cp-o"></i><i class="cp cp-e"></i><i class="cf cf-marco"></i>' },
    columnas:      { tapa: 530, entra: 530, fin: 1420, piezas: listones('cp-col', 8, 30) },
    filas:         { tapa: 500, entra: 500, fin: 1450, piezas: listones('cp-fila', 6, 35) },
    cierre:        { tapa: 470, entra: 470, fin: 1600, piezas: '<i class="cp cp-velo"></i><i class="cf cf-h"></i>' }
  };
  // n listones que entran uno tras otro, con «paso» ms entre cada uno.
  function listones(clase, n, paso) {
    var html = '', i;
    for (i = 0; i < n; i++) { html += '<i class="cp ' + clase + '" style="--i:' + i + ';animation-delay:' + (i * paso) + 'ms"></i>'; }
    return html;
  }
  // El telón y la apertura no llevan: ahí la transición es el propio telón.
  function transicionDe(es) {
    var c = es.clase;
    if (/\bescena--titulo\b/.test(c)) {
      if (/\bes-final\b/.test(c)) { return 'final'; }
      return /\bcomp-b\b/.test(c) ? 'barrido' : (/\bcomp-c\b/.test(c) ? 'barrido-inv' : 'rendija');
    }
    if (/\bescena--candidatos\b/.test(c)) { return 'columnas'; }
    if (/\bescena--podio\b/.test(c)) { return 'marco'; }
    if (/\bescena--medallero\b/.test(c)) { return 'filas'; }
    if (/\bescena--cierre\b/.test(c)) { return 'cierre'; }
    return '';
  }

  /* ---------- La gala en marcha -------------------------------------------- */

  function crear(raiz, modo) {
    var cfg = G.config, ensayo = modo === 'ensayo';
    var sesion = U.almacen.leer(CLAVE_SESION), retomar = false, semilla, votos, escenas, plano = [];
    var gala, capa, barra, elDestello, elBarrido, elCortinilla, btnSonido, esceno;
    var relojTapa = 0, relojCortinilla = 0, cambioPendiente = null;
    var k = -1, elEscena = null, ctx = null, cola = [], protegido = false, ultimoToque = 0;
    var relojes = [], relojRaton = 0, bloqueoPantalla = null, vivo = true;

    if (sesion && sesion.modo === modo && sesion.version === cfg.versionPapeleta &&
        typeof sesion.cuando === 'number' && Date.now() - sesion.cuando < CADUCA_SESION) {
      retomar = true;
    }
    semilla = ensayo ? ((retomar && sesion.semilla) || (Math.floor(Math.random() * 2147483646) + 1)) : 0;
    votos = ensayo ? N.votosDeEnsayo(cfg, semilla) : G.votos.leer().validos;

    if (!votos.length) {
      G.aviso('No hay votos en este dispositivo',
        ['La gala se hace con los códigos guardados en la sala de control de este mismo dispositivo y navegador.',
         'Añádelos allí o prueba primero con el ensayo.'],
        null, ['Ir a la sala de control', '#control']);
      return null;
    }

    cargarGsap();
    // Las fotos se piden ya, para que en cada podio salgan al instante.
    U.precargar(cfg.personas.map(function (p) { return p.foto; }).concat(
      cfg.categorias.reduce(function (lista, cat) {
        (cat.opciones || []).forEach(function (o) { if (o && o.imagen) { lista.push(o.imagen); } });
        return lista;
      }, [])));
    escenas = construirGuion(cfg, N.recuento(cfg, votos));
    escenas.forEach(function (es, e) {
      es.pasos.forEach(function (p, i) { plano.push({ e: e, p: i }); });
    });

    /* ----- Montaje del escenario ----- */

    raiz.innerHTML =
      '<div class="gala" data-luz="oscuro">' +
        '<div class="gala-fondo"></div>' +
        '<div class="gala-luces"><i class="haz h1"></i><i class="haz h2"></i><i class="haz h3"></i><i class="haz h4"></i>' +
          '<i class="haz busca b1"></i><i class="haz busca b2"></i></div>' +
        '<div class="gala-polvo"></div>' +
        '<div class="gala-vineta"></div>' +
        '<div class="escenario">' +
          '<div class="marco"><i></i><i></i><i></i><i></i></div>' +
          '<div class="escenas"></div>' +
          (ensayo ? '<div class="gala-ensayo">ENSAYO<small>Votos inventados</small></div>' : '') +
        '</div>' +
        '<div class="gala-cortinilla" aria-hidden="true"></div>' +
        '<div class="gala-barrido"></div>' +
        '<div class="gala-destello"></div>' +
        '<canvas class="gala-confeti"></canvas>' +
        '<div class="gala-progreso" role="progressbar" aria-label="Avance de la gala" aria-valuemin="0" aria-valuemax="100"><i></i></div>' +
        '<div class="gala-controles">' +
          '<button type="button" data-mando="salir" aria-label="Salir de la gala">' + ICONOS.salir + '</button>' +
          '<button type="button" data-mando="atras" aria-label="Paso anterior">' + ICONOS.atras + '</button>' +
          '<button type="button" data-mando="sonido" aria-label="Silenciar">' + ICONOS.sonido + '</button>' +
          '<button type="button" data-mando="completa" aria-label="Pantalla completa">' + ICONOS.completa + '</button>' +
        '</div>' +
        '<p class="gala-gira">Gira el móvil para verlo en grande</p>' +
      '</div>';

    gala = raiz.querySelector('.gala');
    capa = gala.querySelector('.escenas');
    barra = gala.querySelector('.gala-progreso i');
    elDestello = gala.querySelector('.gala-destello');
    elBarrido = gala.querySelector('.gala-barrido');
    elCortinilla = gala.querySelector('.gala-cortinilla');
    btnSonido = gala.querySelector('[data-mando="sonido"]');
    // Fondo con material real (fotos y vídeo): js/escenografia.js. Sin él, la gala sigue igual.
    esceno = G.Escenografia ? G.Escenografia.montar(gala) : null;

    (function sembrarPolvo() {
      var polvo = gala.querySelector('.gala-polvo'), html = '', i, t;
      for (i = 0; i < 22; i++) {
        t = 4 + Math.random() * 9;
        html += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;width:' + t.toFixed(1) + 'px;height:' + t.toFixed(1) +
          'px;--dx:' + ((Math.random() - 0.5) * 16).toFixed(1) + 'vw;animation-duration:' + (11 + Math.random() * 14).toFixed(1) +
          's;animation-delay:-' + (Math.random() * 20).toFixed(1) + 's"></i>';
      }
      polvo.innerHTML = html;
    })();

    function medir() {
      var u = Math.min(gala.clientWidth / ANCHO, gala.clientHeight / ALTO);
      if (!(u > 0)) { return; }
      gala.style.setProperty('--u', u.toFixed(4) + 'px');
      Anim.unidad(u);
      Confeti.medir();
    }

    function soportaCompleta() {
      var el = document.documentElement;
      return !!(el.requestFullscreen || el.webkitRequestFullscreen) &&
        document.fullscreenEnabled !== false && document.webkitFullscreenEnabled !== false;
    }
    function pantallaCompleta() {
      var d = document, el = d.documentElement, p;
      try {
        if (d.fullscreenElement || d.webkitFullscreenElement) {
          (d.exitFullscreen || d.webkitExitFullscreen).call(d);
        } else {
          p = (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
          if (p && p.catch) { p.catch(function () { /* el navegador no lo permite */ }); }
        }
      } catch (e) { /* sin pantalla completa */ }
    }
    if (!soportaCompleta()) { gala.querySelector('[data-mando="completa"]').hidden = true; }

    // Que el móvil no apague la pantalla a mitad de gala (si el navegador lo permite).
    function mantenerPantalla() {
      if (!vivo || !navigator.wakeLock || !navigator.wakeLock.request || document.visibilityState !== 'visible') { return; }
      try {
        navigator.wakeLock.request('screen').then(function (b) {
          if (!vivo) { b.release(); return; }
          bloqueoPantalla = b;
        }, function () { /* sin permiso */ });
      } catch (e) { /* no disponible */ }
    }

    function pintarSonido() {
      var mudo = Sonido.silenciado();
      btnSonido.innerHTML = mudo ? ICONOS.mudo : ICONOS.sonido;
      btnSonido.setAttribute('aria-label', mudo ? 'Activar el sonido' : 'Silenciar');
      btnSonido.setAttribute('aria-pressed', mudo ? 'true' : 'false');
    }

    /* ----- Reproductor ----- */

    function repetir(el) {
      el.classList.remove('activo');
      void el.offsetWidth;           // obliga a reiniciar la animación CSS
      el.classList.add('activo');
    }

    function contexto(el) {
      return {
        el: el,
        q: function (s) { return el.querySelector(s); },
        qa: function (s) { return el.querySelectorAll(s); },
        luz: function (m) { gala.setAttribute('data-luz', m); },
        destello: function () { if (!Anim.reducido()) { repetir(elDestello); } },
        barrido: function () { if (!Anim.reducido()) { repetir(elBarrido); } },
        telon: function (accion, a) { if (esceno) { esceno.telon(accion, a); } },
        oro: function () { if (esceno && !Anim.reducido()) { esceno.oro(); } }
      };
    }

    function limpiarCortinilla() {
      window.clearTimeout(relojCortinilla);
      elCortinilla.className = 'gala-cortinilla';
      elCortinilla.innerHTML = '';
    }
    // Acaba ya la transición en curso: la escena nueva queda puesta y a la vista.
    function cortarTransicion() {
      window.clearTimeout(relojTapa);
      if (cambioPendiente) { cambioPendiente(); }
      limpiarCortinilla();
    }

    // Devuelve a los cuántos ms debe empezar el contenido de la escena nueva.
    function montar(e, conSalida) {
      var es = escenas[e], el = document.createElement('div'), viejo = elEscena;
      var tipo = es.clase.split(' ')[0].replace('escena--', '');
      var nombre = transicionDe(es), t = conSalida && viejo && nombre && !Anim.reducido() ? TRANSICIONES[nombre] : null;
      function cambiarFondo() {
        gala.setAttribute('data-escena', tipo + (/\bes-final\b/.test(es.clase) ? ' final' : ''));
        if (esceno) { esceno.escena(tipo); }
      }
      el.className = 'escena ' + es.clase;
      el.innerHTML = es.html;
      if (t) {
        // La escena nueva espera invisible y la vieja sigue a la vista hasta que
        // la cortinilla lo tapa todo: lo hace el CSS (.entrando y .tapandose),
        // que va en el mismo reloj que la cortinilla aunque el móvil vaya lento.
        // Al acabar ese cambio se quita la escena vieja y el fondo cambia de
        // encuadre, aún a cubierto. Si el aviso no llegase, lo hace el reloj.
        el.style.setProperty('--tapa', t.tapa + 'ms');
        viejo.style.setProperty('--tapa', t.tapa + 'ms');
        el.classList.add('entrando');
        viejo.classList.remove('fundido');
        viejo.classList.add('tapandose');
        var alLlegar = function (ev) {
          if (ev.target === el && ev.animationName === 'cc-llega' && cambioPendiente) { cambioPendiente(); }
        };
        el.addEventListener('animationend', alLlegar);
        cambioPendiente = function () {
          cambioPendiente = null;
          el.removeEventListener('animationend', alLlegar);
          if (viejo.parentNode) { viejo.parentNode.removeChild(viejo); }
          el.classList.remove('entrando');
          cambiarFondo();
        };
        relojTapa = window.setTimeout(cambioPendiente, t.fin);
        elCortinilla.innerHTML = t.piezas;
        void elCortinilla.offsetWidth;
        elCortinilla.className = 'gala-cortinilla activa cc-' + nombre;
        relojCortinilla = window.setTimeout(limpiarCortinilla, t.fin);
        capa.appendChild(el);
        elEscena = el;
        ctx = contexto(el);
        return t.entra;
      }
      cambiarFondo();
      if (viejo) {
        if (conSalida && !Anim.reducido()) {
          viejo.classList.add('saliendo');
          relojes.push(window.setTimeout(function () { if (viejo.parentNode) { viejo.parentNode.removeChild(viejo); } }, 400));
        } else if (viejo.parentNode) {
          viejo.parentNode.removeChild(viejo);
        }
      }
      capa.appendChild(el);
      elEscena = el;
      ctx = contexto(el);
      return viejo && conSalida ? 320 : 0;
    }

    function lanzar(paso, animado, base) {
      var ms = paso.momentos(ctx);
      if (!animado) { ms.forEach(function (m) { m[1](false); }); return; }
      protegido = !!paso.protegido;
      cola = ms.map(function (m) { return { fn: m[1], hecho: false, reloj: 0, t: m[0] + (base || 0) }; });
      cola.forEach(function (item) {
        item.reloj = window.setTimeout(function () {
          if (!vivo || item.hecho) { return; }
          item.hecho = true;
          item.fn(true);
          if (!enCurso()) { protegido = false; }
        }, item.t);
      });
    }

    function enCurso() { return cola.some(function (i) { return !i.hecho; }); }

    // Deja el paso actual terminado al instante.
    function completar() {
      var pendientes = cola.filter(function (i) { return !i.hecho; });
      cortarTransicion();
      cola.forEach(function (i) { window.clearTimeout(i.reloj); });
      cola = []; protegido = false;
      Anim.terminar();
      Sonido.cortar(0.25);
      pendientes.forEach(function (i) { i.hecho = true; i.fn(false); });
    }

    function progreso() {
      var pct = plano.length > 1 ? (k / (plano.length - 1)) * 100 : 100;
      barra.style.width = pct.toFixed(2) + '%';
      barra.parentNode.setAttribute('aria-valuenow', String(Math.round(pct)));
      U.almacen.guardar(CLAVE_SESION, { modo: modo, version: cfg.versionPapeleta, semilla: semilla, k: k, cuando: Date.now() });
    }

    // n: paso de destino.  adelante: true anima; false coloca sin animar.
    function ir(n, adelante) {
      var de = k >= 0 ? plano[k] : null, a = plano[n], es, i, salida;
      if (!a) { return; }
      completar();
      k = n;
      es = escenas[a.e];
      if (adelante && de && de.e === a.e && a.p === de.p + 1) {
        lanzar(es.pasos[a.p], true, 0);
      } else if (adelante) {
        Confeti.cortarLluvia();
        salida = montar(a.e, true);
        for (i = 0; i < a.p; i++) { lanzar(es.pasos[i], false); }
        lanzar(es.pasos[a.p], true, salida);
      } else {
        Confeti.parar();
        if (esceno) { esceno.pararOro(); }
        montar(a.e, false);
        for (i = 0; i <= a.p; i++) { lanzar(es.pasos[i], false); }
        elEscena.classList.add('fundido');
      }
      progreso();
    }

    function siguiente() {
      var ahora = Date.now();
      if (ahora - ultimoToque < PAUSA_TOQUES) { return; }
      if (enCurso()) {
        if (protegido) { return; }      // el redoble y el sobre no se pueden saltar por accidente
        ultimoToque = ahora;
        completar();
        return;
      }
      if (k >= plano.length - 1) { return; }
      ultimoToque = ahora;
      ir(k + 1, true);
    }

    function anterior() {
      if (k <= 0) { return; }
      ultimoToque = Date.now();
      ir(k - 1, false);
    }

    function salir() {
      if (k > 0 && k < plano.length - 1 && !window.confirm('¿Salir de la gala y volver a la sala de control?')) { return; }
      U.almacen.borrar(CLAVE_SESION);
      window.location.hash = 'control';
    }

    /* ----- Mandos ----- */

    function alPulsar(ev) {
      var mando = ev.target.closest ? ev.target.closest('[data-mando]') : null, tipo;
      Sonido.desbloquear();
      if (esceno) { esceno.tocar(); }
      if (!mando) { siguiente(); return; }
      tipo = mando.getAttribute('data-mando');
      mando.blur();
      if (tipo === 'atras') { anterior(); }
      else if (tipo === 'sonido') { Sonido.silenciar(!Sonido.silenciado()); pintarSonido(); }
      else if (tipo === 'completa') { pantallaCompleta(); }
      else if (tipo === 'salir') { salir(); }
    }

    function alTeclear(ev) {
      var tecla = ev.key;
      if (ev.repeat || ev.altKey || ev.ctrlKey || ev.metaKey) { return; }
      if (tecla === 'ArrowRight' || tecla === ' ' || tecla === 'Spacebar' || tecla === 'Enter' || tecla === 'PageDown') {
        ev.preventDefault(); Sonido.desbloquear(); if (esceno) { esceno.tocar(); } siguiente();
      } else if (tecla === 'ArrowLeft' || tecla === 'PageUp' || tecla === 'Backspace') {
        ev.preventDefault(); Sonido.desbloquear(); if (esceno) { esceno.tocar(); } anterior();
      } else if (tecla === 'f' || tecla === 'F') {
        pantallaCompleta();
      } else if (tecla === 'm' || tecla === 'M') {
        Sonido.desbloquear(); Sonido.silenciar(!Sonido.silenciado()); pintarSonido();
      }
    }

    function alMoverRaton() {
      gala.classList.add('raton');
      window.clearTimeout(relojRaton);
      relojRaton = window.setTimeout(function () { gala.classList.remove('raton'); }, 2600);
    }

    function alVolver() { if (document.visibilityState === 'visible') { mantenerPantalla(); } }

    gala.addEventListener('click', alPulsar);
    gala.addEventListener('mousemove', alMoverRaton);
    document.addEventListener('keydown', alTeclear);
    document.addEventListener('visibilitychange', alVolver);
    window.addEventListener('resize', medir);
    window.addEventListener('orientationchange', medir);

    Confeti.montar(gala.querySelector('.gala-confeti'));
    medir();
    pintarSonido();
    mantenerPantalla();

    // Si se ha recargado la página a media gala, se retoma en el mismo paso.
    if (retomar && sesion.k > 0 && sesion.k < plano.length) { ir(sesion.k, false); }
    else { ir(0, true); }

    return {
      destruir: function () {
        vivo = false;
        cola.forEach(function (i) { window.clearTimeout(i.reloj); });
        relojes.forEach(function (t) { window.clearTimeout(t); });
        window.clearTimeout(relojRaton);
        window.clearTimeout(relojTapa);
        window.clearTimeout(relojCortinilla);
        cambioPendiente = null;
        cola = [];
        Anim.terminar();
        Sonido.cortar(0.15);
        Confeti.parar();
        if (esceno) { esceno.destruir(); }
        gala.removeEventListener('click', alPulsar);
        gala.removeEventListener('mousemove', alMoverRaton);
        document.removeEventListener('keydown', alTeclear);
        document.removeEventListener('visibilitychange', alVolver);
        window.removeEventListener('resize', medir);
        window.removeEventListener('orientationchange', medir);
        if (bloqueoPantalla) { try { bloqueoPantalla.release(); } catch (e) { /* ya suelto */ } }
        try {
          if (document.fullscreenElement && document.exitFullscreen) { document.exitFullscreen(); }
          else if (document.webkitFullscreenElement && document.webkitExitFullscreen) { document.webkitExitFullscreen(); }
        } catch (e) { /* ya fuera */ }
      },
      // Para las pruebas automáticas.
      estado: function () {
        return { paso: k, pasos: plano.length, enCurso: enCurso(), protegido: protegido, motor: Anim.motor(), escena: plano[k] ? escenas[plano[k].e].clase : '' };
      }
    };
  }

  G.gala = {
    crear: crear,
    // Empezar desde el principio (lo usan los botones de la sala de control).
    reiniciar: function () { U.almacen.borrar(CLAVE_SESION); }
  };
})();
