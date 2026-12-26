// 教材をまとめて読みこむ
import { parse } from './parse.js';
import bio from './bio.js'; import chem from './chem.js'; import geo1 from './geo1.js'; import geo2 from './geo2.js';
export { CALC } from './calc.js';
export { LABS } from './lab.js';
export const UNITS = parse(bio, chem, geo1, geo2);
/** 科目をこえたつながり [単元, 単元, 何がつながるか] */
export const LINKS = [
  ['b-resp', 'c-red', '呼吸も燃焼も、電子を受けわたす酸化還元反応'], ['b-cell', 'e-life1', 'シアノバクテリアが、地球の大気に酸素を増やした'], ['b-horm', 'e-env', '負のフィードバックと、正のフィードバック'], ['b-biome', 'e-heat', '大気の大循環が降水量を決め、植生を決める'],
  ['b-cons', 'e-env', '人間の活動が、生物と環境にあたえる影響'], ['b-eco', 'e-env', '炭素の循環と、二酸化炭素の増加'], ['b-suc', 'e-volc', '溶岩の上から始まる一次遷移'], ['b-dna', 'c-cov', 'DNAの2本の鎖をつなぐ水素結合'],
  ['c-atom', 'e-strat', '放射性同位体の半減期で、年代をはかる'], ['c-atom', 'e-sun', '原子核が変わる核融合が、太陽のエネルギー源'], ['c-cry', 'e-volc', '二酸化ケイ素の量が、マグマのねばりを決める'], ['c-ion', 'e-rock', '炭酸カルシウムが、石灰岩になる'],
  ['c-acid', 'e-env', '酸性雨のpH'], ['c-sub', 'e-atm', '水の状態変化と潜熱'], ['c-red', 'e-life1', '海の鉄が酸化してできた縞状鉄鉱層'], ['c-cov', 'e-ocean', '水の性質と海のはたらき'],
];
