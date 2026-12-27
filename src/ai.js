// ===== IA rival =====
// Busca todas las posiciones alcanzables (BFS con kicks SRS, giros y soft drop),
// simula el apoyo con las reglas reales y puntua el tablero resultante.
const AI_MOVES = ['L', 'R', 'C', 'W', 'F', 'D'];
function aiApply(b, p, m) {
  switch (m) {
    case 'L': return collides(b, p.t, p.r, p.x - 1, p.y) ? null : { t: p.t, r: p.r, x: p.x - 1, y: p.y };
    case 'R': return collides(b, p.t, p.r, p.x + 1, p.y) ? null : { t: p.t, r: p.r, x: p.x + 1, y: p.y };
    case 'D': return collides(b, p.t, p.r, p.x, p.y + 1) ? null : { t: p.t, r: p.r, x: p.x, y: p.y + 1 };
    case 'C': return rotated(b, p, 1);
    case 'W': return rotated(b, p, -1);
    case 'F': return rotated(b, p, 2);
  }
}
// Devuelve lista de {p, rot, path}
function aiPlacements(b, t, full) {
  const start = spawnPiece(t);
  if (collides(b, t, 0, start.x, start.y)) return [];
  const seen = new Uint8Array(4 * BH * 16 * 2);
  const key = (p, rot) => (((p.r * BH + p.y) * 16) + (p.x + 3)) * 2 + rot;
  const nodes = [{ p: start, rot: 0, par: -1, m: '' }]; seen[key(start, 0)] = 1;
  const spinMatters = full.spinMatters(t);
  const out = new Map();
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    if (collides(b, n.p.t, n.p.r, n.p.x, n.p.y + 1)) {
      const s = SHAPES[t][n.p.r]; const cells = [];
      for (let k = 0; k < 8; k += 2) cells.push((n.p.y + s[k + 1]) * BW + n.p.x + s[k]);
      cells.sort((a, c) => a - c);
      const id = cells.join(',') + (spinMatters ? '|' + n.rot : '');
      if (!out.has(id)) out.set(id, i);
    }
    const moves = full.deep ? AI_MOVES : (n.p.y < TOP + 1 ? AI_MOVES : ['D', 'L', 'R']);
    for (const m of moves) {
      const q = aiApply(b, n.p, m); if (!q) continue;
      const rot = (m === 'C' || m === 'W' || m === 'F') ? 1 : 0;
      const k = key(q, rot); if (seen[k]) continue; seen[k] = 1;
      nodes.push({ p: q, rot, par: i, m });
    }
  }
  const res = [];
  for (const i of out.values()) {
    const path = []; let j = i; while (nodes[j].par >= 0) { path.push(nodes[j].m); j = nodes[j].par; }
    path.reverse(); res.push({ p: nodes[i].p, rot: nodes[i].rot, path });
  }
  return res;
}
// Colocaciones rapidas (sin giros tardios) para mirar la pieza siguiente
function aiDrops(b, t) {
  const res = [];
  const rs = t === O_ID ? [0] : (t === I_ID || t === 5 || t === 6 ? [0, 1] : [0, 1, 2, 3]);
  for (const r of rs) for (let x = -2; x < BW; x++) {
    if (collides(b, t, r, x, TOP - 1)) continue;
    let y = TOP - 1; while (!collides(b, t, r, x, y + 1)) y++;
    res.push({ t, r, x, y });
  }
  return res;
}

