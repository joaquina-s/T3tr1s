// ===== Interfaz: consola cyber, agua y bloom suave =====
const $ = id => document.getElementById(id);
const cv = $('cv'), G2MAIN = cv.getContext('2d'); let g2 = G2MAIN;
// paleta de la consola (blancos, lavandas, celestes y un rosa) en lugar del arcoíris
const RAINBOW = ['#ffffff', '#e3e9ff', '#cfd6ff', '#88ccff', '#6f9bff', '#3355ff', '#a98bff', '#ffb3cf'];
const PCOL = ['#7ff0ff', '#ffb88a', '#4d74ff', '#fff2a8', '#b38cff', '#ff6f9a', '#7cf5c6']; // I L J O T Z S en pastel cyber
function mixc(hex, to, w) { const a = parseInt(hex.slice(1), 16), b = parseInt(to.slice(1), 16); return 'rgb(' + [16, 8, 0].map(s => Math.round(((a >> s) & 255) * (1 - w) + ((b >> s) & 255) * w)) + ')'; }
const CC = [];
PCOL.forEach((c, i) => { CC[i + 1] = { b: c, hi: mixc(c, '#ffffff', .6), lo: mixc(c, '#0b0d2a', .5) }; });
CC[GARB] = { b: '#7d85b4', hi: '#cfd6ff', lo: '#2d2d4a' };
CC[BOMB] = { b: '#10122a', hi: '#2d2d4a', lo: '#050509' };
CC[SOLID] = { b: '#2d2d4a', hi: '#4a5078', lo: '#14162e' };
const DISP = "'Averia Libre', Georgia, serif", TEXT = DISP;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PHRASES = ['¡Brillo total!', '✦ ultra ✦', '¡Divine!', '¡Glitch!', '♡ UwU ♡', '¡Mágico!', '⋆ cyber ⋆', '¡Señal clara!', '¡Brillá!', '¡Sin límites!'];
const DIFF = { easy: 'Fácil', normal: 'Normal', hard: 'Difícil', insane: 'Pesadilla' };
const DESC = {
  mode: { basic: 'Basic: bolsa de 7, solo la T hace spin y los quads sostienen el back-to-back.', chaos: 'Chaos: bolsa de 21 y todas las piezas hacen spin; los quads cortan el back-to-back.' },
  garbage: { holes: 'Holes: basura de 9 bloques con un hueco.', bombs: 'Bombs: filas llenas con una estrella que explota si apoyás algo encima.' },
  cpu: { easy: 'La CPU juega lento y se equivoca seguido.', normal: 'La CPU juega a ritmo medio, sin mirar la pieza siguiente.', hard: 'La CPU juega a 2,2 piezas por segundo y planifica con la siguiente.', insane: 'La CPU juega a 3,4 piezas por segundo y no regala nada.' }
};
const ACTIONS = [['left', 'Mover a la izquierda'], ['right', 'Mover a la derecha'], ['soft', 'Bajar'], ['hard', 'Caer'], ['cw', 'Girar horario'], ['ccw', 'Girar antihorario'], ['r180', 'Girar 180°'], ['hold', 'Hold'], ['pause', 'Pausa']];
const DEF = { binds: { left: ['ArrowLeft'], right: ['ArrowRight'], soft: ['ArrowDown'], hard: ['Space'], cw: ['ArrowUp', 'KeyX'], ccw: ['KeyZ', 'ControlLeft'], r180: ['KeyA'], hold: ['KeyC', 'ShiftLeft'], pause: ['Escape', 'KeyP'] }, das: 150, arr: 25, sdr: 25, grav: 1000, sound: true };
const clone = o => JSON.parse(JSON.stringify(o));
let S = clone(DEF);
let O = { mode: 'basic', garbage: 'holes', cpu: 'normal', minutes: '2' };
function save() { try { localStorage.setItem('cuatro-vs', JSON.stringify({ S, O })); } catch (e) { /* sin almacenamiento */ } }
function load(d) {
  let raw = d && d.S ? d : null;
  if (!raw) { try { raw = JSON.parse(localStorage.getItem('cuatro-vs') || 'null'); } catch (e) { raw = null; } }
  if (raw && raw.S) S = Object.assign(clone(DEF), raw.S, { binds: Object.assign(clone(DEF.binds), raw.S.binds || {}) });
  if (raw && raw.O) O = Object.assign(O, raw.O);
}
function keyName(c) {
  const m = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Space: 'Espacio', ShiftLeft: 'Shift', ShiftRight: 'Shift der.', ControlLeft: 'Ctrl', ControlRight: 'Ctrl der.', AltLeft: 'Alt', AltRight: 'Alt der.', Escape: 'Esc', Enter: 'Enter', Tab: 'Tab', Backspace: 'Borrar', Slash: '/', Period: '.', Comma: ',', Semicolon: 'Ñ' };
  if (m[c]) return m[c]; if (/^Key/.test(c)) return c.slice(3); if (/^Digit/.test(c)) return c.slice(5); if (/^Numpad/.test(c)) return 'Num ' + c.slice(6);
  return c.replace(/[^\w ]/g, '');
}
function actOf(code) { for (const a in S.binds) if (S.binds[a].includes(code)) return a; return null; }

