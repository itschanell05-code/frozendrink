'use strict';
const economy=require('./economy.js'),admin=require('./admin.js');
const cfg=require('./public/service-config.json');
const fail=message=>{throw Object.assign(Error(message),{status:400});};
const near=(p,x,z,r=1.4)=>p.pos&&Math.hypot(p.pos.x-x,p.pos.z-z)<=r+.28;
const station=(p,s)=>near(p,s.x,s.z,s.reach);
function init(g){g.tables=cfg.tables.map(s=>({id:s.id,state:'free',orderId:null,until:0}));g.customers=[];g.cash=0;g.cleaned=0;}
function newCustomer(g,o,now){const original=({Pequeño:10000,Mediano:14000,Grande:18000}[o.size]||14000)+o.toppings.length*1000;const price=g.marketing?.promoUntil>now?Math.round(original*.9):original;const method=Math.random()<.55?'cash':'card';const bills=[10000,20000,30000,50000].filter(x=>x>=price),tender=method==='cash'?bills[Math.floor(Math.random()*bills.length)]:price;const type=['Habitual','Apurada','Curiosa','Fiestera','Amable'][Math.floor(Math.random()*5)];Object.assign(o,{price,method,tender,customerType:type,arrives:now+3200});if(type==='Apurada')o.deadline-=8000;admin.setupPayment(g,o);g.customers.push({id:o.id,state:'arriving',at:now,table:null,type});}
function customer(g,o){return g.customers.find(c=>c.id===o.id);}
function checkout(g,p,o,change,now,bot=false){
 if(!bot&&!station(p,cfg.cashier))fail('Acércate a la caja.');
 if(now<o.arrives)fail('El cliente aún está entrando.');
 if(o.paymentCheck&&!o.paymentCheck.verified)fail('Verifica el pago en el terminal administrativo.');
 const table=g.tables.find(t=>t.state==='free'&&t.id===g.admin?.tableChoice)||g.tables.filter(t=>t.state==='free').sort((a,b)=>{const x=cfg.tables.find(t=>t.id===a.id),y=cfg.tables.find(t=>t.id===b.id);return Math.hypot(x.x-2,x.z-2)-Math.hypot(y.x-2,y.z-2);})[0];if(!table)fail('No hay mesas libres. Espera a que la mesera limpie.');
 if(o.method==='cash'&&!bot&&!g.upgrades?.autoChange&&(change===undefined||change===null||String(change).trim()===''||Number(change)!==o.tender-o.price))fail('El cambio no es correcto.');
 if(g.admin)g.admin.tableChoice=null;o.state='cook';o.table=table.id;table.state='occupied';table.orderId=o.id;g.cash+=o.price;economy.pay(g,o);g.score+=10;
 const c=customer(g,o);if(c){c.state='seating';c.table=table.id;c.at=now;c.travel=Math.max(3200,Math.round((Math.abs(cfg.tables.find(t=>t.id===table.id).x)+6)*360));}
}
function pickup(g,p,o,now,bot=false){
 if(p.delivery)fail('Ya tienes un granizado en la bandeja.');
 if(!bot&&!station(p,cfg.pickup))fail('Acércate al mostrador de entrega.');
 if(!o.cup||o.state!=='waiter'||o.carrier)fail('El granizado ya no está disponible.');
 o.state='carrying';o.carrier=p.id;p.delivery={orderId:o.id,cup:o.cup,table:o.table};}
function deliver(g,p,now,bot=false){
 const o=g.orders.find(o=>o.id===p.delivery?.orderId&&o.carrier===p.id&&o.state==='carrying');if(!o)fail('No tienes un pedido para entregar.');
 const s=cfg.tables.find(t=>t.id===o.table);if(!s)fail('Mesa no disponible.');
 if(!bot&&!near(p,s.serviceX,s.serviceZ,1.35))fail('Lleva el granizado a la mesa '+o.table+'.');
 const c=customer(g,o);if(c){c.state='drinking';c.at=now;}
 const table=g.tables.find(t=>t.id===o.table);if(table){table.state='drinking';table.until=now+4500;}
 economy.delivered(g,o);g.orders=g.orders.filter(x=>x!==o);p.delivery=null;g.served++;g.score+=g.bonusUntil>now?150:100;
}
function clean(g,p,id,bot=false){const t=g.tables.find(x=>x.id===Number(id)),s=cfg.tables.find(x=>x.id===Number(id));if(!t||!s||t.state!=='dirty')fail('Esta mesa no necesita limpieza.');if(!bot&&!near(p,s.serviceX,s.serviceZ,1.35))fail('Acércate a la mesa '+id+'.');t.state='free';t.orderId=null;t.until=0;g.cleaned++;g.score+=10;}
function expire(g,o,now){economy.refund(g,o);const c=customer(g,o);if(c){c.state='leaving';c.at=now;}const t=g.tables.find(t=>t.orderId===o.id);if(t){t.state='dirty';t.until=0;} }
function release(g,p){const o=g.orders.find(o=>o.id===p.delivery?.orderId&&o.carrier===p.id);if(o){o.state='waiter';delete o.carrier;}p.delivery=null;}
function tick(r,now){const g=r.game;
 for(const c of g.customers){if(c.state==='arriving'&&now-c.at>=3200){c.state='queue';c.at=now;}else if(c.state==='seating'&&now-c.at>=(c.travel||3200)){c.state='seated';c.at=now;}else if(c.state==='drinking'&&now-c.at>=4500){c.state='leaving';c.at=now;}}
 g.customers=g.customers.filter(c=>c.state!=='leaving'||now-c.at<(c.travel||3200));
 for(const t of g.tables)if(t.state==='drinking'&&now>=t.until){t.state='dirty';t.until=0;}
 for(const p of r.players)if(p.delivery&&!g.orders.some(o=>o.id===p.delivery.orderId&&o.carrier===p.id))p.delivery=null;
}
function interact(r,p,d,now=Date.now()){
 if(r.phase!=='playing'||now<r.game.starts||now>=r.game.ends)fail('La ronda no está activa.');
 const g=r.game,o=g.orders.find(x=>x.id===Number(d.id));
 if(p.role==='cashier'&&d.kind==='checkout'){if(!o||o.state!=='cashier')fail('Este pedido ya cambió de estado.');checkout(g,p,o,d.change,now);return;}
 if(p.role==='waiter'){if(d.kind==='pickup'){if(!o)fail('Pedido no disponible.');pickup(g,p,o,now);return;}if(d.kind==='deliver'){deliver(g,p,now);return;}if(d.kind==='clean'){clean(g,p,d.table);return;}}
 fail('Acción no disponible para tu rol.');
}
function bot(r,p,now){const g=r.game;
 if(p.role==='cashier'){const o=g.orders.find(o=>o.state==='cashier'&&now>=o.arrives);if(o&&g.tables.some(t=>t.state==='free'))checkout(g,p,o,0,now,true);}
 if(p.role==='waiter'){if(p.delivery){deliver(g,p,now,true);return;}const dirty=admin.dirty(g);if(dirty){clean(g,p,dirty.id,true);return;}const o=g.orders.find(o=>o.state==='waiter');if(o)pickup(g,p,o,now,true);}
}
module.exports={init,newCustomer,interact,tick,expire,release,bot,cfg};