function aiEval(b, w, pending) {
  const floor = BH - solidRows(b);
  const h = new Array(BW).fill(0);
  let holes = 0, covered = 0, holeRows = 0;
  for (let x = 0; x < BW; x++) {
    let y = 0; while (y < floor && !b[y * BW + x]) y++;
    h[x] = floor - y; let above = 0;
    for (; y < floor; y++) { if (b[y * BW + x]) above++; else { holes++; covered += Math.min(above, 5); } }
  }
  for (let y = 0; y < floor; y++) {
    let filled = 0, hole = false;
    for (let x = 0; x < BW; x++) { if (b[y * BW + x]) filled++; else if (h[x] > floor - y) hole = true; }
    if (hole) holeRows++;
  }
  let well = 0; for (let x = 1; x < BW; x++) if (h[x] < h[well]) well = x;
  let bump = 0, bump2 = 0;
  for (let x = 0; x < BW - 1; x++) {
    if (x === well || x + 1 === well) continue;
    const d = Math.abs(h[x] - h[x + 1]); bump += d; bump2 += d * d;
  }
  const nb = Math.min(well > 0 ? h[well - 1] : 99, well < BW - 1 ? h[well + 1] : 99);
  const wellD = Math.max(0, nb - h[well]);
  let maxH = 0, sum = 0; for (const v of h) { maxH = Math.max(maxH, v); sum += v; }
  const eff = maxH + pending + (BH - floor);
  let v = -w.holes * holes - w.covered * covered - w.holeRows * holeRows - w.bump * bump - w.bump2 * bump2 - w.height * sum / BW;
  v += w.well * Math.min(wellD, 4) - (wellD > 6 ? (wellD - 6) * 1.5 : 0);
  if (eff > 8) v -= w.danger * (eff - 8) * (eff - 8);
  if (eff > 15) v -= 60 * (eff - 15);
  if (w.tslot) {
    const s = tSlots(b, h, floor);
    if (s.sc) { v += w.tslot * s.sc; if (s.sc >= 2) v += s.roofs * (w.holes + w.covered + w.holeRows); }
  }
  return v;
}
// Huecos listos para un T-spin doble: devuelve {sc, roofs}
function tSlots(b, h, floor) {
  let best = { sc: 0, roofs: 0 };
  for (let x = 1; x < BW - 1; x++) {
    for (let yy = Math.max(1, floor - 14); yy < floor - 1; yy++) {
      const o = yy * BW, o2 = (yy + 1) * BW;
      if (b[o + x - 1] || b[o + x] || b[o + x + 1] || b[o2 + x]) continue;
      if (!b[o2 + x - 1] || !b[o2 + x + 1]) continue;
      const roofL = b[(yy - 1) * BW + x - 1] ? 1 : 0, roofR = b[(yy - 1) * BW + x + 1] ? 1 : 0;
      if (!roofL && !roofR) continue;
      if (b[(yy - 1) * BW + x] || h[x] !== floor - yy - 2) continue;
      let f1 = 0, f2 = 0;
      for (let k = 0; k < BW; k++) { if (b[o + k]) f1++; if (b[o2 + k]) f2++; }
      const sc = (f2 === 9 ? 2 : f2 >= 7 ? 1 : 0) + (f1 === 7 ? 2 : f1 >= 5 ? 1 : 0);
      if (sc > best.sc) best = { sc, roofs: roofL + roofR };
    }
  }
  return best;
}
function aiReward(res, before, w, lowStack) {
  let v = w.attack * (res.a + res.a2);
  if (res.lines) {
    if (res.a + res.a2 === 0 || (!res.isSpin && res.lines < 4 && res.combo === 0 && lowStack)) v -= w.waste * (lowStack ? 1 : 0.2);
    v += w.dig * res.gCleared;
    if (res.combo > 0) v += w.combo * Math.min(res.combo, 6);
    if (before.b2b > 0 && res.b2b === 0) v -= w.b2bBreak;
    if (res.pc) v += 30;
  }
  if (res.b2b > 0) v += w.b2bKeep;
  return v;
}

const AI_LEVELS = {
  easy:   { pps: 0.85, look: false, noise: 0.45, top: 5, deep: false, w: { holes: 4, covered: 0.6, holeRows: 1.5, bump: 0.5, bump2: 0.05, height: 0.6, well: 0.2, danger: 0.5, attack: 2, waste: 0, dig: 1, combo: 0.5, b2bBreak: 0, b2bKeep: 0, tslot: 0 } },
  normal: { pps: 1.45, look: false, noise: 0.12, top: 3, deep: true, w: { holes: 6, covered: 1, holeRows: 2.5, bump: 0.6, bump2: 0.08, height: 0.4, well: 0.6, danger: 0.9, attack: 4, waste: 1.5, dig: 1.5, combo: 1, b2bBreak: 3, b2bKeep: 1, tslot: 0 } },
  hard:   { pps: 2.2, look: true, noise: 0, top: 1, deep: true, w: { holes: 9, covered: 1.2, holeRows: 3, bump: 0.55, bump2: 0.08, height: 0.35, well: 1.2, danger: 1, attack: 4.5, waste: 2, dig: 2, combo: 1.2, b2bBreak: 4, b2bKeep: 3, tslot: 0 } },
  insane: { pps: 3.4, look: true, noise: 0, top: 1, deep: true, w: { holes: 9, covered: 1.2, holeRows: 3, bump: 0.55, bump2: 0.08, height: 0.35, well: 1.2, danger: 1, attack: 4.5, waste: 2, dig: 2, combo: 1.2, b2bBreak: 4, b2bKeep: 3, tslot: 0 } }
};

