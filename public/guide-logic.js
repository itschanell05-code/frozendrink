/* Pure contextual guidance. Uses authoritative game state, never changes gameplay. */
(function(){
 const titles={cook:'Cocina',waiter:'Servicio de mesas',cashier:'Caja',marketing:'Marketing'};
 function resolve(room,cfg,now,expanded,pos){
  const g=room?.game,p=room?.players.find(x=>x.id===room.you);
  if(!g||!p||room.phase!=='playing'||now<g.starts||now>=g.ends)return null;
  const where=pos||p.pos||{x:0,z:0},near=s=>s&&Math.hypot(where.x-s.x,where.z-s.z)<=s.reach+.12;
  const ui=(id,title,detail,selector,step,total,key='')=>({id,title,detail,selector,step,total,key,role:titles[p.role]});
  const go=(id,s,title,detail,selector,step,total,key='E')=>({...ui(id,title,detail,near(s)?selector:null,step,total,near(s)?key:'WASD'),target:s?{x:s.x,z:s.z,reach:s.reach,label:s.label||title}:null,arrived:!!near(s)});
  if(p.role==='cook'){
   const k=cfg.kitchen,stations=k.stations,find=id=>stations.find(s=>s.id===id),v=p.prep,o=g.orders.find(o=>o.id===v?.orderId&&o.state==='cook');
   if(!o){const free=g.orders.find(o=>o.state==='cook'&&!o.cook);if(!free)return ui('cook-wait','Espera una comanda de caja','La cajera debe cobrar primero. Cuando llegue un pedido libre, podrás elegirlo.','.fd-ticket-toggle',1,6);
    if(!expanded)return ui('cook-tab','Abre las comandas','Pulsa TAB o toca el encabezado de comandas, abajo a la derecha.','.fd-ticket-toggle',1,6,'TAB');
    return ui('cook-claim','Escoge una comanda','Pulsa Elegir en un pedido libre. Lee su tamaño, sabor, bebida y toppings.','.fd-work [data-claim]:not(:disabled)',1,6,'CLIC');}
   if(v.task)return ui('cook-task','Deja terminar la preparación','Permanece junto a la estación hasta que termine. No vuelvas a servir todavía.',null, v.task.kind==='machine'?3:v.task.kind==='drink'?4:5,6);
   const bad=v.overflow||(v.size&&v.size!==o.size)||(v.flavor&&v.flavor!==o.flavor)||(v.drink&&v.drink!==o.drink)||(v.toppings||[]).some(t=>!o.toppings.includes(t));
   if(bad)return go('cook-trash',find('trash'),'Corrige el vaso','Sigue la señal hasta la papelera y pulsa Q o E para descartar la preparación. Después elige otra comanda.','.fd-kitchen [data-use]',1,6,'Q');
   if(!v.size)return go('cook-cup',find('cups'),'Recoge un vaso '+o.size,'Acércate al dispensador. Selecciona '+o.size+' con el botón o la tecla '+(k.sizes.indexOf(o.size)+1)+'.','.fd-kitchen [data-value="'+o.size+'"]',2,6,String(k.sizes.indexOf(o.size)+1));
   if(!v.flavor){const i=k.flavors.indexOf(o.flavor),s=find('machine'+i);
    if(g.broken?.[i])return go('cook-repair',s,'Repara la máquina','Pulsa E junto al dispensador averiado antes de servir.','.fd-kitchen [data-use]',3,6);
    if(g.stock?.[i]===0)return go('cook-refill',s,'Recarga la máquina','Pulsa Recargar o E y después sirve el sabor.','.fd-kitchen [data-refill]',3,6);
    return go('cook-flavor',s,'Sirve '+o.flavor,'Acércate a la máquina señalada. Pulsa E una sola vez y espera a que se llene.','.fd-kitchen [data-use]',3,6);}
   if(!v.drink)return go('cook-drink',find('drinks'),'Añade '+o.drink,'Selecciona únicamente '+o.drink+'. Puedes pulsar '+(k.drinks.indexOf(o.drink)+1)+' o el botón correspondiente.','.fd-kitchen [data-value="'+o.drink+'"]',4,6,String(k.drinks.indexOf(o.drink)+1));
   const topping=o.toppings.find(t=>!(v.toppings||[]).includes(t));
   if(topping)return go('cook-topping',find('toppings'),'Agrega '+topping,'Pulsa '+(k.toppings.indexOf(topping)+1)+' o su botón. Solo los toppings de la comanda, una vez cada uno.','.fd-kitchen [data-value="'+topping+'"]',5,6,String(k.toppings.indexOf(topping)+1));
   return go('cook-handoff',find('handoff'),'Entrega el granizado',o.toppings.length?'La receta está completa. Pulsa E en el mostrador de entrega.':'Este pedido es sin toppings. No agregues nada más; pulsa E en el mostrador.','.fd-kitchen [data-use]',6,6);
  }
  if(p.role==='waiter'){
   const s=cfg.service,tableTarget=id=>{const t=s.tables.find(t=>t.id===id);return t&&{x:t.serviceX,z:t.serviceZ,reach:1.35,label:'Mesa '+id};};
   if(p.delivery)return go('wait-deliver',tableTarget(p.delivery.table),'Entrega en mesa '+p.delivery.table,'Lleva el vaso al círculo de esa mesa y pulsa E o Entregar granizado. No lo dejes en otra mesa.','.fd-service button',2,3);
   const dirty=g.tables.find(t=>t.state==='dirty');
   if(dirty)return go('wait-clean',tableTarget(dirty.id),'Limpia la mesa '+dirty.id,'Pulsa E junto a la mesa sucia para dejarla disponible para el siguiente cliente.','.fd-service button',3,3);
   const ready=g.orders.find(o=>o.state==='waiter'&&o.cup);
   if(ready)return go('wait-pickup',s.pickup,'Recoge el pedido #'+ready.id,'En el mostrador pulsa E o Recoger granizado. Después sigue la flecha a la mesa asignada.','.fd-service button',1,3);
   return ui('wait-idle','Espera un granizado listo','Puedes consultar las comandas con TAB. La cocina prepara los pedidos y aquí aparecerá la siguiente tarea.','.fd-ticket-toggle',1,3,'TAB');
  }
  if(p.role==='cashier'){
   const s=cfg.service.cashier,o=g.orders.find(o=>o.state==='cashier'&&o.arrives<=now);
   if(!near(s))return go('cash-go',s,'Ve detrás de la caja','Colócate en el círculo del lado de la cajera, no en la fila de clientes.',null,1,3);
   if(!o)return ui('cash-wait','Espera al siguiente cliente','Los clientes llegan automáticamente. Quédate junto a la caja; la comanda aparecerá cuando se acerquen.',null,1,3);
   if(!g.tables.some(t=>t.state==='free'))return ui('cash-full','Espera una mesa libre','Las meseras deben entregar y limpiar antes de poder cobrar otro pedido.',null,1,3);
   if(o.method==='cash'&&!g.upgrades?.autoChange)return ui('cash-change-'+o.id,'Calcula el cambio','Resta el total al efectivo recibido. Escribe el resultado y pulsa Confirmar cambio. El pedido pasará a cocina.','.fd-service input',2,3,'E');
   return ui('cash-confirm-'+o.id,o.method==='card'?'Cobra con tarjeta':'Confirma el cobro','Pulsa E o el botón de cobro. La comanda se envía a cocina y se asigna una mesa.','.fd-service button',3,3,'E');
  }
  if(p.role==='marketing'){
   const s=cfg.marketing,u=g.marketing?.sessions?.[p.id],c=u?.challenge;
   if(c?.kind==='comment')return ui('mkt-comment','Responde el comentario','Lee la pregunta y selecciona la respuesta correcta.','.fd-marketing [data-answer]',2,3,'CLIC');
   if(c)return ui('mkt-rhythm','Sigue el ritmo','Pulsa la flecha indicada cuando llegue a la zona central. También puedes usar WASD o los botones de pantalla.',null,2,3,'↑ ↓ ← →');
   if(u?.next>now)return ui('mkt-cool','Contenido publicado','Espera la recarga del estudio. Las vistas y las promociones ayudan a atraer clientes.',null,3,3);
   const photo=g.orders.some(o=>o.state==='waiter'&&o.cup);
   if(photo&&near(s.photo)&&!near(s.studio))return go('mkt-photo',s.photo,'Fotografía un granizado','Pulsa E o Fotografiar granizado para publicar una foto.','.fd-marketing [data-kind="photo"]',2,3);
   return go('mkt-studio',s.studio,'Crea contenido en Frozen Live','En el estudio elige Grabar TikTok, Transmitir en vivo, Responder comentario o Lanzar promoción. E inicia el baile.','.fd-marketing [data-kind="dance"]:not(:disabled)',1,3);
  }
  return null;
 }
 if(typeof module!=='undefined'&&module.exports)module.exports={resolve};else globalThis.FrozenGuideLogic={resolve};
})();