// 「授業」の画面。読む → 図を見る → 1問たしかめる、を節ごとにくり返す
import { $$, esc, rich, icon } from './dom.js';
import { LESSONS } from '../data/lesson.js';
import { lfig } from './lfigs.js';
import { FIGS } from './figs.js';
import * as store from '../core/store.js';
export { LESSONS };
/** 読み終わったか。問題のある節は全部答えたら、問題のない授業は「読み終わった」を押したら */
export const done = id => { const L = LESSONS[id]; return !!L && need(L).every(i => store.lesMark(id, i)); };
const need = L => { const q = L.secs.flatMap((s, i) => s.q ? [i] : []); return q.length ? q : [0]; };
export const count = id => need(LESSONS[id]).filter(i => store.lesMark(id, i)).length;
/** 選択肢の順は、単元と節で決まる(開き直しても変わらない) */
const order = (id, i) => { const n = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, i * 7 + 3) % 6; return [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]][n]; };
const block = b => b.p ? `<p>${rich(b.p)}</p>`
  : b.fig ? b.fig.startsWith('z:') ? `<div class="lz"><p class="lzn">さわって動かせる図</p><div data-z="${b.fig.slice(2)}"></div></div>` : `<figure class="lf">${lfig(b.fig)}</figure>`
  : b.flow ? `<ol class="lflow">${b.flow.map(x => `<li>${rich(x)}</li>`).join('')}</ol>`
  : `<div class="lex"><p><b>例</b>${rich(b.ex)}</p><ol>${b.steps.map(x => `<li>${rich(x)}</li>`).join('')}</ol><p class="lan"><b>答え</b>${rich(b.ans)}</p></div>`;
/** たしかめの1問。mk: 前に答えたか */
const quiz = (id, i, q) => { const mk = store.lesMark(id, i), C = [q.a, ...q.w]; return `<div class="lq" data-lq="${id}|${i}"><p class="lqt"><b>たしかめ</b>${mk === 2 ? '<small>前にできた</small>' : ''}</p><p>${rich(q.q)}</p><div class="lqc">${order(id, i).map(k => `<button data-la="${k}">${rich(C[k])}</button>`).join('')}</div><p class="lqs" role="status" hidden></p></div>`; };
export function html(u, next) {
  const L = LESSONS[u.id], qn = L.secs.filter(s => s.q).length;
  return `<div class="lsn"><p class="lhook">${rich(L.hook)}</p><p class="lmeta">${L.grade && !L.read ? L.grade + 'の内容　' : ''}${L.secs.length}節${qn ? `・たしかめ${qn}問` : '・読むだけ'}　約${Math.max(3, Math.round(JSON.stringify(L).length / 400))}分</p>
    ${L.secs.map((s, i) => `<section class="lsec"><h2><small>${i + 1}</small>${esc(s.t)}</h2>${s.body.map(block).join('')}${s.q ? quiz(u.id, i, s.q) : ''}</section>`).join('')}
    ${L.ends.length ? `<section class="lend"><h2>自分の言葉で言ってみよう</h2><p class="lead">声に出すか、頭の中で答えてから開きましょう。言えなければ、その節にもどれば大丈夫です。</p>${L.ends.map(([q, a]) => `<details><summary>${rich(q)}</summary><p>${rich(a)}</p></details>`).join('')}</section>` : ''}
    <section class="lfin" data-fin="${u.id}">${fin(u.id)}</section>
    <div class="row"><button class="btn" data-tb="u|read">要点で整理する</button><button class="btn ${done(u.id) ? 'pri' : ''}" data-start="${u.id}">基本の問題を解く</button>${next && LESSONS[next.id] ? `<button class="btn" data-learn="${next.id}">次の授業: ${esc(next.name)}</button>` : ''}</div></div>`;
}
const fin = id => { const L = LESSONS[id], q = L.secs.some(s => s.q), n = need(L).length, c = count(id); return done(id) ? `<p class="lok"><b>この授業は読み終わりました</b></p>` : q ? `<p class="lead">たしかめ ${c}/${n}問。全部答えると、読み終わりになります。</p>` : '<button class="btn pri" data-la="read">読み終わった</button>'; };
/** さわれる図をはめこむ */
export const mount = el => $$('[data-z]', el).forEach(e => FIGS[e.dataset.z].mount(e));
export function answer(b, main) {
  const w = b.closest('[data-lq]'), finish = id => $$('[data-fin]', main).forEach(e => { e.innerHTML = fin(id); });
  if (!w) { const id = b.closest('[data-fin]').dataset.fin; store.markLes(id, 0, 2); return finish(id); }
  const [id, i] = w.dataset.lq.split('|'), q = LESSONS[id].secs[i].q, ok = b.dataset.la === '0', s = w.querySelector('.lqs');
  store.markLes(id, +i, ok ? 2 : 1);
  $$('[data-la]', w).forEach(x => { x.classList.toggle('ok', x.dataset.la === '0'); x.classList.toggle('ng', x === b && !ok); x.disabled = true; });
  s.hidden = false; s.innerHTML = `<b class="${ok ? 'ok' : 'ng'}">${ok ? 'そのとおり' : 'おしい'}</b>${ok ? '' : `正解は「${rich(q.a)}」。`}${rich(q.s)}`; finish(id);
}
const bar = (n, N) => `<span class="mt" aria-hidden="true"><i style="width:${n / N * 100}%"></i></span>`;
const first = U => U.find(u => LESSONS[u.id] && !done(u.id));
/** ホームに出す、つづきの1枚 */
export function resume(U) { const L = U.filter(u => LESSONS[u.id]), n = L.filter(u => done(u.id)).length, u = first(L); return `<a class="mapb l-${(u || L[0]).line}" href="#learn">${icon('book')}<span><b>授業を読む</b><span>${L.length}単元のうち${n}単元を読んだ${u ? `。次は「${esc(u.name)}」` : ''}</span></span>${icon('right')}</a>`; }
/** 科目ごとの、学ぶ順の一覧 */
export function course(U, n, jr) {
  const u = first(U), er = [...new Set(U.map(x => x.era))];
  return `<section><h2>${n}<small>/ ${U.length}単元を読んだ</small></h2>${u ? `<div class="row"><button class="btn pri" data-learn="${u.id}">${n ? 'つづき' : 'はじめ'}から: ${esc(u.name)}</button></div>` : '<p class="lok"><b>全部読み終わりました</b></p>'}<p class="lead">${jr ? '中3の単元は、たしかめの問題がついた授業です。中2までの単元は、読む説明だけです。' : '上から順に読めば、はじめてでもわかるように書いてあります。1単元は5〜8分くらいです。'}</p></section>
    ${er.map(e => `<section><h2>${e}</h2><ol class="lcs">${U.filter(x => x.era === e).map(x => { const L = LESSONS[x.id], N = need(L).length, c = count(x.id); return `<li class="l-${x.line}"><button data-learn="${x.id}"><b>${esc(x.name)}</b>${L.grade ? `<small>${L.read ? '説明だけ' : esc(L.grade)}</small>` : ''}<span>${rich(L.hook)}</span>${c === N ? '<em>読んだ</em>' : c ? bar(c, N) : ''}</button></li>`; }).join('')}</ol></section>`).join('')}`;
}
