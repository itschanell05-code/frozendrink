'use strict';
const economy=require('./economy.js'),admin=require('./admin.js');
const config=require('./public/kitchen-config.json');
const fail=message=>{throw Object.assign(Error(message),{status:400});};
const active=(r,now)=>r.phase==='playing'&&now>=r.game.starts&&now<r.game.ends;
const near=(p,s)=>p.pos&&Math.hypot(p.pos.x-s.x,p.pos.z-s.z)<=s.reach+.28;
const orderFor=(g,p)=>g.orders.find(o=>o.id===p.prep?.orderId&&o.state==='cook'&&o.cook===p.id);
function init(g){g.stock=config.flavors.map(()=>g.upgrades?.capacity||config.capacity);g.waste=0;g.prepared=0;g.assignmentSerial=0;}
function release(g,p,waste=false){const o=orderFor(g,p);if(o)delete o.cook;if(waste&&p.prep?.size){g.waste++;economy.waste(g,p.prep);}p.prep=null;}
function claim(g,p,id){if(p.prep?.orderId===Number(id)&&orderFor(g,p))return;if(p.prep)fail('Termina o desecha el vaso actual primero.');const o=g.orders.find(o=>o.id===Number(id)&&o.state==='cook'&&!o.cook);if(!o)fail('Esta comanda ya fue tomada.');o.cook=p.id;p.lastAssigned=++g.assignmentSerial;p.prep={orderId:o.id,size:null,flavor:null,drink:null,toppings:[],fill:0,overflow:false,task:null};}
function assign(r,now=Date.now()){
 if(!active(r,now))return;
 const g=r.game,queue=g.orders.filter(o=>o.state==='cook'&&!o.cook&&o.deadline>now).sort((a,b)=>Number(!!b.priority)-Number(!!a.priority)||a.id-b.id);
 const free=r.players.filter(p=>p.role==='cook'&&!p.prep).sort((a,b)=>(a.lastAssigned||0)-(b.lastAssigned||0)||Number(a.bot)-Number(b.bot));
 for(const p of free){const o=queue.shift();if(!o)break;claim(g,p,o.id);}
}
function interact(r,p,d,now=Date.now()){
 if(!active(r,now)||p.role!=='cook')fail('Solo una cocinera puede preparar durante la ronda.');
 const g=r.game;if(d.kind==='claim'){claim(g,p,d.id);return;}
 const s=config.stations.find(s=>s.id===d.station);if(!s||!near(p,s))fail('Acércate a la estación indicada.');
 if(s.kind==='trash'){if(!p.prep)fail('No tienes nada que desechar.');release(g,p,true);return;}
 if(d.kind==='repair'){if(s.kind!=='machine'||!g.broken?.[s.index])fail('La máquina no está averiada.');if(p.prep?.task)fail('Termina la acción primero.');g.broken[s.index]=false;g.score+=15;return;}
 if(d.kind==='refill'){if(s.kind!=='machine')fail('Selecciona una máquina.');if(g.stock[s.index]>=(g.upgrades?.capacity||config.capacity))fail('La máquina está llena.');if(p.prep?.task)fail('Espera a terminar la acción.');g.stock[s.index]=g.upgrades?.capacity||config.capacity;return;}
 const o=orderFor(g,p),v=p.prep;if(!v||!o)fail('Selecciona primero una comanda libre.');if(v.task)fail('Espera a terminar la preparación.');
 if(s.kind==='cups'){if(v.size)fail('Ya tienes un vaso.');if(!config.sizes.includes(d.value))fail('Selecciona un tamaño válido.');admin.consume(g,'cups',now);v.size=d.value;return;}
 if(!v.size)fail('Recoge primero un vaso.');
 if(s.kind==='machine'){
  if(g.broken?.[s.index])fail('Máquina averiada: pulsa reparar.');
  if(g.stock[s.index]<=0)fail('Máquina vacía: recarga primero.');
  if(v.flavor!==null){v.overflow=true;v.fill=1;admin.consume(g,'mix',now);g.stock[s.index]--;return;}
  admin.consume(g,'mix',now);g.stock[s.index]--;v.task={kind:'pour',station:s.id,index:s.index,start:now,end:now+Math.round(1450*(g.upgrades?.prepFactor||1))};return;
 }
 if(v.flavor===null)fail('Sirve primero el granizado.');
 if(s.kind==='drinks'){if(!config.drinks.includes(d.value))fail('Selecciona una botella válida.');if(v.drink)fail('Ya agregaste una bebida.');if(d.value!=='Sin alcohol')admin.consume(g,'drinks',now);v.task={kind:'drink',station:s.id,value:d.value,start:now,end:now+Math.round(850*(g.upgrades?.prepFactor||1))};return;}
 if(!v.drink)fail('Agrega primero la bebida.');
 if(s.kind==='toppings'){if(!config.toppings.includes(d.value))fail('Topping inválido.');if(v.toppings.includes(d.value))fail('Ya agregaste ese topping.');if(v.toppings.length>=3)fail('El vaso no admite más toppings.');admin.consume(g,'toppings',now);v.task={kind:'topping',station:s.id,value:d.value,start:now,end:now+Math.round(550*(g.upgrades?.prepFactor||1))};return;}
 if(s.kind==='handoff'){
  const same=v.size===o.size&&v.flavor===o.flavor&&v.drink===o.drink&&!v.overflow&&v.fill===1&&v.toppings.length===o.toppings.length&&o.toppings.every(x=>v.toppings.includes(x));
  if(!same)fail('Receta incorrecta o incompleta. Revisa la comanda o desecha el vaso.');
  economy.prepared(g,o);o.state='waiter';o.cup={size:v.size,flavor:v.flavor,drink:v.drink,toppings:[...v.toppings]};delete o.cook;p.prep=null;g.prepared++;g.score+=20;return;
 }
 fail('Acción no disponible.');
}
function tick(r,now){
 const g=r.game;for(const p of r.players){const v=p.prep;if(!v)continue;const o=orderFor(g,p);if(!o){economy.waste(g,v);p.prep=null;continue;}if(!v.task)continue;const task=v.task,s=config.stations.find(s=>s.id===task.station);
 if(!s||!near(p,s)||(task.kind==='pour'&&g.broken?.[task.index])){v.task=null;if(task.kind==='pour'){v.fill=0;v.flavor=null;}continue;}
 if(task.kind==='pour')v.fill=Math.max(0,Math.min(1,(now-task.start)/(task.end-task.start)));
 if(now<task.end)continue;
 if(task.kind==='pour'){v.flavor=config.flavors[task.index];v.fill=1;}else if(task.kind==='drink')v.drink=task.value;else if(task.kind==='topping')v.toppings.push(task.value);
 v.task=null;
 }
}
function bot(r,p,now){
 const g=r.game;let o=orderFor(g,p);
 if(!o){if(p.prep)p.prep=null;o=g.orders.find(o=>o.state==='cook'&&!o.cook);if(!o)return;claim(g,p,o.id);p.prep.size=o.size;p.prep.botAt=now+7500;return;}
 if(now<p.prep.botAt)return;
 // Bots reserve tickets and take time to prepare; no human shortcut.
 const idx=config.flavors.indexOf(o.flavor);if(g.stock[idx]<=0)g.stock[idx]=config.capacity;g.stock[idx]--;
 o.cup={size:o.size,flavor:o.flavor,drink:o.drink,toppings:[...o.toppings]};o.state='waiter';delete o.cook;p.prep=null;g.prepared++;g.score+=20;
}
module.exports={init,assign,claim,interact,tick,bot,release,config};
