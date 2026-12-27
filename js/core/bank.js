// 問題の台帳: 教材から問題を組み立て、単元・例題・計算・考察・模試を同じ形で取り出す(画面には依存しない)
import { UNITS, CALC, LABS, LINKS, HARD, STEPS, TWINS } from '../data/index.js';
import { WAZA, WAZA_BY_ID } from '../data/waza.js';
import { state, allow, bkMark } from './store.js';
export { UNITS, WAZA, WAZA_BY_ID, LABS, CALC, HARD };
export const LINES = { b: '生物基礎', c: '化学基礎', e: '地学基礎', j: '中学理科' };
/** 受験で選ぶ科目。中学理科は、選ぶ科目ではなく復習コース */
export const BASIC = ['b', 'c', 'e'], JR = 'j';
export const LV = ['', '基本', '標準', '発展', '満点'];
export const UNIT = Object.fromEntries(UNITS.map(u => [u.id, u]));
export const byLine = Object.fromEntries(Object.keys(LINES).map(l => [l, UNITS.filter(u => u.line === l)]));
export const linksOf = id => LINKS.filter(([a, b]) => a === id || b === id).map(([a, b, t]) => [UNIT[a === id ? b : a], t]);
/** 高校の単元の土台になる、中学の単元 */
export const baseOf = id => Object.keys(STEPS).filter(j => STEPS[j].includes(id)).map(j => UNIT[j]);
/** 中学の単元の先にある、高校の単元 */
export const nextOf = id => (STEPS[id] || []).map(x => UNIT[x]);
export const cut = (s, n) => s.length > n ? s.slice(0, n) + '…' : s;

/** 同じ種(seed)からは、いつも同じ問題をつくる */
export function rng(seed) {
  let a = seed >>> 0; const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { f, int: n => Math.floor(f() * n), shuffle: L => { const o = [...L]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; } };
}
const choice = (r, ans, wrong) => { const c = r.shuffle([ans, ...wrong]); return { type: 'choice', choices: c, ans: String(c.indexOf(ans)) }; };

