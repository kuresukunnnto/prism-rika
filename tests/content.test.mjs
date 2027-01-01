// 教材と、そこからつくる全部の問題の検査
import fs from 'node:fs'; import { ROOT, ok, done } from './load.mjs';
const B = await import('../js/core/bank.js'), F = await import('../js/ui/figs.js'), S = await import('../js/core/store.js'), { TWINS } = await import('../js/data/index.js');
const { UNITS, GEN, UNIT } = B, bold = (s, w) => ok((s.match(/\*\*/g) || []).length % 2 === 0, `${w} の太字が閉じていない: ${s.slice(0, 30)}`);
ok(new Set(UNITS.map(u => u.id)).size === UNITS.length, '単元のidが重複');
for (const u of UNITS) {
  ok(B.LINES[u.line] && u.pts.length >= 3 && u.terms.length >= 8 && u.ng.length >= 1 && u.xs.length >= 3, `${u.id} の項目が足りない`);
  ok(new Set(u.terms.map(t => t.n)).size === u.terms.length, `${u.id} の用語が重複`);
  for (const t of u.terms) ok(![t.n, ...t.alt].some(a => a.length > 1 && t.d.includes(a)), `${u.id}「${t.n}」の説明に答えが入っている`);
  for (const s of [...u.pts.flat(), ...u.ng, ...u.xs.flatMap(x => [x.q, x.a, ...x.w, x.g, x.s, x.n]), ...u.tabs.flatMap(t => t.rows.flat())]) bold(s, u.id);
  for (const t of u.tabs) ok(t.rows.every(r => r.length === t.cols.length + 1), `${u.id} の表「${t.name}」の列の数`);
  if (u.fig) ok(F.FIGS[u.fig] && (u.line === 'j' || F.FIGS[u.fig].line === u.line), `${u.id} の図解 ${u.fig}`);
}
for (const k in F.FIGS) ok(UNITS.some(u => u.fig === k), `図解 ${k} を使う単元がない`);
// 全部の項目について、種(乱数)を変えて問題をつくる
for (const [k, { g }] of Object.entries(GEN)) for (let i = 0; i < g.count; i++) for (const s of g.calc ? Array.from({ length: 60 }, (_, j) => 1 + j * 16) : [1, 333, 500, 998]) {
  const seed = i * 1000 + s, p = B.problem({ k, seed }), f = p.fields[0]; ok(p.q && p.hint && p.sol.every(Boolean) && !/undefined|NaN|Infinity/.test(JSON.stringify(p)), `${k}#${seed} の文`);
  if (f.type === 'choice') { ok((g.lab ? f.choices.length >= 4 && f.choices.length <= 6 : f.choices.length === 4) && new Set(f.choices).size === f.choices.length && f.choices.every(Boolean), `${k}#${seed} の選択肢 ${f.choices}`); ok(B.grade(f.ans, f) === 'ok' && B.grade(String((+f.ans + 1) % f.choices.length), f) === 'ng', `${k}#${seed} の採点`); }
  else ok([f.ans, ...f.alt].every(a => B.grade(a, f) === 'ok') && B.grade('ちがう答え', f) === 'ng', `${k}#${seed} の採点`);
  if (s === 333) ok(JSON.stringify(B.problem({ k, seed }).fields) === JSON.stringify(p.fields), `${k}#${seed} が毎回変わる`);
}
// 四択に、同じ説明があてはまる用語の組(TWINS)が並ばないか。正解の用語との組だけを見る
const termOf = Object.fromEntries(UNITS.flatMap(u => u.terms.map(t => [t.n, t]))), isTwin = new Set(TWINS.flatMap(([a, b]) => [a + '/' + b, b + '/' + a]));
for (const [a, b] of TWINS) ok(termOf[a] && termOf[b], `TWINS の「${a}:${b}」にあたる用語がない`);
for (const u of UNITS) u.terms.forEach((t, i) => { if (!TWINS.some(x => x.includes(t.n))) return;
  for (let s = 1; s <= 200; s++) { const f = B.problem({ k: u.id + '.t', seed: i * 1000 + s }).fields[0]; ok(f.choices.length === 4 && !f.choices.some(x => isTwin.has(t.n + '/' + x)), `${u.id}「${t.n}」の四択に正解が2つ: ${f.choices}`); } });
