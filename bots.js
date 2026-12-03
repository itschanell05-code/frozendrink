'use strict';
const layout=require('./public/shop-layout.json'),{blocked,advance}=require('./public/motion.js');
const kitchen=require('./kitchen.js'),service=require('./service.js'),marketing=require('./marketing.js');
const step=.5,minX=Math.ceil((layout.bounds.minX+.28)/step)*step,minZ=Math.ceil((layout.bounds.minZ+.28)/step)*step,NX=Math.floor((layout.bounds.maxX-.28-minX)/step)+1,NZ=Math.floor((layout.bounds.maxZ-.28-minZ)/step)+1;
const nodes=Array.from({length:NX*NZ},(_,i)=>({x:minX+i%NX*step,z:minZ+Math.floor(i/NX)*step}));
const walkable=nodes.map(p=>!blocked(layout,p.x,p.z));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function line(a,b){const n=Math.ceil(dist(a,b)/.12);for(let i=0;i<=n;i++){const t=i/Math.max(1,n);if(blocked(layout,a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t))return false;}return true;}
function nearest(p){let best=-1,d=Infinity;for(let i=0;i<nodes.length;i++){if(!walkable[i])continue;const dd=dist(p,nodes[i]);if(dd<d&&line(p,nodes[i])){best=i;d=dd;}}return best;}
function route(from,to){
 if(line(from,to))return [{x:to.x,z:to.z}];
 const start=nearest(from),end=nearest(to);if(start<0||end<0)return [];
 const open=new Set([start]),cost=new Map([[start,0]]),parents=new Map(),closed=new Set();
 while(open.size){let at=-1,best=Infinity;for(const i of open){const f=cost.get(i)+dist(nodes[i],nodes[end]);if(f<best){best=f;at=i;}}if(at===end){const out=[{x:to.x,z:to.z}];for(let i=end;i!==start;i=parents.get(i))out.unshift(nodes[i]);out.unshift(nodes[start]);let a=from;const smooth=[];while(out.length){let i=out.length-1;while(i>0&&!line(a,out[i]))i--;a=out[i];smooth.push(a);out.splice(0,i+1);}return smooth;}
 open.delete(at);closed.add(at);const x=at%NX,z=Math.floor(at/NX);
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){const xx=x+dx,zz=z+dz;if(xx<0||xx>=NX||zz<0||zz>=NZ)continue;const k=zz*NX+xx;if(!walkable[k]||closed.has(k)||!line(nodes[at],nodes[k]))continue;const c=cost.get(at)+Math.hypot(dx,dz)*step;if(c<(cost.get(k)??Infinity)){cost.set(k,c);parents.set(k,at);open.add(k);}}
 }return [];
}
function stop(p,dt){advance(p.pos,{x:0,z:0},dt,layout);}
function walk(p,target,dt,now){
 const key=target.x+':'+target.z;
 if(dist(p.pos,target)<.40){stop(p,dt);p.nav=null;return true;}
 if(!p.nav||p.nav.key!==key||now>=p.nav.retry){p.nav={key,points:route(p.pos,target),retry:now+2000};}
 while(p.nav.points.length&&dist(p.pos,p.nav.points[0])<.20)p.nav.points.shift();
 const next=p.nav.points[0];if(!next){stop(p,dt);return false;}
 const dx=next.x-p.pos.x,dz=next.z-p.pos.z,l=Math.hypot(dx,dz)||1;
 advance(p.pos,{x:dx/l,z:dz/l,run:true},dt,layout);return false;
}
const station=id=>kitchen.config.stations.find(s=>s.id===id);
function plan(r,p,now){
 const g=r.game;
 if(p.role==='cook'){
  let v=p.prep,o=g.orders.find(o=>o.id===v?.orderId&&o.cook===p.id&&o.state==='cook');
  if(!o){p.prep=null;o=g.orders.find(o=>o.state==='cook'&&!o.cook);if(!o)return null;kitchen.claim(g,p,o.id);v=p.prep;}
  if(v.task)return {target:station(v.task.station),wait:true};
  let id,value,kind='use';
  if(!v.size){id='cups';value=o.size;}else if(!v.flavor){const i=kitchen.config.flavors.indexOf(o.flavor);id='machine'+i;if(g.broken?.[i])kind='repair';else if(!g.stock[i])kind='refill';}
  else if(!v.drink){id='drinks';value=o.drink;}else if(o.toppings.some(t=>!v.toppings.includes(t))){id='toppings';value=o.toppings.find(t=>!v.toppings.includes(t));}else id='handoff';
  return {target:station(id),act:()=>kitchen.interact(r,p,{station:id,value,kind},now)};
 }
 if(p.role==='cashier'){const o=g.orders.find(o=>o.state==='cashier'&&o.arrives<=now);return {target:service.cfg.cashier,act:o&&g.tables.some(t=>t.state==='free')?()=>service.interact(r,p,{kind:'checkout',id:o.id,change:o.tender-o.price},now):null};}
 if(p.role==='waiter'){
  if(p.delivery){const t=service.cfg.tables.find(t=>t.id===p.delivery.table);if(t)return {target:{x:t.serviceX,z:t.serviceZ},act:()=>service.interact(r,p,{kind:'deliver'},now)};}
  const dirty=g.tables.find(t=>t.state==='dirty');if(dirty){const t=service.cfg.tables.find(t=>t.id===dirty.id);return {target:{x:t.serviceX,z:t.serviceZ},act:()=>service.interact(r,p,{kind:'clean',table:t.id},now)};}
  const o=g.orders.find(o=>o.state==='waiter');return {target:service.cfg.pickup,act:o?()=>service.interact(r,p,{kind:'pickup',id:o.id},now):null};
 }
 const i=r.players.filter(x=>x.role==='marketing').indexOf(p);return {target:i===1?{x:7.9,z:-3.6}:marketing.cfg.studio,act:()=>marketing.bot(r,p,now)};
}
function tick(r,p,now,dt){
 try{const a=plan(r,p,now);if(!a?.target){stop(p,dt);return;}if(a.wait){stop(p,dt);return;}if(walk(p,a.target,dt,now)&&a.act&&now>=(p.nextBotAction||0)){p.nextBotAction=now+650;a.act();}}catch{p.nextBotAction=now+800;stop(p,dt);}
}
module.exports={route,tick,line};
