/*
 * Pruebas del bloqueador en un navegador simulado (jsdom).
 * No reemplaza probar en la tele, pero confirma la lógica.
 *   npm run probar
 */
'use strict';
var fs = require('fs');
var path = require('path');
var JSDOM = require('jsdom').JSDOM;

var raiz = path.join(__dirname, '..');
var fuente = fs.readFileSync(path.join(raiz, 'src/bloqueador.js'), 'utf8');
var filtros = JSON.parse(fs.readFileSync(path.join(raiz, 'src/filtros.json'), 'utf8'));

function armar(config) {
  return fuente
    .replace('/*__CONFIG__*/ {}', JSON.stringify(config))
    .replace('/*__FILTROS__*/ {}', JSON.stringify(filtros));
}

function pagina(url, config) {
  var dom = new JSDOM('<!DOCTYPE html><html><head></head><body><p>contenido</p></body></html>',
    { url: url, runScripts: 'outside-only', pretendToBeVisual: true });
  dom.window.console.info = function () {};
  dom.window.eval(armar(config || {}));
  return dom.window;
}

var fallos = 0;
var total = 0;
function prueba(nombre, fn) {
  total++;
  return Promise.resolve().then(fn).then(function () {
    console.log('  ok   ' + nombre);
  }, function (e) {
    fallos++;
    console.log('  FALLA ' + nombre + ': ' + (e && e.message));
  });
}
function afirmar(cond, msg) { if (!cond) { throw new Error(msg || 'condición falsa'); } }

