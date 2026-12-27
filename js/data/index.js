// 教材をまとめて読みこむ
import { parse } from './parse.js';
import bio from './bio.js'; import chem from './chem.js'; import geo1 from './geo1.js'; import geo2 from './geo2.js'; import jr1 from './jr1.js'; import jr2 from './jr2.js';
import { LABS as LABS1 } from './lab.js'; import { LABS2 } from './lab2.js'; import { LABS3 } from './kt.js';
export { CALC } from './calc.js';
export { HARD } from './hard.js';
export const LABS = [...LABS1, ...LABS2, ...LABS3];
export const UNITS = parse(bio, chem, geo1, geo2, jr1, jr2);
/** 四択に並べない用語の組。片方がもう片方の一例や一部で、同じ説明に両方あてはまり、正解が2つになってしまうもの */
export const TWINS = `酵素:カタラーゼ 同化:光合成 異化:呼吸,燃焼 独立栄養生物:シアノバクテリア 従属栄養生物:酵母,大腸菌 脳幹:延髄,中脳 ホルモン:バソプレシン,成長ホルモン,チロキシン,パラトルモン アレルギー:アナフィラキシーショック 一次遷移:湿性遷移 外来生物:特定外来生物
 単体:貴ガス 蒸留:分留 電子殻:閉殻 典型元素:アルカリ金属,アルカリ土類金属,ハロゲン,貴ガス 電解質:イオン結晶,塩化カルシウム,炭酸水素ナトリウム イオン結晶:塩化カルシウム,炭酸カルシウム,炭酸水素ナトリウム 分子間力:水素結合 共有結合の結晶:ダイヤモンド,黒鉛,二酸化ケイ素 金属結晶:合金 溶液:飽和溶液 化学反応式:イオン反応式 塩:正塩,酸性塩,塩基性塩,硫酸バリウム 酸化剤:過マンガン酸カリウム,過酸化水素,二酸化硫黄,ヨウ素,王水 還元剤:過酸化水素,シュウ酸,二酸化硫黄 一次電池:ダニエル電池,燃料電池 製錬:溶融塩電解,電解精錬
 回転楕円体:地球楕円体 横ずれ断層:トランスフォーム断層 偏西風:ジェット気流 温室効果ガス:フロン
 分解者:菌類 有機物:化石燃料 無機物:水素,窒素,塩素,アンモニア 化合物:硫化鉄,酸化銅,酸化マグネシウム 分解:電気分解 酸化:燃焼 発熱反応:燃焼,酸化 惑星:地球型惑星,木星型惑星`
  .split(/\s+/).flatMap(l => { const [a, b] = l.split(':'); return b.split(',').map(x => [a, x]); });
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