// ---- layout, cielo y sprites ----
let DPR = 1, VW = 0, VH = 0, U = 20, LY = null;
const tiles = document.createElement('canvas');
let SPR = new Map();
function layout() {
  const st = $('stage'); VW = st.clientWidth; VH = st.clientHeight; DPR = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR); cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
  const wide = VW / VH > 1.5;
  const sideW = wide ? 20.6 : 14.75, mid = wide ? 6.6 : 3.9, cols = sideW * 2 + mid, rows = 23.8;
  // abajo, en el centro, queda lugar para el Winamp (116 px de alto + aire)
  const RES = WAMP_FIT + 16;
  U = Math.max(8, Math.floor(Math.min((VW - 24) / cols, (VH - 16 - RES) / rows)));
  const ox = Math.round((VW - cols * U) / 2), oy = Math.max(4, Math.round((VH - rows * U - RES) / 2));
  const by = oy + 2 * U;
  const side = i => {
    const sx = ox + (i ? sideW + mid : 0) * U;
    if (wide) return { wide, sx, hold: [sx, by, 4.4 * U, 3.7 * U], meter: sx + 4.85 * U, bx: sx + 5.6 * U, next: [sx + 16.2 * U, by, 4.4 * U, 15.2 * U], stats: [sx + .25 * U, by + 5 * U], nNext: 5 };
    return { wide, sx, meter: sx, bx: sx + .7 * U, hold: [sx + 11.05 * U, by, 3.7 * U, 2.9 * U], next: [sx + 11.05 * U, by + 3.3 * U, 3.7 * U, 8.4 * U], stats: [sx + 11.25 * U, by + 12.6 * U], nNext: 3 };
  };
  LY = { wide, by, cx: ox + (sideW + mid / 2) * U, sides: [side(0), side(1)], wampTop: oy + rows * U + 8 };
  placeWamp();
  // las figuras de las esquinas ocupan el hueco libre al costado de cada pozo
  const free = LY.sides[0].bx - U * .3 - 6, ch = VH - (wide ? by + 11.4 * U : by + 21.8 * U);
  // 15 % más grandes que el hueco: lo que sobra queda apenas detrás del borde del tablero, la parte de abajo se ve entera
  $('corners').style.setProperty('--cw', Math.round(Math.max(138, Math.min(390, free * 1.15, ch * .71 * 1.15))) + 'px');
  SPR = new Map(); TXC.clear(); staticKey = '';
  tiles.width = Math.round(10 * U * DPR); tiles.height = Math.round(20 * U * DPR);
  const t = tiles.getContext('2d'); t.setTransform(DPR, 0, 0, DPR, 0, 0);
  t.fillStyle = '#050509'; t.fillRect(0, 0, 10 * U, 20 * U);
  const gp = Math.max(1, Math.round(U * .08));
  for (let y = 0; y < 20; y++) for (let x = 0; x < 10; x++) { t.fillStyle = (x + y) % 2 ? '#0c0f1f' : '#0a0c19'; rrp(t, x * U + gp, y * U + gp, U - 2 * gp, U - 2 * gp, U * .2); t.fill(); }
  waterResize();
}
function rrp(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
// celdas de vidrio pastel, con un brillito
function sprite(v, s) {
  const key = v + '|' + Math.round(s * 4); let cn = SPR.get(key); if (cn) return cn;
  cn = document.createElement('canvas'); const px = Math.ceil(s * DPR); cn.width = cn.height = px;
  const c = cn.getContext('2d'); c.setTransform(DPR, 0, 0, DPR, 0, 0);
  const col = CC[v], gp = Math.max(1, s * .07), w = s - gp, r = s * .24;
  c.fillStyle = col.lo; rrp(c, 0, 0, w, w, r); c.fill();
  const gr = c.createLinearGradient(0, 0, 0, w); gr.addColorStop(0, col.hi); gr.addColorStop(.5, col.b); gr.addColorStop(1, mixc(col.b, col.lo, .35));
  c.fillStyle = gr; rrp(c, w * .06, w * .05, w * .88, w * .84, r * .85); c.fill();
  c.lineWidth = Math.max(1, s * .045); c.strokeStyle = 'rgba(255,255,255,.5)'; rrp(c, w * .06, w * .05, w * .88, w * .84, r * .85); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.62)'; rrp(c, w * .18, w * .12, w * .44, w * .15, w * .08); c.fill();
  if (v === BOMB) { starPath(c, w / 2, w / 2 + w * .02, w * .36, w * .16, 5); c.fillStyle = '#88ccff'; c.fill(); starPath(c, w / 2, w / 2 + w * .02, w * .18, w * .08, 5); c.fillStyle = '#ffffff'; c.fill(); }
  else if (v === SOLID) { c.fillStyle = col.hi; c.beginPath(); c.moveTo(w / 2, w * .28); c.lineTo(w * .72, w / 2); c.lineTo(w / 2, w * .72); c.lineTo(w * .28, w / 2); c.fill(); }
  else if (v !== GARB) { const x = w * .76, y = w * .27, q = w * .1; c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.moveTo(x, y - q); c.quadraticCurveTo(x, y, x + q, y); c.quadraticCurveTo(x, y, x, y + q); c.quadraticCurveTo(x, y, x - q, y); c.quadraticCurveTo(x, y, x, y - q); c.fill(); }
  SPR.set(key, cn); return cn;
}
function starPath(c, x, y, ro, ri, n) { c.beginPath(); for (let i = 0; i < n * 2; i++) { const r = i % 2 ? ri : ro, a = -Math.PI / 2 + i * Math.PI / n; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); }
// basura: mini pantallas CRT grises con estática de tele vieja.
// Se dibujan GF cuadros de ruido una sola vez por tamaño; en cada frame solo se elige cuál mostrar (igual de liviano que un cubito normal)
const GF = 6, GF_MS = 70;
function garbSprite(s, f) {
  const key = 'g|' + Math.round(s * 4) + '|' + f; let cn = SPR.get(key); if (cn) return cn;
  cn = document.createElement('canvas'); const px = Math.ceil(s * DPR); cn.width = cn.height = px;
  const c = cn.getContext('2d'); c.setTransform(DPR, 0, 0, DPR, 0, 0);
  const col = CC[GARB], gp = Math.max(1, s * .07), w = s - gp, r = s * .24;
  const sx = w * .06, sy = w * .05, sw = w * .88, sh = w * .84, sr = r * .85;
  c.fillStyle = col.lo; rrp(c, 0, 0, w, w, r); c.fill();
  c.save(); rrp(c, sx, sy, sw, sh, sr); c.clip();
  // estática: ruido gris frío, en granos chiquitos
  const n = Math.max(8, Math.round(sw / 1.5)), m = Math.max(8, Math.round(sh / 1.5));
  const nc = document.createElement('canvas'); nc.width = n; nc.height = m;
  const nx = nc.getContext('2d'), id = nx.createImageData(n, m), d = id.data;
  let seed = (f + 1) * 9301 + Math.round(s * 7) * 49297;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n * m; i++) { const v = 52 + rnd() * 150; d[i * 4] = v * .9; d[i * 4 + 1] = v * .94; d[i * 4 + 2] = v * 1.08; d[i * 4 + 3] = 255; }
  nx.putImageData(id, 0, 0);
  c.imageSmoothingEnabled = false; c.drawImage(nc, sx, sy, sw, sh); c.imageSmoothingEnabled = true;
  // banda que rueda, como la imagen de una tele que no engancha
  const by = sy + sh * ((f + .5) / GF), bg = c.createLinearGradient(0, by - sh * .22, 0, by + sh * .22);
  bg.addColorStop(0, 'rgba(225,235,255,0)'); bg.addColorStop(.5, 'rgba(225,235,255,.28)'); bg.addColorStop(1, 'rgba(225,235,255,0)');
  c.fillStyle = bg; c.fillRect(sx, sy, sw, sh);
  // líneas de barrido
  c.fillStyle = 'rgba(4,8,24,.32)'; const lh = 1 / DPR;
  for (let y = sy; y < sy + sh; y += Math.max(1.5, 2 / DPR * 1.5)) c.fillRect(sx, y, sw, Math.max(lh, .6));
  // bordes oscuros de tubo
  const vg = c.createRadialGradient(sx + sw / 2, sy + sh / 2, sw * .22, sx + sw / 2, sy + sh / 2, sw * .72);
  vg.addColorStop(0, 'rgba(10,14,40,0)'); vg.addColorStop(1, 'rgba(10,14,40,.62)');
  c.fillStyle = vg; c.fillRect(sx, sy, sw, sh);
  c.restore();
  // el mismo vidrio con brillito que los otros cubitos
  c.lineWidth = Math.max(1, s * .045); c.strokeStyle = 'rgba(255,255,255,.5)'; rrp(c, sx, sy, sw, sh, sr); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.5)'; rrp(c, w * .18, w * .12, w * .44, w * .15, w * .08); c.fill();
  SPR.set(key, cn); return cn;
}
function cell(x, y, s, v) {
  if (v === GARB) { const f = (((performance.now() / GF_MS) | 0) + ((x * 7 + y * 13) / s | 0)) % GF; g2.drawImage(garbSprite(s, f), x, y, s, s); return; }
  g2.drawImage(sprite(v, s), x, y, s, s);
}
function mini(t, cx, cy, s, alpha) {
  const sh = SHAPES[t][0]; let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
  for (let i = 0; i < 8; i += 2) { x0 = Math.min(x0, sh[i]); x1 = Math.max(x1, sh[i]); y0 = Math.min(y0, sh[i + 1]); y1 = Math.max(y1, sh[i + 1]); }
  const ox = cx - (x1 - x0 + 1) * s / 2 - x0 * s, oy = cy - (y1 - y0 + 1) * s / 2 - y0 * s;
  g2.globalAlpha = alpha || 1; for (let i = 0; i < 8; i += 2) cell(ox + sh[i] * s, oy + sh[i + 1] * s, s, t + 1); g2.globalAlpha = 1;
}
// ---- texto (Averia, con bloom) ----
// el blur de canvas es caro: cada texto con glow se dibuja una sola vez en un canvas chico y después se copia
const TXC = new Map();
function textSprite(key, s, size, font, paint, blur) {
  let e = TXC.get(key); if (e) return e;
  if (TXC.size > 500) TXC.clear();
  g2.font = font; const tw = g2.measureText(s).width;
  const pad = Math.ceil(blur * 1.8 + 4), w = Math.ceil(tw + pad * 2), h = Math.ceil(size * 1.45 + pad * 2), base = pad + size * 1.08;
  const cn = document.createElement('canvas'); cn.width = Math.ceil(w * DPR); cn.height = Math.ceil(h * DPR);
  const c = cn.getContext('2d'); c.setTransform(DPR, 0, 0, DPR, 0, 0); c.font = font; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  paint(c, pad, base);
  e = { cn, w, h, ox: pad, oy: base, tw }; TXC.set(key, e); return e;
}
function putSprite(e, x, y, a) { g2.drawImage(e.cn, x - e.ox - (a === 'center' ? e.tw / 2 : a === 'right' ? e.tw : 0), y - e.oy, e.w, e.h); }
function txt(s, x, y, size, o) {
  o = o || {}; const font = (o.w || 700) + ' ' + Math.round(size) + 'px ' + DISP;
  if (!o.glow) { g2.font = font; g2.fillStyle = o.c || '#fff'; g2.textAlign = o.a || 'left'; g2.textBaseline = 'alphabetic'; g2.fillText(s, x, y); return; }
  const sz = Math.round(size), bl = sz * .7;
  const e = textSprite('t|' + s + '|' + sz + '|' + (o.c || '#fff') + '|' + o.glow + '|' + (o.w || 700), s, sz, font, (c, px, py) => {
    c.fillStyle = o.c || '#fff'; c.shadowColor = o.glow; c.shadowBlur = bl * DPR; c.fillText(s, px, py);
  }, bl);
  putSprite(e, x, y, o.a || 'left');
}
const FANCY = { chrome: ['#ffffff', 'rgba(170,205,255,.95)'], gold: ['#bfeaff', 'rgba(136,204,255,.95)'], rainbow: ['#ffd3e2', 'rgba(255,120,170,.9)'] };
function fancy(s, x, y, size, o) {
  o = o || {}; size = Math.max(4, Math.round(size)); const font = '700 ' + size + 'px ' + DISP, st = o.gold ? 'gold' : o.rainbow ? 'rainbow' : 'chrome';
  const [fill, glow] = FANCY[st], bl = size * .9;
  const e = textSprite('f|' + s + '|' + size + '|' + st + '|' + (o.outline ? 1 : 0), s, size, font, (c, px, py) => {
    c.shadowColor = glow;
    if (o.outline) {
      c.lineJoin = 'round'; c.lineWidth = Math.max(1.5, size * .035); c.strokeStyle = '#fff';
      for (const k of [.8, .35, .1]) { c.shadowBlur = size * k * DPR; c.strokeText(s, px, py); }
    } else {
      c.fillStyle = fill;
      for (const k of [.9, .45, .12]) { c.shadowBlur = size * k * DPR; c.fillText(s, px, py); }
    }
  }, bl);
  putSprite(e, x, y, o.a || 'center');
  return e.tw;
}
function fitSize(s, size, maxW) { g2.font = '700 ' + Math.round(size) + 'px ' + DISP; const w = g2.measureText(s).width * 1.12; return w > maxW ? size * maxW / w : size; }
// paneles de consola: casi negro, costura #2d2d4a, cabezal con dos puntitos
function panel(x, y, w, h, r, glow) {
  g2.save(); if (glow) { g2.shadowColor = glow; g2.shadowBlur = U * .9; }
  g2.fillStyle = 'rgba(5,5,9,.86)'; rrp(g2, x, y, w, h, r); g2.fill(); g2.restore();
  g2.lineWidth = 1; g2.strokeStyle = '#2d2d4a'; rrp(g2, x + .5, y + .5, w - 1, h - 1, r); g2.stroke();
}
function head(x, y, w, r, label) {
  const hh = U * .95;
  g2.save(); rrp(g2, x + .5, y + .5, w - 1, hh, [r, r, 0, 0]); g2.fillStyle = '#10122a'; g2.fill(); g2.restore();
  g2.fillStyle = '#2d2d4a'; g2.fillRect(x + 1, y + hh, w - 2, 1);
  g2.save(); g2.lineWidth = 1; g2.strokeStyle = '#3355ff'; g2.shadowColor = 'rgba(51,85,255,.8)'; g2.shadowBlur = U * .3;
  for (const dx of [.42, .78]) { g2.beginPath(); g2.arc(x + dx * U, y + hh / 2, U * .12, 0, 7); g2.stroke(); }
  g2.restore();
  txt(label.toUpperCase(), x + U * 1.08, y + hh * .7, U * .4, { c: '#7d85b4', glow: 'rgba(125,133,180,.85)' });
}
function rr(x, y, w, h, r, c) { g2.fillStyle = c; rrp(g2, x, y, w, h, r); g2.fill(); }
function sparkle(x, y, r, col, a) {
  g2.globalAlpha = a; g2.fillStyle = col; g2.beginPath(); g2.moveTo(x, y - r);
  g2.quadraticCurveTo(x, y, x + r, y); g2.quadraticCurveTo(x, y, x, y + r); g2.quadraticCurveTo(x, y, x - r, y); g2.quadraticCurveTo(x, y, x, y - r); g2.fill();
}