var cola = [
  function () {
    return prueba('window.open devuelve null', function () {
      var w = pagina('https://sitio-ejemplo.com/pelicula');
      afirmar(w.open('https://popads.net/x') === null);
      afirmar(w.__navegadorLimpioContador() === 1);
    });
  },
  function () {
    return prueba('no inserta un script de publicidad', function () {
      var w = pagina('https://sitio-ejemplo.com/');
      var s = w.document.createElement('script');
      s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
      w.document.head.appendChild(s);
      afirmar(w.document.querySelectorAll('script').length === 0, 'el script quedó en la página');
    });
  },
  function () {
    return prueba('sí inserta scripts del mismo sitio', function () {
      var w = pagina('https://sitio-ejemplo.com/');
      var s = w.document.createElement('script');
      s.src = 'https://sitio-ejemplo.com/reproductor.js';
      w.document.head.appendChild(s);
      afirmar(w.document.querySelectorAll('script').length === 1);
    });
  },
  function () {
    return prueba('bloquea marcos con setAttribute', function () {
      var w = pagina('https://sitio-ejemplo.com/');
      var f = w.document.createElement('iframe');
      f.setAttribute('src', 'https://ad.doubleclick.net/banner');
      afirmar(!f.getAttribute('src'), 'el marco conservó la dirección');
    });
  },
  function () {
    return prueba('bloquea por patrón de dirección', function () {
      var w = pagina('https://sitio-ejemplo.com/');
      var s = w.document.createElement('script');
      s.src = 'https://cdn-raro.xyz/popunder.min.js';
      afirmar(!s.getAttribute('src'));
    });
  },
  function () {
    return prueba('fetch a publicidad falla', function () {
      var w = pagina('https://sitio-ejemplo.com/');
      w.fetch = function () { return Promise.resolve('red'); };
      w.eval('window.__navegadorLimpio = false');
      w.eval(armar({}));
      return w.fetch('https://popcash.net/track').then(function () {
        throw new Error('no se bloqueó');
      }, function () { /* esperado */ });
    });
  },
  function () {
    return prueba('XMLHttpRequest a publicidad dispara error', function () {
      var w = pagina('https://sitio-ejemplo.com/');
      return new Promise(function (ok, mal) {
        var x = new w.XMLHttpRequest();
        x.open('GET', 'https://www.google-analytics.com/collect');
        x.addEventListener('error', function () { ok(); });
        x.addEventListener('load', function () { mal(new Error('se cargó')); });
        x.send();
        setTimeout(function () { mal(new Error('sin respuesta')); }, 500);
      });
    });
  },
  function () {
    return prueba('clic en enlace a otra ventana de otro dominio se cancela', function () {
      var w = pagina('https://sitio-ejemplo.com/');
      var a = w.document.createElement('a');
      a.href = 'https://casino-cualquiera.top/';
      a.target = '_blank';
      a.textContent = 'ver';
      w.document.body.appendChild(a);
      var ev = new w.MouseEvent('click', { bubbles: true, cancelable: true });
      a.dispatchEvent(ev);
      afirmar(ev.defaultPrevented, 'no se canceló');
    });
  },
  function () {
    return prueba('enlace _blank del mismo sitio se abre en la misma ventana', function () {
      var w = pagina('https://sitio-ejemplo.com/');
      var a = w.document.createElement('a');
      a.href = 'https://sitio-ejemplo.com/capitulo-2';
      a.target = '_blank';
      w.document.body.appendChild(a);
      var ev = new w.MouseEvent('click', { bubbles: true, cancelable: true });
      a.dispatchEvent(ev);
      afirmar(!a.getAttribute('target'), 'conservó target');
    });
  },
  function () {
    return prueba('enlace suelto (fuera de la página) con click() se bloquea', function () {
      var w = pagina('https://sitio-ejemplo.com/');
      var antes = w.__navegadorLimpioContador();
      var a = w.document.createElement('a');
      a.href = 'https://otra-cosa.click/';
      a.target = '_blank';
      a.click();
      afirmar(w.__navegadorLimpioContador() === antes + 1);
    });
  },
  function () {
    return prueba('página principal de publicidad muestra aviso', function () {
      var w = pagina('https://popads.net/landing');
      afirmar(/Bloqueé esta página/.test(w.document.body.textContent));
    });
  },
  function () {
    return prueba('modo estricto saca de dominios no permitidos', function () {
      var w = pagina('https://otro-dominio.com/', { modoEstricto: true, dominiosPermitidos: ['sitio-ejemplo.com'] });
      afirmar(/Bloqueé esta página/.test(w.document.body.textContent));
    });
  },
  function () {
    return prueba('modo estricto deja el dominio permitido y sus subdominios', function () {
      var w = pagina('https://ver.sitio-ejemplo.com/', { modoEstricto: true, dominiosPermitidos: ['sitio-ejemplo.com'] });
      afirmar(/contenido/.test(w.document.body.textContent));
    });
  },
  function () {
    return prueba('dominio permitido gana sobre la lista de bloqueo', function () {
      var w = pagina('https://sitio-ejemplo.com/', { dominiosPermitidos: ['googlesyndication.com'] });
      var s = w.document.createElement('script');
      s.src = 'https://googlesyndication.com/a.js';
      afirmar(s.getAttribute('src'));
    });
  },
  function () {
    return prueba('agrega reglas de estilo con tus selectores', function () {
      var w = pagina('https://sitio-ejemplo.com/', { selectoresOcultar: ['.banner-casino'] });
      var css = w.document.getElementById('navegador-limpio-estilos').textContent;
      afirmar(css.indexOf('.banner-casino') >= 0 && css.indexOf('ins.adsbygoogle') >= 0);
    });
  },
  function () {
    return prueba('la pantalla de inicio corrige direcciones', function () {
      var dom = new JSDOM(fs.readFileSync(path.join(raiz, 'app/index.html'), 'utf8')
        .replace('<script src="config.js"></script>', '')
        .replace('<script src="launcher.js"></script>', ''),
      { url: 'file:///media/developer/apps/usr/palm/applications/com.navegadorlimpio.tv/index.html', runScripts: 'outside-only' });
      dom.window.eval(fs.readFileSync(path.join(raiz, 'app/launcher.js'), 'utf8'));
      var n = dom.window.__navegadorLimpioLauncher.normalizarUrl;
      afirmar(n('ejemplo.com') === 'https://ejemplo.com/', 'sin esquema');
      afirmar(n('  http://ejemplo.com/x ') === 'http://ejemplo.com/x', 'espacios');
      afirmar(n('javascript:alert(1)') === '', 'javascript');
      afirmar(n('hola') === '', 'sin punto');
      afirmar(!dom.window.document.getElementById('ajustes').classList.contains('oculto'),
        'sin dirección guardada debe pedirla');
    });
  }
];

cola.reduce(function (p, f) { return p.then(f); }, Promise.resolve()).then(function () {
  console.log((total - fallos) + ' de ' + total + ' pruebas correctas');
  process.exit(fallos ? 1 : 0);
});
