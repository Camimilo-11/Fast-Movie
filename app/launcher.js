/* Pantalla de inicio de Navegador limpio (ES5 para Chromium 53). */
(function () {
  'use strict';

  var CLAVE_URL = 'navegadorLimpio.urlInicio';
  var CLAVE_SESION = 'navegadorLimpio.yaAbierto';
  var ESPERA_MS = 1800;
  var temporizador = null;

  function $(id) { return document.getElementById(id); }

  function leerParametrosDeLanzamiento() {
    try {
      if (window.PalmSystem && window.PalmSystem.launchParams) {
        var p = JSON.parse(window.PalmSystem.launchParams);
        if (p && p.url) { return String(p.url); }
      }
    } catch (e) { /* sin parámetros */ }
    return '';
  }

  function normalizarUrl(texto) {
    texto = String(texto || '').replace(/^\s+|\s+$/g, '');
    if (!texto) { return ''; }
    if (!/^https?:\/\//i.test(texto)) { texto = 'https://' + texto; }
    try {
      var u = new URL(texto);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') { return ''; }
      if (u.hostname.indexOf('.') < 0) { return ''; }
      return u.href;
    } catch (e) { return ''; }
  }

  function urlGuardada() {
    var u = '';
    try { u = localStorage.getItem(CLAVE_URL) || ''; } catch (e) { /* nada */ }
    var config = window.CONFIG_NAVEGADOR || {};
    return normalizarUrl(u) || normalizarUrl(config.urlInicio);
  }

  function mostrar(id) {
    var pantallas = document.querySelectorAll('.pantalla');
    for (var i = 0; i < pantallas.length; i++) { pantallas[i].classList.add('oculto'); }
    $(id).classList.remove('oculto');
    var primero = $(id).querySelector('input, .opcion');
    if (primero) { primero.focus(); }
  }

  function abrir(url) {
    clearTimeout(temporizador);
    try { sessionStorage.setItem(CLAVE_SESION, '1'); } catch (e) { /* nada */ }
    // assign (no replace) para que Atrás o el botón rojo vuelvan a este menú.
    location.assign(url);
  }

  function salir() {
    try {
      if (window.PalmSystem && window.PalmSystem.platformBack) { window.PalmSystem.platformBack(); return; }
    } catch (e) { /* nada */ }
    window.close();
  }

  function irAAjustes() {
    clearTimeout(temporizador);
    $('campo-url').value = urlGuardada();
    $('error').textContent = '';
    mostrar('ajustes');
  }

  function guardar() {
    var url = normalizarUrl($('campo-url').value);
    if (!url) {
      $('error').textContent = 'Esa dirección no es válida. Ejemplo: https://ejemplo.com';
      return;
    }
    try { localStorage.setItem(CLAVE_URL, url); } catch (e) { /* nada */ }
    abrir(url);
  }

  function accion(nombre) {
    if (nombre === 'abrir') {
      var u = urlGuardada();
      if (u) { abrir(u); } else { irAAjustes(); }
    } else if (nombre === 'cambiar') { irAAjustes(); }
    else if (nombre === 'salir') { salir(); }
    else if (nombre === 'guardar') { guardar(); }
    else if (nombre === 'volver') { mostrar('menu'); }
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (t && t.getAttribute && t.getAttribute('data-accion')) { accion(t.getAttribute('data-accion')); }
  });

  // Control remoto: flechas arriba/abajo mueven el foco, OK activa.
  document.addEventListener('keydown', function (ev) {
    var k = ev.keyCode;
    if (k === 403) { ev.preventDefault(); irAAjustes(); return; } // rojo
    var visible = document.querySelector('.pantalla:not(.oculto)');
    if (!visible) { return; }
    var elementos = visible.querySelectorAll('input, .opcion');
    if (!elementos.length) { return; }
    var actual = Array.prototype.indexOf.call(elementos, document.activeElement);
    if (k === 40 || k === 38) {
      ev.preventDefault();
      var siguiente = k === 40 ? actual + 1 : actual - 1;
      if (siguiente < 0) { siguiente = elementos.length - 1; }
      if (siguiente >= elementos.length) { siguiente = 0; }
      elementos[siguiente].focus();
    } else if (k === 13 && document.activeElement && document.activeElement.id === 'campo-url') {
      ev.preventDefault();
      guardar();
    }
  });

  function iniciar() {
    var desdeParametro = normalizarUrl(leerParametrosDeLanzamiento());
    var yaAbierto = false;
    try { yaAbierto = sessionStorage.getItem(CLAVE_SESION) === '1'; } catch (e) { /* nada */ }

    if (yaAbierto && !desdeParametro) { mostrar('menu'); return; }

    var url = desdeParametro || urlGuardada();
    if (!url) { irAAjustes(); return; }

    $('destino').textContent = url;
    mostrar('abriendo');
    temporizador = setTimeout(function () { abrir(url); }, ESPERA_MS);
  }

  // Si el televisor devuelve la página desde la memoria al pulsar Atrás.
  window.addEventListener('pageshow', function (ev) {
    if (ev.persisted) { clearTimeout(temporizador); mostrar('menu'); }
  });

  // Para las pruebas automáticas.
  window.__navegadorLimpioLauncher = { normalizarUrl: normalizarUrl };

  iniciar();
})();