// ---- 用語の問題 ----
const names = t => [t.n, ...t.alt];
const twin = new Set(TWINS.flatMap(([a, b]) => [a + '/' + b, b + '/' + a]));
/** まちがいの選択肢にする用語。同じ種類のものを、同じ単元、近い単元、同じ科目の順に集める */
function rivals(u, t, r, n = 3) {
  const L = byLine[u.line], i = L.indexOf(u), seen = new Set(names(t)), out = [];
  const add = us => { for (const x of r.shuffle(us.flatMap(v => v.terms).filter(x => x !== t && x.c === t.c))) { if (out.length >= n) return; if (names(x).some(m => seen.has(m)) || t.d.includes(x.n) || twin.has(t.n + '/' + x.n)) continue; names(x).forEach(m => seen.add(m)); out.push(x); } };
  add([u]);
  for (let d = 1; out.length < n && d < L.length; d++) add([L[i - d], L[i + d]].filter(Boolean));
  if (out.length < n) for (const x of r.shuffle(u.terms.filter(x => x !== t && x.c !== t.c && !names(x).some(m => seen.has(m)) && !twin.has(t.n + '/' + x.n)))) { if (out.length >= n) break; out.push(x); }
  return out;
}
const line1 = t => `**${t.n}**${t.alt.length ? `(${t.alt.join('、')})` : ''}…${t.d}`;
const KIND = { p: '人物', s: '物質・つくりなど', k: '用語', h: 'はたらき・現象', b: '生物・場所など' };
const G = {
  t: { name: '説明から用語を選ぶ', lv: 1, n: u => u.terms.length, make(u, i, r) { const t = u.terms[i], w = rivals(u, t, r); return { q: `次の説明にあてはまる${KIND[t.c]}はどれか。\n**${t.d}**`, fields: [choice(r, t.n, w.map(x => x.n))], hint: `${u.name}の用語です。説明の中の、場所やはたらきを表す言葉に注目しましょう。`, sol: [line1(t), 'ほかの選択肢: ' + w.map(line1).join('　')] }; } },
  d: { name: '用語から説明を選ぶ', lv: 1, n: u => u.terms.length, make(u, i, r) { const t = u.terms[i], w = rivals(u, t, r); return { q: `「${t.n}」の説明として正しいものはどれか。`, fields: [choice(r, t.d, w.map(x => x.d))], hint: 'ほかの3つは、別の用語の正しい説明です。何の説明かを言い当てながら消していきましょう。', sol: [line1(t), ...w.map(x => '別の用語の説明: ' + line1(x))] }; } },
  w: { name: '用語を書く', lv: 2, n: u => u.terms.length, make(u, i) { const t = u.terms[i]; return { q: `次の説明にあてはまる${KIND[t.c]}を書きなさい。\n**${t.d}**`, fields: [{ type: 'text', ans: t.n, alt: t.alt }], hint: `${t.n.replace(/[・=]/g, '').length}文字で、「${t.n[0]}」から始まります。`, sol: [line1(t)] }; } },
  o: { name: '順番に並べる', lv: 2, n: u => u.ords.length, make(u, i, r) {
    const { name, s } = u.ords[i], M = 'アイウエ', idx = r.shuffle(s.map((_, j) => j)).slice(0, 4), S = [...idx].sort((a, b) => a - b), key = L => L.map(j => M[idx.indexOf(j)]).join(' → '), ans = key(S), w = new Set();
    for (const [a, b] of r.shuffle([[0, 1], [1, 2], [2, 3], [0, 2], [1, 3]])) { if (w.size >= 3) break; const x = [...S]; [x[a], x[b]] = [x[b], x[a]]; w.add(key(x)); }
    return { q: `次のア〜エを「${name}」の順に並べたものはどれか。`, list: idx.map(j => s[j]), fields: [choice(r, ans, [...w])], hint: '「前のものがないと起こらない」ものを後ろに置きます。確実な2つの順番だけでも、選択肢はしぼれます。', sol: [`${name}: ${s.map(x => `**${x}**`).join(' → ')}`] }; } },
  c: { name: '2つの文の正誤', lv: 3, n: u => Math.floor(u.terms.length / 2), make(u, i, r) {
    const T = u.terms, a = T[i], b = T[i + Math.floor(T.length / 2)], C = ['a正 b正', 'a正 b誤', 'a誤 b正', 'a誤 b誤'], st = t => { const ok = r.f() < .5, x = ok ? t : rivals(u, t, r, 1)[0]; return { ok, x, t, s: `「${t.n}」とは、「${x.d}」のことである。` }; }, A = st(a), B = st(b), k = (A.ok ? 0 : 2) + (B.ok ? 0 : 1);
    return { q: `次のa、bの正誤の組み合わせとして正しいものはどれか。\na ${A.s}\nb ${B.s}`, fields: [{ type: 'choice', choices: C, ans: String(k) }], hint: '1文ずつ、「この説明は本当は何のことか」を言ってから判断しましょう。', sol: [`答えは **${C[k]}**。`, ...[['a', A], ['b', B]].map(([n, x]) => x.ok ? `${n}は正しい。` : `${n}は誤り。これは「${x.x.n}」の説明。正しくは ${line1(x.t)}`)] }; } },
};
/** 例題・計算・考察の型 */
const exGen = (x, i) => ({ id: 'x' + (i + 1), ex: x, lv: x.lv, name: cut(x.q.replace(/\*\*|[「」]/g, ''), 34), count: 1, make: (u, _, r) => ({ q: x.q, fields: [choice(r, x.a, x.w)], hint: x.g, sol: [x.s], warn: x.n, guide: x.g }) });
const uniq3 = (ans, w) => [...new Set(w)].filter(x => x !== ans).slice(0, 3);
/** 計算は、同じ数字の問題から「式を選ぶ」と「答えを出す」の2つをつくる。calc は 'f' 式 / 'n' 答え */
const calcGens = c => { const f = { id: 'f_' + c.id, calc: 'f', lv: 2, name: '式を立てる: ' + c.name, count: 4, make: (u, i, r) => { const p = c.make(r); return { q: `${p.q}\n**答えを求める式**として正しいものを選びなさい(計算はしなくてよい)。`, fields: [choice(r, p.form, p.formW)], hint: p.tip, sol: [`正しい式: **${p.form}**`, ...p.steps] }; } };
  const n = { id: 'n_' + c.id, calc: 'n', lv: 3, name: '計算: ' + c.name, count: 4, make: (u, i, r) => { const p = c.make(r); return { q: p.q, fields: [choice(r, p.ans, uniq3(p.ans, p.wrong))], hint: p.tip, sol: p.steps }; } }; return c.make(rng(1)).form ? [f, n] : [n]; };
