// ===== Motor: reglas de Worldwide Combos (Arena, No Limit) =====
const BW = 10, BH = 40, VIS = 20, TOP = BH - VIS;
const GARB = 8, BOMB = 9, SOLID = 10;
const TYPES = ['I', 'L', 'J', 'O', 'T', 'Z', 'S'];
const T_ID = 4, O_ID = 3, I_ID = 0;
// Tabla de combos de WWC (combotab): indice = combo (primer clear = 0)
const COMBO = [0, 0, 1, 2, 2, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 7];
const GARBAGE_DELAY = 500;      // ms hasta que la basura recibida queda lista
const FORCE_LOCK = 10000;       // 10 s sin apoyar pieza: caida forzada
const KO_KEEP = 8;              // tras un KO se baja la pila a 8 filas
const MAX_GARBAGE = 21;
const NAMES = ['SINGLE', 'DOUBLE', 'TRIPLE', 'QUADRUPLE', 'QUINTUPLE'];

const BASE = {
  I: [4, [[0, 1], [1, 1], [2, 1], [3, 1]]], L: [3, [[2, 0], [0, 1], [1, 1], [2, 1]]],
  J: [3, [[0, 0], [0, 1], [1, 1], [2, 1]]], O: [4, [[1, 0], [2, 0], [1, 1], [2, 1]]],
  T: [3, [[1, 0], [0, 1], [1, 1], [2, 1]]], Z: [3, [[0, 0], [1, 0], [1, 1], [2, 1]]],
  S: [3, [[1, 0], [2, 0], [0, 1], [1, 1]]]
};
const SHAPES = TYPES.map(t => {
  const [n, c0] = BASE[t]; const out = []; let c = c0;
  for (let r = 0; r < 4; r++) { out.push(c.flat()); if (t !== 'O') c = c.map(([x, y]) => [n - 1 - y, x]); }
  return out;
});
// Kicks SRS (y hacia arriba, como en la guia)
const KJ = { '01': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]], '10': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]], '12': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]], '21': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]], '23': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]], '32': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]], '30': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]], '03': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]] };
const KI = { '01': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]], '10': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]], '12': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]], '21': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]], '23': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]], '32': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]], '30': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]], '03': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]] };
function kicks(t, a, b) { return t === O_ID ? [[0, 0]] : (t === I_ID ? KI : KJ)['' + a + b]; }

function collides(b, t, r, x, y) {
  const s = SHAPES[t][r];
  for (let i = 0; i < 8; i += 2) {
    const cx = x + s[i], cy = y + s[i + 1];
    if (cx < 0 || cx >= BW || cy < 0 || cy >= BH || b[cy * BW + cx]) return true;
  }
  return false;
}
// dir: 1 horario, -1 antihorario, 2 = 180 (dos giros horarios, kicks del segundo)
function rotated(b, p, dir) {
  let to, kk;
  if (dir === 2) { to = (p.r + 2) & 3; kk = kicks(p.t, (p.r + 1) & 3, to); }
  else { to = (p.r + (dir === 1 ? 1 : 3)) & 3; kk = kicks(p.t, p.r, to); }
  for (const [dx, dy] of kk) if (!collides(b, p.t, to, p.x + dx, p.y - dy)) return { t: p.t, r: to, x: p.x + dx, y: p.y - dy };
  return null;
}
function spawnPiece(t) { return { t, r: 0, x: 3, y: TOP - 1 }; }
function solidRows(b) { let n = 0; for (let y = BH - 1; y >= 0 && b[y * BW] === SOLID; y--) n++; return n; }
function garbageRows(b) {
  let n = 0;
  for (let y = 0; y < BH; y++) { if (b[y * BW] === SOLID) continue; for (let x = 0; x < BW; x++) { const v = b[y * BW + x]; if (v === GARB || v === BOMB) { n++; break; } } }
  return n;
}
function stackHeight(b) { for (let i = 0; i < b.length; i++) if (b[i]) return BH - Math.floor(i / BW); return 0; }
function isEmptyField(b) { for (let i = 0; i < b.length; i++) if (b[i] && b[i] !== SOLID) return false; return true; }

