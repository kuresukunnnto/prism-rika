// 「授業」の本文(les-*.js)を読みこむ。1行に1項目
//   @ 単元のid | 入口の問いかけ | 学年(中学だけ。「説明」は問題なし)
//   S 節の見出し        この下に、しるしのない行を書くと段落になる(**太字**は新しい言葉)
//   F 図のid            lfigs.js の図。z: をつけると、さわれる図解(figs.js)
//   = A > B > C         流れの図
//   M 例題 | 手順 | 手順 | … | 答え
//   Q 問い | 正解 | 誤答 // 誤答 | 解説      節のたしかめ(1節に1つ)
//   E 問い | 答えの例                        さいごに、自分の言葉で言ってみる
// 読んだ記録は「単元 → 節の番号」で残るので、節は最後に足すこと
import b from './les-b.js'; import c from './les-c.js'; import e from './les-e.js'; import j from './les-j.js';
export function parseLessons(...texts) {
  const out = {}; let u = null, s = null;
  texts.join('\n').split('\n').forEach((raw, i) => {
    const l = raw.trim(); if (!l) return; const t = l.slice(0, 2), f = l.slice(2).split(' | ').map(x => x.trim()), bad = m => { throw new Error(`授業${i + 1}行目: ${m}: ${l.slice(0, 50)}`); };
    if (t === '@ ') { if (out[f[0]] || f.length < 2) bad('単元'); u = out[f[0]] = { id: f[0], hook: f[1], grade: f[2] || '', read: f[2] === '説明', secs: [], ends: [] }; s = null; return; }
    if (!u) bad('単元の前に項目がある');
    if (t === 'S ') { s = { t: l.slice(2), body: [], q: null }; u.secs.push(s); return; }
    if (t === 'E ') { if (f.length !== 2) bad('Eは2項目'); u.ends.push(f); return; }
    if (!s) bad('節の前に項目がある');
    if (t === 'F ') s.body.push({ fig: f[0] });
    else if (t === '= ') { const flow = l.slice(2).split(' > '); if (flow.length < 3) bad('流れは3つ以上'); s.body.push({ flow }); }
    else if (t === 'M ') { if (f.length < 4) bad('Mは4項目以上'); s.body.push({ ex: f[0], steps: f.slice(1, -1), ans: f.at(-1) }); }
    else if (t === 'Q ') { const w = (f[2] || '').split(' // '); if (f.length !== 4 || w.length !== 2 || s.q) bad('Qは4項目で誤答2つ、節に1つ'); s.q = { q: f[0], a: f[1], w, s: f[3] }; }
    else s.body.push({ p: l });
  });
  return out;
}
export const LESSONS = parseLessons(b, c, e, j);
