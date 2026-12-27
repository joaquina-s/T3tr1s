# T3TR1S UwU ♡ Twilight Pacific Edition

Tetris 1P vs CPU con las reglas de Worldwide Combos, hecho para E.

## Jugar online

**https://joaquina-s.github.io/T3tr1s/** (anda en cualquier navegador, también en Mac y celular; con teclado se juega mejor).

## Descargar

En **Releases** está la última versión:

- `T3TR1S-UwU-Mac.dmg`: Mac con chip M (M1, M2, M3, M4…). Abrís el dmg y arrastrás la app a Aplicaciones.
- `T3TR1S-UwU-Mac.zip`: la misma app de Mac, en zip.
- `T3TR1S-UwU-Windows.zip`: Windows de 64 bits. Descomprimís y abrís `T3TR1S UwU.exe`.

Las dos andan sin internet.

### Primera vez en Mac

La app está firmada ad-hoc (sin certificado pago de Apple), así que la primera vez macOS pregunta:

1. Doble clic en la app. Si dice que no puede verificarla, tocá **Listo**.
2. Andá a **Ajustes del Sistema > Privacidad y seguridad**, bajá y tocá **Abrir igualmente**.

Si llegó por USB en vez de bajarla, normalmente abre directo.

### Primera vez en Windows

Si aparece "Windows protegió su PC": **Más información > Ejecutar de todas formas**.

## Cómo se prueba sin tener una Mac

Cada vez que se sube un cambio, GitHub Actions (`.github/workflows/apps.yml`):

1. arma la app de Mac en una **Mac real con chip M** (runner `macos-latest`), la firma y verifica la firma;
2. **abre la app** y la recorre sola: menú, intro, juego, botón de pausa, perder y volver al menú;
3. hace lo mismo con la app de Windows en una PC con Windows;
4. guarda capturas de cada paso y un `report.json` (fps, WebGL, Winamp, canciones, errores) en las ramas `pruebas-mac` y `pruebas-windows` (y en *Actions > la corrida > Artifacts*);
5. si todo pasó, crea un Release con las apps;
6. actualiza la versión online de GitHub Pages.

## Estructura

- `src/`: la página (`index.src.html`), el motor de reglas (`engine.js`), el bot (`ai.js`), la interfaz (`ui.js`) y las pruebas del motor (`test.js`, se corren con `node src/test.js`).
- `tools/build.py`: arma `build/index.html` (web) y `app/web/index.html` (apps, todo local).
- `app/`: la app de Electron. `main.js` sirve la página desde un servidor local; `smoke.js` es la prueba automática; `pack.mjs` arma Mac o Windows.

```sh
python3 tools/build.py
cd app && npm ci && npm start      # probar la app
node pack.mjs mac                  # o: node pack.mjs win
```

## Créditos

Música: Ryuichi Sakamoto (Dream, Self Portrait) y Yuji Ohno (Prologue, Andromeda Smile). Reproductor: Webamp con el skin Altair "Ice". Margaritas y fondo: Replica / Art Game Preservation. Tipografía: Averia Libre (OFL).
