import * as T from 'three';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const money=n=>'$'+Number(n||0).toLocaleString('es-CO');
const v=(x,y,z)=>new T.Vector3(x,y,z);
function person(id){
 const root=new T.Group(),skin=[0xefbf9c,0xbd845f,0xe4a783,0x96674d][id%4],shirt=[0x64b7c9,0xe59ac1,0x8670bd,0xe9bb73,0x8ebd99][id%5];
 const mesh=(geo,c,x,y,z,parent=root)=>{const o=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,roughness:.7}));o.position.set(x,y,z);o.castShadow=parent===root;parent.add(o);return o;};
 mesh(new T.CapsuleGeometry(.18,.36,5,12),shirt,0,.99,0);mesh(new T.SphereGeometry(.15,16,12),skin,0,1.46,0);const hair=mesh(new T.SphereGeometry(.155,16,12),[0x34232b,0x65402d,0xbaa064][id%3],0,1.53,-.025);hair.scale.set(1,.72,1);
 const legs=[],arms=[];for(const side of [-1,1]){const l=new T.Group();l.position.set(side*.095,.69,0);root.add(l);mesh(new T.CapsuleGeometry(.077,.47,5,10),0x36384d,0,-.28,0,l);mesh(new T.CapsuleGeometry(.075,.10,4,10),0xf5e8e7,0,-.60,.045,l);legs.push(l);
 const a=new T.Group();a.position.set(side*.22,1.14,0);root.add(a);mesh(new T.CapsuleGeometry(.045,.28,4,10),skin,0,-.18,0,a);arms.push(a);}
 return {root,legs,arms};
}
function cup(color){const g=new T.Group();const m=new T.Mesh(new T.CylinderGeometry(.115,.078,.27,20),new T.MeshStandardMaterial({color,roughness:.35}));m.position.y=.14;g.add(m);const lid=new T.Mesh(new T.CylinderGeometry(.12,.12,.025,20),new T.MeshStandardMaterial({color:0xffffff}));lid.position.y=.28;g.add(lid);const straw=new T.Mesh(new T.CylinderGeometry(.01,.01,.20,8),new T.MeshStandardMaterial({color:0xf5a0ce}));straw.position.set(.035,.36,0);g.add(straw);return g;}
function dispose(o){o.traverse(n=>{n.geometry?.dispose();n.material?.dispose();});o.removeFromParent();}
function path(points,u){const lengths=points.slice(1).map((p,i)=>p.distanceTo(points[i]));let d=clamp(u,0,1)*lengths.reduce((a,b)=>a+b,0);for(let i=0;i<lengths.length;i++){if(d<=lengths[i]||i===lengths.length-1)return points[i].clone().lerp(points[i+1],clamp(d/Math.max(.01,lengths[i]),0,1));d-=lengths[i];}return points.at(-1).clone();}
export function createService(scene,host,cfg,kConfig,send){
 const people=new Map(),held=new Map(),dirty=new Map();
 const ring=new T.Mesh(new T.RingGeometry(.50,.61,48),new T.MeshBasicMaterial({color:0x70e5ff,side:T.DoubleSide,transparent:true,opacity:.9}));ring.rotation.x=-Math.PI/2;ring.position.y=.045;scene.add(ring);ring.visible=false;
 const panel=document.createElement('div');panel.className='fd-kitchen fd-service';panel.hidden=true;host.append(panel);
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let room=null,live=false,near=false,mode='',selectedOrder=null,table=null,lastKey='';
 function act(d){send({service:true,...d});}
 function use(key='E'){
  if(!room||!live)return false;const p=room.players.find(p=>p.id===room.you);if(!['cashier','waiter'].includes(p?.role))return false;
  if(key!=='E'&&key!=='F')return true;
  if(!near){send({kind:'hint',message:'Acércate al círculo azul.'});return true;}
  if(mode==='cash'){if(selectedOrder?.paymentCheck&&!selectedOrder.paymentCheck.verified){send({kind:'hint',message:'Pulsa M para verificar el pago en el terminal.'});return true;}if(selectedOrder?.method==='card'||room.game.upgrades?.autoChange)act({kind:'checkout',id:selectedOrder.id});else panel.querySelector('input')?.focus({preventScroll:true});}
  else if(mode==='pickup'&&selectedOrder)act({kind:'pickup',id:selectedOrder.id});
  else if(mode==='deliver')act({kind:'deliver'});else if(mode==='clean'&&table)act({kind:'clean',table:table.id});
  return true;
 }
 panel.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!near||!live||b.disabled)return;if(mode==='cash'&&selectedOrder){const change=panel.querySelector('input')?.value;act({kind:'checkout',id:selectedOrder.id,change});}else use();});
 panel.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input')){e.preventDefault();panel.querySelector('button')?.click();}});
 function update(next,avatars,now,active,fpCamera=null){
  room=next;live=active;const g=room.game,p=room.players.find(x=>x.id===room.you),pos=avatars.get(room.you)?.root.position;
  const queued=g.customers.filter(c=>c.state==='queue'||c.state==='arriving');
  for(const c of g.customers){let a=people.get(c.id);if(!a){a=person(c.id);people.set(c.id,a);scene.add(a.root);}const dt=(now-c.at)/1000,idx=Math.max(0,queued.findIndex(q=>q.id===c.id)),q=v(5.5+Math.floor(idx/8)*.75,0,2.1+idx%8*.92),entrance=v(4.8,0,11.7),s=cfg.tables.find(t=>t.id===c.table);
   const seat=s?v(s.x+.92,.0,s.z):q,service=s?v(s.serviceX,0,s.serviceZ):q;let dest=q;
   if(c.state==='arriving')dest=path([entrance,v(4.8,0,3.2),q],dt/3.2);
   else if(c.state==='seating')dest=path([v(5.5,0,2.1),v(.55,0,3.65),v(.55,0,service.z),service,seat],dt/((c.travel||3200)/1000));
   else if(c.state==='seated'||c.state==='drinking')dest=seat;
   else if(c.state==='leaving')dest=path([seat,service,v(.55,0,service.z),v(.55,0,11.1),entrance],dt/((c.travel||3200)/1000));
   const dx=dest.x-a.root.position.x,dz=dest.z-a.root.position.z,walking=['arriving','seating','leaving'].includes(c.state);
   if(walking&&Math.hypot(dx,dz)>.025)a.root.rotation.y=Math.atan2(dx,dz);else if(c.state==='seated'||c.state==='drinking')a.root.rotation.y=-Math.PI/2;
   a.root.position.copy(dest);const seated=c.state==='seated'||c.state==='drinking';a.root.position.y=seated?-.22:0;
   for(let i=0;i<2;i++){a.legs[i].rotation.x=seated?-1.2:walking?Math.sin(now*.009+i*Math.PI)*.36:0;a.arms[i].rotation.x=walking?-Math.sin(now*.009+i*Math.PI)*.25:c.state==='drinking'&&i===1?-.7:0;}
  }
  for(const [id,a] of people)if(!g.customers.some(c=>c.id===id)){dispose(a.root);people.delete(id);}
  for(const t of g.tables){const s=cfg.tables.find(x=>x.id===t.id);if(t.state==='dirty'&&!dirty.has(t.id)){const o=cup(0xe9b5d0);o.position.set(s.x+.18,.86,s.z);o.rotation.z=.7;scene.add(o);dirty.set(t.id,o);}else if(t.state!=='dirty'&&dirty.has(t.id)){dispose(dirty.get(t.id));dirty.delete(t.id);}}
  for(const player of room.players){if(!player.delivery)continue;const a=avatars.get(player.id);if(!a)continue;let o=held.get(player.id);if(!o){o=cup(kConfig.colors[kConfig.flavors.indexOf(player.delivery.cup.flavor)]||'#f58abd');held.set(player.id,o);scene.add(o);}const bone=a.hand;if(bone){bone.updateWorldMatrix(true,false);bone.getWorldPosition(o.position);o.position.y-=.035;}else o.position.copy(a.root.position).add(v(.2,.8,.1));if(fpCamera&&player.id===room.you)o.position.set(.32,-.38,-.70).applyMatrix4(fpCamera.matrixWorld);}
  for(const [id,o] of held)if(!room.players.some(p=>p.id===id&&p.delivery)){dispose(o);held.delete(id);}
  panel.classList.toggle('fd-cashier',p?.role==='cashier');panel.hidden=!active||!['cashier','waiter'].includes(p?.role);ring.visible=false;if(panel.hidden||!pos){near=false;return;}
  mode='';table=null;selectedOrder=null;let target=null;
  if(p.role==='cashier'){mode='cash';selectedOrder=g.orders.find(o=>o.state==='cashier'&&o.arrives<=now);target=cfg.cashier;}
  else if(p.delivery){mode='deliver';table=cfg.tables.find(t=>t.id===p.delivery.table);if(table)target={x:table.serviceX,z:table.serviceZ,reach:1.35};}
  else {selectedOrder=g.orders.find(o=>o.state==='waiter'&&o.cup&&!o.carrier);const dirtyTable=g.tables.find(t=>t.state==='dirty'&&t.id===g.admin?.cleanTable)||g.tables.find(t=>t.state==='dirty');if(dirtyTable){mode='clean';table=cfg.tables.find(t=>t.id===dirtyTable.id);target={x:table.serviceX,z:table.serviceZ,reach:1.35};}else if(selectedOrder){mode='pickup';target=cfg.pickup;}}
  near=!!target&&Math.hypot(pos.x-target.x,pos.z-target.z)<=target.reach+.12;ring.visible=false;if(target)ring.position.set(target.x,.045,target.z);
  if(p.role==='waiter')panel.hidden=!near||!mode;
  const key=JSON.stringify([mode,selectedOrder?.id,table?.id,near,p.delivery?.orderId,g.upgrades?.autoChange,selectedOrder?.paymentCheck?.verified]);if(key===lastKey)return;lastKey=key;
  let html='<strong>'+({cash:'Caja registradora',deliver:'Entrega · Mesa '+table?.id,clean:'Limpiar mesa '+table?.id,pickup:'Mostrador de entrega'}[mode]||'Servicio Frozen')+'</strong><small>'+(near?'Estás en la estación':'Sigue el círculo azul')+'</small>';
  if(mode==='cash'&&selectedOrder){const o=selectedOrder;html+='<div class="fd-pos-order">#'+o.id+' · '+esc(o.flavor)+' · '+esc(o.size)+'</div><div class="fd-pos-money"><div><small>TOTAL A COBRAR</small><strong>'+money(o.price)+'</strong></div><div><small>'+(o.method==='cash'?'EFECTIVO RECIBIDO':'TARJETA')+'</small><strong>'+(o.method==='cash'?money(o.tender):'✓')+'</strong></div></div>';if(o.paymentCheck&&!o.paymentCheck.verified)html+='<small>'+esc(o.paymentCheck.label)+' · Pulsa M para verificar</small>';else if(o.method==='cash'&&!g.upgrades?.autoChange)html+='<input type="number" min="0" inputmode="numeric" placeholder="Cambio a devolver" '+(!near?'disabled':'')+'>';if(o.method==='cash'&&g.upgrades?.autoChange)html+='<small>Cambio calculado: '+money(o.tender-o.price)+'</small>';html+='<button '+(!near||o.paymentCheck&&!o.paymentCheck.verified?'disabled':'')+'>'+(o.method==='cash'?(g.upgrades?.autoChange?'E · Cobro y cambio automático':'Confirmar cambio'):'E · Cobrar tarjeta')+'</button>';}
  else if(mode==='deliver'||mode==='clean'||mode==='pickup')html+='<button '+(!near?'disabled':'')+'>'+({deliver:'E · Entregar granizado',clean:'E · Limpiar mesa',pickup:'E · Recoger granizado'}[mode])+'</button>';
  else html+='<small>Esperando clientes o pedidos listos.</small>';
  const prior=panel.querySelector('input')?.value,oldId=panel.dataset.order;panel.innerHTML=html;panel.dataset.order=String(selectedOrder?.id||'');const inp=panel.querySelector('input');if(inp&&oldId===panel.dataset.order&&prior!==undefined)inp.value=prior;
 }
 return {update,use,destroy(){panel.remove();}};
}
