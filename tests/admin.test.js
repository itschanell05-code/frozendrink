const {test}=require('node:test'),assert=require('node:assert/strict');
const admin=require('../admin.js'),service=require('../service.js'),economy=require('../economy.js'),kitchen=require('../kitchen.js');
function fixture(level='antiguo'){
 const now=10000, cash={id:'cash',name:'Caja',role:'cashier',pos:{...service.cfg.cashier}},cook={id:'cook',name:'Cocina',role:'cook',pos:{x:0,z:0}},mkt={id:'mkt',name:'Marketing',role:'marketing'},wait={id:'wait',name:'Mesera',role:'waiter'};
 const r={phase:'playing',players:[cash,cook,mkt,wait],game:{round:1,starts:0,ends:100000,difficulty:{id:level},orders:[],score:0}};economy.init(r);economy.attach(r,r.game);kitchen.init(r.game);service.init(r.game);admin.init(r,r.game);
 return {r,g:r.game,cash,cook,mkt,wait,now,act:(d,p=cash)=>admin.interact(r,p,d,now)};
}
function order(id,state='cashier'){return {id,state,size:'Mediano',flavor:'Pink Chanel',drink:'Gin',toppings:[],price:14000,tender:20000,method:'cash',arrives:0,deadline:30000};}
test('V1.1.5 inventory replenishment, emergency fallback and accounting',()=>{
 const {g,cook,now,act}=fixture();const s=g.admin.stock.cups;
 for(let i=0;i<12;i++)admin.consume(g,'cups',now);assert.equal(s.remaining,2);
 act({kind:'request',request:'cups'},cook);assert.equal(g.admin.requests.length,1);
 assert.throws(()=>act({kind:'request',request:'cups'},cook),/Ya enviaste/);
 assert.throws(()=>act({kind:'restock',key:'cups'},cook),/Solo la cajera/);
 act({kind:'restock',key:'cups'});assert.equal(s.remaining,14);assert.equal(g.admin.requests.length,0);assert.ok(g.finance.costs>0);assert.equal(g.finance.costs,g.admin.supplyCost);
 const before=g.finance.costs;for(let i=0;i<15;i++)admin.consume(g,'cups',now);assert.equal(s.remaining,13);assert.equal(g.admin.emergency,1);assert.ok(g.finance.costs>before);
});
test('V1.1.5 automatic POS does not skip special payment verification',()=>{
 const {r,g,cash,now,act}=fixture();g.upgrades.autoChange=true;const o=order(5);g.orders.push(o);admin.setupPayment(g,o);
 assert.equal(o.paymentCheck.type,'terminal');assert.throws(()=>service.interact(r,cash,{kind:'checkout',id:o.id},now),/Verifica/);
 assert.throws(()=>act({kind:'verify',id:o.id,answer:2}),/Revisa/);act({kind:'verify',id:o.id,answer:0});act({kind:'verify',id:o.id,answer:0});assert.equal(g.admin.checks,1);
 act({kind:'table',id:7});service.interact(r,cash,{kind:'checkout',id:o.id},now);assert.equal(o.table,7);assert.equal(g.admin.tableChoice,null);assert.equal(g.finance.paid,o.price);
 assert.equal(g.tables.find(t=>t.id===7).state,'occupied');
});
test('V1.1.5 priority only changes unassigned tickets and customer assistance once',()=>{
 const {r,g,cook,act,now}=fixture();const a=order(1,'cook'),b=order(2,'cook');g.orders.push(a,b);act({kind:'priority',id:2});kitchen.assign(r,now);assert.equal(cook.prep.orderId,2);
 assert.throws(()=>act({kind:'priority',id:2}),/sin asignar/);act({kind:'assist',id:1});assert.equal(a.deadline,40000);assert.throws(()=>act({kind:'assist',id:1}),/una vez/);assert.equal(g.finance.costs,500);
 g.tables[0].state='dirty';g.tables[4].state='dirty';act({kind:'clean',id:5});assert.equal(admin.dirty(g).id,5);
});
test('V1.1.5 campaign requests and permissions; beginner has no special payments',()=>{
 const {r,g,mkt,cash,act,now}=fixture('egresado');const o=order(5);admin.setupPayment(g,o);assert.equal(o.paymentCheck,undefined);
 act({kind:'request',request:'campaign'},mkt);act({kind:'campaign'});assert.equal(g.admin.campaignUntil,now+25000);assert.equal(g.admin.requests.length,0);assert.equal(g.finance.costs,2500);
 assert.throws(()=>act({kind:'campaign'}),/activa/);cash.pos={x:0,z:0};assert.throws(()=>act({kind:'table',id:1}),/Solo la cajera/);
});