// ---- particulas y cometas ----
const PARTS = [], COMETS = [];
const STARS = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random() * .72, s: .5 + Math.random() * 1.3, p: Math.random() * 6.28, v: .6 + Math.random() * 2 }));
function emit(x, y, n, o) {
  o = o || {}; if (RM) n = Math.ceil(n / 5);
  for (let i = 0; i < n && PARTS.length < 700; i++) {
    const ang = o.ang != null ? o.ang + (Math.random() - .5) * (o.spread || 1) : Math.random() * 6.28;
    const sp = (o.speed == null ? 1 : o.speed) * (.3 + Math.random()) * U * 10;
    PARTS.push({ x: x + (o.w ? (Math.random() - .5) * o.w : 0), y: y + (o.h ? (Math.random() - .5) * o.h : 0), vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
      g: (o.g == null ? .6 : o.g) * U * 14, life: 0, max: (o.life || 700) * (.6 + Math.random() * .6), r: (o.size || .25) * U * (.5 + Math.random()),
      c: o.c || RAINBOW[(Math.random() * RAINBOW.length) | 0], k: o.k || 'spark', rot: Math.random() * 6.28, vr: (Math.random() - .5) * 12 });
  }
}
function stepParts(dt) {
  const s = dt / 1000;
  for (let i = PARTS.length - 1; i >= 0; i--) {
    const p = PARTS[i]; p.life += dt;
    if (p.life >= p.max) { PARTS[i] = PARTS[PARTS.length - 1]; PARTS.pop(); continue; }
    p.vy += p.g * s; p.vx *= .985; p.x += p.vx * s; p.y += p.vy * s; p.rot += p.vr * s;
  }
}
function drawParts() {
  g2.globalCompositeOperation = state === 'menu' ? 'source-over' : 'lighter';
  for (const p of PARTS) {
    const a = 1 - p.life / p.max;
    if (p.k === 'spark') sparkle(p.x, p.y, p.r * (.5 + .5 * a), p.c, a);
    else if (p.k === 'shard') {
      g2.save(); g2.translate(p.x, p.y); g2.rotate(p.rot); g2.globalAlpha = a; g2.fillStyle = p.c;
      g2.beginPath(); g2.moveTo(0, -p.r * 1.7); g2.lineTo(p.r * .6, 0); g2.lineTo(0, p.r * 1.7); g2.lineTo(-p.r * .6, 0); g2.fill(); g2.restore();
    } else { g2.globalAlpha = a; g2.fillStyle = p.c; g2.beginPath(); g2.arc(p.x, p.y, p.r * .45, 0, 7); g2.fill(); }
  }
  g2.globalAlpha = 1; g2.globalCompositeOperation = 'source-over';
}
const ease = k => 1 - (1 - k) * (1 - k);
function cometPos(c, k) { const mx = (c.x0 + c.x1) / 2, my = Math.min(c.y0, c.y1) - U * 7, u = 1 - k; return [u * u * c.x0 + 2 * u * k * mx + k * k * c.x1, u * u * c.y0 + 2 * u * k * my + k * k * c.y1]; }
function stepComets(dt, now) {
  for (let i = COMETS.length - 1; i >= 0; i--) {
    const c = COMETS[i]; c.t += dt; const k = Math.min(1, c.t / c.dur), [x, y] = cometPos(c, ease(k));
    if (Math.random() < .8) emit(x, y, 1, { size: .24, life: 520, g: .25, speed: .12 });
    if (k >= 1) { emit(c.x1, c.y1, 12 + c.n * 2, { size: .3, speed: .7, life: 650 }); FX[c.dest].meter = now + 300; COMETS.splice(i, 1); }
  }
}
function drawComets() {
  g2.globalCompositeOperation = 'lighter';
  for (const c of COMETS) {
    const k = ease(Math.min(1, c.t / c.dur)), w = U * (.32 + Math.min(c.n, 10) * .05);
    for (let j = 7; j >= 0; j--) { const [x, y] = cometPos(c, Math.max(0, k - j * .03)); g2.globalAlpha = .9 * (1 - j / 9); g2.fillStyle = RAINBOW[j]; g2.beginPath(); g2.arc(x, y, w * (1 - j / 11), 0, 7); g2.fill(); }
    const [x, y] = cometPos(c, k); g2.globalAlpha = 1; g2.fillStyle = '#fff'; g2.beginPath(); g2.arc(x, y, w * .55, 0, 7); g2.fill();
  }
  g2.globalAlpha = 1; g2.globalCompositeOperation = 'source-over';
}
const mkfx = () => ({ pop: null, flash: [], trail: null, shake: 0, nudge: 0, ko: 0, plus: 0, meter: 0, rainbow: 0 });
let FX = [mkfx(), mkfx()], PHRASE = null;