// Apoya la pieza y resuelve spin, lineas, combo, B2B y ataque. Muta b y st.
// st = {b2b, combo, comboPlus, lastSpin}; rules = {allSpin, bombs}
function lockPiece(b, p, st, rules, lastRot) {
  let spin = 0;
  if (lastRot && collides(b, p.t, p.r, p.x, p.y + 1) && collides(b, p.t, p.r, p.x, p.y - 1) &&
      collides(b, p.t, p.r, p.x - 1, p.y) && collides(b, p.t, p.r, p.x + 1, p.y)) {
    spin = 1;
    if (rules.allSpin && st.lastSpin > -1 && st.b2b > 0 && p.t !== st.lastSpin) spin = 2;
    st.lastSpin = p.t;
  }
  const s = SHAPES[p.t][p.r]; let touched = false; const det = [];
  for (let i = 0; i < 8; i += 2) b[(p.y + s[i + 1]) * BW + p.x + s[i]] = p.t + 1;
  for (let i = 0; i < 8; i += 2) {
    const cx = p.x + s[i], cy = p.y + s[i + 1];
    if (rules.bombs) { if (cy + 1 < BH && b[(cy + 1) * BW + cx] === BOMB) { det.push(cy + 1); touched = true; } }
    else if ((cx < BW - 1 && b[cy * BW + cx + 1] === GARB) || (cx > 0 && b[cy * BW + cx - 1] === GARB)) touched = true;
  }
  if (touched) st.comboPlus++;
  const rows = []; let gCleared = 0;
  for (let y = 0; y < BH; y++) {
    const o = y * BW; if (b[o] === SOLID) continue;
    let full = true, g = false;
    for (let x = 0; x < BW; x++) { const v = b[o + x]; if (!v || v === BOMB) full = false; if (v === GARB || v === BOMB) g = true; }
    if (full || det.includes(y)) { rows.push(y); if (g) gCleared++; }
  }
  const L = rows.length;
  const res = { rows, lines: L, a: 0, a2: 0, spin, isSpin: false, pc: false, text: '', combo: -1, b2b: 0, gCleared, piece: p.t };
  if (!L) { st.combo = -1; st.comboPlus = 0; return res; }
  // quitar filas
  let w = BH - 1;
  for (let y = BH - 1; y >= 0; y--) { if (rows.includes(y)) continue; if (w !== y) b.copyWithin(w * BW, y * BW, y * BW + BW); w--; }
  for (; w >= 0; w--) b.fill(0, w * BW, w * BW + BW);
  st.combo++;
  const isSpin = spin > 0 && (rules.allSpin || p.t === T_ID); res.isSpin = isSpin;
  let a = 0, a2 = 0, text;
  if (isSpin) {
    const n = Math.min(L, 4); a = n; a2 = n; st.b2b++;
    text = TYPES[p.t] + '-SPIN ' + NAMES[n - 1];
    if (st.b2b > 1) { a2 += spin; text = 'B2B ×' + (st.b2b - 1) + ' ' + text; }
  } else {
    if (L < 4) { st.b2b = 0; a = L - 1; text = NAMES[L - 1]; }
    else if (!rules.allSpin) { st.b2b++; a = (spin ? 4 : L) + Math.min(1, st.b2b - 1); text = (st.b2b > 1 ? 'B2B ×' + (st.b2b - 1) + ' ' : '') + NAMES[L - 1]; }
    else { st.b2b = 0; a = L; text = NAMES[L - 1]; }
    if (spin) text = TYPES[p.t] + '-SPIN ' + text;
  }
  const mc = st.combo >= 8 ? 2 : 1;
  a += Math.min(COMBO[Math.min(st.combo, COMBO.length - 1)], Math.max(mc, st.comboPlus + 1));
  if (isEmptyField(b)) { a += 4; a2 += 3; res.pc = true; }
  res.a = a; res.a2 = a2; res.text = text; res.combo = st.combo; res.b2b = st.b2b;
  return res;
}

function rnd(n) { return Math.floor(Math.random() * n); }

