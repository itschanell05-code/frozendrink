const {test}=require('node:test');const assert=require('node:assert/strict');const {action,rooms,tick}=require('../server');
function create(mode='online'){const a=action('create',{name:'Luna',mode});return {code:a.room.code,token:a.token};}function join(c,n){const a=action('join',{code:c.code,name:n});return {code:c.code,token:a.token};}
test('seven players, repeated avatars, role limits, host start, higher pressure and game workflow',()=>{const a=create();const all=[a,...['B','C','D','E','F','G'].map(n=>join(a,n))];let r=action('state',a).room;assert.equal(r.players.length,7);assert.equal(r.players.filter(p=>p.role==='cook').length,2);assert.throws(()=>join(a,'H'),/llena/);assert.throws(()=>action('select',{...all[0],role:'waiter'}),/completo/);for(const p of all)action('select',{...p,character:'luna'});assert.equal(new Set(action('state',a).room.players.map(p=>p.character)).size,1);assert.throws(()=>action('start',all[1]),/anfitriona/);assert.throws(()=>action('start',a),/listas/);action('settings',{...a,start:1,count:1});for(const p of all)action('ready',{...p,ready:true});r=action('start',a).room;assert.equal(r.game.interval,9000);assert.equal(r.game.goal,10);assert.equal(action('state',all[3]).room.phase,'playing');assert.ok(!JSON.stringify(r).includes(a.token));const g=rooms.get(a.code).game;g.starts=Date.now()-1;g.next=Date.now()-1;tick();const id=g.orders[0].id;assert.throws(()=>action('work',{...all[0],id}),/estado/);const byrole=k=>all.find((_,i)=>r.players[i].role===k);const internal=rooms.get(a.code),order=g.orders[0];order.arrives=Date.now()-1;order.method='cash';order.tender=50000;const cashier=byrole('cashier');assert.throws(()=>action('service',{...cashier,kind:'checkout',id,change:999}),/cambio/);action('service',{...cashier,kind:'checkout',id,change:order.tender-order.price});assert.throws(()=>action('work',{...byrole('cook'),id}),/físicamente/);prepare(a.code,byrole('cook'),id);const waiter=byrole('waiter'),wp=internal.players.find(p=>p.token===waiter.token),service=require('../service.js');Object.assign(wp.pos,service.cfg.pickup);action('service',{...waiter,kind:'pickup',id});assert.throws(()=>action('service',{...waiter,kind:'deliver'}),/mesa/);const table=service.cfg.tables.find(t=>t.id===order.table);Object.assign(wp.pos,{x:table.serviceX,z:table.serviceZ});action('service',{...waiter,kind:'deliver'});service.tick(internal,Date.now()+5000);action('service',{...waiter,kind:'clean',table:table.id});assert.equal(g.cleaned,1);assert.equal(g.served,1);g.ends=Date.now()-1;tick();assert.equal(action('state',a).room.phase,'finished');assert.equal(action('reset',a).room.phase,'lobby');rooms.clear();});
test('solo fills seven positions with six bots',()=>{const a=create('solo');action('select',{...a,role:'marketing',character:'trixie'});action('ready',{...a,ready:true});const r=action('start',a).room;assert.equal(r.players.length,7);assert.equal(r.players.filter(p=>p.bot).length,6);assert.equal(r.players.filter(p=>p.role==='cook').length,2);assert.equal(r.game.interval,9000);assert.equal(r.game.goal,10);rooms.clear();});
test('two cooks plus missing role filled by bots without exceeding capacity',()=>{const a=create();const b=join(a,'B');action('select',{...b,role:'cook'});action('ready',{...a,ready:true});action('ready',{...b,ready:true});const r=action('start',a).room;assert.equal(r.players.length,7);assert.equal(r.game.interval,9000);rooms.clear();});

