// 演習画面(練習・復習・模試・60秒ダッシュに共通)
import { $, $$, esc, rich, ansHTML, icon, toast, fmtTime, ask } from './dom.js';
import { problem, choose, newSeed, LV, validItem, GEN, EXNO, wazaOf, grade, itemOf, secName, LINES, total } from '../core/bank.js';
import { record, miss, planDone, saveSession, loadSession, toggleFav, isFav, addMock, state, setting } from '../core/store.js';
import { CAUSE, guess } from '../core/weak.js';

let S = null, P = null, inputs = [], phase = 'answer', tick = 0, root = null, go = null;
const cur = () => S.items[S.i], R = () => S.res[S.i] ||= { inputs: [], tries: 0, hints: 0, sec: 0, score: null };
const isMock = () => S.mode === 'mock', isSprint = () => S.mode === 'sprint';
export const hasSession = () => { const s = loadSession(); return s && s.items && s.items.length && s.items.every(validItem) && !s.done ? s : null; };

export function start(spec) { S = { i: 0, res: [], t0: Date.now(), used: 0, mode: 'practice', title: '演習', back: 'home', limit: 0, ...spec }; saveSession(S); location.hash = '#play'; if (root) render(root, go); }
const persist = () => { saveSession(S); };

export function render(el, nav) {
  root = el; go = nav; if (!S) S = hasSession() || loadSession(); if (!S || !S.items || !S.items.every(validItem)) { S = null; nav('home'); return; }
  if (S.done) return results(); clearInterval(tick); tick = setInterval(onTick, 1000); show();
}
export function leave() { clearInterval(tick); if (S) persist(); root = null; }

function onTick() {
  if (!S || S.done || document.hidden) return; S.used++; if (phase === 'answer' || isMock()) R().sec++;
  const t = $('#clock', root); if (t) { const left = S.limit ? Math.max(0, S.limit - S.used) : R().sec; t.textContent = fmtTime(left); t.classList.toggle('low', !!S.limit && left <= Math.min(60, S.limit / 6)); }
  if (S.limit && S.used >= S.limit) { toast('時間になりました'); finish(); return; }
  if (isMock() && S.used === 1800 && new Set(S.items.map(x => x.s?.[0])).size === 2) toast('30分たちました。2科目めに移る目安です');
  if (S.used % 10 === 0) persist();
}

