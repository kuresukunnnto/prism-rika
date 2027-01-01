/* オフライン対応：必要なファイルを最初にまとめて端末に保存する。このアプリの古い版だけを、新しい版を保存したときに消す */
const CACHE="prism-v6";
/* アプリが動くのに必要なファイル。js/ を増やしたら足す(tests/content.test.mjs が抜けを調べる) */
const APP=["./","css/app.css","js/app.js","js/core/bank.js","js/core/plan.js","js/core/share.js","js/core/store.js","js/core/weak.js","js/data/bio.js","js/data/calc.js","js/data/chem.js","js/data/geo1.js","js/data/geo2.js","js/data/hard.js","js/data/index.js","js/data/jr1.js","js/data/jr2.js","js/data/kt.js","js/data/lab.js","js/data/lab2.js","js/data/les-b.js","js/data/les-c.js","js/data/les-e.js","js/data/les-j.js","js/data/lesson.js","js/data/parse.js","js/data/waza.js","js/ui/dom.js","js/ui/figs.js","js/ui/install.js","js/ui/lesson.js","js/ui/lfigs.js","js/ui/plan.js","js/ui/player.js","icons/prism-192.png","icons/prism.svg","manifest.webmanifest"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(APP.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting()));});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("prism-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
async function save(c,req,res){
  await c.put(req,res);const u=new URL(req.url||req,location.href);
  for(const k of await c.keys()){const v=new URL(k.url);if(v.pathname===u.pathname&&v.search!==u.search)await c.delete(k);}
}
self.addEventListener("fetch",e=>{
  const r=e.request;if(r.method!=="GET")return;
  const u=new URL(r.url);
  if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){   // 書体は変わらないので、保存したものを使う(ほかの自作アプリと共用)
    e.respondWith(caches.open("moreira-fonts").then(async c=>{const h=await c.match(r);if(h)return h;const n=await fetch(r);c.put(r,n.clone());return n;}));return;}
  if(u.origin!==location.origin||u.searchParams.has("check"))return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    if(r.mode==="navigate"){                       // ページ本体は新しい版を優先、つながらないときは保存分
      try{const res=await fetch(r);if(res.ok)e.waitUntil(save(c,u.origin+u.pathname,res.clone()));return res;}
      catch(err){const h=await c.match(u.origin+u.pathname);if(h)return h;throw err;}
    }
    const hit=await c.match(r);if(hit&&u.search)return hit;   // 版番号つきは中身が変わらないので保存分だけで足りる
    try{const res=await fetch(r);if(res.ok)e.waitUntil(save(c,r,res.clone()));return res;}
    catch(err){if(hit)return hit;throw err;}
  })());
});