test('V0.6: sincronización de apertura, posiciones iniciales, movimiento y límites',()=>{
 const a=create();action('ready',{...a,ready:true});let r=action('start',a).room;
 assert.equal(r.game.starts-r.game.introAt,15000);assert.equal(r.game.ends-r.game.starts,180000);
 assert.ok(r.players.every(p=>Number.isFinite(p.pos.x)&&Number.isFinite(p.pos.z)));
 const internal=rooms.get(a.code),player=internal.players.find(p=>!p.bot),before=player.pos.x;
 action('state',{...a,motion:{x:1,z:0,run:false}});internal.game.lastMotion=Date.now()-100;tick();
 assert.equal(player.pos.x,before);assert.equal(internal.game.orders.length,0);
 internal.game.starts=Date.now()-1;internal.game.lastMotion=Date.now()-100;
 action('state',{...a,motion:{x:1,z:0,run:false}});tick();assert.ok(player.pos.x>before);
 player.pos.x=9.20;player.pos.z=-.7;internal.game.lastMotion=Date.now()-100;
 action('state',{...a,motion:{x:999,z:0,run:true}});tick();assert.ok(player.pos.x<=9.27);
 assert.ok(!Object.hasOwn(action('state',a).room.players[0],'input'));
 rooms.clear();
});

test('V0.6.1: movimiento continuo, diagonal normalizada y frenado',()=>{
 const {advance,blocked}=require('../public/motion.js'),layout=require('../public/shop-layout.json');
 const base={x:0,z:0,yaw:0,vx:0,vz:0},a={...base},b={...base};
 for(let i=0;i<30;i++){advance(a,{x:1,z:0},1/60,layout);advance(b,{x:1,z:1},1/60,layout);}
 assert.ok(Math.abs(Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z))<.01);
 assert.ok(b.x>0&&b.z>0);
 const before=a.x;for(let i=0;i<60;i++)advance(a,{x:0,z:0},1/60,layout);
 assert.ok(a.x-before<.2);assert.equal(a.moving,false);
 const edge={...base,x:9.20,z:-.7};for(let i=0;i<60;i++)advance(edge,{x:1,z:0,run:true},1/60,layout);
 assert.ok(edge.x<=9.27&&!blocked(layout,edge.x,edge.z));
});

function prepare(code,session,id){
 const kitchen=require('../kitchen.js'),r=rooms.get(code),g=r.game,p=r.players.find(p=>p.token===session.token),o=g.orders.find(o=>o.id===id);
 const cfg=kitchen.config;
 function use(station,value,kind='use'){
  const s=cfg.stations.find(s=>s.id===station);Object.assign(p.pos,{x:s.x,z:s.z,vx:0,vz:0});
  action('kitchen',{...session,station,value,kind});
  if(p.prep?.task)kitchen.tick(r,p.prep.task.end+1);
 }
 action('kitchen',{...session,kind:'claim',id});
 use('cups',o.size);use('machine'+cfg.flavors.indexOf(o.flavor));use('drinks',o.drink);
 for(const topping of o.toppings)use('toppings',topping);
 use('handoff');assert.equal(o.state,'waiter');assert.equal(o.cup.flavor,o.flavor);
}
test('V0.7: reserva, alcance, bebida incorrecta y papelera',()=>{
 const kitchen=require('../kitchen.js'),a=create(),b=join(a,'B');action('select',{...b,role:'cook'});action('ready',{...a,ready:true});action('ready',{...b,ready:true});action('start',a);
 const r=rooms.get(a.code),g=r.game,p=r.players.find(p=>p.token===a.token);
 g.starts=Date.now()-1;g.orders.push({id:999,state:'cook',size:'Grande',flavor:'Mango Explosivo',drink:'Smirnoff',toppings:['Gomitas'],deadline:Date.now()+105000});
 action('kitchen',{...a,kind:'claim',id:999});
 assert.throws(()=>action('kitchen',{...b,kind:'claim',id:999}),/tomada/);
 assert.throws(()=>action('kitchen',{...a,station:'cups',value:'Grande'}),/Acércate/);
 function use(station,value){const s=kitchen.config.stations.find(s=>s.id===station);Object.assign(p.pos,{x:s.x,z:s.z});action('kitchen',{...a,station,value});if(p.prep?.task)kitchen.tick(r,p.prep.task.end+1);}
 use('cups','Grande');use('machine0');use('drinks','Whisky');use('toppings','Gomitas');
 assert.throws(()=>use('handoff'),/incorrecta/);use('trash');assert.equal(g.waste,1);assert.equal(p.prep,null);assert.equal(g.orders[0].cook,undefined);
 rooms.clear();
});
test('V0.7: llenar consume inventario, salir interrumpe y repetir desborda',()=>{
 const kitchen=require('../kitchen.js'),a=create();action('ready',{...a,ready:true});action('start',a);const r=rooms.get(a.code),g=r.game,p=r.players.find(p=>p.token===a.token);g.starts=Date.now()-1;
 g.orders.push({id:99,state:'cook',size:'Mediano',flavor:'Blue Frozen',drink:'Curaçao azul',toppings:[],deadline:Date.now()+105000});action('kitchen',{...a,kind:'claim',id:99});
 function use(station,value,kind){const s=kitchen.config.stations.find(s=>s.id===station);Object.assign(p.pos,{x:s.x,z:s.z});action('kitchen',{...a,station,value,kind});}
 use('cups','Mediano');use('machine2');assert.equal(g.stock[2],5);p.pos.x=8;p.pos.z=7;kitchen.tick(r,Date.now()+2000);assert.equal(p.prep.flavor,null);assert.equal(p.prep.task,null);
 use('machine2');kitchen.tick(r,p.prep.task.end+1);assert.equal(p.prep.flavor,'Blue Frozen');use('machine2');assert.equal(p.prep.overflow,true);assert.equal(g.stock[2],3);
 use('machine2',null,'refill');assert.equal(g.stock[2],6);rooms.clear();
});

