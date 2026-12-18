# Fast Movie — Navegador limpio para tele LG (webOS)

App para televisores LG con webOS que abre siempre la misma página web y le
quita los anuncios, las ventanas emergentes, las capas invisibles que roban el
clic y las redirecciones a sitios de publicidad.

En la tele aparece con el nombre **Navegador limpio**. Se hizo y se pensó para
una LG OLED55B9PSB (webOS 4.5).

## Lo único que necesitas: la IPK

```
dist/com.navegadorlimpio.tv_1.0.1_all.ipk
```

Ese archivo (15 KB) es la app ya lista para instalar en la tele. No hace falta
compilar nada. Funciona en **modo desarrollador** de LG, sin root.

## Qué dirección abre

Viene configurada para abrir **`https://cuevanapro.org/`**.

Hay dos formas de cambiarla:

**A. Desde la tele (sin computador, recomendado)**

1. Abre **Navegador limpio**. Aparece la pantalla "Abriendo…" con la dirección.
2. Durante esos casi 2 segundos, pulsa el **botón rojo** del control.
   (Si la página ya se abrió, pulsa el rojo y elige "Cambiar la dirección".)
3. Escribe la nueva dirección con el teclado de la tele y pulsa
   **Guardar y abrir**.

La tele la recuerda desde ese momento. Este cambio queda solo en esa tele; la
IPK sigue trayendo la dirección original.

**B. En la configuración (cambia la dirección que trae la IPK)**

1. Abre `config.json` y cambia el campo `urlInicio`:
   ```json
   "urlInicio": "https://otra-pagina.com/",
   ```
   Si lo dejas vacío (`""`), la tele pide la dirección la primera vez.
