// Prueba automática de la app ya armada. La usa GitHub para abrirla en una Mac con chip M y en Windows:
// recorre menú → intro → juego → pausa → perder → menú, saca capturas y escribe report.json.
// Solo corre si existe la variable T3_SMOKE_DIR; en uso normal nunca se carga.
const fs = require('fs');
const path = require('path');

module.exports = async function smoke(win, app) {
  const dir = process.env.T3_SMOKE_DIR;
  fs.mkdirSync(dir, { recursive: true });
  const wc = win.webContents;
  const rep = { platform: process.platform, arch: process.arch, electron: process.versions.electron, chrome: process.versions.chrome, errors: [], checks: {} };
  wc.on('console-message', (e, level, message) => {
    const lv = e && e.level !== undefined ? e.level : level, msg = e && e.message !== undefined ? e.message : message;
    if (lv === 'error' || lv === 3) rep.errors.push(String(msg).slice(0, 300));
  });
  wc.on('render-process-gone', (e, d) => { rep.errors.push('renderer gone: ' + JSON.stringify(d)); });
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const js = s => wc.executeJavaScript(s, true);
  const shot = async n => fs.writeFileSync(path.join(dir, n + '.png'), (await wc.capturePage()).toPNG());
  const fps = () => js(`new Promise(r=>{let n=0;const t0=performance.now();(function f(){n++;performance.now()-t0<3000?requestAnimationFrame(f):r(+(n/((performance.now()-t0)/1000)).toFixed(1))})()})`);
  const focus = () => { try { win.show(); win.focus(); if (app.focus) app.focus({ steal: true }); wc.focus(); } catch (e) { /* sigue */ } };
  try {
    win.setSize(1440, 900); win.center(); focus();
    await wait(5000);
    const c = rep.checks;
    c.url = wc.getURL();
    c.fontAveria = await js(`document.fonts.check("700 20px 'Averia Libre'")`);
    c.webgl = await js('window.__T3 && __T3.webgl');
    c.winamp = await js('window.__T3 && __T3.webamp');
    c.track = await js('window.__T3 && __T3.track');
    c.files = await js(`Promise.all(['dream.mp3','song.mp3','self-portrait.mp3','andromeda-smile.mp3','eb-lost.mp4','eb-dots.mp4','bloom-alpha.webm','sky.webp'].map(u=>fetch(u,{headers:{Range:'bytes=0-1'}}).then(r=>u+' '+r.status)))`);
    await wait(3000); // que el agua termine de cargar el cielo
    c.fpsMenu = await fps();
    c.waterQualityMenu = await js('__T3.wq');
    await shot('1-menu');
    await js(`document.getElementById('startBtn').click()`);
    await wait(2500); await shot('2-intro');
    // esperar a que termine la intro y la cuenta 3-2-1 (en una compu lenta tarda más)
    for (let i = 0; i < 90; i++) {
      const st = await js('__T3.state');
      if (st === 'play') break;
      if (st === 'pause') { focus(); await js(`document.getElementById('resume').click()`); }
      await wait(500);
    }
    await wait(1500);
    c.stateGame = await js('__T3.state');
    c.fpsGame = await fps();
    await shot('3-game');
    await js(`document.getElementById('pauseBtn').click()`); await wait(600);
    c.pauseOpens = await js(`!document.getElementById('pausa').hidden`);
    await shot('4-pause');
    await js(`document.getElementById('resume').click()`); await wait(300); focus();
    // perder rápido: caídas instantáneas con la barra espaciadora
    for (let i = 0; i < 90; i++) {
      const st = await js('__T3.state');
      if (st === 'pause') { await js(`document.getElementById('resume').click()`); focus(); }
      else if (st !== 'play') break;
      wc.sendInputEvent({ type: 'keyDown', keyCode: 'Space' }); wc.sendInputEvent({ type: 'keyUp', keyCode: 'Space' });
      await wait(90);
    }
    for (let i = 0; i < 40 && await js(`document.getElementById('result').hidden`); i++) await wait(250);
    c.resultShown = await js(`!document.getElementById('result').hidden`);
    await wait(1500); await shot('5-result');
    await js(`document.getElementById('resMenu').click()`); await wait(1500);
    c.backToMenu = await js('__T3.state');
    await shot('6-menu-again');
  } catch (e) { rep.fatal = String((e && e.stack) || e); }
  const c = rep.checks;
  rep.ok = !rep.fatal && c.fontAveria === true && c.winamp === true && ['play', 'over'].includes(c.stateGame) && c.pauseOpens === true && c.backToMenu === 'menu';
  fs.writeFileSync(path.join(dir, 'report.json'), JSON.stringify(rep, null, 2));
  console.log(JSON.stringify(rep, null, 2));
  app.exit(rep.ok ? 0 : 1);
};