test('V0.8: anfitriona elige inicio y cantidad, transición automática y cierre',()=>{
 const a=create(),b=join(a,'B');assert.throws(()=>action('settings',{...b,start:6,count:2}),/anfitriona/);assert.throws(()=>action('settings',{...a,start:7,count:3}),/válidas/);
 action('settings',{...a,start:6,count:2});action('ready',{...a,ready:true});action('ready',{...b,ready:true});const result=action('start',a).room;assert.equal(result.game.round,6);assert.equal(result.game.track,'Techno Syndrome (Mortal Kombat)');
 const r=rooms.get(a.code);r.game.ends=Date.now()-1;tick();assert.equal(r.phase,'intermission');assert.equal(r.history.length,1);r.game.nextRoundAt=Date.now()-1;tick();assert.equal(r.game.round,7);assert.equal(r.phase,'playing');r.game.ends=Date.now()-1;tick();assert.equal(r.phase,'finished');assert.equal(r.history.length,2);rooms.clear();
});

test('V0.9: marketing proximity, timed dance, viral reward and no repeated beat',()=>{
 const m=require('../marketing.js'),a=create('solo');action('select',{...a,role:'marketing'});action('ready',{...a,ready:true});action('start',a);
 const r=rooms.get(a.code),g=r.game,p=r.players.find(x=>x.token===a.token);g.starts=Date.now()-1;const n=Date.now();
 p.pos.x=0;p.pos.z=0;assert.throws(()=>m.interact(r,p,{kind:'dance'},n),/Acércate/);
 Object.assign(p.pos,m.cfg.studio);m.interact(r,p,{kind:'dance'},n);const c=g.marketing.sessions[p.id].challenge;
 m.interact(r,p,{kind:'beat',index:0,key:c.keys[0]},n);assert.equal(c.index,0);
 for(let i=0;i<c.keys.length;i++){m.interact(r,p,{kind:'beat',index:i,key:c.keys[i]},c.start+i*c.beat);if(i===0)m.interact(r,p,{kind:'beat',index:0,key:c.keys[0]},c.start);}
 assert.equal(g.marketing.sessions[p.id].challenge,null);assert.equal(g.marketing.viral,1);assert.ok(g.marketing.views>0&&g.bonusQueue>0);rooms.clear();
});
test('V0.9: round six breakdown and physical repair',()=>{
 const m=require('../marketing.js'),a=create();action('settings',{...a,start:6,count:1});action('ready',{...a,ready:true});action('start',a);
 const r=rooms.get(a.code),g=r.game,p=r.players.find(x=>x.token===a.token),k=require('../kitchen.js');g.starts=Date.now()-1;g.nextEvent=Date.now()-1;
 m.tick(r,Date.now(),()=>{});const i=g.broken.indexOf(true);assert.ok(i>=0);assert.equal(g.theme.patience,78);assert.throws(()=>action('kitchen',{...a,kind:'repair',station:'machine'+((i+1)%8)}),/Acércate|averiada/);
 const s=k.config.stations.find(x=>x.id==='machine'+i);Object.assign(p.pos,{x:s.x,z:s.z});action('kitchen',{...a,kind:'repair',station:s.id});assert.equal(g.broken[i],false);rooms.clear();
});
test('V0.9: routes connect all kitchen and service targets without collisions',()=>{
 const b=require('../bots.js'),k=require('../kitchen.js'),s=require('../service.js'),m=require('../marketing.js');
 const targets=[...k.config.stations,s.cfg.cashier,s.cfg.pickup,...s.cfg.tables.map(t=>({x:t.serviceX,z:t.serviceZ})),m.cfg.studio];
 for(const from of targets)for(const to of targets){const route=b.route(from,to);assert.ok(route.length>0);let prev=from;for(const p of route){assert.ok(b.line(prev,p));prev=p;}}
});
test('V0.9: bots complete a physical order with navigation',()=>{
 const b=require('../bots.js'),k=require('../kitchen.js'),s=require('../service.js'),a=create('solo');action('select',{...a,role:'marketing'});action('ready',{...a,ready:true});action('start',a);
 const r=rooms.get(a.code),g=r.game,n=Date.now();g.starts=n-1;g.ends=n+180000;const o={id:99,state:'cashier',size:'Mediano',flavor:'Blue Frozen',drink:'Curaçao azul',toppings:['Gomitas'],deadline:n+150000};g.orders.push(o);s.newCustomer(g,o,n-3000);
 for(let t=n;t<n+100000&&g.served===0;t+=50){for(const p of r.players.filter(x=>x.bot))b.tick(r,p,t,.05);k.tick(r,t);k.assign(r,t);s.tick(r,t);}
 assert.equal(g.served,1);assert.ok(g.prepared===1);rooms.clear();
});

