#!/usr/bin/env node
/*
 * Arma la app a partir de config.json y la empaqueta como IPK.
 *   node build.js               -> genera los archivos y el IPK en dist/
 *   node build.js --sin-paquete -> solo genera los archivos (sin IPK)
 */
'use strict';
var fs = require('fs');
var path = require('path');
var childProcess = require('child_process');

var raiz = __dirname;
var leer = function (p) { return fs.readFileSync(path.join(raiz, p), 'utf8'); };

var config = JSON.parse(leer('config.json'));
var filtros = JSON.parse(leer('src/filtros.json'));

function limpiar(obj) {
  var r = {};
  Object.keys(obj).forEach(function (k) { if (k.charAt(0) !== '_') { r[k] = obj[k]; } });
  return r;
}
config = limpiar(config);
filtros = limpiar(filtros);
config.dominiosPermitidos = config.dominiosPermitidos || [];

// El dominio de la página fija siempre queda permitido.
if (config.urlInicio) {
  var host;
  try { host = new URL(config.urlInicio).hostname.replace(/^www\./, ''); }
  catch (e) { console.error('urlInicio no es una dirección válida:', config.urlInicio); process.exit(1); }
  if (config.dominiosPermitidos.indexOf(host) < 0) { config.dominiosPermitidos.push(host); }
}

// 1. userScript.js (bloqueador con la configuración incrustada)
var fuente = leer('src/bloqueador.js');
if (fuente.indexOf('/*__CONFIG__*/ {}') < 0 || fuente.indexOf('/*__FILTROS__*/ {}') < 0) {
  console.error('No encontré los marcadores en src/bloqueador.js'); process.exit(1);
}
var userScript = fuente
  .replace('/*__CONFIG__*/ {}', JSON.stringify(config, null, 2))
  .replace('/*__FILTROS__*/ {}', JSON.stringify(filtros, null, 2));
fs.mkdirSync(path.join(raiz, 'app/webOSUserScripts'), { recursive: true });
fs.writeFileSync(path.join(raiz, 'app/webOSUserScripts/userScript.js'), userScript);

// 2. config.js de la pantalla de inicio
fs.writeFileSync(path.join(raiz, 'app/config.js'),
  '/* Generado por build.js. No lo edites: cambia config.json. */\n' +
  'window.CONFIG_NAVEGADOR = ' + JSON.stringify({ urlInicio: config.urlInicio || '' }) + ';\n');

// 3. Comprobar que todo es ES5 (la tele usa Chromium 53)
try {
  var acorn = require('acorn');
  ['app/webOSUserScripts/userScript.js', 'app/launcher.js', 'app/config.js'].forEach(function (f) {
    acorn.parse(leer(f), { ecmaVersion: 5 });
  });
  console.log('Sintaxis ES5: correcta');
} catch (e) {
  if (e.code === 'MODULE_NOT_FOUND') { console.log('(acorn no instalado: omito la revisión de sintaxis)'); }
  else { console.error('Error de sintaxis para Chromium 53:', e.message); process.exit(1); }
}

console.log('Página fija:', config.urlInicio || '(se pide en la tele la primera vez)');
console.log('Dominios permitidos:', config.dominiosPermitidos.join(', ') || '(ninguno)');

// 4. Empaquetar
if (process.argv.indexOf('--sin-paquete') >= 0) { process.exit(0); }
fs.mkdirSync(path.join(raiz, 'dist'), { recursive: true });
var ares = path.join(raiz, 'node_modules/.bin/ares-package' + (process.platform === 'win32' ? '.cmd' : ''));
if (!fs.existsSync(ares)) { ares = 'ares-package'; }
var r = childProcess.spawnSync(ares, ['--no-minify', '-o', path.join(raiz, 'dist'), path.join(raiz, 'app')],
  { stdio: 'inherit', shell: process.platform === 'win32' });
process.exit(r.status === null ? 1 : r.status);