// Decide la jugada: {hold:boolean, path:[...], p}
function aiPlan(pl, lv, now) {
  const rules = pl.rules, w = lv.w;
  const pending = pl.incoming.length;
  const ready = pl.readyCount(now);
  const curT = pl.piece.t;
  const alt = pl.holdUsed ? -1 : (pl.hold >= 0 ? pl.hold : pl.next(0));
  const opts = [{ t: curT, hold: false }]; if (alt >= 0 && alt !== curT) opts.push({ t: alt, hold: true });
  const full = { deep: lv.deep, spinMatters: t => rules.allSpin || t === T_ID };
  const lowStack = stackHeight(pl.board) - solidRows(pl.board) < 7 && pending < 3;
  const cands = [];
  for (const o of opts) {
    const places = aiPlacements(pl.board, o.t, full);
    for (const pc of places) {
      const b = pl.board.slice(); const st = Object.assign({}, pl.st);
      const res = lockPiece(b, pc.p, st, rules, !!pc.rot);
      let pend = pending;
      if (res.lines) pend = Math.max(0, pend - res.a - res.a2);
      const enters = res.lines ? 0 : ready;
      const v = aiReward(res, pl.st, w, lowStack) + aiEval(b, w, pend) - (enters ? w.danger * enters * 0.5 : 0);
      cands.push({ v, base: v, hold: o.hold, pc, b, st, res, nextT: o.hold && pl.hold < 0 ? pl.next(1) : pl.next(0) });
    }
  }
  if (!cands.length) return null;
  cands.sort((a, b) => b.v - a.v);
  if (lv.look) {
    const K = Math.min(8, cands.length);
    for (let i = 0; i < K; i++) {
      const c = cands[i]; let best = -1e9;
      for (const q of aiDrops(c.b, c.nextT)) {
        const b2 = c.b.slice(); const st2 = Object.assign({}, c.st);
        const r2 = lockPiece(b2, q, st2, rules, false);
        const v2 = aiReward(r2, c.st, w, lowStack) + aiEval(b2, w, 0);
        if (v2 > best) best = v2;
      }
      c.v = aiReward(c.res, pl.st, w, lowStack) + (best > -1e9 ? best : -500);
    }
    cands.sort((a, b) => b.v - a.v);
  }
  let pick = cands[0];
  if (lv.noise && Math.random() < lv.noise) pick = cands[Math.floor(Math.random() * Math.min(lv.top, cands.length))];
  return { hold: pick.hold, path: pick.pc.path, p: pick.pc.p, text: pick.res.text };
}

// Controlador que ejecuta el plan a ritmo humano
class Bot {
  constructor(pl, level) { this.pl = pl; this.lv = AI_LEVELS[level]; this.plan = null; this.wait = 0; this.forPiece = null; }
  update(now) {
    const pl = this.pl; if (!pl.piece || pl.game.over) return;
    if (this.plan && this.forPiece !== pl.sid) this.plan = null;
    if (this.forPiece !== pl.sid && !this.plan) {
      const ms = 1000 / this.lv.pps;
      this.plan = aiPlan(pl, this.lv, now); this.forPiece = pl.sid;
      if (!this.plan) return;
      this.steps = []; if (this.plan.hold) this.steps.push('H');
      // los D finales se reemplazan por hard drop
      const path = this.plan.path.slice(); while (path.length && path[path.length - 1] === 'D') path.pop();
      this.steps.push(...path);
      const moves = Math.max(1, this.steps.filter(s => s !== 'D').length);
      const total = ms * (0.88 + Math.random() * 0.24);
      this.dropAt = now + total;
      this.wait = now + Math.min(650, total * 0.35);
      this.step = Math.min(110, (this.dropAt - this.wait - 20) / (moves + 1));
    }
    if (!this.plan) return;
    while (now >= this.wait && this.steps.length) {
      const s = this.steps.shift();
      if (s === 'H') { pl.doHold(now); this.forPiece = pl.sid; }
      else if (s === 'L') pl.move(-1, now);
      else if (s === 'R') pl.move(1, now);
      else if (s === 'C') pl.rotate(1, now);
      else if (s === 'W') pl.rotate(-1, now);
      else if (s === 'F') pl.rotate(2, now);
      else if (s === 'D') { pl.soft(now); continue; }
      this.wait += this.step;
    }
    if (!this.steps.length && now >= this.dropAt) { pl.hardDrop(now); this.plan = null; this.forPiece = null; }
  }
}
if (typeof module !== 'undefined') module.exports = { aiPlan, aiPlacements, Bot, AI_LEVELS };