test('V0.10: balance, refund and one-time round settlement',()=>{
 const e=require('../economy.js'),a=create();action('ready',{...a,ready:true});action('start',a);
 const r=rooms.get(a.code),g=r.game;assert.equal(r.economy.balance,80000);
 const o={size:'Grande',toppings:[],price:18000},lost={size:'Mediano',toppings:[],price:14000};
 e.pay(g,o);e.prepared(g,o);e.delivered(g,o);e.pay(g,lost);g.orders.push(lost);e.refund(g,lost);e.refund(g,lost);
 const row=e.settle(r);assert.equal(row.sales,18000);assert.equal(row.tips,900);assert.equal(row.costs,5500);assert.equal(row.refunds,14000);assert.equal(r.economy.balance,93400);e.settle(r);assert.equal(r.economy.balance,93400);rooms.clear();
});
test('V0.10: host purchases only, affordability and benefits survive transition',()=>{
 const a=create(),b=join(a,'B');action('ready',{...a,ready:true});action('ready',{...b,ready:true});action('start',a);
 const r=rooms.get(a.code);assert.throws(()=>action('buyUpgrade',{...a,id:'shoes'}),/entre rondas/);
 r.game.ends=Date.now()-1;tick();assert.equal(r.phase,'intermission');assert.throws(()=>action('buyUpgrade',{...b,id:'shoes'}),/anfitriona/);assert.throws(()=>action('buyUpgrade',{...a,id:'pos'}),/insuficientes/);
 action('buyUpgrade',{...a,id:'shoes'});assert.equal(r.economy.balance,15000);assert.throws(()=>action('buyUpgrade',{...a,id:'shoes'}),/Ya compraron/);assert.throws(()=>action('nextRound',b),/anfitriona/);action('nextRound',a);tick();assert.equal(r.game.round,2);assert.equal(r.game.upgrades.speed,1.2);assert.ok(r.players.every(p=>p.pos.speedFactor===1.2));assert.equal(r.economy.balance,15000);rooms.clear();
});
test('V0.10: turbo, storage, studio, comfort and smart checkout',()=>{
 const e=require('../economy.js'),k=require('../kitchen.js'),s=require('../service.js'),a=create(),b=join(a,'B');action('ready',{...a,ready:true});action('ready',{...b,ready:true});action('start',a);
 const r=rooms.get(a.code);r.game.ends=Date.now()-1;tick();r.economy.balance=1000000;
 for(const id of ['turbo','storage','studio','comfort','pos'])action('buyUpgrade',{...a,id});
 action('nextRound',a);tick();const g=r.game,u=g.upgrades;assert.equal(u.prepFactor,.75);assert.equal(u.capacity,10);assert.equal(u.views,1.5);assert.equal(u.patience,15);assert.equal(u.tipRate,.12);assert.equal(u.autoChange,true);assert.ok(g.stock.every(x=>x===10));
 g.starts=Date.now()-1;const p=r.players.find(x=>x.token===a.token),o={id:99,state:'cook',size:'Grande',flavor:'Mango Explosivo',drink:'Smirnoff',toppings:[],deadline:Date.now()+90000};g.orders.push(o);k.claim(g,p,99);
 p.prep.size='Grande';const st=k.config.stations.find(x=>x.id==='machine0');Object.assign(p.pos,{x:st.x,z:st.z});k.interact(r,p,{station:st.id},Date.now());assert.equal(p.prep.task.end-p.prep.task.start,Math.round(1450*.75));assert.equal(g.stock[0],9);rooms.clear();
});