for (const c of ['', 'form', 'none']) {
  S.setting('calc', c);
  for (const m of B.MOCKS) for (let s = 1; s <= 30; s++) { const L = B.makeMock(m, s); ok(L.length === m.n && L.every(B.validItem), `模試 ${m.id} が${L.length}題(計算 ${c})`); ok(new Set(L.map(x => x.k + Math.floor(x.seed / 1000))).size === L.length, `模試 ${m.id} に同じ問題`); ok(m.real || m.part || L.every(x => c === '' || !x.k.includes('.n_')) && (m.real || m.part || L.every(x => c !== 'none' || !x.k.includes('.f_'))), `模試 ${m.id} の計算の設定 ${c}`); }
}
S.setting('calc', '');
// 共通テスト型: 大問ごとの題数と配点(2026年度の形)。1科目50点、2科目100点
const FORM = { b: [[5, 16], [6, 18], [5, 16]], c: [[10, 30], [6, 20]], e: [[6, 20], [3, 10], [3, 10], [3, 10]] };
for (const m of B.MOCKS.filter(m => m.real || m.part)) for (let s = 1; s <= 60; s++) {
  const L = B.makeMock(m, s), secs = [...new Set(L.map(x => x.s))], pt = B.total(L); ok(pt === (m.part ? m.pt : m.lines.length * 50), `${m.id} の満点が${pt}`);
  for (const k of secs) { const X = L.filter(x => x.s === k), [n, p] = FORM[k[0]][+k[1]]; ok(X.length === n && B.total(X) === p, `${m.id} の大問${k} が${X.length}題${B.total(X)}点`); ok(X.every(x => B.GEN[x.k].u.line === k[0]), `${m.id} の大問${k} に別の科目`); const labs = new Set(X.map(x => B.GEN[x.k].g.lab?.id).filter(Boolean)); ok(labs.size === (k === 'c0' ? 0 : 1), `${m.id} の大問${k} の題材が${labs.size}`); }
  if (m.real) ok(secs.join() === m.lines.flatMap(l => FORM[l].map((_, i) => l + i)).join(), `${m.id} の大問の並び`);
}
for (const l of ['b', 'c', 'e']) ok(B.makeMock(B.MOCKS.find(m => m.id === l), 1).some(x => /\.n_/.test(x.k)) === (l !== 'b'), `${l} の計算`);
for (const u of UNITS) u.line === 'j' ? ok(B.nextOf(u.id).length && B.nextOf(u.id).every(x => x && x.line !== 'j'), `${u.id} の先の単元`) : ok(B.baseOf(u.id).length, `${u.id} の土台になる中学の単元`);
ok(new Set(B.LABS.map(x => x.id)).size === B.LABS.length, '考察のidが重複');
for (const h of B.HARD) { ok(UNIT[h.unit] && UNIT[h.unit].line !== 'j', `満点の問題 ${h.unit}`); [h.q, h.a, ...h.w, h.g, h.s, h.n].forEach(s => { bold(s, h.unit); ok(s.length > 1 || /\d/.test(s), `満点の問題 ${h.unit} の空欄`); }); }
for (const { graph: g, id, table, big } of B.LABS) { ok(g || table || big, `考察 ${id} の資料`); if (g) for (const l of g.lines) ok(l.p.every(([x, y], i) => x >= g.xr[0] && x <= g.xr[1] && y >= g.yr[0] && y <= g.yr[1]), `考察 ${id} のグラフのはみ出し`); if (table) ok(table.every(r => r.length === table[0].length), `考察 ${id} の表`); }
for (const w of B.WAZA) ok(UNIT[w.unit] && GEN[w.drill] && w.why.length >= 2, `奥の手 ${w.id}`);
// 授業: 全単元にあるか、単元の用語が本文に出てくるか、図があるか
const { LESSONS } = await import('../js/data/lesson.js'), { LFIGS, lfig } = await import('../js/ui/lfigs.js'), used = new Set();
for (const id in LESSONS) ok(UNIT[id], `授業 ${id} の単元がない`);
for (const u of UNITS) {
  const L = LESSONS[u.id]; ok(L && L.secs.length >= 3, `${u.id} の授業`); if (!L) continue; const txt = JSON.stringify(L).replace(/\*\*/g, '');
  for (const t of u.terms) ok([t.n, ...t.alt].some(a => txt.includes(a)), `${u.id} の授業に「${t.n}」が出てこない`);
  ok(u.line === 'j' || !L.read, `${u.id} は高校の単元なのに説明だけ`); ok(!L.read || L.secs.every(s => !s.q), `${u.id} は説明だけなのに問題がある`); ok(u.line === 'j' || L.secs.every(s => s.q) && L.ends.length >= 2, `${u.id} の授業の問題が足りない`);
  for (const s of L.secs) { ok(s.body.some(b => b.p), `${u.id}「${s.t}」に文がない`); if (s.q) ok(new Set([s.q.a, ...s.q.w]).size === 3, `${u.id}「${s.t}」の選択肢`); for (const b of s.body) { bold(JSON.stringify(b), u.id); if (b.fig) { used.add(b.fig); ok(b.fig.startsWith('z:') ? F.FIGS[b.fig.slice(2)] : LFIGS[b.fig], `${u.id} の図 ${b.fig}`); } } }
}
for (const k in LFIGS) ok(used.has(k) && !/undefined|NaN/.test(lfig(k)), `授業の図 ${k}`);
// 図解の計算
ok(F.shells(11).join() === '2,8,1' && F.shells(20).join() === '2,8,8,2' && F.shells(24).join() === '2,8,13,1' && F.shells(26).join() === '2,8,14,2' && F.shells(29).join() === '2,8,18,1' && F.shells(36).join() === '2,8,18,8', '電子配置');
for (let z = 1; z <= 36; z++) ok(F.shells(z).reduce((a, b) => a + b) === z, `電子の数 ${z}`);
ok(F.group(5) === 13 && F.group(17) === 17 && F.group(21) === 3 && F.group(36) === 18, '族');
for (const [c, a] of [['AUG', 'メチオニン(開始)'], ['UUU', 'フェニルアラニン'], ['UGG', 'トリプトファン'], ['UAA', '終止'], ['GGG', 'グリシン'], ['CAU', 'ヒスチジン'], ['AAG', 'リシン']]) ok(F.amino(c) === a, `コドン ${c}`);
for (const [t, p, n] of [[15.8, 1600, '照葉樹林'], [9.2, 1150, '夏緑樹林'], [23.3, 2160, '亜熱帯多雨林'], [27.8, 2120, '熱帯多雨林'], [22, 30, '砂漠'], [.2, 280, 'ステップ'], [29.7, 540, 'サバンナ'], [-10, 200, 'ツンドラ'], [0, 700, '針葉樹林'], [26, 1300, '雨緑樹林']]) ok(F.biomeOf(t, p) === n, `バイオーム ${n} が ${F.biomeOf(t, p)}`);
// オフライン用の一覧に抜けがないか
const sw = fs.readFileSync(ROOT + 'sw.js', 'utf8'), walk = d => fs.readdirSync(ROOT + d, { withFileTypes: true }).flatMap(x => x.isDirectory() ? walk(d + x.name + '/') : x.name.endsWith('.js') ? [d + x.name] : []);
for (const f of walk('js/')) ok(sw.includes(`"${f}"`), `sw.js に ${f} がない`);
for (const m of sw.match(/"[a-z0-9/_-]+\.(js|css|png|svg|webmanifest)"/g)) ok(fs.existsSync(ROOT + m.slice(1, -1)), `sw.js の ${m} がない`);
console.log(`${UNITS.length}単元、用語${UNITS.reduce((a, u) => a + u.terms.length, 0)}、例題${B.EX.length}、問題集${B.TOTAL}問、計算${B.CALC.length}型、考察${B.LABS.length}、難問${B.HARD.length}`); done('教材');
