const fs = require('fs'), vm = require('vm');
const src = ['engine.js', 'ai.js'].map(f => fs.readFileSync(__dirname + '/' + f, 'utf8').replace(/^if \(typeof module.*$/m, '')).join('\n');
vm.runInThisContext(src + '\nglobalThis.E={BW,BH,TOP,GARB,BOMB,SOLID,TYPES,SHAPES,collides,rotated,spawnPiece,lockPiece,garbageRows,stackHeight,Player,Game,aiPlacements,aiPlan,Bot,AI_LEVELS};');
const { BW, BH, GARB, BOMB, lockPiece, aiPlacements, Game, Bot, garbageRows } = E;
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
// tablero desde dibujo (filas de abajo)
function board(rows) { const b = new Uint8Array(BW * BH); rows.reverse().forEach((r, i) => { for (let x = 0; x < BW; x++) if (r[x] !== '.') b[(BH - 1 - i) * BW + x] = r[x] === 'G' ? GARB : r[x] === 'B' ? BOMB : 1; }); return b; }
const st0 = () => ({ b2b: 0, combo: -1, comboPlus: 0, lastSpin: -1 });
const R = { allSpin: false, bombs: false };
function best(b, t, st, rules, pred) {
  const pls = aiPlacements(b, t, { deep: true, spinMatters: () => true });
  for (const pc of pls) { const bb = b.slice(); const s = Object.assign({}, st); const r = lockPiece(bb, pc.p, s, rules, !!pc.rot); if (pred(r)) return { r, pc, s, bb }; }
  return null;
}
// 1. lineas simples
const flat = n => board(Array(n).fill('XXXXXXXXX.'));
for (const [n, a] of [[1, 0], [2, 1], [3, 2], [4, 4]]) {
  const r = best(flat(n), 0, st0(), R, r => r.lines === n);
  const got = r && r.r.a + r.r.a2 - (r.r.pc ? 7 : 0); ok(got === a, `${n} linea(s) con I envia ${a} (obtuvo ${got}${r && r.r.pc ? ' +7 PC' : ''})`);
}
// 2. B2B quad
{ const st = st0(); st.b2b = 1; const r = best(flat(4), 0, st, R, r => r.lines === 4); ok(r.r.a - 4 === 5 && /B2B/.test(r.r.text), 'B2B quadruple = 5 (' + r.r.text + ')'); }
// 3. T-spin double (slot clasico)
{
  const b = board([
    'X...XXXXXX',
    'XX.XXXXXXX',
  ]);
  // techo: bloque sobre el hueco a la izquierda
  b[(BH - 3) * BW + 0] = 1; b[(BH - 3) * BW + 1] = 1;
  const r = best(b, 4, st0(), R, r => r.isSpin && r.lines === 2);
  ok(r && r.r.a + r.r.a2 === 4, 'T-spin double envia 4: ' + (r && r.r.text) + ' path=' + (r && r.pc.path.join('')));
  const st = st0(); st.b2b = 1; const r2 = best(b, 4, st, R, r => r.isSpin && r.lines === 2);
  ok(r2 && r2.r.a + r2.r.a2 === 5, 'B2B T-spin double = 5');
}
// 4. T-spin triple: T vertical inmovil tras giro
{
  const b = board(['XX.XXXXXXX', 'X..XXXXXXX', 'XX.XXXXXXX']); b[(BH - 4) * BW + 1] = 1; b[(BH - 4) * BW + 3] = 1;
  const p = { t: 4, r: 3, x: 1, y: BH - 3 };
  const r = lockPiece(b, p, st0(), R, true);
  ok(r.isSpin && r.lines === 3 && r.a + r.a2 === 6, 'T-spin triple envia 6: ' + r.text + ' a=' + (r.a + r.a2));
  // giro 2->3 con kick (0,-2) desde arriba
  const b2 = board(['..........', 'XX.XXXXXXX', 'X..XXXXXXX', 'XX.XXXXXXX']); b2[(BH - 5) * BW + 2] = 1;
  const q = E.rotated(b2, { t: 4, r: 2, x: 1, y: BH - 5 }, 1);
  ok(!!q && q.x === 1 && q.y === BH - 3 && q.r === 3, 'kick SRS (0,-2) lleva la T al hueco triple: ' + JSON.stringify(q));
}
// 5. formula de combo: min(tabla[combo], max(mc, basuraTocada+1))
{
  const b = board(['XXXXXXXXX.', 'XXXXXXXX..']);
  const st = st0(); st.combo = 1; const r = lockPiece(b.slice(), { t: 0, r: 1, x: 7, y: BH - 4 }, st, R, false);
  ok(r.combo === 2 && r.a === 1, 'combo 2 sin basura suma 1 (a=' + r.a + ')');
  const st2 = st0(); st2.combo = 4; st2.comboPlus = 5; const r2 = lockPiece(b.slice(), { t: 0, r: 1, x: 7, y: BH - 4 }, st2, R, false);
  ok(r2.combo === 5 && r2.a === 3, 'combo 5 con 5 basuras tocadas suma 3 (a=' + r2.a + ')');
  const st3 = st0(); st3.combo = 7; const r3 = lockPiece(b.slice(), { t: 0, r: 1, x: 7, y: BH - 4 }, st3, R, false);
  ok(r3.combo === 8 && r3.a === 2, 'combo 8 sin basura suma 2 (minimo 2) (a=' + r3.a + ')');
}
// 6. perfect clear
{ const r = best(board(['XXXXXXXX..', 'XXXXXXXX..']), 3, st0(), R, r => r.pc); ok(r && r.r.a + r.r.a2 === 8, 'perfect clear con doble = 1 + 7 = ' + (r && r.r.a + r.r.a2)); }
// 7. bombas
{
  const b = board(['GGGBGGGGGG', 'GGGGGGBGGG']);
  const r = best(b, 3, st0(), { allSpin: false, bombs: true }, r => r.lines === 1);
  ok(r && r.r.gCleared === 1, 'apoyar sobre bomba limpia esa fila: ' + (r && r.r.text));
  const r5 = best(board(['X.XXXXXXXX', 'X.XXXXXXXX', 'X.XXXXXXXX', 'X.XXXXXXXX', 'GBGGGGGGGG']), 0, st0(), { allSpin: false, bombs: true }, r => r.lines === 5);
  ok(r5 && r5.r.a - (r5.r.pc ? 4 : 0) === 5, 'quintuple con bomba = 5: ' + (r5 && r5.r.text));
}
// 8. cancelacion y entrada de basura
{
  const g = new Game({ mode: 'basic', garbage: 'holes', minutes: 2 }); g.begin(0);
  const [p1, p2] = g.players; p2.receive(3, 2, 0);
  ok(p2.incoming.length === 5, 'recibe 5 en transito');
  p2.insertGarbage(100); ok(garbageRows(p2.board) === 0, 'no entra antes de 500 ms');
  p2.piece = { t: 3, r: 0, x: -1, y: 37 }; p2.lock(600, true);
  ok(garbageRows(p2.board) === 5, 'entra al apoyar sin limpiar despues de 500 ms (' + garbageRows(p2.board) + ')');
  void p1;
}
// 9. Chaos: spin de otra pieza en B2B suma 2
{ const st = st0(); st.b2b = 1; st.lastSpin = 2; const b = board(['X...XXXXXX', 'XX.XXXXXXX']); b[(BH - 3) * BW] = 1; b[(BH - 3) * BW + 1] = 1;
  const r = best(b, 4, st, { allSpin: true, bombs: false }, r => r.isSpin && r.lines === 2); ok(r && r.r.a + r.r.a2 === 6, 'Chaos: B2B spin de pieza distinta = 2+2+2 = ' + (r && r.r.a + r.r.a2)); }

// 10. partidas completas
function sim(l1, l2, opts) {
  const g = new Game(Object.assign({ mode: 'basic', garbage: 'holes', minutes: 2 }, opts));
  const bots = [new Bot(g.players[0], l1), new Bot(g.players[1], l2)];
  let now = 0; g.begin(now); let t0 = Date.now();
  const cnt = [{ ts: 0, q: 0, pc: 0 }, { ts: 0, q: 0, pc: 0 }];
  while (!g.over && now < 6 * 60000) { now += 16; bots.forEach(b => b.update(now)); g.update(now);
    g.players.forEach((p, i) => { for (const f of p.fx) if (f.k === 'clear') { if (f.res.isSpin) cnt[i].ts++; if (f.res.lines >= 4) cnt[i].q++; if (f.res.pc) cnt[i].pc++; } p.fx.length = 0; }); }
  const s = g.players.map((p, i) => `spins${cnt[i].ts} quads${cnt[i].q} pc${cnt[i].pc} ${p.ko}KO ${p.stats.pieces}pz ${(p.stats.pieces / (now / 1000)).toFixed(2)}pps ${(p.stats.sent * 60000 / now).toFixed(0)}apm mc${p.stats.maxCombo}`);
  return { winner: g.winner ? g.winner.idx : -1, s, sec: (now / 1000).toFixed(0), ms: Date.now() - t0 };
}
E.AI_LEVELS.hard0 = JSON.parse(JSON.stringify(E.AI_LEVELS.hard)); E.AI_LEVELS.hard0.w.tslot = 0;
for (const [a, b, o] of [['hard', 'hard0'], ['hard', 'hard0'], ['hard0', 'hard'], ['hard', 'easy'], ['normal', 'easy'], ['hard', 'normal'], ['insane', 'hard'], ['hard', 'hard', { mode: 'chaos' }], ['normal', 'normal', { garbage: 'bombs' }]]) {
  const r = sim(a, b, o);
  console.log(`${a} vs ${b} ${o ? JSON.stringify(o) : ''}: gana ${r.winner === 0 ? a : r.winner === 1 ? b : '-'} en ${r.sec}s | ${r.s[0]} || ${r.s[1]} (${r.ms}ms cpu)`);
}
console.log(fails ? fails + ' FALLAS' : 'todo ok');
