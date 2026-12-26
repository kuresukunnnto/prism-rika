// 検査で共通に使うもの
export const ROOT = new URL('../', import.meta.url).pathname;
const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
let n = 0, ng = 0; export const ok = (c, m) => { n++; if (!c) { ng++; console.log('NG', m); } };
export const done = name => { console.log(`${name}: ${n}件を確認、${ng}件の誤り`); if (ng) process.exitCode = 1; };