test('V0.11: authenticated voice signals are room scoped, acknowledged and ephemeral',()=>{
 const a=create(),b=join(a,'B'),c=create(),solo=create('solo');
 const aa=action('state',a).room.you,bb=action('state',b).room.you,cc=action('state',c).room.you;
 const av=action('voice',{...a,kind:'join'}),bv=action('voice',{...b,kind:'join'}),cv=action('voice',{...c,kind:'join'});
 assert.throws(()=>action('voice',{...solo,kind:'join'}),/multijugador/);
 assert.throws(()=>action('voice',{...a,token:'wrong',kind:'poll',epoch:av.epoch}),/Sesión inválida/);
 const signal={type:'offer',sdp:'v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n'};
 assert.equal(action('voice',{...a,kind:'signal',epoch:av.epoch,to:cc,toEpoch:cv.epoch,signal}).ok,false);
 assert.equal(action('voice',{...a,kind:'signal',epoch:av.epoch,to:bb,toEpoch:bv.epoch,signal}).ok,true);
 const pull=()=>action('voice',{...b,kind:'poll',epoch:bv.epoch,ack:0});
 const first=pull();assert.equal(first.messages.length,1);assert.equal(first.messages[0].from,aa);assert.equal(pull().messages.length,1);
 assert.equal(action('voice',{...b,kind:'poll',epoch:bv.epoch,ack:first.messages[0].seq}).messages.length,0);
 assert.equal(action('voice',{...c,kind:'poll',epoch:cv.epoch,ack:0}).messages.length,0);
 assert.ok(!JSON.stringify(action('state',a).room).includes('m=audio'));
 const renewed=action('voice',{...a,kind:'join'});action('voice',{...a,kind:'leave',epoch:av.epoch});
 assert.equal(action('voice',{...a,kind:'poll',epoch:renewed.epoch,ack:0}).epoch,renewed.epoch);
 assert.throws(()=>action('voice',{...a,kind:'poll',epoch:av.epoch}),/vencida/);
 const v=require('../voice.js'),r=rooms.get(a.code);v.prune(r,Date.now()+19000);assert.equal(r.voice.peers.size,0);rooms.clear();
});
test('V0.11: gestures are validated, synchronized and reset between rounds',()=>{
 const a=create(),b=join(a,'B');assert.throws(()=>action('emote',{...a,kind:'wave'}),/activa/);action('ready',{...a,ready:true});action('ready',{...b,ready:true});action('start',a);
 const r=rooms.get(a.code);r.game.starts=Date.now()-1;assert.throws(()=>action('emote',{...a,kind:'unknown'}),/inválido/);
 action('emote',{...a,kind:'wave'});const room=action('state',b).room,p=room.players.find(p=>p.id===room.host);assert.equal(p.emote.kind,'wave');assert.equal(p.emote.until-p.emote.at,2800);assert.throws(()=>action('emote',{...a,kind:'cheer'}),/Espera/);
 r.game.ends=Date.now()-1;tick();action('nextRound',a);tick();assert.equal(r.players[0].emote,null);rooms.clear();
});

