/*
 * Navegador limpio: bloqueador que webOS inyecta en cada página y marco
 * que abre la app (archivo webOSUserScripts/userScript.js).
 *
 * Escrito en ES5 a propósito: la LG B9 (webOS 4.5) usa Chromium 53.
 * build.js reemplaza los marcadores __CONFIG__ y __FILTROS__ con
 * config.json y src/filtros.json.
 */
(function () {
  'use strict';

  if (window.__navegadorLimpio) { return; }
  window.__navegadorLimpio = true;

  var CONFIG = {
  "urlInicio": "https://cuevanapro.org/",
  "modoEstricto": false,
  "dominiosPermitidos": [
    "cuevanapro.org"
  ],
  "dominiosBloqueados": [],
  "patronesUrl": [],
  "selectoresOcultar": []
};
  var FILTROS = {
  "dominios": [
    "doubleclick.net",
    "googlesyndication.com",
    "googleadservices.com",
    "adservice.google.com",
    "google-analytics.com",
    "amazon-adsystem.com",
    "adnxs.com",
    "criteo.com",
    "criteo.net",
    "pubmatic.com",
    "rubiconproject.com",
    "openx.net",
    "scorecardresearch.com",
    "quantserve.com",
    "taboola.com",
    "outbrain.com",
    "revcontent.com",
    "mgid.com",
    "adskeeper.co.uk",
    "popads.net",
    "popcash.net",
    "propellerads.com",
    "onclickads.net",
    "adsterra.com",
    "highperformanceformat.com",
    "exoclick.com",
    "exosrv.com",
    "juicyads.com",
    "trafficjunky.net",
    "adcash.com",
    "hilltopads.net",
    "hilltopads.com",
    "clickadu.com",
    "a-ads.com",
    "bidvertiser.com",
    "zedo.com",
    "histats.com",
    "mc.yandex.ru",
    "onesignal.com"
  ],
  "patronesUrl": [
    "popunder",
    "/afu\\.php",
    "[?&]zoneid="
  ],
  "selectores": [
    "ins.adsbygoogle",
    "[id^='google_ads']",
    "[id^='div-gpt-ad']",
    "iframe[src*='doubleclick']",
    "iframe[src*='googlesyndication']",
    "[class*='adsbox']",
    ".ad-banner",
    "#ad-banner",
    ".banner-ads",
    ".publicidad",
    "#publicidad"
  ]
};

  var proto = location.protocol;
  // La pantalla de inicio de la app (file://) no se toca.
  if (proto !== 'http:' && proto !== 'https:') { return; }

  var esTop = false;
  try { esTop = (window.top === window.self); } catch (e) { esTop = false; }

  var permitidos = normalizarLista(CONFIG.dominiosPermitidos);
  var bloqueados = normalizarLista((FILTROS.dominios || []).concat(CONFIG.dominiosBloqueados || []));
  var patrones = [];
  var listaPatrones = (FILTROS.patronesUrl || []).concat(CONFIG.patronesUrl || []);
  for (var p = 0; p < listaPatrones.length; p++) {
    try { patrones.push(new RegExp(listaPatrones[p], 'i')); } catch (e) { /* patrón inválido */ }
  }

  var contador = 0;

  /* ---------- utilidades ---------- */

  function normalizarHost(h) {
    return String(h || '').toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
  }

  function normalizarLista(lista) {
    var r = [];
    lista = lista || [];
    for (var i = 0; i < lista.length; i++) {
      var h = normalizarHost(lista[i]);
      if (h) { r.push(h); }
    }
    return r;
  }

  function coincide(host, lista) {
    host = normalizarHost(host);
    if (!host) { return false; }
    for (var i = 0; i < lista.length; i++) {
      var d = lista[i];
      if (host === d) { return true; }
      var sufijo = '.' + d;
      if (host.length > sufijo.length && host.slice(-sufijo.length) === sufijo) { return true; }
    }
    return false;
  }

  function hostDe(url) {
    try { return new URL(String(url), location.href).hostname; } catch (e) { return ''; }
  }

  function urlBloqueada(url) {
    if (!url) { return false; }
    url = String(url);
    var h = hostDe(url);
    if (!h) { return false; }
    if (coincide(h, permitidos)) { return false; }
    if (coincide(h, bloqueados)) { return true; }
    for (var i = 0; i < patrones.length; i++) {
      if (patrones[i].test(url)) { return true; }
    }
    return false;
  }

  function mismoSitio(url) {
    var h = normalizarHost(hostDe(url));
    var actual = normalizarHost(location.hostname);
    if (!h || h === actual) { return true; }
    // Comparación simple por los dos últimos niveles del dominio.
    var a = h.split('.').slice(-2).join('.');
    var b = actual.split('.').slice(-2).join('.');
    return a === b;
  }

  function registrar(tipo, detalle) {
    contador++;
    try { console.info('[NavegadorLimpio] bloqueado (' + tipo + '):', detalle); } catch (e) { /* nada */ }
  }

  /* ---------- 1. marcos y páginas bloqueadas ---------- */

  function vaciarDocumento() {
    try { window.stop(); } catch (e) { /* nada */ }
    try {
      if (document.documentElement) { document.documentElement.innerHTML = ''; }
    } catch (e) { /* nada */ }
  }

  function mostrarAvisoYVolver(motivo) {
    vaciarDocumento();
    try {
      document.documentElement.innerHTML =
        '<body style="background:#111;color:#eee;font:32px sans-serif;' +
        'display:flex;align-items:center;justify-content:center;height:100vh;margin:0">' +
        '<div style="text-align:center;max-width:70%">Bloqueé esta página: ' +
        String(motivo).replace(/[<>&"]/g, '') + '<br><br>Volviendo…</div></body>';
    } catch (e) { /* nada */ }
    setTimeout(function () { history.back(); }, 1500);
  }

  if (!esTop && coincide(location.hostname, bloqueados) && !coincide(location.hostname, permitidos)) {
    registrar('marco', location.href);
    vaciarDocumento();
    return;
  }

  if (esTop && !coincide(location.hostname, permitidos)) {
    if (coincide(location.hostname, bloqueados)) {
      registrar('pagina', location.href);
      mostrarAvisoYVolver(location.hostname);
      return;
    }
    if (CONFIG.modoEstricto && permitidos.length > 0) {
      registrar('fuera de la lista permitida', location.href);
      mostrarAvisoYVolver(location.hostname);
      return;
    }
  }

  /* ---------- 2. ventanas emergentes ---------- */

  try {
    window.open = function (url) {
      registrar('ventana emergente', url);
      return null;
    };
  } catch (e) { /* nada */ }

  // Enlaces que abren otra ventana o que llevan a dominios bloqueados.
  function revisarEnlace(a, evento) {
    if (!a || !a.href) { return false; }
    var href = a.href;
    if (urlBloqueada(href)) {
      registrar('enlace', href);
      return true;
    }
    var destino = (a.getAttribute('target') || '').toLowerCase();
    if (destino && destino !== '_self' && destino !== '_top' && destino !== '_parent') {
      if (mismoSitio(href) || coincide(hostDe(href), permitidos)) {
        // En la tele no hay pestañas: se abre en la misma ventana.
        a.removeAttribute('target');
        return false;
      }
      registrar('enlace a otra ventana', href);
      return true;
    }
    return false;
  }

  function enlaceDe(nodo) {
    while (nodo && nodo !== document) {
      if (nodo.tagName === 'A' || nodo.tagName === 'AREA') { return nodo; }
      nodo = nodo.parentNode;
    }
    return null;
  }

  try {
    var clickOriginal = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      if (revisarEnlace(this)) { return; }
      return clickOriginal.apply(this, arguments);
    };
    var dispatchOriginal = EventTarget.prototype.dispatchEvent;
    EventTarget.prototype.dispatchEvent = function (ev) {
      if (ev && ev.type === 'click' && this && this.tagName === 'A' && !document.contains(this)) {
        if (revisarEnlace(this)) { return false; }
      }
      return dispatchOriginal.apply(this, arguments);
    };
  } catch (e) { /* nada */ }

  try {
    var submitOriginal = HTMLFormElement.prototype.submit;
    HTMLFormElement.prototype.submit = function () {
      var destino = (this.getAttribute('target') || '').toLowerCase();
      if (urlBloqueada(this.action) || (destino === '_blank' && !mismoSitio(this.action))) {
        registrar('formulario', this.action);
        return;
      }
      return submitOriginal.apply(this, arguments);
    };
  } catch (e) { /* nada */ }

  /* ---------- 3. scripts, marcos e imágenes de publicidad ---------- */

  function vigilarPropiedad(prototipo, prop, tipo) {
    try {
      var d = Object.getOwnPropertyDescriptor(prototipo, prop);
      if (!d || !d.set || !d.configurable) { return; }
      Object.defineProperty(prototipo, prop, {
        configurable: true,
        enumerable: d.enumerable,
        get: d.get,
        set: function (v) {
          if (urlBloqueada(v)) { registrar(tipo, v); this.__nlBloqueado = true; return; }
          d.set.call(this, v);
        }
      });
    } catch (e) { /* nada */ }
  }

  vigilarPropiedad(HTMLScriptElement.prototype, 'src', 'script');
  vigilarPropiedad(HTMLIFrameElement.prototype, 'src', 'marco');
  vigilarPropiedad(HTMLImageElement.prototype, 'src', 'imagen');

  var ETIQUETAS_VIGILADAS = { SCRIPT: 1, IFRAME: 1, IMG: 1, FRAME: 1, EMBED: 1, OBJECT: 1 };

  try {
    var setAttributeOriginal = Element.prototype.setAttribute;
    Element.prototype.setAttribute = function (nombre, valor) {
      var n = String(nombre).toLowerCase();
      if ((n === 'src' || n === 'data') && ETIQUETAS_VIGILADAS[this.tagName] && urlBloqueada(valor)) {
        registrar(this.tagName.toLowerCase(), valor);
        this.__nlBloqueado = true;
        return;
      }
      return setAttributeOriginal.apply(this, arguments);
    };
  } catch (e) { /* nada */ }

  function nodoBloqueado(nodo) {
    if (!nodo || nodo.nodeType !== 1 || !ETIQUETAS_VIGILADAS[nodo.tagName]) { return false; }
    if (nodo.__nlBloqueado) { return true; }
    var url = nodo.getAttribute('src') || nodo.getAttribute('data') || '';
    if (urlBloqueada(url)) { registrar(nodo.tagName.toLowerCase(), url); return true; }
    return false;
  }

  try {
    var appendOriginal = Node.prototype.appendChild;
    Node.prototype.appendChild = function (nodo) {
      if (nodoBloqueado(nodo)) { return nodo; }
      return appendOriginal.apply(this, arguments);
    };
    var insertOriginal = Node.prototype.insertBefore;
    Node.prototype.insertBefore = function (nodo) {
      if (nodoBloqueado(nodo)) { return nodo; }
      return insertOriginal.apply(this, arguments);
    };
  } catch (e) { /* nada */ }

  /* ---------- 4. peticiones de red hechas con JavaScript ---------- */

  try {
    if (window.fetch) {
      var fetchOriginal = window.fetch;
      window.fetch = function (recurso) {
        var url = (recurso && recurso.url) ? recurso.url : recurso;
        if (urlBloqueada(url)) {
          registrar('fetch', url);
          return Promise.reject(new TypeError('Bloqueado por Navegador limpio'));
        }
        return fetchOriginal.apply(this, arguments);
      };
    }
  } catch (e) { /* nada */ }

  try {
    var xhrOpen = XMLHttpRequest.prototype.open;
    var xhrSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (metodo, url) {
      this.__nlBloqueado = urlBloqueada(url);
      if (this.__nlBloqueado) { registrar('xhr', url); }
      return xhrOpen.apply(this, arguments);
    };
    XMLHttpRequest.prototype.send = function () {
      if (this.__nlBloqueado) {
        var xhr = this;
        setTimeout(function () {
          try { xhr.dispatchEvent(new Event('error')); } catch (e) { /* nada */ }
        }, 0);
        return;
      }
      return xhrSend.apply(this, arguments);
    };
  } catch (e) { /* nada */ }

  try {
    if (navigator.sendBeacon) {
      var beaconOriginal = navigator.sendBeacon;
      navigator.sendBeacon = function (url) {
        if (urlBloqueada(url)) { registrar('beacon', url); return true; }
        return beaconOriginal.apply(this, arguments);
      };
    }
  } catch (e) { /* nada */ }

  try {
    if (window.WebSocket) {
      var WSOriginal = window.WebSocket;
      var WSFiltrado = function (url, protocolos) {
        if (urlBloqueada(String(url).replace(/^ws/, 'http'))) {
          registrar('websocket', url);
          throw new Error('Bloqueado por Navegador limpio');
        }
        return protocolos === undefined ? new WSOriginal(url) : new WSOriginal(url, protocolos);
      };
      WSFiltrado.prototype = WSOriginal.prototype;
      WSFiltrado.CONNECTING = 0; WSFiltrado.OPEN = 1; WSFiltrado.CLOSING = 2; WSFiltrado.CLOSED = 3;
      window.WebSocket = WSFiltrado;
    }
  } catch (e) { /* nada */ }

  /* ---------- 5. permisos molestos ---------- */

  try {
    if (window.Notification) {
      window.Notification.requestPermission = function (cb) {
        if (typeof cb === 'function') { cb('denied'); }
        return Promise.resolve('denied');
      };
    }
  } catch (e) { /* nada */ }

  /* ---------- 6. ocultar anuncios (reglas de estilo) ---------- */

  var selectores = (FILTROS.selectores || []).concat(CONFIG.selectoresOcultar || []);

  function insertarEstilos() {
    if (!selectores.length || document.getElementById('navegador-limpio-estilos')) { return; }
    var raiz = document.head || document.documentElement;
    if (!raiz) { return; }
    var estilo = document.createElement('style');
    estilo.id = 'navegador-limpio-estilos';
    estilo.textContent = selectores.join(',\n') + ' { display: none !important; visibility: hidden !important; }';
    raiz.appendChild(estilo);
  }

  /* ---------- 7. capas invisibles que roban el clic ---------- */

  function contieneMedios(el) {
    if (!el || !el.querySelector) { return false; }
    if (/^(VIDEO|IFRAME|CANVAS|IMG|OBJECT|EMBED)$/.test(el.tagName)) { return true; }
    return !!el.querySelector('video, iframe, canvas, object, embed');
  }

  function esCapaTrampa(el) {
    if (!el || el === document.body || el === document.documentElement || el.nodeType !== 1) { return false; }
    var cs;
    try { cs = getComputedStyle(el); } catch (e) { return false; }
    if (cs.position !== 'fixed' && cs.position !== 'absolute') { return false; }
    var z = parseInt(cs.zIndex, 10);
    if (isNaN(z) || z < 100) { return false; }
    var r = el.getBoundingClientRect();
    var ancho = window.innerWidth || 1;
    var alto = window.innerHeight || 1;
    if (r.width < ancho * 0.6 || r.height < alto * 0.6) { return false; }
    if (contieneMedios(el)) { return false; }
    var transparente = parseFloat(cs.opacity) < 0.2 ||
      ((cs.backgroundColor === 'transparent' || cs.backgroundColor === 'rgba(0, 0, 0, 0)') &&
        cs.backgroundImage === 'none' && !String(el.textContent || '').replace(/\s+/g, ''));
    return transparente;
  }

  function quitarCapa(el, origen) {
    registrar('capa invisible (' + origen + ')', el.tagName + (el.id ? '#' + el.id : ''));
    try { el.parentNode.removeChild(el); } catch (e) { el.style.display = 'none'; }
  }

  function limpiarCapas() {
    if (!document.elementsFromPoint || !document.body) { return; }
    var puntos = [[0.5, 0.5], [0.25, 0.25], [0.75, 0.75]];
    for (var i = 0; i < puntos.length; i++) {
      var x = Math.floor((window.innerWidth || 0) * puntos[i][0]);
      var y = Math.floor((window.innerHeight || 0) * puntos[i][1]);
      var pila = document.elementsFromPoint(x, y) || [];
      if (pila.length && esCapaTrampa(pila[0])) { quitarCapa(pila[0], 'revisión'); }
    }
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (esCapaTrampa(t)) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      quitarCapa(t, 'clic');
      return;
    }
    var a = enlaceDe(t);
    if (a && revisarEnlace(a, ev)) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
    }
  }, true);

  /* ---------- 8. botones de colores del control (solo página principal) ---------- */

  function aviso(texto) {
    try {
      var caja = document.getElementById('navegador-limpio-aviso');
      if (!caja) {
        caja = document.createElement('div');
        caja.id = 'navegador-limpio-aviso';
        caja.setAttribute('style', 'position:fixed;left:50%;bottom:60px;transform:translateX(-50%);' +
          'background:rgba(0,0,0,.85);color:#fff;font:28px sans-serif;padding:18px 30px;' +
          'border-radius:12px;z-index:2147483647;pointer-events:none');
        (document.body || document.documentElement).appendChild(caja);
      }
      caja.textContent = texto;
      caja.style.display = 'block';
      clearTimeout(caja.__t);
      caja.__t = setTimeout(function () { caja.style.display = 'none'; }, 3000);
    } catch (e) { /* nada */ }
  }

  if (esTop) {
    document.addEventListener('keydown', function (ev) {
      var k = ev.keyCode;
      if (k === 403) { // rojo: volver al inicio de la app
        ev.preventDefault();
        aviso('Volviendo al inicio…');
        var pasos = history.length - 1;
        if (pasos > 0) { history.go(-pasos); }
      } else if (k === 406) { // azul: cuántas cosas se bloquearon
        ev.preventDefault();
        aviso('Bloqueados en esta página: ' + contador);
      } else if (k === 404) { // verde: recargar
        ev.preventDefault();
        location.reload();
      }
    }, true);
  }

  /* ---------- arranque ---------- */

  function alCargar() {
    insertarEstilos();
    limpiarCapas();
  }

  insertarEstilos();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', alCargar);
  } else {
    alCargar();
  }
  setInterval(limpiarCapas, 1500);

  window.__navegadorLimpioContador = function () { return contador; };
})();