// ---- capa estática: paneles, cabezales, nombres, marcos y pistas del medidor (con su glow), dibujada una vez ----
const STATIC = document.createElement('canvas'); let staticKey = '';
function ensureStatic() {
  const key = [VW, VH, DPR, U, cpuLevel, game ? game.otWaves : 0].join('|'); if (key === staticKey) return;
  staticKey = key; STATIC.width = cv.width; STATIC.height = cv.height;
  g2 = STATIC.getContext('2d'); g2.setTransform(DPR, 0, 0, DPR, 0, 0); g2.clearRect(0, 0, VW, VH);
  try {
    const by = LY.by;
    for (let i = 0; i < 2; i++) {
      const L = LY.sides[i];
      const name = (i === 0 ? 'vos ♡' : 'cpu ' + DIFF[cpuLevel].toLowerCase()).toUpperCase(), ns = U * .5;
      g2.font = '700 ' + Math.round(ns) + 'px ' + DISP; const nw = g2.measureText(name).width + U * 1.6;
      panel(L.bx + 5 * U - nw / 2, by + 20.62 * U, nw, U * 1.05, U * .5);
      txt(name, L.bx + 5 * U, by + 21.32 * U, ns, { a: 'center', glow: 'rgba(170,205,255,.9)' });
      const [hx, hy, hw, hh] = L.hold; panel(hx, hy, hw, hh, U * .4); head(hx, hy, hw, U * .4, 'hold');
      const [nx, ny, nw2, nh] = L.next;
      rr(L.meter, by, U * .5, 20 * U, U * .25, '#10122a');
      g2.lineWidth = 1; g2.strokeStyle = '#2d2d4a'; rrp(g2, L.meter + .5, by + .5, U * .5 - 1, 20 * U - 1, U * .25); g2.stroke();
      g2.save(); g2.shadowColor = 'rgba(51,85,255,.75)'; g2.shadowBlur = U;
      rr(L.bx - U * .3, by - U * .3, 10.6 * U, 20.6 * U, U * .45, 'rgba(5,5,9,.94)'); g2.restore();
      g2.save(); g2.lineWidth = Math.max(1.2, U * .075); g2.strokeStyle = 'rgba(255,255,255,.88)'; g2.shadowColor = 'rgba(200,220,255,.9)'; g2.shadowBlur = U * .45;
      rrp(g2, L.bx - U * .3, by - U * .3, 10.6 * U, 20.6 * U, U * .45); g2.stroke(); g2.restore();
        }
    const w = LY.wide, cx = LY.cx, ot = game && game.otWaves;
    const pw = U * (w ? 5.8 : 3.6), ph = U * (w ? (ot ? 13.1 : 12) : (ot ? 10.2 : 9.3));
    panel(cx - pw / 2, by, pw, ph, U * .45, 'rgba(51,85,255,.45)'); head(cx - pw / 2, by, pw, U * .45, w ? 'match' : '');
  } finally { g2 = G2MAIN; }
}
// ---- dibujo por jugador ----
function drawSide(p, i, now) {
  const L = LY.sides[i], f = FX[i], by = LY.by;
  const sh = f.shake > now ? (Math.random() - .5) * U * .5 : 0, nd = f.nudge > now ? U * .16 : 0;
  const bx = L.bx + sh, bY = by + nd;
  // hold y next (los paneles están en la capa estática)
  const [hx, hy, hw, hh] = L.hold;
  if (p.hold >= 0) mini(p.hold, hx + hw / 2, hy + U * .95 + (hh - U * .95) / 2, U * (L.wide ? .8 : .6), p.holdUsed ? .3 : 1);
  const [nx, ny, nw2, nh] = L.next; panel(nx, ny, nw2, nh, U * .4); head(nx, ny, nw2, U * .4, 'next');
  for (let k = 0; k < L.nNext; k++) {
    const s = L.wide ? (k ? .68 : .84) : (k ? .52 : .62), yy = L.wide ? ny + U * (2.9 + k * 2.75) : ny + U * (2.5 + k * 2.35);
    mini(p.next(k), nx + nw2 / 2, yy, U * s);
  }
  // medidor de basura
  const tot = p.incoming.length, ready = p.readyCount(clock);
  if (tot) {
    const n = Math.min(20, tot), r = Math.min(20, ready);
    g2.save(); g2.shadowColor = 'rgba(136,204,255,.9)'; g2.shadowBlur = U * .5;
    rr(L.meter, by + (20 - n) * U, U * .5, n * U, U * .25, '#88ccff');
    if (r) { g2.shadowColor = 'rgba(255,226,122,.95)'; rr(L.meter, by + (20 - r) * U, U * .5, r * U, U * .25, '#ffe27a'); }
    g2.restore();
  }
  if (f.meter > now) { g2.globalAlpha = (f.meter - now) / 300; rr(L.meter - U * .15, by, U * .8, 20 * U, U * .4, '#fff'); g2.globalAlpha = 1; }
  // marco: borde blanco con bloom azul (amarillo si estás en peligro)
  const danger = stackHeight(p.board) + ready >= 16 && !game.over, pulse = .5 + .5 * Math.sin(now / 160);
  // el marco blanco está en la capa estática; en peligro se pinta encima en amarillo
  if (danger) {
    g2.save(); g2.lineWidth = Math.max(1.6, U * .1); g2.strokeStyle = mixc('#ffd84a', '#fff6c8', pulse);
    g2.shadowColor = 'rgba(255,226,122,.95)'; g2.shadowBlur = U * (.6 + pulse * .5);
    rrp(g2, L.bx - U * .3, by - U * .3, 10.6 * U, 20.6 * U, U * .45); g2.stroke(); g2.restore();
  }
  g2.drawImage(tiles, bx, bY, 10 * U, 20 * U);
  // celdas
  const b = p.board;
  for (let y = TOP - 2; y < BH; y++) for (let x = 0; x < BW; x++) { const v = b[y * BW + x]; if (v) cell(bx + x * U, bY + (y - TOP) * U, U, v); }
  if (game.rules.bombs && !RM) for (let y = TOP; y < BH; y++) for (let x = 0; x < BW; x++) if (b[y * BW + x] === BOMB) {
    const a = .4 + .6 * Math.abs(Math.sin(now / 260 + x * 1.7 + y)); g2.globalCompositeOperation = 'lighter'; sparkle(bx + (x + .72) * U, bY + (y - TOP + .22) * U, U * .2, '#bfe8ff', a); g2.globalCompositeOperation = 'source-over';
  }
  g2.globalAlpha = 1;
  // estela de hard drop
  if (f.trail && f.trail.t > now) {
    const a = (f.trail.t - now) / 170; g2.globalCompositeOperation = 'lighter';
    for (const [x, y0, y1, c] of f.trail.cols) {
      const top = bY + (Math.max(TOP - 1, y0, y1 - 7) - TOP) * U, bot = bY + (y1 - TOP) * U; if (bot <= top) continue;
      const gr = g2.createLinearGradient(0, top, 0, bot); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, c);
      g2.globalAlpha = a * .55; g2.fillStyle = gr; g2.fillRect(bx + x * U + U * .15, top, U * .7, bot - top);
    }
    g2.globalAlpha = 1; g2.globalCompositeOperation = 'source-over';
  }
  // filas limpiadas: barrido de luz
  f.flash = f.flash.filter(q => q.t > now);
  for (const q of f.flash) {
    const k = 1 - (q.t - now) / 200, gr = g2.createLinearGradient(bx - 10 * U + k * 20 * U, 0, bx + k * 20 * U, 0);
    RAINBOW.forEach((c, j) => gr.addColorStop(j / (RAINBOW.length - 1), c));
    g2.globalAlpha = Math.min(.7, (q.t - now) / 140); g2.fillStyle = gr;
    for (const y of q.rows) if (y >= TOP) g2.fillRect(bx, bY + (y - TOP) * U, 10 * U, U);
    g2.globalAlpha = 1;
  }
  // pieza activa y fantasma
  const pc = p.piece;
  if (pc && !game.over) {
    const s = SHAPES[pc.t][pc.r];
    if (state !== 'menu') {
      const gy = p.ghostY(); g2.globalAlpha = .24;
      for (let k = 0; k < 8; k += 2) cell(bx + (pc.x + s[k]) * U, bY + (gy + s[k + 1] - TOP) * U, U, pc.t + 1);
      g2.globalAlpha = 1;
    }
    for (let k = 0; k < 8; k += 2) cell(bx + (pc.x + s[k]) * U, bY + (pc.y + s[k + 1] - TOP) * U, U, pc.t + 1);
  }
  if (f.rainbow > now) { const a = (f.rainbow - now) / 900, gr = g2.createLinearGradient(bx, bY, bx, bY + 20 * U); RAINBOW.forEach((c, j) => gr.addColorStop(j / 7, c)); g2.globalAlpha = a * .6; g2.fillStyle = gr; g2.fillRect(bx, bY, 10 * U, 20 * U); g2.globalAlpha = 1; }
  // cartel de jugada
  if (f.pop && now - f.pop.t < 1600) {
    const age = now - f.pop.t, a = Math.min(1, (1600 - age) / 400), sc = Math.min(1, age / 140) * .25 + .75;
    const lines = [], m = /^(B2B ×\d+) (.*)$/.exec(f.pop.text || '');
    if (m) lines.push([m[1], 'gold'], [m[2], 'chrome']); else if (f.pop.text) lines.push([f.pop.text, f.pop.spin ? 'rainbow' : 'chrome']);
    if (f.pop.pc) lines.push(['¡Perfect clear!', 'rainbow']);
    if (f.pop.combo > 0) lines.push([f.pop.combo + ' combo', 'chrome']);
    if (f.pop.atk > 0) lines.push(['+' + f.pop.atk, 'gold']);
    const fs = U * .72 * sc, lh = fs * 1.3, hgt = lines.length * lh + U * .5, top = bY + 14.4 * U - hgt / 2 - age / 1600 * U * .7;
    g2.globalAlpha = a; panel(bx + U * .4, top, 9.2 * U, hgt, U * .5, 'rgba(51,85,255,.5)');
    lines.forEach(([s, st], k) => fancy(s, bx + 5 * U, top + U * .25 + lh * (k + .8), fitSize(s, fs, 8.6 * U), { rainbow: st === 'rainbow', gold: st === 'gold' }));
    g2.globalAlpha = 1;
  }
  if (f.ko > now) {
    const a = Math.min(1, (f.ko - now) / 300), age = 1300 - (f.ko - now);
    if (age < 160) { g2.globalAlpha = 1 - age / 160; g2.fillStyle = '#fff'; g2.fillRect(bx, bY, 10 * U, 20 * U); }
    g2.globalAlpha = a; fancy('K.O.', bx + 5 * U, bY + 10.6 * U, U * 2.6 * (1 + Math.max(0, 1 - age / 200) * .4), { outline: true }); g2.globalAlpha = 1;
  }
  if (f.plus > now) { g2.globalAlpha = Math.min(1, (f.plus - now) / 300); fancy('+1 K.O.', bx + 5 * U, bY + 4.6 * U, U * 1.15, { gold: true }); g2.globalAlpha = 1; }
  // estadisticas, en su panel
  const [sx, sy] = L.stats, el = Math.max(1000, clock - game.start);
  if (L.wide) panel(L.hold[0], by + 4.2 * U, L.hold[2], 6.9 * U, U * .4); else panel(L.next[0], by + 12 * U, L.next[2], 6.1 * U, U * .4);
  let yy = sy;
  const sz = U * (L.wide ? .52 : .44), gap = U * (L.wide ? .82 : .68);
  if (p.st.combo > 0) fancy(p.st.combo + ' combo', sx, yy + U * .2, sz * (L.wide ? 1.7 : 1.35), { a: 'left' });
  yy += gap * 2;
  if (p.st.b2b > 1) fancy('B2B ×' + (p.st.b2b - 1), sx, yy, sz * (L.wide ? 1.4 : 1.1), { a: 'left', gold: true });
  yy += gap * 1.6;
  const rowsS = [['APM', dec(p.stats.sent * 60000 / el, 1)], ['PPS', dec(p.stats.pieces * 1000 / el, 2)], [L.wide ? 'LÍNEAS' : 'LÍN.', String(p.stats.sent)]];
  for (const [k, v] of rowsS) { txt(k, sx, yy, sz * .82, { c: '#7d85b4', glow: 'rgba(125,133,180,.8)' }); txt(v, sx + (L.wide ? 3.9 : 3.25) * U, yy, sz * 1.05, { a: 'right', c: '#fff', glow: 'rgba(170,205,255,.9)' }); yy += gap; }
}
function dec(v, n) { return v.toFixed(n).replace('.', ','); }
function fmt(ms) { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function drawCenter(now) {
  const cx = LY.cx, y0 = LY.by, w = LY.wide;
  let label = 'tiempo', t = fmt(+O.minutes * 60000), warn = false;
  if (state !== 'count') {
    const rem = game.timeLimit - (clock - game.start);
    if (rem >= 0) { t = fmt(rem); warn = rem < 10000 && state === 'play'; } else { label = w ? 'tiempo extra' : 'extra'; t = fmt(-rem); warn = true; }
  }
  const lab = (s, y) => txt(s.toUpperCase(), cx, y, U * (w ? .42 : .34), { a: 'center', c: '#7d85b4', glow: 'rgba(125,133,180,.85)' });
  lab(label, y0 + U * (w ? 1.85 : 1.7));
  fancy(t, cx, y0 + U * (w ? 3.55 : 3), U * (w ? 1.35 : .9), warn && Math.floor(now / 250) % 2 ? { rainbow: true } : {});
  const [a, b] = game.players, ks = U * (w ? 1.9 : 1.25), ky = y0 + U * (w ? 7.7 : 6.1);
  lab('KO', y0 + U * (w ? 5 : 4.2));
  fancy(String(a.ko), cx - U * (w ? 1.4 : .85), ky, ks, { gold: true });
  fancy(':', cx, ky - ks * .1, ks * .7, {});
  fancy(String(b.ko), cx + U * (w ? 1.4 : .85), ky, ks, { gold: true });
  const mz = U * (w ? .44 : .34), dim = { a: 'center', c: '#cfd6ff', glow: 'rgba(136,204,255,.6)' };
  txt(game.rules.allSpin ? '✶ chaos' : '◌ basic', cx, y0 + U * (w ? 10 : 7.7), mz, dim);
  txt(game.rules.bombs ? '✮ bombs' : '⊹ holes', cx, y0 + U * (w ? 10.9 : 8.5), mz, dim);
  if (game.otWaves) txt('+' + game.otWaves * 4 + ' sólidas', cx, y0 + U * (w ? 12.2 : 9.5), mz, { a: 'center', c: '#ffb3cf', glow: 'rgba(255,120,170,.8)' });
  if (PHRASE && now - PHRASE.t < 1800) {
    const age = now - PHRASE.t, a = Math.min(1, (1800 - age) / 400), sc = .6 + .4 * Math.min(1, age / 180);
    g2.save(); g2.translate(cx, y0 + U * (w ? 15.4 : 11.8)); g2.rotate(-.08); g2.globalAlpha = a;
    fancy(PHRASE.s, 0, 0, fitSize(PHRASE.s, U * (w ? 1.1 : .8), U * (w ? 8.5 : 5.5)) * sc, { rainbow: true });
    g2.restore();
  }
}
// fondo del juego: el agua oscurecida vive en el canvas de abajo; acá solo se limpia
function drawSky(now) {
  g2.clearRect(0, 0, VW, VH);
}

// ---- escena del menu: agua estilizada que refleja la imagen ----
// Shader de agua portado de "Stylized 2D Plane Water Shader" de yjxc (godotshaders.com, CC0).
const MENU_COLS = ['#ffffff', '#cfd6ff', '#88ccff'];
const WATER = { cv: null, gl: null, ok: false, n1: null, n2: null, sky: null, skyImg: null, skyOK: false, skyA: 1200 / 1252 };
// ondas del mouse: 16 puntos (x, y, momento, fuerza) en un buffer circular
const RIP = new Float32Array(64); let ripI = 0, ripLast = { x: -1e4, y: -1e4, t: 0 };
const WATER_FS = `precision mediump float;
uniform vec2 R; uniform float T; uniform float level; uniform float dim;
uniform sampler2D n1; uniform sampler2D n2;
uniform sampler2D skyT; uniform float hasSky; uniform vec4 sk;
uniform vec4 rp[16];
vec3 sky(vec2 uv){
  if(hasSky>.5){
    vec3 c=texture2D(skyT,vec2(sk.x+uv.x*sk.z,sk.y+clamp(uv.y/level,0.,1.)*sk.w)).rgb;
    c=c*.7+vec3(.169,.294,1.)*.3;
    c+=vec3(.5,.6,1.)*.3*exp(-abs(uv.y-level)*28.);
    return c;}
  vec3 top=vec3(.01,.03,.2), mid=vec3(.05,.17,.78), hor=vec3(.45,.62,1.);
  float k=uv.y/level; vec3 c=mix(top,mid,smoothstep(0.,.7,k)); c=mix(c,hor,smoothstep(.72,1.,k));
  c+=vec3(.5,.6,1.)*.35*exp(-abs(uv.y-level)*28.);
  return c;}
// anillos que se abren desde cada punto por donde pasó el mouse (achatados, como agua vista de costado)
float ripple(vec2 uv){
  float r=0.; vec2 asp=vec2(R.x/R.y,1.);
  for(int i=0;i<16;i++){
    vec4 p=rp[i]; float age=T-p.z;
    if(p.w>0. && age>0. && age<2.6){
      vec2 dv=(uv-p.xy)*asp; dv.y*=2.4;
      float d=length(dv), x=(d-age*.16)*62.;
      r+=p.w*sin(x)*exp(-x*x*.014)*exp(-age*1.5)*smoothstep(0.,.015,d);
    }
  }
  return r;}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
// superficie suave: ondas grandes y lentas, estiradas en horizontal
float H(vec2 p){
  float a=texture2D(n1,p*vec2(.075,.22)+vec2(T*.006,T*.012)).x;
  float b=texture2D(n2,p*vec2(.13,.42)+vec2(-T*.009,T*.007)).x;
  return a*.7+b*.3;}
// pantalla -> plano del agua (perspectiva suave: las olas se achican hacia el horizonte)
vec2 toP(vec2 uv){float dep=max((uv.y-level)/(1.-level),0.);return vec2((uv.x-.5)*R.x/R.y*1.6,1.2/(dep+.16));}
vec2 toUV(vec2 p){float dep=1.2/p.y-.16;return vec2(p.x/(R.x/R.y*1.6)+.5,level+dep*(1.-level));}
void main(){
  vec2 uv=vec2(gl_FragCoord.x/R.x,1.-gl_FragCoord.y/R.y);
  if(uv.y<level){gl_FragColor=vec4(sky(uv)*(1.-dim),1.);return;}
  float dep=(uv.y-level)/(1.-level), far=smoothstep(.0,.22,dep);
  vec2 p=toP(uv);
  float rpl=ripple(uv);
  float e=.05, h=H(p), hx=H(p+vec2(e,0.)), hy=H(p+vec2(0.,e));
  vec2 nrm=(vec2(h-hx,h-hy)/e*.9)*far+vec2(rpl*.25,rpl*.6);
  // agua oscura de noche
  vec3 col=mix(vec3(.02,.04,.12),vec3(.003,.007,.025),pow(dep,.7));
  // reflejo del cielo, fuerte en el horizonte (Fresnel) y ondulado por la superficie
  float fr=mix(.7,.06,pow(dep,.45));
  vec3 refl=sky(vec2(uv.x+nrm.x*.04,2.*level-uv.y+nrm.y*.05+dep*.02));
  col+=refl*vec3(.5,.58,.85)*fr;
  // lomos de las olas: bandas suaves de luz y valles oscuros
  float hs=h+rpl*.08;
  col+=vec3(.22,.3,.56)*smoothstep(.42,.88,hs)*(1.-dep*.4)*far;
  col*=1.-.45*smoothstep(.48,.28,hs)*far;
  col+=vec3(.3,.4,.7)*pow(clamp(-nrm.y*1.6+.15,0.,1.),2.5)*.55*(1.-dep*.35);
  // destellos con estrella sobre las crestas (luz de noche sobre el agua), repartidos en pantalla
  vec2 gs=vec2(R.x/R.y*8.,10.), g=vec2(uv.x,dep)*gs, gc=floor(g);
  vec3 gl=vec3(0.);
  for(int dy=-3;dy<=3;dy++)for(int dx=-1;dx<=1;dx++){
    vec2 c=gc+vec2(float(dx),float(dy));
    if(c.y<0.) continue;
    float r3=hash(c+41.7);
    if(r3<.25) continue;
    float r1=hash(c), r2=hash(c+17.3);
    vec2 gq=(c+vec2(r1,r2))/gs;
    vec2 guv=vec2(gq.x,level+gq.y*(1.-level));
    float hh=H(toP(guv));
    float on=smoothstep(.46,.6,hh)*(.2+.8*pow(max(0.,sin(T*(1.2+r3*2.5)+r2*40.)),2.))*(.5+r1*.9);
    if(on<.01) continue;
    float sz=.55+gq.y*2.;
    vec2 px=(uv-guv)*R, d=px/sz;
    float dd=dot(d,d);
    float core=exp(-dd*.06), halo=exp(-dd*.0035)*.3;
    float vs=exp(-abs(d.x)*.8)*exp(-abs(d.y)*.018)*.85*smoothstep(150.,40.,abs(px.y));
    float hsx=exp(-abs(d.y)*1.)*exp(-abs(d.x)*.035)*.45;
    gl+=on*(vec3(1.)*core+vec3(.55,.72,1.)*(halo+vs+hsx));
  }
  col+=gl*(1.+abs(rpl)*1.2);
  col+=vec3(.3,.45,.9)*max(rpl,0.)*.22;
  gl_FragColor=vec4(col*(1.-dim),1.);}`;
function noiseTex(gl, size, cells, oct, seed) {
  let s = seed; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  const L = []; for (let o = 0; o < oct; o++) { const c = cells << o, g = new Float32Array(c * c); for (let i = 0; i < g.length; i++) g[i] = r(); L.push([c, g]); }
  const d = new Uint8Array(size * size * 4), sm = t => t * t * (3 - 2 * t);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let v = 0, amp = 1, tot = 0;
    for (const [c, g] of L) {
      const fx = x / size * c, fy = y / size * c, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = sm(fx - x0), ty = sm(fy - y0);
      const a = g[(y0 % c) * c + x0 % c], b = g[(y0 % c) * c + (x0 + 1) % c], cc = g[((y0 + 1) % c) * c + x0 % c], dd = g[((y0 + 1) % c) * c + (x0 + 1) % c];
      v += amp * ((a * (1 - tx) + b * tx) * (1 - ty) + (cc * (1 - tx) + dd * tx) * ty); tot += amp; amp *= .5;
    }
    const q = (y * size + x) * 4; d[q] = d[q + 1] = d[q + 2] = Math.round(v / tot * 255); d[q + 3] = 255;
  }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  return t;
}
function waterInit() {
  const c = $('water'); WATER.cv = c;
  const sk = new Image(); WATER.skyImg = sk;
  sk.onload = () => { WATER.skyOK = true; if (WATER.ok) uploadSky(); waterDrawn = false; };
  sk.src = 'sky.webp';
  try {
    const gl = c.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false }); if (!gl) return;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, WATER_FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link');
    gl.useProgram(pr); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = n => gl.getUniformLocation(pr, n);
    Object.assign(WATER, { gl, u: { R: U('R'), T: U('T'), level: U('level'), n1: U('n1'), n2: U('n2'), skyT: U('skyT'), hasSky: U('hasSky'), sk: U('sk'), rp: U('rp'), dim: U('dim') } });
    gl.activeTexture(gl.TEXTURE1); WATER.n1 = noiseTex(gl, 256, 6, 3, 1234567);
    gl.activeTexture(gl.TEXTURE2); WATER.n2 = noiseTex(gl, 256, 10, 4, 7654321);
    gl.uniform1i(WATER.u.n1, 1); gl.uniform1i(WATER.u.n2, 2); gl.uniform1i(WATER.u.skyT, 3);
    WATER.ok = true; if (WATER.skyOK) uploadSky();
  } catch (e) { WATER.ok = false; }
}
function uploadSky() {
  const gl = WATER.gl; gl.activeTexture(gl.TEXTURE3); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, WATER.skyImg);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  WATER.sky = t;
}
// la imagen cubre la franja del cielo (como object-fit: cover), centrada un poco arriba de la mitad
function skyRect() {
  const ra = VW / Math.max(1, VH * LEVEL), ia = WATER.skyA;
  if (ra > ia) { const vs = ia / ra; return [0, Math.min(1 - vs, Math.max(0, .46 - vs / 2)), 1, vs]; }
  const us = ra / ia; return [.5 - us / 2, 0, us, 1];
}
// calidad adaptable: si la compu no llega a dibujar fluido, el agua baja de resolución sola (nunca menos de la mitad)
let WQ = 1, slowT = 0;
function adaptQuality(raw) {
  if (RM || raw > 1000 || raw <= 0) return; // pestaña escondida o vuelta de suspensión: no cuenta
  slowT = raw > 24 ? slowT + Math.min(raw, 100) : Math.max(0, slowT - raw * .5); // un tirón suelto no alcanza
  if (slowT > 1500 && WQ > .5) { WQ = Math.max(.5, WQ * .8); slowT = 0; waterResize(); }
}
function waterResize() {
  if (!WATER.cv) return; const sc = (state === 'menu' ? Math.min(DPR, 1.25) : Math.min(DPR, 1) * .7) * WQ, w = Math.max(2, Math.round(VW * sc)), h = Math.max(2, Math.round(VH * sc));
  if (WATER.cv.width !== w || WATER.cv.height !== h) { WATER.cv.width = w; WATER.cv.height = h; }
  waterDrawn = false;
}
const LEVEL = .62;
// el mouse sobre el agua deja ondas; un click salpica más fuerte
function ripplePoint(e, force) {
  if (state !== 'menu' || !WATER.ok || RM) return;
  const r = $('stage').getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  if (y < LEVEL - .01 || y > 1 || x < 0 || x > 1) return;
  const now = performance.now(), dist = Math.hypot(e.clientX - ripLast.x, e.clientY - ripLast.y);
  if (!force && dist < 16 && now - ripLast.t < 90) return;
  const sp = dist / Math.max(16, now - ripLast.t) * 1000; ripLast = { x: e.clientX, y: e.clientY, t: now };
  const k = ripI * 4; RIP[k] = x; RIP[k + 1] = y; RIP[k + 2] = now / 1000; RIP[k + 3] = force || Math.min(1, .35 + sp / 1500); ripI = (ripI + 1) % 16;
}
let waterDrawn = false, waterTick = 0;
function waterRender(now) {
  if (!WATER.ok) return; if (RM && waterDrawn) return;
  const gl = WATER.gl, u = WATER.u; gl.viewport(0, 0, WATER.cv.width, WATER.cv.height);
  gl.uniform2f(u.R, WATER.cv.width, WATER.cv.height); gl.uniform1f(u.T, RM ? 3 : now / 1000);
  gl.uniform1f(u.level, LEVEL); gl.uniform4fv(u.rp, RIP); gl.uniform1f(u.dim, state === 'menu' ? 0 : .42);
  gl.uniform1f(u.hasSky, WATER.sky ? 1 : 0); gl.uniform4fv(u.sk, skyRect());
  gl.activeTexture(gl.TEXTURE3); if (WATER.sky) gl.bindTexture(gl.TEXTURE_2D, WATER.sky);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, WATER.n1);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, WATER.n2);
  gl.drawArrays(gl.TRIANGLES, 0, 3); waterDrawn = true;
}
const SKYSTARS = Array.from({ length: 40 }, () => ({ x: Math.random(), y: Math.random() * (LEVEL - .08), p: Math.random() * 6.28, v: .6 + Math.random() * 1.6 }));
function drawMenuScene(now) {
  g2.clearRect(0, 0, VW, VH);
  const t = RM ? 0 : now / 1000, M = Math.min(VW, VH) / 18;
  if (!WATER.ok) {
    const g = g2.createLinearGradient(0, 0, 0, VH * LEVEL); g.addColorStop(0, '#030828'); g.addColorStop(1, '#3a63f0');
    g2.fillStyle = g; g2.fillRect(0, 0, VW, VH * LEVEL); g2.fillStyle = '#1b2f9a'; g2.fillRect(0, VH * LEVEL, VW, VH);
  }
  g2.globalCompositeOperation = 'lighter';
  for (const s of SKYSTARS) { const a = RM ? .5 : Math.max(0, Math.sin(t * s.v + s.p)); if (a > .05) sparkle(s.x * VW, s.y * VH, M * .16 * (.5 + a * .6), '#cfe0ff', a * .9); }
  g2.globalAlpha = 1; g2.globalCompositeOperation = 'source-over';
}
function render(now) {
  g2.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (state === 'menu') { drawMenuScene(now); drawParts(); return; }
  drawSky(now);
  if (!game) return;
  ensureStatic(); g2.drawImage(STATIC, 0, 0, VW, VH);
  game.players.forEach((p, i) => drawSide(p, i, now));
  drawCenter(now);
  drawComets(); drawParts();
}