test('V1.0: input sequencing rejects stale packets and previous rounds',()=>{
 const {applyMotion}=require('../server'),a=create();action('ready',{...a,ready:true});action('start',a);const r=rooms.get(a.code),p=r.players[0],t=Date.now();r.game.starts=t-1;
 assert.equal(applyMotion(r,p,{x:1,z:0,run:false,seq:10,roundKey:r.game.introAt},t),true);
 assert.equal(applyMotion(r,p,{x:-1,z:0,seq:9,roundKey:r.game.introAt},t+20),false);assert.equal(p.input.x,1);
 assert.equal(applyMotion(r,p,{x:-1,z:0,seq:11,roundKey:r.game.introAt-1},t+20),false);
 assert.equal(applyMotion(r,p,{x:0,z:0,seq:11,roundKey:r.game.introAt},t+20),true);assert.equal(p.input.x,0);
 rooms.clear();
});
test('V1.0: snapshot buffer smooths uneven arrival and rejects old snapshots',()=>{
 const S=require('../public/snapshots.js'),b=[];
 const p=(x,yaw=0)=>({x,z:0,yaw,vx:2,vz:0,speed:2,moving:true});
 assert.equal(S.push(b,1000,p(0,3.1)),true);assert.equal(S.push(b,1100,p(.2,-3.1)),true);assert.equal(S.push(b,1050,p(99)),false);
 assert.ok(Math.abs(S.sample(b,1050).x-.1)<.0001);assert.ok(Math.abs(Math.abs(S.sample(b,1050).yaw)-Math.PI)<.001);
 const last=S.sample(b,2000);assert.ok(Math.abs(last.x-.44)<.001);assert.equal(last.moving,false);
 for(let i=0;i<100;i++)S.push(b,1200+i*50,p(i));assert.ok(b.length<=32);
});
test('V1.0: prediction replays recent input without mutating authoritative pose',()=>{
 const S=require('../public/snapshots.js'),{advance}=require('../public/motion.js'),layout=require('../public/shop-layout.json');
 const base={x:0,z:0,yaw:0,vx:0,vz:0};const out=S.predict(base,1000,1200,[{time:1000,input:{x:1,z:0}}],advance,layout);
 assert.equal(base.x,0);assert.ok(out.x>0&&out.x<.7);
 const after=S.predict(base,1000,9000,[{time:1000,input:{x:1,z:0}}],advance,layout);assert.ok(after.x<1.25);
});
test('V1.0: state revisions monotonic across reads and actions',()=>{
 const a=create(),x=action('state',a).room,y=action('ready',{...a,ready:true}).room,z=action('state',a).room;
 assert.ok(x.revision<y.revision&&y.revision<z.revision);rooms.clear();
});

test('V1.0.1: solo always fills seven positions regardless of chosen role',()=>{
 for(const role of ['cook','waiter','cashier','marketing']){
  const a=create('solo');action('select',{...a,role});action('ready',{...a,ready:true});const r=action('start',a).room;
  assert.equal(r.players.length,7);assert.equal(r.players.filter(p=>p.bot).length,6);assert.equal(r.players.filter(p=>p.role==='cook').length,2);
  assert.equal(r.players.filter(p=>p.role==='waiter').length,2);assert.equal(r.players.filter(p=>p.role==='cashier').length,1);assert.equal(r.players.filter(p=>p.role==='marketing').length,2);assert.equal(r.players.find(p=>p.id===r.you).role,role);rooms.clear();
 }
});
test('V1.0.1: first person camera controls preserve directions and diagonal magnitude',()=>{
 const C=require('../public/camera-controls.js'),eps=.000001;
 for(const yaw of [0,Math.PI/2,Math.PI,3*Math.PI/2,1.234]){
  const f=C.relative(0,-1,yaw),r=C.relative(1,0,yaw),d=C.relative(1,-1,yaw);
  assert.ok(Math.abs(f.x-Math.sin(yaw))<eps&&Math.abs(f.z-Math.cos(yaw))<eps);
  assert.ok(Math.abs(f.x*r.x+f.z*r.z)<eps);assert.ok(Math.abs(Math.hypot(d.x,d.z)-Math.SQRT2)<eps);
 }
 assert.ok(C.relative(1,0,Math.PI).x>.99);assert.ok(C.relative(0,-1,Math.PI).z<-.99);
 assert.ok(C.look(Math.PI,0,100,0).yaw<Math.PI);assert.equal(C.look(0,0,0,99999).pitch,-1.15);
});

