// 教材をまとめて読みこむ
import { parse } from './parse.js';
import bio from './bio.js'; import chem from './chem.js'; import geo1 from './geo1.js'; import geo2 from './geo2.js'; import jr1 from './jr1.js'; import jr2 from './jr2.js';
import { LABS as LABS1 } from './lab.js'; import { LABS2 } from './lab2.js'; import { LABS3 } from './kt.js';
export { CALC } from './calc.js';
export { HARD } from './hard.js';
export const LABS = [...LABS1, ...LABS2, ...LABS3];
export const UNITS = parse(bio, chem, geo1, geo2, jr1, jr2);
/** 科目をこえたつながり [単元, 単元, 何がつながるか] */
export const LINKS = [
  ['b-resp', 'c-red', '呼吸も燃焼も、電子を受けわたす酸化還元反応'], ['b-cell', 'e-life1', 'シアノバクテリアが、地球の大気に酸素を増やした'], ['b-horm', 'e-env', '負のフィードバックと、正のフィードバック'], ['b-biome', 'e-heat', '大気の大循環が降水量を決め、植生を決める'],
  ['b-cons', 'e-env', '人間の活動が、生物と環境にあたえる影響'], ['b-eco', 'e-env', '炭素の循環と、二酸化炭素の増加'], ['b-suc', 'e-volc', '溶岩の上から始まる一次遷移'], ['b-dna', 'c-cov', 'DNAの2本の鎖をつなぐ水素結合'],
  ['c-atom', 'e-strat', '放射性同位体の半減期で、年代をはかる'], ['c-atom', 'e-sun', '原子核が変わる核融合が、太陽のエネルギー源'], ['c-cry', 'e-volc', '二酸化ケイ素の量が、マグマのねばりを決める'], ['c-ion', 'e-rock', '炭酸カルシウムが、石灰岩になる'],
  ['c-acid', 'e-env', '酸性雨のpH'], ['c-sub', 'e-atm', '水の状態変化と潜熱'], ['c-red', 'e-life1', '海の鉄が酸化してできた縞状鉄鉱層'], ['c-cov', 'e-ocean', '水の性質と海のはたらき'],
];
/** 中学の単元 → その先にある高校の単元。高校の単元からは「わからないときは中学へ」、中学の単元からは「次はここへ」になる */
export const STEPS = {
  'j-plant': ['b-suc', 'b-biome'], 'j-animal': ['b-cell', 'e-life1', 'e-life2'], 'j-leaf': ['b-cell', 'b-atp', 'b-resp', 'b-suc'], 'j-body': ['b-atp', 'b-blood', 'b-imm1'], 'j-sense': ['b-nerve', 'b-horm', 'b-glu'], 'j-gene': ['b-dna', 'b-cyc', 'b-gene'], 'j-eco': ['b-eco', 'b-cons', 'b-imm2', 'e-env'],
  'j-matter': ['c-sub', 'c-cry', 'c-life'], 'j-sol': ['c-sub', 'c-conc'], 'j-atom': ['c-atom', 'c-cov', 'c-mol', 'c-eq'], 'j-mass': ['c-eq', 'c-red', 'c-mol'], 'j-ion': ['c-atom', 'c-per', 'c-ion', 'c-metal'], 'j-acid': ['c-acid', 'c-neu'],
  'j-quake': ['e-quake', 'e-volc', 'e-inside', 'e-plate'], 'j-strat': ['e-strat', 'e-rock', 'e-life1', 'e-life2'], 'j-wth': ['e-atm', 'e-jp', 'e-ocean'], 'j-astro': ['e-earth', 'e-heat'], 'j-solar': ['e-sun', 'e-star'],
  'j-light': ['e-star', 'e-quake'], 'j-force': ['e-atm', 'e-inside'], 'j-elec': ['c-metal'], 'j-mag': ['c-metal', 'e-sun'], 'j-motion': ['e-heat', 'b-atp'],
};