2. Vuelve a generar la IPK y reinstálala (ver
   [Cambiar la configuración](#cambiar-la-configuración-y-volver-a-generar-la-ipk)).

El dominio de `urlInicio` queda siempre permitido por el bloqueador.

## Cómo instalar la IPK en la tele

### Antes de empezar

- La tele conectada a internet y en la **misma red** que tu computador.
  Conviene darle IP fija en el router.
- Una cuenta gratis de **LG Developer**: <https://webostv.developer.lge.com>.
- En el computador (Windows, macOS o Linux), el programa
  **webOS Dev Manager**: <https://github.com/webosbrew/dev-manager-desktop>
  (pestaña *Releases*).

### Pasos

1. En la tele, abre **LG Content Store**, busca **Developer Mode** e instálala.
   (No se comprobó que aparezca en la tienda de Ecuador; si no aparece, ese es
   el primer problema a resolver.)
2. Abre Developer Mode, entra con tu cuenta de LG Developer y activa
   **Dev Mode Status**. La tele se reinicia.
3. Vuelve a abrir Developer Mode y activa **Key Server**. Anota la **IP** y la
   **frase de 6 caracteres** que aparecen (distingue mayúsculas).
4. En el computador, abre webOS Dev Manager y agrega la tele con esa IP y esa
   frase.
5. En Dev Manager, instala el archivo
   `dist/com.navegadorlimpio.tv_1.0.1_all.ipk`.
6. En la lista de apps de la tele aparece **Navegador limpio**. Ábrela.

### Botones del control dentro de la página

| Botón | Qué hace |
|---|---|
| Rojo | Vuelve al menú de la app (abrir, cambiar dirección, salir) |
| Verde | Recarga la página |
| Azul | Muestra cuántas cosas bloqueó en esa página |
| Atrás | Página anterior; desde la primera, vuelve al menú |

### Importante: el modo desarrollador caduca

La sesión de modo desarrollador dura hasta unas 1000 horas. La app Developer
Mode muestra el tiempo que queda; renuévalo con **EXTEND** (con la tele
conectada a internet) antes de que se acabe. Si se acaba, la tele borra
Navegador limpio y hay que volver a instalar la IPK.

## Qué hay en la carpeta

```
Fast Movie/
├── dist/
│   └── com.navegadorlimpio.tv_1.0.1_all.ipk   ← la app lista para instalar
├── config.json        ← tu configuración (dirección y reglas extra)
├── app/               lo que va dentro de la IPK (pantallas, íconos, bloqueador ya armado)
├── src/               fuente del bloqueador y lista base de anuncios a bloquear
├── test/              pruebas automáticas del bloqueador
├── build.js           arma app/ a partir de config.json y genera la IPK
└── package.json       comandos (npm run ...) y herramientas que usa
```

Si solo quieres usar la app, basta con `dist/` (y `config.json` si quieres
cambiar algo).

## Cómo funciona

1. Al abrir la app, la pantalla de inicio (`app/index.html`) lee la dirección
   guardada y abre la página dentro de la misma app.
2. webOS inyecta el bloqueador (`app/webOSUserScripts/userScript.js`) en la
   página y en todos sus marcos. El bloqueador:
   - impide que se abran ventanas emergentes,
   - cancela enlaces hacia sitios de publicidad,
   - corta la carga de scripts, marcos, imágenes y conexiones de esos sitios,
   - quita capas invisibles a pantalla completa que roban el clic,
   - oculta bloques de anuncios,
   - rechaza los permisos de notificaciones.

## Cambiar la configuración y volver a generar la IPK

Solo hace falta si cambias `config.json`. Necesitas **Node.js 20 o más nuevo**.

```bash
npm install                 # instala las herramientas (una sola vez)
npx ares-setup-device --add tele -i "host=IP_DE_LA_TELE" -i "port=9922" -i "username=prisoner"
npx ares-novacom --device tele --getkey   # pide la frase de 6 caracteres
npm run build               # genera la IPK nueva en dist/
npm run instalar            # la instala en la tele
npm run abrir               # la abre
```

También puedes instalar la IPK nueva con Dev Manager, como la primera vez.

Campos de `config.json`:

| Campo | Para qué sirve |
|---|---|
| `urlInicio` | La dirección que se abre. Vacío = la tele la pide la primera vez. |
| `modoEstricto` | `true` = solo deja navegar por los dominios de `dominiosPermitidos` (y el de `urlInicio`); cualquier otra página se cierra. |
| `dominiosPermitidos` | Dominios que nunca se bloquean (por ejemplo, el del reproductor de video). |
| `dominiosBloqueados` | Dominios extra a bloquear. Bloquear `ejemplo.com` bloquea también sus subdominios. |
| `patronesUrl` | Expresiones regulares sobre la dirección completa (por ejemplo `"/popup"`). |
| `selectoresOcultar` | Selectores CSS de bloques que quieras esconder (por ejemplo `".banner-casino"`). |

La lista base de anuncios está en `src/filtros.json`.

Otros comandos útiles:

| Comando | Qué hace |
|---|---|
| `npm run probar` | Corre las pruebas del bloqueador en el computador |
| `npm run inspeccionar` | Abre las herramientas de desarrollo conectadas a la tele (los mensajes del bloqueador empiezan con `[NavegadorLimpio]`) |
| `npm run desinstalar` | Quita la app de la tele |

Si cambias la versión en `app/appinfo.json`, cambia también el nombre del
archivo en el comando `instalar` de `package.json`.

## Límites

- **No es un bloqueador de red como uBlock.** Corre dentro de la página, así
  que no alcanza a frenar lo que carga antes de que se inyecte. Para reforzar,
  en la tele pon un DNS que bloquee publicidad: Configuración → Conexión → tu
  red → configuración avanzada → DNS manual `94.140.14.14` (AdGuard).
- **Motor viejo.** La B9 usa Chromium 53. Si una página no funciona en el
  navegador propio de la tele, tampoco va a funcionar aquí.
- **No se probó en una tele real con webOS 4.5.** La inyección de
  `webOSUserScripts` es una función no oficial de webOS (la misma que usa
  `webosbrew/youtube-webos`).
- **Cuidado con sitios de este tipo:** nunca instales nada que pida la página
  ("actualiza tu reproductor") ni aceptes notificaciones.

## Licencia

MIT. Ver [LICENSE](LICENSE).