test('V1.1: bot management, manual team, repeated characters and authorization',()=>{
 const a=create(),b=join(a,'B');assert.throws(()=>action('bots',{...b,kind:'add',role:'cook',character:'luna'}),/anfitriona/);
 action('bots',{...a,kind:'add',role:'cashier',character:'luna'});let r=action('state',a).room;const bot=r.players.find(p=>p.bot);assert.equal(bot.character,'luna');
 action('bots',{...a,kind:'edit',id:bot.id,role:'marketing',character:'luna'});r=action('state',a).room;assert.equal(r.players.find(p=>p.id===bot.id).role,'marketing');
 action('bots',{...a,kind:'remove',id:bot.id});assert.equal(action('state',a).room.autoBots,false);
 action('bots',{...a,kind:'add',role:'cashier',character:'luna'});action('ready',{...a,ready:true});action('ready',{...b,ready:true});
 r=action('start',a).room;assert.equal(r.players.length,3);assert.equal(r.game.tables.length,10);rooms.clear();
});
test('V1.1: two marketing players have separate challenges and cooldowns',()=>{
 const a=create(),b=join(a,'B'),m=require('../marketing.js');action('select',{...a,role:'marketing'});action('select',{...b,role:'marketing'});action('ready',{...a,ready:true});action('ready',{...b,ready:true});action('start',a);
 const r=rooms.get(a.code),g=r.game,p=r.players.find(x=>x.token===a.token),q=r.players.find(x=>x.token===b.token),now=Date.now();g.starts=now-1;
 Object.assign(p.pos,m.cfg.studio);Object.assign(q.pos,m.cfg.studio);m.interact(r,p,{kind:'dance'},now);m.interact(r,q,{kind:'live'},now);
 assert.equal(g.marketing.sessions[p.id].challenge.keys.length,8);assert.equal(g.marketing.sessions[q.id].challenge.keys.length,12);
 m.interact(r,p,{kind:'cancel'},now);assert.equal(g.marketing.sessions[p.id].challenge,null);assert.ok(g.marketing.sessions[q.id].challenge);
 m.tick(r,now+20000,()=>{});assert.equal(g.marketing.sessions[q.id].challenge,null);rooms.clear();
});
test('V1.1: ten tables, seven safe spawns, cashier behind counter and alcohol-free drinks',()=>{
 const layout=require('../public/shop-layout.json'),svc=require('../service.js'),k=require('../kitchen.js'),{blocked}=require('../public/motion.js');
 assert.equal(svc.cfg.tables.length,10);assert.equal(new Set(svc.cfg.tables.map(t=>t.id)).size,10);assert.ok(svc.cfg.cashier.z<.3);
 for(const arr of Object.values(layout.spawns))for(const [x,z] of arr)assert.ok(!blocked(layout,x,z));
 for(const t of svc.cfg.tables)assert.ok(!blocked(layout,t.serviceX,t.serviceZ));assert.ok(k.config.drinks.includes('Sin alcohol'));
 const a=create();action('ready',{...a,ready:true});action('start',a);const r=rooms.get(a.code);r.game.starts=Date.now()-1;r.game.orders.push({id:333,state:'cook',size:'Pequeño',flavor:'Mango Explosivo',drink:'Sin alcohol',toppings:[],deadline:Date.now()+90000});prepare(a.code,a,333);assert.equal(r.game.orders[0].cup.drink,'Sin alcohol');rooms.clear();
});