class Player {
  constructor(game, idx, name) {
    this.game = game; this.idx = idx; this.name = name;
    this.board = new Uint8Array(BW * BH);
    this.st = { b2b: 0, combo: -1, comboPlus: 0, lastSpin: -1 };
    this.seqIdx = 0; this.hold = -1; this.holdUsed = false;
    this.incoming = []; this.solidPending = 0; this.ko = 0;
    this.stats = { pieces: 0, sent: 0, maxCombo: 0, received: 0 };
    this.lastRot = false; this.lastMove = 0; this.lastPlace = 0;
    this.piece = null; this.fx = []; this.sid = 0; this.gravity = game.gravity;
  }
  get opp() { return this.game.players[1 - this.idx]; }
  get rules() { return this.game.rules; }
  next(i) { return this.game.seqAt(this.seqIdx + i); }
  start(now) { this.lastPlace = now; this.spawn(false, now); }
  spawn(fromHold, now) {
    if (!fromHold) { this.piece = spawnPiece(this.game.seqAt(this.seqIdx++)); this.holdUsed = false; }
    this.sid++; this.lastRot = false; this.lastMove = now;
    if (!fromHold && this.solidPending > 0) { this.addSolid(this.solidPending); this.solidPending = 0; }
    if (this.collidesP(this.piece)) this.topOut(now);
  }
  collidesP(p) { return collides(this.board, p.t, p.r, p.x, p.y); }
  move(dx, now) {
    const p = this.piece; if (!p || collides(this.board, p.t, p.r, p.x + dx, p.y)) return false;
    p.x += dx; this.lastMove = now; this.lastRot = false; return true;
  }
  rotate(dir, now) {
    if (!this.piece) return false;
    const q = rotated(this.board, this.piece, dir); if (!q) return false;
    this.piece = q; this.lastMove = now; this.lastRot = true; return true;
  }
  soft(now) {
    const p = this.piece; if (!p || collides(this.board, p.t, p.r, p.x, p.y + 1)) return false;
    p.y++; this.lastMove = now; this.lastRot = false; return true;
  }
  ghostY() { const p = this.piece; let y = p.y; while (!collides(this.board, p.t, p.r, p.x, y + 1)) y++; return y; }
  hardDrop(now) {
    if (!this.piece) return; const y = this.ghostY(); this.dropFrom = this.piece.y;
    if (y !== this.piece.y) { this.piece.y = y; this.lastRot = false; }
    this.lock(now, true);
  }
  doHold(now) {
    if (this.holdUsed || !this.piece || this.game.over) return false;
    const cur = this.piece.t;
    if (this.hold < 0) { this.hold = cur; this.piece = spawnPiece(this.game.seqAt(this.seqIdx++)); }
    else { this.piece = spawnPiece(this.hold); this.hold = cur; }
    this.holdUsed = true; this.spawn(true, now); return true;
  }
  update(now) {
    if (!this.piece || this.game.over) return;
    if (now - this.lastPlace >= FORCE_LOCK) { this.hardDrop(now); return; }
    if (now - this.lastMove >= this.gravity) {
      const p = this.piece;
      if (!collides(this.board, p.t, p.r, p.x, p.y + 1)) { p.y++; this.lastRot = false; this.lastMove = now; }
      else this.lock(now, false);
    }
  }
  lock(now, hard) {
    const p = this.piece; const g = this.game;
    const res = lockPiece(this.board, p, this.st, this.rules, this.lastRot);
    this.stats.pieces++; this.lastPlace = now; this.piece = null;
    this.fx.push({ k: 'lock', p, t: now, hard, from: hard ? this.dropFrom : p.y });
    if (res.lines) {
      const total = res.a + res.a2; this.stats.sent += total;
      this.stats.maxCombo = Math.max(this.stats.maxCombo, res.combo);
      const can = Math.min(this.incoming.length, total); this.incoming.splice(0, can);
      let a = res.a - can, a2 = res.a2; if (a < 0) { a2 += a; a = 0; }
      if (a + a2 > 0) this.opp.receive(a, a2, now);
      this.fx.push({ k: 'clear', res, t: now, sent: a + a2, cancel: can });
      if (g.leaderRule(this, now)) this.insertGarbage(now);
    } else this.insertGarbage(now);
    if (!g.over) this.spawn(false, now);
  }
  receive(a, a2, now) {
    const c1 = rnd(BW), c2 = rnd(BW);
    for (let i = 0; i < a; i++) this.incoming.push({ col: c1, at: now + GARBAGE_DELAY });
    for (let i = 0; i < a2; i++) this.incoming.push({ col: c2, at: now + GARBAGE_DELAY });
    this.stats.received += a + a2;
  }
  readyCount(now) { let k = 0; while (k < this.incoming.length && this.incoming[k].at <= now) k++; return k; }
  insertGarbage(now) {
    const k = this.readyCount(now); if (!k) return;
    const ent = this.incoming.splice(0, k); const b = this.board;
    const sr = solidRows(b), floor = BH - sr;
    const n = Math.min(MAX_GARBAGE - garbageRows(b) - sr, k); if (n <= 0) return;
    b.copyWithin(0, n * BW, floor * BW);
    let prev = -1;
    if (this.rules.bombs) for (let x = 0; x < BW; x++) if (b[(floor - n - 1) * BW + x] === BOMB) prev = x;
    for (let i = 0; i < n; i++) {
      const o = (floor - n + i) * BW; b.fill(GARB, o, o + BW);
      if (this.rules.bombs) { let c; do c = rnd(BW); while (c === prev); prev = c; b[o + c] = BOMB; }
      else b[o + ent[i].col] = 0;
    }
    this.fx.push({ k: 'garbage', n, t: now });
  }
  addSolid(n) {
    const b = this.board; n = Math.min(n, BH - 1);
    b.copyWithin(0, n * BW); b.fill(SOLID, (BH - n) * BW);
  }
  removeGarbage(n) {
    const b = this.board; const floor = BH - solidRows(b);
    n = Math.min(n, garbageRows(b)); if (n <= 0) return;
    b.copyWithin(n * BW, 0, (floor - n) * BW); b.fill(0, 0, n * BW);
  }
  topOut(now) {
    const g = this.game, b = this.board;
    if (garbageRows(b) === 0) { g.finish(this.opp, now, 'topout'); return; }
    this.opp.ko++; this.incoming = this.incoming.filter(e => e.at > now);
    this.fx.push({ k: 'ko', t: now });
    if (g.koLimit && this.opp.ko >= g.koLimit) { g.finish(this.opp, now, 'ko'); return; }
    this.removeGarbage(stackHeight(b) - KO_KEEP);
    if (this.collidesP(this.piece)) { this.removeGarbage(MAX_GARBAGE); if (this.collidesP(this.piece)) g.finish(this.opp, now, 'topout'); }
  }
}