const labGens = L => L.qs.map(([lv, q, a, w, g, s, n], j) => ({ id: `l_${L.id}_${j + 1}`, lab: L, lv, name: `考察: ${L.t}(${j + 1})`, count: 1, make: (u, _, r) => ({ lab: L, q, fields: [choice(r, a, w)], hint: g, sol: [s], warn: n }) }));
const hardGen = x => ({ id: x.id, hard: x, lv: 4, name: '満点: ' + cut(x.q.replace(/\n/g, ' '), 30), count: 1, make: (u, _, r) => ({ q: x.q, fields: [choice(r, x.a, x.w)], hint: x.g, sol: [x.s], warn: x.n }) });
UNITS.forEach(u => {
  u.calc = CALC.filter(c => c.unit === u.id); u.labs = LABS.filter(l => l.unit === u.id); u.hard = HARD.filter(h => h.unit === u.id);
  u.gens = [...Object.entries(G).filter(([, g]) => g.n(u) > 0).map(([id, g]) => ({ id, name: g.name, lv: g.lv, count: g.n(u), make: g.make })), ...u.xs.map(exGen), ...u.calc.flatMap(calcGens), ...u.labs.flatMap(labGens), ...u.hard.map(hardGen)];
});
export const GEN = {}; UNITS.forEach(u => u.gens.forEach(g => { GEN[u.id + '.' + g.id] = { u, g }; }));
export const COUNT = Object.values(GEN).reduce((a, { g }) => a + g.count, 0);
/** 例題の通し番号。科目ごとに1から */
export const EX = []; export const EXNO = {};
{ const c = {}; UNITS.forEach(u => u.gens.filter(g => g.ex).forEach(g => { const k = u.id + '.' + g.id, no = c[u.line] = (c[u.line] || 0) + 1; EXNO[k] = no; EX.push({ k, u, g, no }); })); }
export const wazaOf = k => WAZA.filter(w => w.drill === k);
export const wazaUnit = id => WAZA.filter(w => w.unit === id);

/** 種(seed)は「項目番号*1000+乱数」。まだ解いていない項目と、まちがえた項目を多めに選ぶ */
export function newSeed(k, avoid = []) {
  const n = GEN[k]?.g.count || 1, bk = state().bk[k] || {}, W = Array.from({ length: n }, (_, i) => avoid.includes(i) ? 0.001 : bk[i] === 2 ? .25 : bk[i] === 1 ? 2 : 1.2);
  let x = Math.random() * W.reduce((a, b) => a + b, 0), i = 0; while (i < n - 1 && (x -= W[i]) > 0) i++; return i * 1000 + 1 + Math.floor(Math.random() * 998);
}
export const itemOf = seed => Math.floor(seed / 1000);
export const valid = k => !!GEN[k];
export const validItem = ({ k, seed }) => valid(k) && itemOf(seed) < GEN[k].g.count;
export function problem({ k, seed }) {
  const { u, g } = GEN[k], i = itemOf(seed); if (!(i < g.count)) throw new Error(`${k} に項目${i}はない`);
  return { ...g.make(u, i, rng(seed)), u, name: g.ex ? '例題' + EXNO[k] : g.hard ? '難問' : g.name, lv: g.lv };
}

