import * as T from 'three';
export function createAdmin(scene,host,cfg,send){
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const money=n=>'$'+Number(n||0).toLocaleString('es-CO');
 const labels={cups:'Vasos',mix:'Granizado',drinks:'Bebidas',toppings:'Toppings',clean:'Limpieza de mesas',campaign:'Presupuesto de publicidad'};
 const open=document.createElement('button');open.type='button';open.className='fd-admin-open';open.hidden=true;host.append(open);
 const panel=document.createElement('aside');panel.className='fd-admin';panel.hidden=true;panel.setAttribute('aria-label','Terminal administrativo Frozen');panel.innerHTML='<header><div><small>FROZEN / POS ADMIN</small><h2>Control del local</h2></div><button data-close aria-label="Cerrar terminal">×</button></header><div class="fd-admin-finance"></div><nav><button data-tab="payments">Pagos</button><button data-tab="stock">Inventario</button><button data-tab="tables">Mesas</button><button data-tab="orders">Comandas</button><button data-tab="requests">Solicitudes</button></nav><div class="fd-admin-content"></div><footer></footer>';host.append(panel);
 const request=document.createElement('div');request.className='fd-admin-request';request.hidden=true;host.append(request);
 // A small fixed in-world monitor identifies the administrative terminal.
 const cv=document.createElement('canvas');cv.width=512;cv.height=256;const ctx=cv.getContext('2d');ctx.fillStyle='#231a2b';ctx.fillRect(0,0,512,256);ctx.strokeStyle='#f8a5d6';ctx.lineWidth=8;ctx.strokeRect(8,8,496,240);ctx.fillStyle='#a8fbd8';ctx.font='bold 30px Arial';ctx.fillText('FROZEN / POS',28,58);ctx.fillStyle='#fff3fb';ctx.font='bold 40px Arial';ctx.fillText('ADMIN',28,126);ctx.font='24px Arial';ctx.fillText('M · Terminal',28,192);
 const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;const sign=new T.Mesh(new T.PlaneGeometry(.95,.475),new T.MeshBasicMaterial({map:tex,toneMapped:false,side:T.DoubleSide}));sign.position.set(cfg.cashier.x,1.60,-.22);sign.rotation.y=Math.PI;scene.add(sign);
 let room=null,near=false,active=false,shown=false,tab='payments',last=0,key='',reqKey='',lastNotice=0,errorMessage='';
 function show(v){shown=!!v&&near&&active;panel.hidden=!shown;open.setAttribute('aria-expanded',String(shown));if(shown&&document.pointerLockElement)document.exitPointerLock();key='';}
 open.onclick=()=>show(!shown);
 function button(label,kind,id='',extra='',disabled=false){return '<button type="button" data-kind="'+esc(kind)+'" data-id="'+esc(id)+'" data-extra="'+esc(extra)+'" '+(disabled?'disabled':'')+'>'+esc(label)+'</button>';}
 async function action(kind,d={}){const result=await send({admin:true,kind,...d});if(result?.ok===false){errorMessage=result.error;lastNotice=performance.now()+4500;panel.querySelector('footer').textContent=errorMessage;}else{errorMessage='';lastNotice=0;}key='';}
 panel.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled||!near||!active)return;if(b.hasAttribute('data-close')){show(false);return;}if(b.dataset.tab){tab=b.dataset.tab;key='';return;}const kind=b.dataset.kind,id=Number(b.dataset.id);if(kind==='restock')action(kind,{key:b.dataset.extra});else if(kind==='verify')action(kind,{id,answer:Number(b.dataset.extra)});else if(kind)action(kind,{id});});
 request.addEventListener('click',e=>{const b=e.target.closest('[data-request]');if(!b||b.disabled||!active)return;action('request',{request:b.dataset.request});});
 function use(){if(!active||room?.players.find(p=>p.id===room.you)?.role!=='cashier')return false;if(!near){send({kind:'hint',message:'Acércate detrás de la caja para abrir el terminal.'});return true;}show(!shown);return true;}
 function update(next,pos,now,isActive){
  room=next;active=isActive;const g=next.game,a=g.admin,p=next.players.find(x=>x.id===next.you);near=!!(active&&p?.role==='cashier'&&pos&&Math.hypot(pos.x-cfg.cashier.x,pos.z-cfg.cashier.z)<=cfg.cashier.reach+.12);
  if(!near&&shown)show(false);open.hidden=!near||!a;request.hidden=!active||!a||p?.role==='cashier';
  if(!active||!a)return;
  const n=performance.now();if(n-last<180)return;last=n;
  const low=Object.values(a.stock).filter(s=>s.remaining<=s.low).length,waiting=g.orders.find(o=>o.state==='cashier'&&o.arrives<=now&&o.paymentCheck&&!o.paymentCheck.verified),alerts=low+a.requests.length+(waiting?1:0);
  if(near){const t='M · Administración'+(alerts?' · '+alerts+' avisos':'');if(open.textContent!==t)open.textContent=t;}
  if(!request.hidden){
   const kinds=p.role==='cook'?['cups','mix','drinks','toppings'].filter(k=>a.stock[k].remaining<=a.stock[k].low):p.role==='marketing'?['campaign']:p.role==='waiter'&&g.tables.some(t=>t.state==='dirty')?['clean']:[];
   const k=JSON.stringify([kinds,a.requests.filter(q=>q.by===p.id).map(q=>q.kind),a.campaignUntil>now]);if(k!==reqKey){reqKey=k;request.innerHTML=kinds.map(k=>'<button type="button" data-request="'+k+'" '+(a.requests.some(q=>q.by===p.id&&q.kind===k)||k==='campaign'&&a.campaignUntil>now?'disabled':'')+'>'+esc('Solicitar '+labels[k])+'</button>').join('');}request.hidden=!kinds.length;
  }
  if(!shown)return;
  const f=g.finance||{},available=Math.max(0,a.opening+(f.sales||0)+(f.tips||0)-(f.costs||0)),o=g.orders.find(x=>x.state==='cashier'&&x.arrives<=now);
  const sig=JSON.stringify([tab,a,g.tables,g.orders.map(x=>[x.id,x.state,x.cook,x.deadline,x.priority,x.assisted,x.paymentCheck?.verified]),f,o?.id,Math.floor(now/1000)]);if(sig===key)return;key=sig;
  panel.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)));
  panel.querySelector('.fd-admin-finance').innerHTML=[['Presupuesto',available],['Ventas',f.sales],['Propinas',f.tips],['Gastos',f.costs],['Reembolsos',f.refunds]].map(([l,v])=>'<div><small>'+l+'</small><b>'+money(v)+'</b></div>').join('');
  let html='';
  if(tab==='payments'){
   if(!o)html='<p>Esperando al siguiente cliente. Puedes administrar el inventario mientras tanto.</p>';
   else {const c=o.paymentCheck;html='<div class="fd-admin-card"><small>CLIENTE · #'+o.id+'</small><h3>'+esc(o.flavor)+'</h3><b>'+money(o.price)+'</b>'+(c&&!c.verified?'<h4>'+esc(c.label)+'</h4><p>'+esc(c.prompt)+'</p>'+(c.type==='split'?'<p>Efectivo '+money(c.cash)+' · Tarjeta '+money(c.card)+'</p>':'')+c.options.map((t,i)=>button(t,'verify',o.id,i)).join(''):'<p>'+(c?'Verificación completada. ':'')+'Cobra desde la caja registradora.</p>')+'</div>';}
   const urgent=g.orders.filter(o=>!o.assisted&&o.deadline>now&&o.deadline-now<=35000);html+='<h3>Atención al cliente</h3>'+(urgent.length?urgent.map(o=>'<div class="fd-admin-row"><span>#'+o.id+' · '+Math.ceil((o.deadline-now)/1000)+' s</span>'+button('Atender · $500','assist',o.id,'',available<500)+'</div>').join(''):'<p>No hay clientes próximos a vencer.</p>');
  }else if(tab==='stock'){
   html=Object.entries(a.stock).map(([k,s])=>'<div class="fd-admin-card"><div class="fd-admin-row"><b>'+esc(s.label)+'</b><span>'+s.remaining+'/'+s.capacity+'</span></div><div class="fd-admin-bar"><i class="'+(s.remaining<=s.low?'low':'')+'" style="width:'+(100*s.remaining/s.capacity)+'%"></i></div>'+button('Reponer · '+money(Math.ceil(s.price*(s.capacity-s.remaining)/s.capacity)),'restock','',k,s.remaining===s.capacity||available<Math.ceil(s.price*(s.capacity-s.remaining)/s.capacity))+'</div>').join('')+'<p>Reposiciones de emergencia: '+a.emergency+' · Gastos de suministros '+money(a.supplyCost)+'</p>';
  }else if(tab==='tables'){
   const state={free:'Libre',occupied:'Ocupada',drinking:'Consumiendo',dirty:'Sucia'};html='<p>Elige una mesa libre para el próximo cobro o da prioridad a una mesa sucia.</p><div class="fd-admin-tables">'+g.tables.map(t=>'<button data-kind="'+(t.state==='free'?'table':'clean')+'" data-id="'+t.id+'" class="'+t.state+'" '+(!['free','dirty'].includes(t.state)?'disabled':'')+'><b>'+t.id+'</b><span>'+state[t.state]+'</span><small>'+(a.tableChoice===t.id?'Elegida':a.cleanTable===t.id?'Prioridad':'')+'</small></button>').join('')+'</div>';
  }else if(tab==='orders'){
   const q=g.orders.filter(x=>x.state==='cook'&&!x.cook).sort((a,b)=>Number(!!b.priority)-Number(!!a.priority)||a.id-b.id);html='<p>Solo se cambia el orden de las comandas pendientes. Las recetas que ya están en preparación no se interrumpen.</p>'+(q.length?q.map(o=>'<div class="fd-admin-row"><div>#'+o.id+' · '+esc(o.flavor)+'<small>'+Math.max(0,Math.ceil((o.deadline-now)/1000))+' s</small></div>'+button(o.priority?'Prioritaria':'Priorizar','priority',o.id,'',o.priority||now-a.lastPriority<5000)+'</div>').join(''):'<p>No hay comandas pendientes de asignación.</p>');
  }else{
   html='<div class="fd-admin-card"><b>Publicidad Frozen Live</b><p>+25% de vistas durante 25 s.</p>'+button(a.campaignUntil>now?'Campaña activa':'Aprobar · $2.500','campaign','','',available<2500||a.campaignUntil>now)+'</div>'+(a.requests.length?a.requests.map(q=>'<div class="fd-admin-card"><b>'+esc(q.name)+'</b><p>'+esc(labels[q.kind]||q.kind)+'</p><div class="fd-admin-row">'+(a.stock[q.kind]?button('Reponer','restock','',q.kind,a.stock[q.kind].remaining===a.stock[q.kind].capacity):q.kind==='campaign'?button('Aprobar','campaign','','',a.campaignUntil>now||available<2500):'<span>Selecciona una mesa sucia en Mesas.</span>')+button('Descartar','dismiss',q.id)+'</div></div>').join(''):'<p>No hay solicitudes del equipo.</p>');
  }
  panel.querySelector('.fd-admin-content').innerHTML=html;panel.querySelector('footer').textContent=lastNotice>performance.now()?errorMessage:a.last?.message||'Terminal disponible · M para cerrar';
 }
 return {update,use,destroy(){open.remove();panel.remove();request.remove();scene.remove(sign);sign.geometry.dispose();sign.material.dispose();tex.dispose();}};
}