class Game {
  constructor(o) {
    this.rules = { allSpin: o.mode === 'chaos', bombs: o.garbage === 'bombs' };
    this.bagSize = o.mode === 'chaos' ? 21 : 7;
    this.gravity = o.gravity || 1000;
    this.timeLimit = (o.minutes || 0) * 60000; this.koLimit = o.koLimit || 0;
    this.seq = []; this.over = false; this.winner = null; this.otWaves = 0; this.start = 0; this.endAt = 0;
    this.players = [new Player(this, 0, o.names ? o.names[0] : 'P1'), new Player(this, 1, o.names ? o.names[1] : 'CPU')];
  }
  seqAt(i) {
    while (this.seq.length <= i) {
      const bag = []; for (let k = 0; k < this.bagSize; k++) bag.push(k % 7);
      for (let k = bag.length - 1; k > 0; k--) { const j = rnd(k + 1); [bag[k], bag[j]] = [bag[j], bag[k]]; }
      this.seq.push(...bag);
    }
    return this.seq[i];
  }
  begin(now) { this.start = now; this.players.forEach(p => p.start(now)); }
  remaining(now) { return this.timeLimit ? Math.max(0, this.timeLimit - (now - this.start)) : Infinity; }
  // El que va ganando por mas KOs de los que quedan en decenas de segundos cierra la ronda
  leaderRule(p, now) { return this.timeLimit > 0 && Math.ceil(this.remaining(now) / 10000) < p.ko - p.opp.ko; }
  update(now) {
    if (this.over) return;
    if (this.timeLimit) {
      const ot = now - this.start - this.timeLimit, iv = this.timeLimit / 4;
      while (ot > iv * this.otWaves && this.otWaves < 4) { this.otWaves++; this.players.forEach(p => { p.solidPending += 4; p.fx.push({ k: 'solid', t: now }); }); }
    }
    for (const p of this.players) { p.update(now); if (this.over) return; }
    const [a, b] = this.players;
    if (this.timeLimit && Math.ceil(this.remaining(now) / 10000) < Math.abs(a.ko - b.ko)) this.finish(a.ko > b.ko ? a : b, now, 'lead');
  }
  finish(winner, now, why) { if (this.over) return; this.over = true; this.winner = winner; this.endAt = now; this.why = why; }
}
if (typeof module !== 'undefined') module.exports = { BW, BH, VIS, TOP, GARB, BOMB, SOLID, TYPES, T_ID, SHAPES, COMBO, collides, rotated, spawnPiece, lockPiece, solidRows, garbageRows, stackHeight, isEmptyField, Player, Game };
