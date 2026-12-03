const {test}=require('node:test');const assert=require('node:assert/strict');const {action,rooms,tick}=require('../server');
function create(mode='online'){const a=action('create',{name:'Luna',mode});return {code:a.room.code,token:a.token};}function join(c,n){const a=action('join',{code:c.code,name:n});return {code:c.code,token:a.token};}
test('five players, unique avatars, role limits, host start, higher pressure and game workflow',()=>{const a=create();const all=[a,...['B','C','D','E'].map(n=>join(a,n))];let r=action('state',a).room;assert.equal(r.players.length,5);assert.equal(new Set(r.players.map(p=>p.character)).size,5);assert.equal(r.players.filter(p=>p.role==='cook').length,2);assert.throws(()=>join(a,'F'),/llena/);assert.throws(()=>action('select',{...all[0],role:'waiter'}),/completo/);assert.throws(()=>action('select',{...a,character:r.players[1].character}),/ocupado/);assert.throws(()=>action('start',all[1]),/anfitriona/);assert.throws(()=>action('start',a),/listas/);for(const p of all)action('ready',{...p,ready:true});r=action('start',a).room;assert.equal(r.game.interval,2600);assert.equal(r.game.goal,34);assert.equal(action('state',all[3]).room.phase,'playing');assert.ok(!JSON.stringify(r).includes(a.token));const g=rooms.get(a.code).game;g.starts=Date.now()-1;g.next=Date.now()-1;tick();const id=g.orders[0].id;assert.throws(()=>action('work',{...all[0],id}),/estado/);const byrole=k=>all.find((_,i)=>r.players[i].role===k);action('work',{...byrole('cashier'),id});action('work',{...byrole('cook'),id});action('work',{...byrole('waiter'),id});assert.equal(g.served,1);g.ends=Date.now()-1;tick();assert.equal(action('state',a).room.phase,'finished');assert.equal(action('reset',a).room.phase,'lobby');rooms.clear();});
test('solo fills vacant roles with bots and normal pressure',()=>{const a=create('solo');action('select',{...a,role:'marketing',character:'trixie'});action('ready',{...a,ready:true});const r=action('start',a).room;assert.equal(r.players.length,4);assert.equal(r.players.filter(p=>p.bot).length,3);assert.equal(r.game.interval,4000);assert.equal(r.game.goal,22);rooms.clear();});
test('two cooks plus missing role filled by bots without exceeding capacity',()=>{const a=create();const b=join(a,'B');action('select',{...b,role:'cook'});action('ready',{...a,ready:true});action('ready',{...b,ready:true});const r=action('start',a).room;assert.equal(r.players.length,5);assert.equal(r.game.interval,2600);rooms.clear();});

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