// ---- sonido: campanitas ----
let AC = null;
function audioInit() { if (!S.sound) return; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { AC = null; } }
function beep(f, d, type, vol, slide, delay) {
  if (!AC || !S.sound) return;
  const t = AC.currentTime + (delay || 0), o = AC.createOscillator(), gn = AC.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
  gn.gain.setValueAtTime(.0001, t); gn.gain.exponentialRampToValueAtTime(vol || .04, t + .008); gn.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(gn).connect(AC.destination); o.start(t); o.stop(t + d + .03);
}
function chime(f, d, vol, delay) { beep(f, d, 'sine', vol, 0, delay); beep(f * 2, d * .6, 'sine', vol * .35, 0, delay); beep(f * 3, d * .4, 'triangle', vol * .12, 0, delay); }
const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093];
function sfx(k, n) {
  if (k === 'move') beep(1400, .025, 'sine', .01);
  else if (k === 'rot') chime(1568, .07, .016);
  else if (k === 'hold') chime(784, .12, .022);
  else if (k === 'lock') beep(260, .09, 'sine', .05, 150);
  else if (k === 'clear') { for (let i = 0; i <= Math.min(n, 5); i++) chime(PENTA[i * 2], .4, .028, i * .05); }
  else if (k === 'spin') { for (let i = 0; i < 10; i++) chime(PENTA[i], .32, .022, i * .03); }
  else if (k === 'garbage') beep(110, .28, 'triangle', .05, 70);
  else if (k === 'ko') { beep(1200, .5, 'sawtooth', .02, 140); [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => chime(f, .9, .03, .12 + i * .06)); }
  else if (k === 'count') chime(n ? 880 : 1318.51, .35, .045);
  else if (k === 'end') { const seq = n ? [0, 2, 4, 5, 7, 9, 10] : [7, 5, 3, 1, 0]; seq.forEach((j, i) => chime(PENTA[j], .5, .035, i * .09)); }
}


