const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.goto('file:///home/user/cooking-life/cooking-life.html');await p.waitForFunction(()=>typeof newGame==='function');await p.waitForTimeout(800);
const d=await p.evaluate(()=>({R:Object.values(RECIPE).map(r=>({id:r.id,name:r.name,genre:r.genre,spec:r.spec,need:(r.need||[]).map(n=>({i:n.i,m:n.m,g:n.g})),opt:r.opt||[],steps:(r.steps||[]).length})),
 I:Object.values(ING).map(i=>({id:i.id,name:i.name,cat:i.cat,price:i.price,buyQty:i.buyQty,kind:i.kind,free:!!i.free,shop:i.shop})),
 shops:Object.fromEntries(Object.entries(SHOPS).map(([k,s])=>[k,{name:s.name,need:s.need,items:JSON.stringify(s).slice(0,150)}])),
 }));
require('fs').writeFileSync(process.argv[2],JSON.stringify(d));await b.close()})()