// ---- 採点 ----
export const norm = s => String(s).normalize('NFKC').replace(/[\s・･=＝゠\-‐‑–—~〜「」『』“”"'()（）.,、。]/g, '').toLowerCase();
/** 答えの判定 'ok' | 'ng' | 'err'(空欄) */
export function grade(v, f) {
  if (v === '' || v == null) return 'err'; if (f.type === 'choice') return String(v) === f.ans ? 'ok' : 'ng';
  const a = norm(v); if (!a) return 'err'; return [f.ans, ...(f.alt || [])].some(x => norm(x) === a) ? 'ok' : 'ng';
}

/** 苦手・復習時期・レベルを考えて次の問題を選ぶ。計算を出すかどうかは設定に従う(ただし計算だけを選んだときは出す) */
export function choose(keys, lvs, prev) {
  const sk = state().skills, now = Date.now(), A = keys.filter(k => GEN[k]); let ks = A.filter(k => allow(GEN[k].g)); if (!ks.length) ks = A; const L = ks.filter(k => !lvs || lvs.includes(GEN[k].g.lv)); if (L.length) ks = L; if (ks.length > 1) ks = ks.filter(k => k !== prev);
  const w = ks.map(k => { const s = sk[k], g = GEN[k].g, b = /^[tdwc]$/.test(g.id) ? 2.2 : g.id === 'o' ? 1 : .8; return b * (!s ? 1.2 : 0.35 + (1 - s.s) * 1.4 + (s.due <= now ? 0.6 : 0)); }); let x = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < ks.length; i++) if ((x -= w[i]) <= 0) return ks[i]; return ks[ks.length - 1];
}
export const unitKeys = u => u.gens.map(g => u.id + '.' + g.id);
/** n問の組。同じ項目が2回出ないようにする */
export function makeSet(keys, n, lvs) {
  const out = [], seen = new Set(); let prev = null;
  for (let i = 0; i < n; i++) { let it = null; for (let t = 0; t < 30; t++) { const k = choose(keys, lvs, prev), seed = newSeed(k), u = GEN[k], id = /^[tdw]$/.test(u.g.id) ? u.u.id + '#' + itemOf(seed) : k + '#' + itemOf(seed); if (!seen.has(id) || t === 29) { seen.add(id); it = { k, seed }; break; } } out.push(it); prev = it.k; }
  return out;
}

// ---- 模試のかたち ----
const item = (k, j, r) => ({ k, seed: j * 1000 + 1 + r.int(998) }), order = L => L.sort((a, b) => UNITS.indexOf(GEN[a.k].u) - UNITS.indexOf(GEN[b.k].u));
/** 条件に合う種類から、単元がばらけるようにn問 */
function pick(r, line, n, ok, seen = new Set(), okU = () => true) {
  const us = r.shuffle(byLine[line]).filter(u => okU(u) && u.gens.some(ok)), out = [];
  for (let i = 0; us.length && out.length < n && i < n * 20; i++) { const u = us[i % us.length], ks = u.gens.filter(ok), g = ks[r.int(ks.length)], j = r.int(g.count), id = u.id + g.id + '#' + j; if (seen.has(id)) continue; seen.add(id); out.push(item(u.id + '.' + g.id, j, r)); } return out;
}
/** 考察のテーマを1つ。まだ解いていないもの、まちがえたものを先に出す */
const theme = (r, L) => { const m = x => x.qs.reduce((a, _, j) => a + (bkMark(`${x.unit}.l_${x.id}_${j + 1}`, 0) === 2 ? 1 : 0), 0) / x.qs.length; return r.shuffle(L).sort((a, b) => m(a) - m(b))[0]; };
const labItems = (r, x) => x.qs.map((_, j) => item(`${x.unit}.l_${x.id}_${j + 1}`, 0, r));
/**
 * 共通テスト「理科基礎」の大問の形(2026年度の本試験に合わせた)。1科目50点・30分
 *   era その大問で出す範囲 / pts 1問ごとの配点(合計が大問の配点) / 1題材の考察1つ + 計算 calc 題 + 難問 hard 題 + 残りは正誤や例題
 */
export const SHAPE = {
  b: [{ name: '生物の特徴と遺伝子', era: ['生物の特徴', '遺伝子'], pts: [3, 3, 3, 3, 4] }, { name: 'ヒトの体の調節', era: ['体の調節'], pts: [3, 3, 3, 3, 3, 3], hard: 1 }, { name: '生物の多様性と生態系', era: ['生態系'], pts: [3, 3, 3, 3, 4] }],
  c: [{ name: '全範囲の小問集合', lab: 0, calc: 3, hard: 1, pts: Array(10).fill(3) }, { name: '1つの題材の総合問題', lab: 'big', pts: [3, 3, 3, 3, 4, 4] }],
  e: [{ name: '地球とその活動・地球の歴史', era: ['地球のすがた', '活動する地球', '移り変わる地球'], calc: 1, pts: [3, 3, 3, 3, 4, 4] }, { name: '大気と海洋', era: ['大気と海洋'], pts: [3, 3, 4] }, { name: '宇宙', era: ['宇宙'], pts: [3, 3, 4] }, { name: '自然との共生(災害と環境)', lab: 'env', pts: [3, 3, 4] }],
};
export const total = L => L.reduce((a, x) => a + (x.p || 0), 0);
const NUM = '第1問 第2問 第3問 第4問'.split(' ');
export const secName = s => { const [l, i] = [s[0], +s[1]]; return `${NUM[i]} ${SHAPE[l][i].name}`; };
/** 大問1つ。各問に、大問の記号 s(科目+番号)と配点 p をつける。本番と同じにするので、計算の設定にはかかわらず計算も出す */
function section(r, l, i, seen = new Set()) {
  const { era, pts, lab, calc = 0, hard = 0 } = SHAPE[l][i], n = pts.length, inEra = u => !era || era.includes(u.era);
  const L = lab === 0 ? [] : LABS.filter(x => UNIT[x.unit].line === l && (lab ? x[lab] : !x.big && !x.env && x.qs.length <= n && inEra(UNIT[x.unit]))), x = L.length ? theme(r, L) : null, B = x ? labItems(r, x) : [];
  const get = (k, ok) => pick(r, l, k, ok, seen, u => inEra(u) && u.id !== x?.unit), C = get(calc, g => g.calc === 'n'), H = get(hard, g => !!g.hard), rest = n - B.length - C.length - H.length;
  const o = rest > 2 ? get(1, g => g.id === 'c') : [], A = [...order([...o, ...get(rest - o.length, g => !!g.ex), ...C]), ...H];
  return [...A, ...B].map((y, j) => ({ ...y, s: l + i, p: pts[j] }));
}
const subject = (r, l) => { const seen = new Set(); return SHAPE[l].flatMap((_, i) => section(r, l, i, seen)); };
const N = l => SHAPE[l].reduce((a, x) => a + x.pts.length, 0);
const one = l => ({ id: l, name: '共通テスト型 ' + LINES[l], lines: [l], real: true, note: `本番と同じ大問${SHAPE[l].length}つ・50点満点`, n: N(l), min: 30, make: r => subject(r, l) });
const two = (a, b) => ({ id: a + b, name: `共通テスト型 ${LINES[a]}+${LINES[b]}`, lines: [a, b], real: true, note: '本番と同じ、2科目を続けて100点満点', n: N(a) + N(b), min: 60, make: r => [...subject(r, a), ...subject(r, b)] });
/** 大問別の練習。時間は、配点から割り出した目安 */
const part = (l, i) => { const x = SHAPE[l][i], p = x.pts.reduce((a, b) => a + b); return { id: `${l}-${i + 1}`, name: `${LINES[l]} ${NUM[i]}`, lines: [l], part: true, note: x.name, n: x.pts.length, pt: p, min: Math.round(p * .6), make: r => section(r, l, i) }; };
/** 満点ねらい: 難問と、難しい小問までふくむ考察と、計算だけ */
function top(r, l) {
  const seen = new Set(), labs = r.shuffle(LABS.filter(x => UNIT[x.unit].line === l && x.qs.length > 2 && !x.big)).slice(0, 2).flatMap(x => x.qs.map((_, j) => item(`${x.unit}.l_${x.id}_${j + 1}`, 0, r))), calc = l === 'c' ? pick(r, l, 2, g => allow(g) && g.calc === (state().settings.calc === 'form' ? 'f' : 'n'), seen) : [];
  return [...order(pick(r, l, 12 - labs.length - calc.length, g => !!g.hard, seen)), ...calc, ...labs];
}
const best = l => ({ id: 'h' + l, name: LINES[l] + ' 満点ねらい', lines: [l], note: '組み合わせて考える難問と、グラフや表の考察だけ', n: 12, min: 25, make: r => top(r, l) });
/** 中学理科の実力テスト。1単元1題 */
const jr = { id: 'j', name: '中学理科 実力テスト', lines: ['j'], note: '全単元から1題ずつ。弱い単元がわかる', n: byLine.j.length, min: 25, make: r => byLine.j.map(u => { const g = u.gens.filter(g => g.ex)[r.int(3)]; return item(u.id + '.' + g.id, 0, r); }) };
export const MOCKS = [one('b'), one('c'), one('e'), two('b', 'c'), two('b', 'e'), two('c', 'e'), best('b'), best('c'), best('e'), jr, ...BASIC.flatMap(l => SHAPE[l].map((_, i) => part(l, i)))];
export const makeMock = (m, seed) => m.make(rng(seed));
/** 60秒ダッシュ。すぐ答えられる四択だけを使う */
export const SPRINT = Object.fromEntries(Object.entries(LINES).map(([l, n]) => [l, [n + 'の用語', byLine[l].map(u => u.id + '.t')]]));

// ---- 問題集(番号つき) ----
export const BOOKS = [
  { id: 1, name: '基礎', mark: '白', note: '説明を読んで用語を選ぶ。まずはここから全部', ok: g => g.id === 't' },
  { id: 2, name: '標準', mark: '黄', note: '用語を書く、順番に並べる', ok: g => g.id === 'w' || g.id === 'o' },
  { id: 3, name: '発展', mark: '青', note: '正誤とその理由。共通テストで差がつく問題', ok: g => !!g.ex || g.id === 'd' || g.id === 'c' },
  { id: 4, name: '計算', mark: '赤', note: '式を選ぶだけの問題と、答えまで出す問題', ok: g => !!g.calc },
  { id: 5, name: '考察', mark: '黒', note: '実験や表を読んで答える', ok: g => !!g.lab },
  { id: 6, name: '満点', mark: '金', note: '2つ以上の知識を組み合わせる難問', ok: g => !!g.hard },
];
/** 1冊の1単元分 [{k, i}]。i は項目番号なので、教材を足しても記録はずれない */
export const pages = (b, uid) => UNIT[uid].gens.filter(b.ok).flatMap(g => Array.from({ length: g.count }, (_, i) => ({ k: uid + '.' + g.id, i })));
export const bookItem = p => ({ k: p.k, seed: p.i * 1000 + 500 });
export const TOTAL = BOOKS.reduce((a, b) => a + UNITS.reduce((c, u) => c + pages(b, u.id).length, 0), 0);
