// 教材の本文(bio.js など)を読みこむ。1行に1項目、「 | 」で区切る
//   # id | 科目(b生物 c化学 e地学) | 分野 | 単元名 | 図解のid(なければ -)
//   P 見出し | 本文(**太字**は赤シートで隠れる)
//   C 表の題 | 列名 // 列名 | 行名 // 値 // 値 | …       比べる表
//   O 題 | 最初 > 次 > その次 > …                       順番(並べかえ問題にもなる。4つ以上)
//   T 種類 用語=別の書き方 | 説明                       N まちがえやすい所
//   X レベル | 問題 | 正解 | 誤答 // 誤答 // 誤答 | 指針 | 解説 | 注意
//   種類: s物質・つくり k用語・量 hはたらき・現象 b生物・場所 p人物。選択肢を同じ種類からつくるために使う
// 学習記録は「単元.種類.番号」で残るので、O・T・X を足すときは、その単元の同じ種類の最後に足すこと
export function parse(...texts) {
  const out = []; let u = null;
  texts.join('\n').split('\n').forEach((raw, i) => {
    const l = raw.trim(); if (!l) return; const t = l[0], f = l.slice(2).split(' | ').map(s => s.trim()), bad = m => { throw new Error(`教材${i + 1}行目: ${m}: ${l.slice(0, 60)}`); };
    if (t === '#') { if (f.length !== 5) bad('単元の見出しは5項目'); u = { id: f[0], line: f[1], era: f[2], name: f[3], fig: f[4] === '-' ? '' : f[4], pts: [], tabs: [], ords: [], terms: [], ng: [], xs: [] }; out.push(u); return; }
    if (!u) bad('単元の前に項目がある');
    if (t === 'P') { if (f.length !== 2) bad('Pは2項目'); u.pts.push(f); }
    else if (t === 'C') { const [name, h, ...rows] = f, cols = h.split(' // '), R = rows.map(r => r.split(' // ')); if (!R.length || R.some(r => r.length !== cols.length + 1)) bad('Cの列の数'); u.tabs.push({ name, cols, rows: R }); }
    else if (t === 'O') { const s = (f[1] || '').split(' > '); if (f.length !== 2 || s.length < 4 || new Set(s).size !== s.length) bad('Oは4つ以上の順番'); u.ords.push({ name: f[0], s }); }
    else if (t === 'T') { if (f.length !== 2) bad('Tは2項目'); const c = f[0][0], [n, ...alt] = f[0].slice(2).split('='); if (!'skhbp'.includes(c) || f[0][1] !== ' ') bad('Tの種類'); u.terms.push({ c, n, alt, d: f[1] }); }
    else if (t === 'N') u.ng.push(l.slice(2));
    else if (t === 'X') { if (f.length !== 7) bad(`Xは7項目(${f.length})`); u.xs.push({ lv: +f[0], q: f[1], a: f[2], w: f[3].split(' // '), g: f[4], s: f[5], n: f[6] }); if (u.xs.at(-1).w.length !== 3) bad('誤答は3つ'); }
    else bad('行の種類');
  });
  return out;
}