test('V1.1.2 difficulty settings are authoritative and persist across selected rounds',()=>{
 const levels=require('../public/difficulties.json');
 for(const level of levels){
  const a=create(),b=join(a,'B');
  assert.throws(()=>action('settings',{...b,start:3,count:2,difficulty:level.id}),/anfitriona/);
  assert.throws(()=>action('settings',{...a,start:3,count:2,difficulty:'invalid'}),/dificultad válida/);
  action('settings',{...a,start:3,count:2,difficulty:level.id});
  action('settings',{...a,start:3,count:2});
  assert.equal(action('state',b).room.settings.difficulty,level.id);
  action('ready',{...a,ready:true});action('ready',{...b,ready:true});action('start',a);
  const r=rooms.get(a.code),g=r.game;
  assert.equal(g.difficulty.id,level.id);assert.equal(g.interval,Math.round(9000*level.interval/1.17));
  assert.equal(g.goal,Math.round(10*level.goal));assert.equal(g.theme.patience,Math.round(100*level.patience));assert.equal(g.theme.toppings,level.maxToppings);
  assert.throws(()=>action('settings',{...a,start:3,count:2,difficulty:'fundador'}),/anfitriona/);
  g.starts=Date.now()-1;g.next=Date.now()-1;tick();assert.ok(g.orders[0].toppings.length<=level.maxToppings);
  g.ends=Date.now()-1;tick();action('nextRound',a);tick();assert.equal(r.game.round,4);assert.equal(r.game.difficulty.id,level.id);
  r.game.ends=Date.now()-1;tick();action('reset',a);assert.equal(r.settings.difficulty,level.id);assert.ok(r.players.filter(p=>p.bot).every(p=>p.ready));rooms.clear();
 }
});
test('V1.1.2 beginner does not break machines even in final round',()=>{
 const a=create();action('settings',{...a,start:8,count:1,difficulty:'egresado'});action('ready',{...a,ready:true});action('start',a);
 const r=rooms.get(a.code),g=r.game,m=require('../marketing.js');g.starts=Date.now()-100;g.nextEvent=Date.now()-1;m.tick(r,Date.now(),()=>{});
 assert.equal(g.broken.filter(Boolean).length,0);assert.ok(g.bonusQueue<=1);assert.equal(g.theme.toppings,1);rooms.clear();
});

test('V1.1.3 FIFO auto assignment to available cooks, no duplicates or unpaid orders',()=>{
 const a=create(),b=join(a,'B'),k=require('../kitchen.js');action('select',{...b,role:'cook'});action('ready',{...a,ready:true});action('ready',{...b,ready:true});action('start',a);
 const r=rooms.get(a.code),g=r.game,now=Date.now(),c=r.players.filter(p=>p.role==='cook');g.starts=now-1;
 const order=(id,state='cook')=>({id,state,size:'Mediano',flavor:'Blue Frozen',drink:'Gin',toppings:[],deadline:now+100000});
 g.orders.push(order(3),order(1),order(2),order(4,'cashier'));k.assign(r,now);
 assert.equal(c[0].prep.orderId,1);assert.equal(c[1].prep.orderId,2);
 assert.equal(g.orders.find(o=>o.id===3).cook,undefined);assert.equal(g.orders.find(o=>o.id===4).cook,undefined);
 k.assign(r,now);assert.equal(c[0].prep.orderId,1);assert.equal(c[1].prep.orderId,2);
 g.orders.find(o=>o.id===1).state='waiter';delete g.orders.find(o=>o.id===1).cook;c[0].prep=null;k.assign(r,now);
 assert.equal(c[0].prep.orderId,3);assert.equal(c[1].prep.orderId,2);rooms.clear();
});
test('V1.1.3 browser navigation goes around obstacles, not through tables',()=>{
 const {createNavigator}=require('../public/navigation.js'),{blocked}=require('../public/motion.js'),layout=require('../public/shop-layout.json');
 const n=createNavigator(layout,blocked),from={x:-15,z:0},to={x:-15,z:3.65};
 assert.ok(!n.line(from,to));const path=n.route(from,to);assert.ok(path.length>1);
 let prev=from;for(const p of path){assert.ok(n.line(prev,p));prev=p;}assert.equal(prev.x,to.x);assert.equal(prev.z,to.z);
});
