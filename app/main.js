// T3TR1S UwU: app de escritorio (Mac y Windows).
// La página vive en web/ y se sirve desde un servidor local chiquito (127.0.0.1),
// así el agua (WebGL), los videos y la música funcionan igual que en el navegador, sin internet.
const { app, BrowserWindow, Menu, shell, screen, nativeTheme, session } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, 'web');
const PORT = 47913; // puerto fijo: así la app recuerda los settings entre una vez y otra
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.webm': 'video/webm', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json'
};

function handler(req, res) {
  let p;
  try { p = decodeURIComponent(new URL(req.url, 'http://local').pathname); } catch (e) { res.writeHead(400); return res.end(); }
  if (p === '/') p = '/index.html';
  if (p === '/favicon.ico') { res.writeHead(204); return res.end(); }
  const file = path.join(ROOT, path.normalize(p));
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end(); }
    const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const base = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' };
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (m && (m[1] || m[2])) {
      // los videos y las canciones piden pedazos (Range) para poder saltar a cualquier momento
      let start, end;
      if (m[1]) { start = +m[1]; end = m[2] ? Math.min(+m[2], st.size - 1) : st.size - 1; }
      else { start = Math.max(0, st.size - +m[2]); end = st.size - 1; }
      if (start > end || start >= st.size) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
      res.writeHead(206, { ...base, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1 });
      if (req.method === 'HEAD') return res.end();
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { ...base, 'Content-Length': st.size });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}

function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer(handler);
    srv.once('error', () => {
      // si el puerto está ocupado, cualquiera libre (los settings guardados no se ven esa vez)
      const alt = http.createServer(handler);
      alt.listen(0, '127.0.0.1', () => resolve(alt.address().port));
    });
    srv.listen(PORT, '127.0.0.1', () => resolve(PORT));
  });
}

let win = null;
async function createWindow() {
  const port = await serve();
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  win = new BrowserWindow({
    width: Math.min(1600, width), height: Math.min(1000, height), minWidth: 900, minHeight: 600,
    center: true, show: false, backgroundColor: '#050816', title: 'T3TR1S UwU',
    autoHideMenuBar: true, // en Windows la barra de menú se esconde (Alt la muestra)
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false }
  });
  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(`http://127.0.0.1:${port}/`)) e.preventDefault(); });
  win.on('closed', () => { win = null; });
  await win.loadURL(`http://127.0.0.1:${port}/index.html`);
  // prueba automática (solo cuando la corre GitHub con T3_SMOKE_DIR); en uso normal no pasa nada
  if (process.env.T3_SMOKE_DIR) require('./smoke.js')(win, app);
}

function buildMenu() {
  const mac = process.platform === 'darwin';
  const tpl = [
    ...(mac ? [{ label: app.name, submenu: [{ role: 'about' }, { type: 'separator' }, { role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' }, { type: 'separator' }, { role: 'quit' }] }] : []),
    { label: 'Edición', submenu: [{ role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    { label: 'Ver', submenu: [{ role: 'togglefullscreen', label: 'Pantalla completa' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }] },
    { label: 'Ventana', submenu: mac ? [{ role: 'minimize' }, { role: 'zoom' }, { role: 'close' }] : [{ role: 'minimize' }, { role: 'close' }] }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(tpl));
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    nativeTheme.themeSource = 'dark';
    session.defaultSession.setSpellCheckerEnabled(false);
    app.setAboutPanelOptions({ applicationName: 'T3TR1S UwU', applicationVersion: app.getVersion(), credits: 'para E ♡' });
    buildMenu();
    createWindow();
    app.on('activate', () => { if (!win) createWindow(); });
  });
  app.on('window-all-closed', () => app.quit());
}
