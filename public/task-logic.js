/* Personal task readout. Never changes order ownership or server state. */
(function(){
 const labels={cook:'COCINA',waiter:'SERVICIO',cashier:'CAJA',marketing:'MARKETING'};
 function resolveTask(room,now,guide){
  const g=room?.game,p=room?.players?.find(x=>x.id===room.you);
  if(!g||!p||room.phase!=='playing'||now<g.starts||now>=g.ends)return null;
  const base={role:p.role,label:labels[p.role],title:guide?.title||'',detail:'',order:null,table:null,steps:[],status:'',deadline:null,metrics:[]};
  const order=o=>({...base,order:o,table:o.table??null,deadline:o.deadline??null});
  if(p.role==='cook'){
   const v=p.prep,o=g.orders.find(x=>x.id===v?.orderId&&x.state==='cook'&&x.cook===p.id);
   if(!o)return {...base,title:'Esperando comanda',status:'DISPONIBLE',detail:'La caja enviará automáticamente tu siguiente receta.'};
   return {...order(o),status:v.task?'PREPARANDO':'ASIGNADA A TI',title:guide?.title||'Prepara el granizado',steps:[
    {name:o.size,done:v.size===o.size},{name:o.flavor,done:v.flavor===o.flavor},
    {name:o.drink,done:v.drink===o.drink},{name:o.toppings.join(' · ')||'Sin toppings',done:o.toppings.every(x=>v.toppings.includes(x))&&v.toppings.length===o.toppings.length}]};
  }
  if(p.role==='waiter'){
   if(p.delivery){const o=g.orders.find(x=>x.id===p.delivery.orderId&&x.carrier===p.id&&x.state==='carrying');if(o)return {...order(o),status:'EN TU BANDEJA',title:'Entrega en mesa '+o.table,detail:'Lleva el granizado a la mesa indicada.'};}
   const dirty=g.tables.find(x=>x.state==='dirty'&&x.id===g.admin?.cleanTable)||g.tables.find(x=>x.state==='dirty');
   if(dirty)return {...base,table:dirty.id,status:'LIMPIEZA',title:'Limpia mesa '+dirty.id,detail:'Libera la mesa para el siguiente cliente.'};
   const o=g.orders.find(x=>x.state==='waiter'&&x.cup&&!x.carrier);
   if(o)return {...order(o),status:'LISTO PARA RECOGER',title:'Recoge en cocina',detail:'Disponible hasta que una mesera lo recoja.'};
   return {...base,status:'DISPONIBLE',title:'Esperando granizado',detail:'Cuando cocina termine, aquí verás el pedido disponible.'};
  }
  if(p.role==='cashier'){
   const o=g.orders.find(x=>x.state==='cashier'&&x.arrives<=now);
   if(!o)return {...base,status:'DISPONIBLE',title:'Espera al cliente',detail:'Quédate cerca de la caja.'};
   const full=!g.tables.some(t=>t.state==='free');
   return {...order(o),status:full?'MESAS OCUPADAS':o.paymentCheck&&!o.paymentCheck.verified?'VERIFICACIÓN PENDIENTE':'POR COBRAR',title:full?'Espera mesa libre':o.paymentCheck&&!o.paymentCheck.verified?'Resuelve el pago':o.method==='card'?'Cobro con tarjeta':'Cobro en efectivo',metrics:[['Total',o.price],['Recibido',o.method==='cash'?o.tender:null]],detail:full?'Espera a que servicio libere una mesa.':o.paymentCheck&&!o.paymentCheck.verified?'Abre el terminal administrativo.':'Confirma el cobro en la caja.'};
  }
  if(p.role==='marketing'){
   const m=g.marketing||{},u=m.sessions?.[p.id]||{},c=u.challenge;
   return {...base,status:c?'EN DIRECTO':u.next>now?'RECARGANDO':'DISPONIBLE',title:guide?.title||'Crea contenido',detail:c?'Completa la actividad del estudio.':u.next>now?'Próxima publicación en '+Math.ceil((u.next-now)/1000)+' s':'Promociona el local desde el estudio.',metrics:[['Vistas',m.views||0],['Likes',m.likes||0]]};
  }
  return null;
 }
 if(typeof module!=='undefined'&&module.exports)module.exports={resolveTask};else globalThis.FrozenTaskLogic={resolveTask};
})();