export const tableHTML = (T, cls = '') => `<div class="cmpw ${cls}"><table class="cmp"><thead><tr>${T[0].map(c => `<th scope="col">${rich(c)}</th>`).join('')}</tr></thead><tbody>${T.slice(1).map(r => `<tr>${r.map((c, i) => i ? `<td>${rich(c)}</td>` : `<th scope="row">${rich(c)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
/** 考察のグラフ。線は色だけでなく、線の種類と名前でも見分けられる。flip は縦軸を下向きにする(深さなど) */
export function graphHTML(g) {
  const W = 340, H = 220, L = 46, B = 40, X = v => L + (v - g.xr[0]) / (g.xr[1] - g.xr[0]) * (W - L - 14), h = H - B - 26, t = v => (v - g.yr[0]) / (g.yr[1] - g.yr[0]) * h, Y = v => g.flip ? 26 + t(v) : 26 + h - t(v), T = a => Array.isArray(a) ? a : [a, String(a)], D = ['', '7 4', '2 3'];
  const tx = (x, y, s, o = '') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" ${o}>${esc(s)}</text>`;
  return `<figure class="gr">${g.lines.length > 1 || g.lines[0].n ? `<figcaption>${g.lines.map((l, i) => `<span class="g${i}"><svg viewBox="0 0 30 8" aria-hidden="true"><path d="M1 4h28" stroke-dasharray="${D[i]}"/></svg>${esc(l.n)}</span>`).join('')}</figcaption>` : ''}<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(g.x)}と${esc(g.y)}のグラフ">${g.yt.map(T).map(([v, s]) => `<path d="M${L} ${Y(v)}H${W - 14}" class="gl"/>${tx(L - 5, Y(v) + 4, s, 'text-anchor="end"')}`).join('')}${g.xt.map(T).map(([v, s]) => `<path d="M${X(v)} 26v${h}" class="gl"/>${tx(X(v), H - B + 16, s, 'text-anchor="middle"')}`).join('')}<path d="M${L} 26v${h}H${W - 14}" class="ax"/>${tx(4, 14, g.y)}${tx(W - 14, H - 6, g.x, 'text-anchor="end"')}${g.lines.map((l, i) => `<path class="ln g${i}" stroke-dasharray="${D[i]}" d="M${l.p.map(([a, b]) => X(a).toFixed(1) + ' ' + Y(b).toFixed(1)).join('L')}"/>${g.dots ? l.p.map(([a, b]) => `<circle class="g${i}" cx="${X(a).toFixed(1)}" cy="${Y(b).toFixed(1)}" r="3"/>`).join('') : ''}`).join('')}</svg></figure>`;
}
/** 問題文(スマホで問いがかくれないよう先に出す)。考察は問いのあとに説明と表、並べかえは項目の一覧もつく */
export const qHTML = p => `<div class="q">${rich(p.q)}</div>${p.lab ? `<div class="labq"><h3>${esc(p.lab.t)}</h3><p>${rich(p.lab.text)}</p>${p.lab.graph ? graphHTML(p.lab.graph) : ''}${p.lab.table ? tableHTML(p.lab.table) : ''}</div>` : ''}${p.list ? `<ol class="ordq">${p.list.map((t, i) => `<li><i>${'アイウエ'[i]}</i>${rich(t)}</li>`).join('')}</ol>` : ''}`;
const filled = r => (r?.inputs || []).some(v => v !== '' && v != null);
function show() {
  P = problem(cur()); const r = R(); phase = r.score !== null && !isMock() ? 'done' : 'answer'; inputs = P.fields.map((_, i) => r.inputs[i] ?? '');
  const n = S.items.length, fk = cur().k + '#' + cur().seed;
  root.innerHTML = `<div class="play l-${P.u.line}${isMock() ? ' mock' : ''}">
    <header class="ptop"><button class="ib" data-a="quit" aria-label="演習をやめる">${icon('close')}</button>
      <div class="ptitle"><b>${esc(S.title)}</b><span>${S.more ? `${S.i + 1}問目` : `${S.i + 1} / ${n}`}${isMock() && cur().p ? `　${cur().p}点` : ''}</span></div>
      <span id="clock" class="clock" aria-label="${S.limit ? '残り時間' : '経過時間'}">${fmtTime(S.limit ? Math.max(0, S.limit - S.used) : r.sec)}</span>
      ${isSprint() ? '' : `<button class="ib" data-a="fav" aria-label="お気に入り" aria-pressed="${isFav(fk)}">${icon('star')}</button>`}</header>
    ${S.more ? '' : `<div class="pbar"><i style="width:${(S.i / n) * 100}%"></i></div>`}
    ${isMock() ? `<div class="pal">${S.items.map((x, i) => `${x.s && x.s !== S.items[i - 1]?.s ? `<b class="ps l-${x.s[0]}">${LINES[x.s[0]].slice(0, 2)}${+x.s[1] + 1}</b>` : ''}<button data-jump="${i}" aria-label="${i + 1}問目" aria-current="${i === S.i}" class="${filled(S.res[i]) ? 'on' : ''}">${i + 1}</button>`).join('')}</div>` : ''}
    <div class="pmain"><section class="qa" id="qa">${isMock() && cur().s ? `<p class="qsec">${LINES[cur().s[0]]}　${secName(cur().s)}</p>` : ''}<p class="qmeta"><span class="dot"></span>${esc(P.u.name)}${isMock() ? '' : '　' + esc(P.name)}<span class="lv">${LV[P.lv]}</span></p>
      ${qHTML(P)}
      <div id="hints"></div><div id="after"></div></section>
      <section class="dock" id="dock"><div class="fields n1">${P.fields.map(fieldHTML).join('')}</div><p class="msg" id="msg" role="status"></p><div class="acts" id="acts"></div></section></div></div>`;
  bind(); acts(); hintsUI(); if (phase === 'done') after(true); else if (P.fields[0]?.type === 'text' && matchMedia('(pointer:fine)').matches) $('#in0', root)?.focus({ preventScroll: true });
  $('.pal [aria-current=true]', root)?.scrollIntoView({ block: 'nearest', inline: 'center' });
}
function fieldHTML(f, i) {
  if (f.type === 'choice') return `<div class="field ch" data-f="${i}"><div class="choices">${f.choices.map((c, j) => `<button type="button" class="choice" data-c="${j}" aria-pressed="${inputs[i] === String(j)}">${rich(c)}</button>`).join('')}</div></div>`;
  return `<label class="field act" data-f="${i}"><span class="fi"><input id="in${i}" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(inputs[i])}" aria-label="答え" placeholder="答えを書く" enterkeyhint="done"></span></label>`;
}

function acts() {
  const a = $('#acts', root), r = R(); if (!a) return; const last = !S.more && S.i === S.items.length - 1;
  if (isMock()) { a.innerHTML = `<button class="btn" data-a="prev" ${S.i ? '' : 'disabled'}>前へ</button><button class="btn" data-a="finish">終了して採点</button><button class="btn pri" data-a="next">${last ? '最初に戻る' : '次へ'}</button>`; return; }
  if (phase === 'done') { a.innerHTML = `<button class="btn pri" data-a="next">${last ? '結果を見る' : '次の問題'}</button>`; return; }
  const h = `<button class="btn" data-a="hint" ${r.hints ? 'disabled' : ''}>ヒント</button>`, ch = P.fields[0].type === 'choice';
  a.innerHTML = isSprint() ? '<button class="btn" data-a="reveal">とばす</button>' : `${h}<button class="btn" data-a="reveal">わからない</button>${ch ? '' : '<button class="btn pri" data-a="check">答え合わせ</button>'}`;
}
function hintsUI() { $('#hints', root).innerHTML = R().hints ? `<div class="hint"><b>ヒント</b><div>${rich(P.hint)}</div></div>` : ''; }

function check() {
  const r = R(), f = P.fields[0], g = grade(inputs[0], f), msg = $('#msg', root); if (g === 'err') { msg.textContent = '答えを入れてください。'; return; }
  r.inputs = [...inputs]; if (g === 'ok') return end(r.hints || r.tries ? .7 : 1, true);
  if (f.type === 'text' && !r.tries) { r.tries++; msg.innerHTML = '<b>ちがいます。</b> もう一度だけ考えてみましょう。漢字の書きまちがいも確かめてください。'; $('.field', root).classList.add('ng'); stamp(false); persist(); return; }
  stamp(false); end(0, false);
}
function end(score, right) {
  const r = R(), it = cur(); r.score = score; r.right = right; phase = 'done';
  record(it.k, score, { seed: it.seed, sec: r.sec });
  if (score < .7 && !isSprint()) { r.mid = S.t0 + '-' + S.i; r.c = guess(it.k, r); miss(it.k, r.c, r.mid); } persist();
  if (isSprint()) { marks(); if (right) stamp(true); setTimeout(() => { if (S && !S.done && root) next(); }, right ? 300 : 1100); return; }
  if (right) stamp(true); after(false); acts();
}
/** 選択肢に正誤の色をつける */
function marks() { const f = P.fields[0]; if (f?.type !== 'choice') return; $$('.choice', root).forEach(b => { b.disabled = true; if (b.dataset.c === f.ans) b.classList.add('good'); else if (b.dataset.c === inputs[0]) b.classList.add('bad'); }); }
/** 赤ペンの○ / ✓ */
function stamp(ok) { const q = $('#qa', root); $('.stamp', q)?.remove(); const d = document.createElement('div'); d.className = 'stamp ' + (ok ? 'o' : 'x'); d.setAttribute('aria-hidden', 'true'); d.innerHTML = ok ? '<svg viewBox="0 0 100 100"><path d="M55 9C25 7 8 28 9 53s20 40 45 38 39-22 37-45S70 11 42 12"/></svg>' : '<svg viewBox="0 0 100 100"><path d="M20 52l22 28L84 16"/></svg>'; q.append(d); if (!ok) setTimeout(() => d.remove(), 1100); }
const solHTML = p => `<ol class="steps">${p.sol.map(s => `<li>${rich(s)}</li>`).join('')}</ol>`;
function after(restored) {
  const r = R(), el = $('#after', root), k = cur().k, m = $('#msg', root); if (m) m.textContent = '';
  marks(); $$('.dock input', root).forEach(i => { i.readOnly = true; }); $('.field', root)?.classList.remove('ng'); if (P.fields[0].type === 'text') $('.field', root)?.classList.add(r.right ? 'ok' : 'ng'); if (restored && r.right) stamp(true);
  const w = wazaOf(k), kk = GEN[k].g.ex;
  el.innerHTML = `<div class="sol"><p class="verdict ${r.right ? 'ok' : ''}">${r.right ? (r.score >= 1 ? '正解' : '正解。次はヒントなしで') : '解説'}</p>
    <div class="ans"><b>答え</b><span>${ansHTML(P.fields[0])}</span></div>${solHTML(P)}
    ${P.warn ? `<div class="gd warn"><p><b>注意</b>${rich(P.warn)}</p></div>` : ''}
    ${r.mid ? `<div class="why"><p>つまずいたのは?</p><div class="chips">${Object.entries(CAUSE).map(([c, [n]]) => `<button class="chip" data-why="${c}" aria-pressed="${r.c === c}">${n}</button>`).join('')}</div></div>` : ''}
    ${w.map(x => `<p class="more wl"><a href="#w-${x.id}">奥の手　${esc(x.name)}</a></p>`).join('')}${kk ? `<p class="more"><a href="#x-${k}">例題${EXNO[k]}として読む</a></p>` : ''}<p class="more"><a href="#u-${P.u.id}">「${esc(P.u.name)}」の解説を開く</a></p></div>`;
  if (!restored) requestAnimationFrame(() => { const v = $('.verdict', el); if (v && matchMedia('(max-width:959px)').matches) v.scrollIntoView({ block: 'center', behavior: 'smooth' }); });
}
function next() {
  if (isMock()) { S.i = S.i === S.items.length - 1 ? 0 : S.i + 1; persist(); show(); scrollTo(0, 0); return; }
  if (S.more && S.i === S.items.length - 1) { const k = choose(S.more.keys, S.more.lvs, cur().k); S.items.push({ k, seed: newSeed(k, S.items.filter(x => x.k === k).slice(-8).map(x => itemOf(x.seed))) }); }
  if (S.i === S.items.length - 1) { finish(); return; } S.i++; persist(); show(); scrollTo(0, 0);
}
async function quit() {
  if (isMock() && !await ask('模試を中断しますか? 続きはホームから再開できます。', '中断する', '続ける')) return;
  const any = S.res.some(r => r && r.score !== null), bk = S.back;
  if ((S.more || isSprint()) && any) { finish(); return; }
  if (S.more || isSprint() || (!isMock() && !any)) { S = null; saveSession(null); } else persist();
  go(bk);
}
const keep = () => { R().inputs = [...inputs]; persist(); };

function bind() {
  root.onclick = async e => {
    const c = e.target.closest('[data-c]'); if (c) { if (phase !== 'answer') return; inputs[0] = c.dataset.c; $$('.choice', c.parentElement).forEach(b => b.setAttribute('aria-pressed', b === c)); keep(); if (isMock()) $(`[data-jump="${S.i}"]`, root)?.classList.add('on'); else check(); return; }
    const y = e.target.closest('[data-why]'); if (y) { const r = R(); r.c = y.dataset.why; miss(cur().k, r.c, r.mid); $$('[data-why]', root).forEach(b => b.setAttribute('aria-pressed', b === y)); persist(); return; }
    const j = e.target.closest('[data-jump]'); if (j) { keep(); S.i = +j.dataset.jump; show(); return; }
    const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
    if (a === 'check') check(); else if (a === 'next') { if (isMock()) keep(); next(); } else if (a === 'prev') { keep(); S.i--; show(); }
    else if (a === 'hint') { R().hints = 1; hintsUI(); acts(); persist(); $('#hints', root).lastElementChild?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    else if (a === 'reveal') { inputs = ['']; R().inputs = []; end(0, false); }
    else if (a === 'fav') { const on = toggleFav(cur().k + '#' + cur().seed); b.setAttribute('aria-pressed', on); toast(on ? 'お気に入りに入れました' : 'お気に入りから外しました'); }
    else if (a === 'finish') { keep(); const left = S.items.filter((_, i) => !filled(S.res[i])).length; if (await ask(left ? `まだ${left}問が空欄です。終了して採点しますか?` : '終了して採点しますか?', '採点する', '続ける')) finish(); }
    else if (a === 'quit') quit();
  };
  root.oninput = e => { const f = e.target.closest?.('.field'); if (!f) return; inputs[0] = e.target.value; f.classList.remove('ok', 'ng'); $('#msg', root).textContent = ''; if (isMock()) keep(); };
  // 日本語の変換を確定するEnterでは採点しない
  root.onkeydown = e => {
    if (e.isComposing || e.keyCode === 229 || e.target.tagName === 'TEXTAREA') return;
    if (e.key === 'Enter' && !['BUTTON', 'A'].includes(e.target.tagName)) { e.preventDefault(); if (phase === 'done' && !isSprint()) next(); else if (isMock()) { keep(); next(); } else if (e.target.tagName === 'INPUT') check(); return; }
    if (/^[1-6]$/.test(e.key) && e.target.tagName !== 'INPUT' && phase === 'answer') $(`[data-c="${+e.key - 1}"]`, root)?.click();
  };
}

/* ---------- 結果 ---------- */
function finish() {
  clearInterval(tick);
  if (isMock()) S.items.forEach((it, i) => { const p = problem(it), r = S.res[i] ||= { inputs: [], tries: 0, hints: 0, sec: 0, score: null }; r.right = grade(r.inputs[0], p.fields[0]) === 'ok'; r.score = r.right ? 1 : 0; if (!r.right) miss(it.k, guess(it.k, r), S.t0 + '-' + i); record(it.k, r.score, { seed: it.seed, sec: r.sec }); });
  else if (R().score === null) { S.items.pop(); S.res.length = S.items.length; S.i = Math.max(0, S.items.length - 1); }
  if (S.plan && S.res.length === S.items.length && S.res.every(r => r && r.score !== null)) planDone(S.plan);
  S.done = 1; if (isSprint()) { const ok = S.res.filter(r => r && r.right).length, k = 'sprint-' + S.sid; S.best = state().settings[k] || 0; if (ok > S.best) setting(k, ok); }
  if (isMock()) S.mid = logMock(); persist(); results(); scrollTo(0, 0);
}
/** 配点のある模試はその合計で、ないものは100点満点に直して採点する */
const got = (L = S.items) => L.reduce((a, x) => a + (S.res[S.items.indexOf(x)]?.score || 0) * (x.p || 1), 0), full100 = () => total(S.items) || 100, score = () => total(S.items) ? got() : Math.round(got() / S.items.length * 100);
/** 大問ごとの得点と、使った時間(目安は1点あたり36秒 = 50点で30分) */
function sections() {
  const by = {}; S.items.forEach((x, i) => { if (x.s) (by[x.s] ||= []).push(x); }); const K = Object.keys(by); if (!K.length) return '';
  const lines = [...new Set(K.map(k => k[0]))], sec = L => L.reduce((a, x) => a + (S.res[S.items.indexOf(x)]?.sec || 0), 0);
  return lines.map(l => { const L = S.items.filter(x => x.s[0] === l); return `<section class="sc l-${l}"><h2>${LINES[l]}<b>${got(L)}<small> / ${total(L)}点</small></b></h2><div class="bars">${K.filter(k => k[0] === l).map(k => { const x = by[k], p = total(x), t = sec(x); return `<div class="bar"><span>${esc(secName(k))}<small>${fmtTime(t)}(目安 ${fmtTime(p * 36)})</small></span><i><b style="width:${got(x) / p * 100}%"></b></i><em>${got(x)}/${p}</em></div>`; }).join('')}</div></section>`; }).join('');
}
function logMock() { addMock({ name: S.title, score: score(), max: full100(), sec: S.used }); return state().mocks[0].t; }
function results() {
  clearInterval(tick); const n = S.items.length; if (!n) { const b = S.back; S = null; saveSession(null); go(b); return; } const full = S.res.filter(r => r && r.right).length, ps = S.items.map(problem), sc = score(), secs = sections();
  const wrong = S.items.filter((it, i) => !S.res[i]?.right), by = {}; ps.forEach((p, i) => { const b = by[p.u.id] ||= { u: p.u, s: 0, n: 0 }; b.s += S.res[i]?.score || 0; b.n++; });
  const weak = Object.values(by).sort((a, b) => a.s / a.n - b.s / b.n)[0], pts = isMock();
  root.innerHTML = `<div class="res"><header class="ptop"><button class="ib" data-a="home" aria-label="閉じる">${icon('close')}</button><div class="ptitle"><b>${esc(S.title)}</b><span>結果</span></div></header>
    <div class="rhead"><p class="big">${pts ? `${sc}<small>/ ${full100()}点</small>` : `${full}<small>${isSprint() ? '問正解' : `/ ${n}問`}</small>`}</p><p>${isSprint() ? (full > S.best ? `自己ベスト更新(前回 ${S.best}問)` : `自己ベストは ${S.best}問`) : `かかった時間 ${fmtTime(S.used)}　${weak && weak.s < weak.n ? `次に伸ばすなら <a href="#u-${weak.u.id}">${esc(weak.u.name)}</a>` : '全問正解です。'}`}</p>
      <div class="row">${wrong.length ? `<button class="btn pri" data-a="retry">まちがえた${wrong.length}問を解き直す</button>` : ''}${isSprint() ? '<button class="btn" data-a="re">もう一度</button>' : isMock() ? '' : '<button class="btn" data-a="cont">もっと解く</button>'}<button class="btn" data-a="home">終わる</button></div></div>
    ${secs || (Object.keys(by).length > 1 ? `<div class="bars">${Object.values(by).map(b => `<div class="bar l-${b.u.line}"><span>${esc(b.u.name)}</span><i><b style="width:${b.s / b.n * 100}%"></b></i><em>${+(b.s).toFixed(1)}/${b.n}</em></div>`).join('')}</div>` : '')}
    <ol class="rlist">${ps.map((p, i) => { const r = S.res[i] || {}, v = r.inputs?.[0]; return `<li class="${r.right ? 'ok' : 'ng'}"><details><summary><span class="mk">${r.right ? '○' : r.score > 0 ? '△' : '✓'}</span><span class="rt">${esc(p.u.name)}　${esc(p.name)}</span><time>${fmtTime(r.sec || 0)}</time></summary><div class="rb">${qHTML(p)}<div class="ans"><b>あなたの答え</b><span>${v ? rich(p.fields[0].type === 'choice' ? p.fields[0].choices[+v] : v) : '空欄'}</span></div><div class="ans"><b>答え</b><span>${ansHTML(p.fields[0])}</span></div>${solHTML(p)}</div></details></li>`; }).join('')}</ol></div>`;
  root.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, o = S; if (a === 'home') { S = null; saveSession(null); go(o.back); } else if (a === 'retry') start({ title: '解き直し', items: wrong, back: o.back }); else if (a === 're') { S = null; go('sprint-' + o.sid); } else if (a === 'cont') { const keys = o.more ? o.more.keys : [...new Set(o.items.map(x => x.k))].filter(k => GEN[k]), k = choose(keys, o.more?.lvs); start({ title: o.title.replace(/ 続き$/, '') + ' 続き', back: o.back, more: { keys, lvs: o.more?.lvs }, items: [{ k, seed: newSeed(k) }] }); } };
  root.oninput = root.onchange = root.onkeydown = null;
}
