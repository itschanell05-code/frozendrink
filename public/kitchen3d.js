import * as T from 'three';
const make=(geo,material,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,material);m.position.set(x,y,z);return m;};
const metal=new T.MeshStandardMaterial({color:0xb7bfc8,roughness:.35,metalness:.55});
const pink=new T.MeshStandardMaterial({color:0xe989b9,roughness:.55});
const white=new T.MeshStandardMaterial({color:0xfff5f8,roughness:.48});
const transparent=new T.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.26,roughness:.22,depthWrite:false,side:T.DoubleSide});
function textSprite(text,color='#ffffff'){
 const c=document.createElement('canvas');c.width=512;c.height=128;const x=c.getContext('2d');x.fillStyle='#362138';x.beginPath();x.roundRect(3,3,506,122,20);x.fill();x.strokeStyle='#f6a9cf';x.lineWidth=4;x.stroke();x.fillStyle=color;x.font='bold 34px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(text,256,65,476);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;const o=new T.Sprite(new T.SpriteMaterial({map:tx,transparent:true,depthWrite:false}));o.scale.set(2,.5,1);return o;
}
function cupModel(){
 const g=new T.Group();
 const shell=make(new T.CylinderGeometry(.135,.095,.34,28,1,true),transparent,0,.17,0);g.add(shell);
 g.add(make(new T.CylinderGeometry(.095,.095,.02,28),white,0,.01,0));
 const rim=make(new T.TorusGeometry(.135,.009,8,28),white,0,.34,0);rim.rotation.x=Math.PI/2;g.add(rim);
 const fillMat=new T.MeshStandardMaterial({color:0xff9dc8,roughness:.48});const fill=make(new T.CylinderGeometry(.126,.093,.31,24),fillMat,0,.16,0);g.add(fill);
 const topping=new T.Group();g.add(topping);for(let i=0;i<6;i++){const m=make(new T.SphereGeometry(.032,10,8),new T.MeshStandardMaterial({color:[0xff527e,0xffd160,0x66dbaa][i%3]}),Math.sin(i*2.4)*.08,.335,Math.cos(i*2.4)*.08);topping.add(m);}
 const straw=make(new T.CylinderGeometry(.011,.011,.23,10),pink,.06,.39,0);straw.rotation.z=-.16;g.add(straw);
 const drip=make(new T.CylinderGeometry(.028,.020,.20,12),fillMat,0,.45,0);g.add(drip);
 return {g,fill,fillMat,topping,straw,drip};
}
export function createKitchen(scene,host,config,send){
 const group=new T.Group();scene.add(group);
 const stations=new Map(config.stations.map(s=>[s.id,s]));
 // Additional functional props are positioned on the existing counter surfaces.
 function box(w,h,d,mat,x,y,z){const o=make(new T.BoxGeometry(w,h,d),mat,x,y,z);o.castShadow=true;group.add(o);return o;}
 for(let i=0;i<3;i++){for(let j=0;j<4;j++){const r=.083+i*.022;const o=make(new T.CylinderGeometry(r,r*.73,.14+i*.035,18,1,true),transparent,1.72+i*.26,1.10+j*.045,-6.53);group.add(o);}}
 for(let i=0;i<9;i++){const x=-2.78+(i%4)*.23,z=-2.93+Math.floor(i/4)*.31;const c=new T.MeshStandardMaterial({color:config.colors[i]||'#d9f6ff',roughness:.32});const b=make(new T.CylinderGeometry(.085,.085,.29,16),c,x,1.19,z);group.add(b);group.add(make(new T.CylinderGeometry(.034,.048,.13,12),c,x,1.38,z));group.add(make(new T.CylinderGeometry(.036,.036,.06,12),metal,x,1.47,z));box(.13,.11,.02,white,x,1.17,z+.084);}
 const bin=make(new T.CylinderGeometry(.31,.25,.66,24,1,true),metal,3.55,.33,-3.65);group.add(bin);group.add(make(new T.CylinderGeometry(.29,.29,.05,24),pink,3.55,.68,-3.65));
 const marker=new T.Mesh(new T.RingGeometry(.47,.55,48),new T.MeshBasicMaterial({color:0xffe275,transparent:true,opacity:.9,side:T.DoubleSide}));marker.rotation.x=-Math.PI/2;marker.position.y=.045;group.add(marker);marker.visible=false;
 const target=new T.Mesh(new T.RingGeometry(.64,.72,48),new T.MeshBasicMaterial({color:0x70f2c5,transparent:true,opacity:.7,side:T.DoubleSide}));target.rotation.x=-Math.PI/2;target.position.y=.04;group.add(target);target.visible=false;
 const markerLabels=new Map();for(const s of config.stations){const l=textSprite(s.kind==='machine'?'M'+(s.index+1)+' · '+s.label:s.label);l.position.set(s.x,s.kind==='machine'?2.70:1.77,s.z);l.visible=false;group.add(l);markerLabels.set(s.id,l);}
 const held=new Map(),readyCups=new Map();
 const hud=document.createElement('div');hud.className='fd-kitchen';hud.hidden=true;host.append(hud);
 let room=null,nearest=null,lastKey='',lastNotice=0;
 const local=p=>p?.prep||null;
 const recipe=p=>room?.game.orders.find(o=>o.id===p?.prep?.orderId);
 const sendAction=(station,value,kind='use')=>send({station,value,kind});
 function suggested(p){const v=p?.prep,o=recipe(p);if(!v||!o)return null;if(!v.size)return 'cups';if(v.overflow||v.size!==o.size||(v.flavor&&v.flavor!==o.flavor)||(v.drink&&v.drink!==o.drink)||v.toppings.some(t=>!o.toppings.includes(t)))return 'trash';if(v.flavor===null)return 'machine'+config.flavors.indexOf(o.flavor);if(!v.drink)return 'drinks';if(o.toppings.some(t=>!v.toppings.includes(t)))return 'toppings';return 'handoff';}
 function choices(s,p){
  if(!s)return [];if(s.kind==='cups')return config.sizes;if(s.kind==='drinks')return config.drinks;if(s.kind==='toppings')return config.toppings;return [];
 }
 function use(key='E'){
  const p=room?.players.find(p=>p.id===room.you);if(!p||p.role!=='cook')return false;
  if(key==='Q'){const trash=stations.get('trash');if(p.pos&&Math.hypot(p.pos.x-trash.x,p.pos.z-trash.z)<=trash.reach+.28)sendAction('trash');else send({kind:'hint',message:'Acércate a la papelera para desechar el vaso.'});return true;}
  if(!nearest){send({kind:'hint',message:'Acércate a una estación iluminada.'});return true;}
  const options=choices(nearest,p);
  if(/^[1-9]$/.test(key)){if(options[Number(key)-1])sendAction(nearest.id,options[Number(key)-1]);return true;}
  if(options.length){hud.querySelector('button')?.focus({preventScroll:true});return true;}
  if(nearest.kind==='machine'&&room.game.broken?.[nearest.index]){sendAction(nearest.id,null,'repair');return true;}
  if(nearest.kind==='machine'&&room.game.stock?.[nearest.index]===0){sendAction(nearest.id,null,'refill');return true;}
  sendAction(nearest.id);return true;
 }
 hud.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!nearest)return;if(b.dataset.refill)sendAction(nearest.id,null,'refill');else if(b.dataset.value!==undefined)sendAction(nearest.id,b.dataset.value);else use();});
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function update(next,avatars,now,active,fpCamera=null){
  room=next;const p=room.players.find(p=>p.id===room.you),a=avatars.get(room.you),pos=a?.root.position;
  nearest=null;let dist=Infinity;
  if(active&&p?.role==='cook'&&pos)for(const s of config.stations){const d=Math.hypot(pos.x-s.x,pos.z-s.z);if(d<=s.reach+.14&&d<dist){nearest=s;dist=d;}}
  const wanted=stations.get(suggested(p));target.visible=false;if(target.visible)target.position.set(wanted.x,.04,wanted.z);
  marker.visible=Boolean(nearest&&window.FrozenHelp?.enabled()!==false);if(nearest)marker.position.set(nearest.x,.045,nearest.z);
  for(const [id,l] of markerLabels)l.visible=Boolean(window.FrozenHelp?.enabled()!==false&&active&&p?.role==='cook'&&(id===wanted?.id||id===nearest?.id));
  hud.hidden=!active||p?.role!=='cook'||(!p.prep&&!nearest);
  if(!hud.hidden){const v=local(p),o=recipe(p),options=choices(nearest,p),stock=nearest?.kind==='machine'?room.game.stock?.[nearest.index]:null;
   const key=JSON.stringify([v?.orderId,v?.size,v?.flavor,v?.drink,v?.toppings,v?.overflow,v?.task?.kind,nearest?.id,stock,wanted?.id,room.game.broken?.[nearest?.index]]);
   if(key!==lastKey){lastKey=key;hud.innerHTML='<strong>'+esc(nearest?.label||wanted?.label||'Cocina Frozen')+'</strong><small>'+(v?.task?'Preparando…':!o?'Selecciona una comanda libre en el panel.':nearest?'Estación al alcance':'Acércate a la siguiente estación.')+'</small>'+
    (options.length?'<div class="fd-options">'+options.map((x,i)=>'<button type="button" data-value="'+esc(x)+'"><b>'+(i+1)+'</b> '+esc(x)+'</button>').join('')+'</div>':nearest?'<button type="button" data-use="1">E · '+(nearest.kind==='machine'?(room.game.broken?.[nearest.index]?'Reparar máquina':stock===0?'Recargar máquina':'Servir granizado'):nearest.kind==='trash'?'Desechar vaso':'Entregar al mostrador')+'</button>':'')+
    (stock!==null&&stock!==undefined?'<small>Capacidad: '+stock+'/'+(room.game.upgrades?.capacity||config.capacity)+'</small><button type="button" data-refill="1">Recargar</button>':'');
   }
  }
  for(const player of room.players){const v=player.prep,avatar=avatars.get(player.id);if(!avatar||!v?.size)continue;let h=held.get(player.id);if(!h){h=cupModel();held.set(player.id,h);scene.add(h.g);}
   const bone=avatar.model.getObjectByName('hand1');if(bone){bone.updateWorldMatrix(true,false);bone.getWorldPosition(h.g.position);h.g.position.y-=.04;}else h.g.position.copy(avatar.root.position).add(new T.Vector3(.22,.86,.12));
   if(fpCamera&&player.id===room.you){h.g.position.set(.32,-.38,-.70).applyMatrix4(fpCamera.matrixWorld);}
   const size=[.78,.90,1.06][config.sizes.indexOf(v.size)]||.9;h.g.scale.setScalar(size);
   const task=v.task;const fi=v.flavor?config.flavors.indexOf(v.flavor):task?.kind==='pour'?task.index:0;
   const amount=task?.kind==='pour'?Math.max(0,Math.min(1,(now-task.start)/(task.end-task.start))):v.fill||0;
   h.fill.visible=amount>.015;h.fill.scale.y=Math.max(.001,amount);h.fill.position.y=.015+.155*amount;h.fillMat.color.set(config.colors[fi]||'#ff9dc8');h.topping.visible=v.toppings.length>0;h.straw.visible=!!v.drink;h.drip.visible=task?.kind==='pour';
  }
  for(const [id,h] of held)if(!room.players.some(p=>p.id===id&&p.prep?.size)){scene.remove(h.g);dispose(h.g);held.delete(id);}
  const ready=room.game.orders.filter(o=>o.state==='waiter'&&o.cup).slice(0,6);
  for(let i=0;i<ready.length;i++){const o=ready[i];let h=readyCups.get(o.id);if(!h){h=cupModel();readyCups.set(o.id,h);scene.add(h.g);}h.g.position.set(-2.55+(i%6)*.72,1.035,-2.53);h.g.scale.setScalar(.85);h.fill.visible=true;h.fillMat.color.set(config.colors[config.flavors.indexOf(o.flavor)]||'#ff9dc8');h.topping.visible=o.toppings.length>0;h.straw.visible=true;h.drip.visible=false;}
  for(const [id,h] of readyCups)if(!ready.some(o=>o.id===id)){scene.remove(h.g);dispose(h.g);readyCups.delete(id);}
 }
 return {update,use,destroy(){hud.remove();}};
}
function dispose(root){root.traverse(o=>{o.geometry?.dispose();if(o.material&&!Array.isArray(o.material)&&![metal,pink,white,transparent].includes(o.material))o.material.dispose();});}