// ---- Winamp (Webamp) con el skin AltairXymetry y la lista de canciones (TRACKS) ----
let WA = null;
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
// ---- videítos de puntitos (arriba a la izquierda en el menú, y en ganaste / perdiste) ----
// el video no entra al DOM: se dibuja en un canvas, así no arma capas raras encima del agua
function clipPlayer(c, isOn) {
  const g = c.getContext('2d'), v = document.createElement('video');
  v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto';
  let lastT = -1;
  const draw = () => { if (v.readyState >= 2 && v.currentTime !== lastT) { lastT = v.currentTime; g.drawImage(v, 0, 0, c.width, c.height); } };
  v.addEventListener('loadeddata', () => { lastT = -1; if (RM) v.currentTime = .6; draw(); });
  v.addEventListener('seeked', draw);
  const tick = () => {
    const on = isOn();
    if (!RM) { if (on && v.paused && v.readyState >= 2) v.play().catch(() => {}); else if (!on && !v.paused) v.pause(); }
    if (on) draw();
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return {
    v,
    // cambia de video (ganaste / perdiste) sin que se vea un cuadro del anterior
    set(src) { if (v.dataset.src === src) { v.currentTime = 0; return; } v.dataset.src = src; lastT = -1; g.fillStyle = '#020622'; g.fillRect(0, 0, c.width, c.height); v.src = src; v.load(); }
  };
}
let RESCLIP = null;
const WIN_CLIP = 'eb-dots.mp4'; // hasta que llegue el video de ganaste
function initClip() {
  const c = $('clipc');
  if (c) { const p = clipPlayer(c, () => !$('menu').hidden); for (const [src, type] of [['eb-dots.webm', 'video/webm'], ['eb-dots.mp4', 'video/mp4']]) { const s = document.createElement('source'); s.src = src; s.type = type; p.v.appendChild(s); } }
  if ($('resc')) RESCLIP = clipPlayer($('resc'), () => !$('result').hidden);
}

// la lista del Winamp; arranca siempre con Dream y después sigue en orden (con repeat, vuelve a empezar)
const TRACKS = [
  { url: 'dream.mp3', duration: 84.87, metaData: { artist: 'Ryuichi Sakamoto', title: 'Dream' } },
  { url: 'song.mp3', duration: 97.42, metaData: { artist: 'Yuji Ohno', title: 'Prologue' } },
  { url: 'self-portrait.mp3', duration: 283.54, metaData: { artist: 'Ryuichi Sakamoto', title: 'Self Portrait' } },
  { url: 'andromeda-smile.mp3', duration: 110.28, metaData: { artist: 'Yuji Ohno', title: 'Andromeda Smile' } }
];
// el Winamp se muda al juego (abajo al centro, en tamaño normal) y vuelve al menú (en tamaño doble si había lugar)
const WAMP_FIT = 116; let WAMP_HOME = null;
function wampTo(inGame) {
  const w = document.querySelector('.wampw'), g = $('wampGame'), node = $('wamp'); if (!w || !WA || !WA.store) return;
  const st = WA.store, s = st.getState();
  if (!WAMP_HOME) WAMP_HOME = { parent: w.parentNode, next: w.nextSibling };
  if (inGame) {
    if (w.parentNode !== g) {
      WAMP_HOME.h = node.style.height; WAMP_HOME.doubled = !!s.display.doubled;
      WAMP_HOME.pos = {}; for (const [k, v] of Object.entries(s.windows.genWindows)) if (v.position) WAMP_HOME.pos[k] = { x: v.position.x, y: v.position.y };
      if (s.display.doubled) st.dispatch({ type: 'TOGGLE_DOUBLESIZE_MODE' });
      st.dispatch({ type: 'UPDATE_WINDOW_POSITIONS', positions: { main: { x: 0, y: 0 }, equalizer: { x: 275, y: 0 } }, absolute: true });
      const eq = s.windows.genWindows.equalizer && s.windows.genWindows.equalizer.open;
      g.style.width = (eq ? 550 : 275) + 'px'; g.style.height = WAMP_FIT + 'px'; node.style.height = WAMP_FIT + 'px';
      g.appendChild(w);
    }
    g.hidden = false; placeWamp();
  } else {
    if (w.parentNode === g) {
      WAMP_HOME.parent.insertBefore(w, WAMP_HOME.next); node.style.height = WAMP_HOME.h;
      if (WAMP_HOME.doubled && !st.getState().display.doubled) st.dispatch({ type: 'TOGGLE_DOUBLESIZE_MODE' });
      st.dispatch({ type: 'UPDATE_WINDOW_POSITIONS', positions: WAMP_HOME.pos, absolute: true });
    }
    g.hidden = true;
  }
}
function placeWamp() {
  const g = $('wampGame'); if (!g || g.hidden || !LY) return;
  g.style.top = LY.wampTop + 'px'; g.style.transform = 'translateX(-50%)';
}
async function initWinamp() {
  const node = $('wamp');
  try {
    await loadScript('webamp.bundle.min.js');
    if (!window.Webamp || !window.Webamp.browserIsSupported()) throw new Error('webamp');
    const big = innerWidth >= 640 && innerHeight >= 680;
    node.style.height = (big ? 232 : 116) + 'px';
    // el skin viaja como base64 en un .js; se lo entregamos a Webamp sin pedirlo a la red
    try {
      await loadScript('altair-skin.js');
      if (window.ALTAIR_WSZ) {
        const bin = Uint8Array.from(atob(window.ALTAIR_WSZ), c => c.charCodeAt(0)), blob = new Blob([bin], { type: 'application/zip' });
        const of = window.fetch.bind(window);
        window.fetch = (r, o) => (typeof r === 'string' && r.endsWith('altair.wsz')) ? Promise.resolve(new Response(blob)) : of(r, o);
      }
    } catch (e) { /* sin skin: queda el clásico */ }
    const layout = big || innerWidth < 600 ? { main: { position: { top: 0, left: 0 } } } : { main: { position: { top: 0, left: 0 } }, equalizer: { position: { top: 0, left: 275 } } };
    WA = new window.Webamp({
      initialSkin: { url: 'altair.wsz' }, windowLayout: layout, enableDoubleSizeMode: big, zIndex: 3,
      initialTracks: TRACKS
    });
    WA.onWillClose(cancel => cancel()); // el reproductor no se puede cerrar
    await WA.renderInto(node);
    if (!WA.isRepeatEnabled()) WA.toggleRepeat();
  } catch (e) { node.hidden = true; $('wampAlt').hidden = false; }
}

// ---- intro de START: las margaritas de replica + los gifs de EB multiplicados ----
const GLITCH = [['eb-glitch.webm', 'eb-glitch.mp4', .96, 500 / 280], ['eb-glitch2.webm', 'eb-glitch2.mp4', 1.6, 540 / 340]];
let introOn = false, introEnd = null;
function vidEl(webm, mp4) {
  const v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto';
  for (const [src, type] of [[webm, 'video/webm'], [mp4, 'video/mp4']]) { const s = document.createElement('source'); s.src = src; s.type = type; v.appendChild(s); }
  return v;
}
function playIntro() {
  if (introOn) return;
  if (RM) { startGame(); return; }
  introOn = true; audioInit();
  const el = $('intro'), bv = el.querySelector('.bloom'), gls = el.querySelector('.gls'), sw = el.querySelector('.sweep');
  gls.innerHTML = ''; sw.innerHTML = '';
  $('menu').hidden = true; el.hidden = false; void el.offsetWidth; el.classList.add('on');
  // las margaritas crecen dos veces; al terminar la segunda arranca el juego
  let plays = 0;
  bv.onended = () => { plays++; if (plays < 2) { bv.currentTime = 0; bv.play().catch(() => {}); } else if (introEnd) introEnd(); };
  try { bv.currentTime = 0; bv.playbackRate = 1.5; bv.play().catch(() => {}); } catch (e) { /* sin video: termina por tiempo */ }
  const timers = [], small = VW < 700, n = small ? 5 : 8;
  for (let k = 0; k < n; k++) {
    const [webm, mp4, dur, ar] = GLITCH[k % 2], fig = document.createElement('figure'); fig.className = 'gl';
    const w = small ? 34 + Math.random() * 24 : 15 + Math.random() * 17, left = k % 2 ? 50 + Math.random() * Math.max(0, 50 - w) - 4 : Math.random() * Math.max(0, 50 - w * .7);
    fig.style.width = w + 'vw'; fig.style.aspectRatio = ar; fig.style.left = left + 'vw'; fig.style.top = (4 + Math.random() * 58) + 'vh';
    fig.style.zIndex = 1 + k;
    const v = vidEl(webm, mp4), off = Math.random() * dur;  // cada copia arranca en otro momento del gif
    v.addEventListener('loadedmetadata', () => { try { v.currentTime = off; } catch (e) { /* sigue desde 0 */ } v.playbackRate = (.75 + Math.random() * .6) * .7; /* 30 % más lentos */ v.play().catch(() => {}); }, { once: true });
    fig.appendChild(v); gls.appendChild(fig);
    // aparece cuando ya pasó su turno y el gif tiene imagen
    let due = false; const pop = () => { if (due && v.readyState >= 2) fig.classList.add('in'); };
    v.addEventListener('loadeddata', pop, { once: true }); timers.push(setTimeout(() => { due = true; pop(); }, 320 + k * 190));
  }
  const add = () => {
    const d = document.createElement('div'); d.textContent = 'I will stamp your name into the flowers   ✦   I will stamp your name into the flowers   ⋆';
    d.style.marginLeft = (Math.random() * 11).toFixed(1) + 'vw'; d.style.opacity = (.42 + Math.random() * .55).toFixed(2);
    const right = Math.random() > .15; d.style.setProperty('--dx', (right ? 18 + Math.random() * 42 : -(6 + Math.random() * 10)).toFixed(1) + 'vw'); d.style.setProperty('--d', (7 + Math.random() * 5).toFixed(1) + 's');
    sw.appendChild(d); while (sw.childElementCount > 160) sw.removeChild(sw.firstChild);
  };
  for (let k = 0; k < 16; k++) add();
  const swT = setInterval(add, 45);
  introEnd = () => {
    if (!introOn) return; introEnd = null; timers.forEach(clearTimeout); clearInterval(swT);
    bv.onended = null; el.classList.remove('on'); startGame();
    setTimeout(() => { el.hidden = true; bv.pause(); gls.querySelectorAll('video').forEach(v => v.pause()); gls.innerHTML = ''; sw.innerHTML = ''; introOn = false; }, 380);
  };
  timers.push(setTimeout(() => introEnd && introEnd(), 7200)); // respaldo si el video no avisa que terminó
}
// precarga liviana de los gifs para que la intro no arranque en negro
function warmIntro() { for (const [webm, mp4] of GLITCH) { const v = vidEl(webm, mp4); v.load(); } }

// ---- estado ----
let state = 'menu', game = null, bot = null, cpuLevel = 'normal', clock = 0, last = 0, overAt = 0, countN = 0, countT = 0;
const IN = { held: {}, dir: 0, das: 0, arr: 0, soft: false, sdt: 0 };
function resetInput() { IN.held = {}; IN.dir = 0; IN.das = 0; IN.arr = 0; IN.soft = false; IN.sdt = 0; }
const panels = ['menu', 'opts', 'settings', 'pausa', 'result']; // 'pausa': Webamp ya usa el id 'pause' para su botón
let backTo = 'menu';
function show(id) {
  const over = state === 'menu' && ['opts', 'settings'].includes(id);
  panels.forEach(p => { $(p).hidden = !(p === id || (over && p === 'menu')); });
  $('menu').inert = over; $('scrim').hidden = !(over || id === 'pausa' || id === 'result');
  const el = id && id !== 'menu' && $(id).querySelector('.start'); if (el) el.focus({ preventScroll: true });
}
function closePanel(id) {
  if (id === 'opts') show('menu');
  else if (id === 'settings') { waitBind = null; syncMenu(); show(backTo); }
  else if (id === 'pausa') resume();
  else if (id === 'result') toMenu();
}
function toMenu() {
  state = 'menu'; waterDrawn = false; $('corners').hidden = true; $('pauseBtn').hidden = true; waterResize(); wampTo(false); game = null; bot = null;
  FX = [mkfx(), mkfx()]; PHRASE = null; COMETS.length = 0; cpuLevel = O.cpu; $('count').textContent = ''; show('menu'); syncMenu();
}
function startGame() {
  audioInit(); show(null); cpuLevel = O.cpu;
  game = new Game({ mode: O.mode, garbage: O.garbage, minutes: +O.minutes, gravity: S.grav, names: ['Vos', 'CPU'] });
  game.players[1].gravity = 1000;
  bot = new Bot(game.players[1], O.cpu);
  FX = [mkfx(), mkfx()]; PHRASE = null; COMETS.length = 0; PARTS.length = 0; clock = 0; resetInput();
  state = 'count'; countN = 3; countT = 0; showCount('3'); sfx('count', 1); waterDrawn = false; $('corners').hidden = false; $('pauseBtn').hidden = false; waterResize(); wampTo(true);
}
function showCount(s) { const c = $('count'); c.textContent = s; c.classList.remove('go'); void c.offsetWidth; c.classList.add('go'); }
function pauseGame() { if (state !== 'play') return; state = 'pause'; resetInput(); $('pauseBtn').hidden = true; show('pausa'); }
function resume() { if (state !== 'pause') return; show(null); last = 0; state = 'play'; $('pauseBtn').hidden = false; }
function boardXY(i, x, y) { const L = LY.sides[i]; return [L.bx + x * U, LY.by + (y - TOP) * U]; }
function drainFx(now) {
  for (const p of game.players) {
    const f = FX[p.idx], me = p.idx === 0, L = LY.sides[p.idx];
    for (const e of p.fx) {
      if (e.k === 'lock') {
        const s = SHAPES[e.p.t][e.p.r], cols = new Map();
        for (let k = 0; k < 8; k += 2) { const x = e.p.x + s[k], y = e.p.y + s[k + 1]; if (!cols.has(x) || y < cols.get(x)) cols.set(x, y); }
        if (e.hard && e.from < e.p.y) { f.nudge = now + 80; f.trail = { t: now + 170, cols: [...cols].map(([x, y]) => [x, e.from + (y - e.p.y), y, PCOL[e.p.t]]) }; }
        if (e.hard) for (const [x, y] of cols) { const [px, py] = boardXY(p.idx, x + .5, y + 1); emit(px, py, 2, { size: .2, speed: .25, life: 400, g: .4, c: PCOL[e.p.t] }); }
        if (me) sfx('lock');
      } else if (e.k === 'clear') {
        const r = e.res, atk = r.a + r.a2;
        f.flash.push({ rows: r.rows, t: now + 200 });
        for (const y of r.rows) { const [px, py] = boardXY(p.idx, 5, y + .5); emit(px, py, 10 + r.lines * 3, { w: 10 * U, h: U * .6, size: .32, speed: .55, life: 800 }); }
        f.pop = { t: now, text: r.text, atk, combo: r.combo, pc: r.pc, spin: r.isSpin };
        if (r.pc) { f.rainbow = now + 900; const [px, py] = boardXY(p.idx, 5, TOP + 14); emit(px, py, 90, { size: .45, speed: 1.4, life: 1300, g: .3 }); }
        if (e.sent > 0) {
          const [x0, y0] = boardXY(p.idx, 5, r.rows.length ? r.rows[0] : BH - 2), Lo = LY.sides[1 - p.idx];
          COMETS.push({ x0, y0, x1: Lo.meter + U * .25, y1: LY.by + 19 * U, t: 0, dur: 560 + Math.min(e.sent, 10) * 25, n: e.sent, dest: 1 - p.idx });
        }
        if (e.cancel > 0) { emit(L.meter + U * .25, LY.by + 19 * U, 10 + e.cancel * 3, { size: .3, speed: .5, life: 600, c: '#fff' }); f.meter = now + 300; }
        if (me && (atk >= 4 || r.pc)) PHRASE = { t: now, s: PHRASES[(Math.random() * PHRASES.length) | 0] };
        if (me) sfx(r.isSpin || r.pc ? 'spin' : 'clear', r.lines);
      } else if (e.k === 'garbage') { f.shake = now + 160; if (me) sfx('garbage'); }
      else if (e.k === 'ko') {
        f.ko = now + 1300; FX[1 - p.idx].plus = now + 1300; f.shake = now + 420;
        const [px, py] = boardXY(p.idx, 5, TOP + 10);
        emit(px, py, 70, { k: 'shard', size: .5, speed: 1.6, life: 1200, g: .9, c: null });
        emit(px, py, 40, { size: .4, speed: 1.1, life: 1000, g: .3, c: '#fff' });
        if (!me) PHRASE = { t: now, s: PHRASES[(Math.random() * PHRASES.length) | 0] };
        sfx('ko');
      } else if (e.k === 'solid') f.pop = { t: now, text: '+4 sólidas', atk: 0, combo: -1 };
    }
    p.fx.length = 0;
  }
}
function tickInput(dt) {
  const P = game.players[0];
  if (IN.dir) {
    IN.das += dt;
    if (IN.das >= S.das) {
      if (S.arr <= 0) { while (P.move(IN.dir, clock)); }
      else { IN.arr += dt; while (IN.arr >= S.arr) { IN.arr -= S.arr; if (!P.move(IN.dir, clock)) { IN.arr = 0; break; } } }
    }
  }
  if (IN.soft) {
    if (S.sdr <= 0) { while (P.soft(clock)); }
    else { IN.sdt += dt; while (IN.sdt >= S.sdr) { IN.sdt -= S.sdr; if (!P.soft(clock)) { IN.sdt = 0; break; } } }
  }
}
function press(a) {
  const P = game.players[0]; IN.held[a] = true;
  if (a === 'left' || a === 'right') { const d = a === 'left' ? -1 : 1; IN.dir = d; IN.das = 0; IN.arr = 0; if (P.move(d, clock)) sfx('move'); }
  else if (a === 'soft') { IN.soft = true; IN.sdt = 0; if (S.sdr <= 0) { while (P.soft(clock)); } else P.soft(clock); }
  else if (a === 'hard') P.hardDrop(clock);
  else if (a === 'cw') { if (P.rotate(1, clock)) sfx('rot'); }
  else if (a === 'ccw') { if (P.rotate(-1, clock)) sfx('rot'); }
  else if (a === 'r180') { if (P.rotate(2, clock)) sfx('rot'); }
  else if (a === 'hold') { if (P.doHold(clock)) sfx('hold'); }
  else if (a === 'pause') pauseGame();
}
function release(a) {
  IN.held[a] = false;
  if (a === 'left' || a === 'right') {
    const d = a === 'left' ? -1 : 1, o = a === 'left' ? 'right' : 'left';
    if (IN.dir === d) { if (IN.held[o]) { IN.dir = -d; IN.das = 0; IN.arr = 0; } else IN.dir = 0; }
  } else if (a === 'soft') IN.soft = false;
}
function showResult() {
  $('count').textContent = ''; countN = -1; $('pauseBtn').hidden = true;
  const me = game.players[0], cpu = game.players[1], win = game.winner === me;
  $('resT').textContent = win ? '¡Ganaste!' : 'Perdiste';
  if (RESCLIP) RESCLIP.set(win ? WIN_CLIP : 'eb-lost.mp4');
  const el = Math.max(1000, game.endAt - game.start);
  const rows = [['KOs', me.ko, cpu.ko], ['Líneas enviadas', me.stats.sent, cpu.stats.sent], ['APM', dec(me.stats.sent * 60000 / el, 1), dec(cpu.stats.sent * 60000 / el, 1)],
    ['PPS', dec(me.stats.pieces * 1000 / el, 2), dec(cpu.stats.pieces * 1000 / el, 2)], ['Combo máximo', me.stats.maxCombo, cpu.stats.maxCombo], ['Piezas', me.stats.pieces, cpu.stats.pieces]];
  $('stt').innerHTML = '<span class="h"></span><span class="h">Vos</span><span class="h">CPU</span>' + rows.map(r => r.map(v => '<span>' + v + '</span>').join('')).join('');
  show('result');
}
let glitterT = 0, frameDt = 16;
function frame(ts) {
  const raw = last ? ts - last : 16, dt = Math.min(50, raw); last = ts; frameDt = dt; adaptQuality(raw);
  // el agua y el cielo están siempre; en el juego, más oscuros y a medio ritmo (queda de fondo)
  if (state === 'menu' || (waterTick++ & 1) === 0) waterRender(ts); if ($('water').hidden) $('water').hidden = false;
  if (state === 'count') {
    countT += dt;
    if (countT >= 650) {
      countT -= 650; countN--;
      if (countN > 0) { showCount(String(countN)); sfx('count', 1); }
      else if (countN === 0) { showCount('¡Ya!'); sfx('count', 0); game.begin(clock); state = 'play'; if (!document.hasFocus()) pauseGame(); }
    }
  } else if (state === 'play') {
    if (countN === 0 && countT > 500) { $('count').textContent = ''; countN = -1; } else countT += dt;
    clock += dt; tickInput(dt); bot.update(clock); game.update(clock); drainFx(ts);
    if (game.over) { state = 'over'; overAt = ts; resetInput(); sfx('end', game.winner === game.players[0] ? 1 : 0); }
  } else if (state === 'over') {
    drainFx(ts);
    if (game.winner === game.players[0] && ts - overAt < 3500) emit(Math.random() * VW, -U, 2, { k: Math.random() < .5 ? 'shard' : 'spark', size: .4, speed: .15, g: .35, life: 3200, ang: Math.PI / 2, spread: 1 });
    if ($('result').hidden && ts - overAt > 1300) showResult();
  }
  // purpurina que sube desde las nubes
  glitterT += dt;
  if (!RM && state !== 'menu' && glitterT > 120) { glitterT = 0; emit(Math.random() * VW, VH + U * .5, 1, { size: state === 'menu' ? .22 : .18, speed: .12, g: -.06, life: 5000, ang: -Math.PI / 2, spread: .6, c: state === 'menu' ? MENU_COLS[(Math.random() * 3) | 0] : null }); }
  stepParts(dt); stepComets(dt, ts);
  render(ts);
  requestAnimationFrame(frame);
}

// ---- menu y ajustes ----
function syncMenu() {
  document.querySelectorAll('.seg').forEach(seg => seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(O[seg.dataset.k] === b.dataset.v))));
  $('desc').textContent = DESC.mode[O.mode] + ' ' + DESC.garbage[O.garbage] + ' ' + DESC.cpu[O.cpu];
  cpuLevel = O.cpu;
  const groups = [[['left', 'right'], 'Mover'], [['soft'], 'Bajar'], [['hard'], 'Caer'], [['cw'], 'Girar'], [['ccw'], 'Antihorario'], [['r180'], 'Girar 180°'], [['hold'], 'Hold'], [['pause'], 'Pausa']];
  $('keys').innerHTML = groups.map(([acts, l]) => '<div>' + acts.flatMap(a => S.binds[a]).map(c => '<kbd>' + keyName(c) + '</kbd>').join('') + '<span>' + l + '</span></div>').join('');
}
let waitBind = null;
function syncSettings() {
  $('binds').innerHTML = ACTIONS.map(([a, l]) => '<div class="bind"><span>' + l + '</span><button data-a="' + a + '">' + S.binds[a].map(keyName).join(' / ') + '</button></div>').join('');
  $('das').value = S.das; $('arr').value = S.arr; $('sdr').value = S.sdr; $('grav').value = S.grav; $('sound').checked = S.sound;
}
function wire() {
  document.querySelectorAll('.seg').forEach(seg => seg.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; O[seg.dataset.k] = b.dataset.v; syncMenu(); save();
    const r = b.getBoundingClientRect(), sr = $('stage').getBoundingClientRect(); emit(r.left - sr.left + r.width / 2, r.top - sr.top + r.height / 2, 14, { size: .3, speed: .5, life: 600, g: .3, c: state === 'menu' ? MENU_COLS[(Math.random() * MENU_COLS.length) | 0] : null });
  }));
  $('startBtn').addEventListener('click', playIntro);
  $('intro').addEventListener('click', () => introEnd && introEnd());
  $('optBtn').addEventListener('click', () => { syncMenu(); show('opts'); });
  $('closeOpts').addEventListener('click', () => show('menu'));
  $('setBtn').addEventListener('click', () => { backTo = 'opts'; syncSettings(); show('settings'); });
  $('closeSet').addEventListener('click', () => closePanel('settings'));
  document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => closePanel(b.closest('section').id)));
  $('resetSet').addEventListener('click', () => { S = clone(DEF); save(); syncSettings(); });
  $('binds').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; syncSettings(); waitBind = b.dataset.a; const nb = $('binds').querySelector('[data-a="' + waitBind + '"]'); nb.classList.add('wait'); nb.textContent = 'Presioná una tecla'; });
  const num = (id, k, lo, hi) => $(id).addEventListener('change', () => { const v = Math.round(+$(id).value); S[k] = isFinite(v) ? Math.min(hi, Math.max(lo, v)) : DEF[k]; $(id).value = S[k]; save(); });
  num('das', 'das', 0, 500); num('arr', 'arr', 0, 200); num('sdr', 'sdr', 0, 200); num('grav', 'grav', 100, 2000);
  $('sound').addEventListener('change', () => { S.sound = $('sound').checked; save(); if (S.sound) audioInit(); });
  $('resume').addEventListener('click', resume);
  $('restart').addEventListener('click', startGame);
  $('toMenu').addEventListener('click', toMenu);
  $('pauseBtn').addEventListener('mousedown', e => e.preventDefault()); // que no se quede con el foco (Espacio es caída)
  $('pauseBtn').addEventListener('click', pauseGame);
  $('again').addEventListener('click', startGame);
  $('resMenu').addEventListener('click', toMenu);
  addEventListener('keydown', e => {
    if (introOn) { if (['Enter', 'Escape', 'Space'].includes(e.code)) { e.preventDefault(); if (introEnd) introEnd(); } return; }
    if (waitBind) {
      e.preventDefault();
      if (e.code !== 'Escape' || waitBind === 'pause') { for (const a in S.binds) S.binds[a] = S.binds[a].filter(c => c !== e.code); S.binds[waitBind] = [e.code]; save(); }
      waitBind = null; syncSettings(); return;
    }
    const a = actOf(e.code);
    if (state === 'play') { if (a) { e.preventDefault(); if (!e.repeat) press(a); } return; }
    if (state === 'count') { if (a) e.preventDefault(); return; }
    if (state === 'pause') { if (a === 'pause' && !e.repeat) { e.preventDefault(); resume(); } return; }
    const ae = document.activeElement, free = !ae || ae === document.body || ae.id === 'startBtn' || ae.id === 'again' || !!ae.closest('#carta');
    const onMenu = !$('menu').hidden && $('opts').hidden && $('settings').hidden;
    if (e.code === 'Enter' && !e.repeat && free && (onMenu || !$('result').hidden)) { e.preventDefault(); if (onMenu) playIntro(); else startGame(); }
    else if (e.code === 'Escape') { const top = ['settings', 'opts'].find(p => !$(p).hidden); if (top) { e.preventDefault(); closePanel(top); } }
    if (e.code === 'Space' && free && state !== 'menu') e.preventDefault();
  });
  addEventListener('keyup', e => { const a = actOf(e.code); if (a && state === 'play') release(a); });
  addEventListener('blur', () => pauseGame());
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });
  addEventListener('pointermove', e => ripplePoint(e, 0), { capture: true, passive: true });
  addEventListener('pointerdown', e => ripplePoint(e, 1.5), { capture: true, passive: true });
  new ResizeObserver(layout).observe($('stage'));
  if (matchMedia('(pointer:coarse)').matches) $('touchHint').hidden = false;
}
function boot(data) {
  load(data); waterInit(); wire(); layout(); toMenu(); initWinamp();
  initClip(); warmIntro();
  // solo lectura, para la prueba automática de las apps (Mac / Windows)
  window.__T3 = { get state() { return state; }, get wq() { return WQ; }, get webgl() { return WATER.ok; }, get webamp() { return !!(WA && WA.store); }, get track() { try { const s = WA.store.getState(); return s.tracks[s.playlist.currentTrack].title; } catch (e) { return null; } } };
  document.querySelectorAll('.start,.ghost,.seg button').forEach(b => { b.classList.add('dup'); b.dataset.text = b.textContent.trim(); });
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('700 20px "Averia Libre"'), document.fonts.load('400 20px "Averia Libre"')]).then(() => { SPR = new Map(); }).catch(() => {});
  requestAnimationFrame(frame);
}
if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({ S, O }));
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(boot); else boot((window.claude && window.claude.hot && window.claude.hot.data) || {});
