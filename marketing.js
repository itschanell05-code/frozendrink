'use strict';
const cfg=require('./public/marketing-config.json');
const fail=message=>{throw Object.assign(Error(message),{status:400});};
const close=(p,s)=>p.pos&&Math.hypot(p.pos.x-s.x,p.pos.z-s.z)<=s.reach+.28;
const isActive=(r,now)=>r.phase==='playing'&&now>=r.game.starts&&now<r.game.ends;
function init(g){
 const level=g.difficulty||{patience:1,maxToppings:3,eventInterval:1};const base=cfg.rounds[g.round-1];g.theme={...base,patience:Math.round(base.patience*level.patience),toppings:Math.min(base.toppings,level.maxToppings)};g.marketing={views:0,likes:0,followers:0,posts:0,viral:0,live:0,comments:0,promoUntil:0,last:null,sessions:{},next:0};
 g.event={label:g.theme.label,description:g.theme.desc,serial:0,type:'opening',at:g.starts,until:g.starts+6500};
 g.broken=Array(8).fill(false);g.nextEvent=g.starts+Math.round(24000*level.eventInterval);g.bonusUntil=0;g.specialOrders=0;g.bonusQueue=0;g.nextBonus=0;
}
function announce(g,type,label,description,now,duration=5500){g.event={type,label,description,serial:g.event.serial+1,at:now,until:now+duration};}
function personal(g,id){return g.marketing.sessions[id]||(g.marketing.sessions[id]={challenge:null,next:0,last:null});}
function reward(g,kind,hits,total,now,id){const u=personal(g,id);
 const m=g.marketing,ratio=hits/Math.max(1,total),viral=ratio>=.875&&total>=4,mult=[4,8].includes(g.round)?2:1;
 const views=Math.round((kind==='photo'?180:kind==='promo'?220:kind==='comment'?130:100+hits*115)*mult*(g.upgrades?.views||1)*(g.admin?.campaignUntil>now?1.25:1));
 m.views+=views;m.likes+=Math.floor(views*.16);m.followers+=Math.floor(views*.035);m.posts+=kind==='dance'||kind==='photo'||kind==='promo'?1:0;
 if(kind==='live')m.live++;if(kind==='comment')m.comments++;if(viral)m.viral++;
 g.views=m.views;g.score+=Math.round(views/12);
 m.last={kind,hits,total,views,viral,at:now,owner:id};u.last=m.last;u.challenge=null;u.next=now+(kind==='comment'?6500:12000);g.nextPromo=u.next;
 // Cap marketing demand so a viral video doesn't flood the limited four-table shop.
 const count=viral?3:ratio>=.5?1:0;g.bonusQueue=Math.min(g.difficulty?.bonusCap??4,g.bonusQueue+count*mult);
 if(viral)announce(g,'viral','¡VIDEO VIRAL!','+'+views+' vistas · nuevos clientes en camino',now);
}
function interact(r,p,d,now=Date.now()){
 if(!isActive(r,now)||p.role!=='marketing')fail('Solo Marketing puede utilizar el estudio durante la ronda.');
 const g=r.game,m=g.marketing,u=personal(g,p.id),c=u.challenge;
 if(d.kind==='cancel'){if(c?.owner===p.id){u.challenge=null;u.next=now+2000;}return;}
 if(d.kind==='beat'){
  if(!c||c.owner!==p.id||!['dance','live'].includes(c.kind))fail('No hay grabación activa.');
  if(!close(p,cfg.studio))fail('Vuelve al estudio.');
  const index=Number(d.index);if(index!==c.index||!cfg.keys.includes(d.key))return;
  const target=c.start+c.index*c.beat;
  if(now<target-320)return;
  if(now>target+530)return;
  const correct=d.key===c.keys[c.index];if(correct)c.hits++;
  c.feedback=correct?'perfect':'miss';c.feedbackAt=now;c.index++;
  if(c.index>=c.keys.length)reward(g,c.kind,c.hits,c.keys.length,now,p.id);
  return;
 }
 if(d.kind==='reply'){
  if(!c||c.owner!==p.id||c.kind!=='comment'||!close(p,cfg.studio))fail('No hay comentario activo.');
  const answer=Number(d.answer);if(!Number.isInteger(answer)||answer<0||answer>2)fail('Respuesta inválida.');
  reward(g,'comment',answer===cfg.comments[c.question].correct?1:0,1,now,p.id);return;
 }
 if(c)fail('Termina la actividad actual.');
 if(now<u.next)fail('El estudio está recargando.');
 if(d.kind==='photo'){
  if(!close(p,cfg.photo))fail('Acércate al mostrador de entrega.');
  if(!g.orders.some(o=>o.state==='waiter'&&o.cup))fail('Necesitas un granizado preparado en el mostrador.');
  reward(g,'photo',1,1,now,p.id);return;
 }
 if(!close(p,cfg.studio))fail('Acércate al estudio Frozen Live.');
 if(d.kind==='promo'){
  if(m.promoUntil>now)fail('Ya hay una promoción activa.');
  m.promoUntil=now+25000;reward(g,'promo',1,1,now,p.id);announce(g,'promo','PROMOCIÓN FROZEN','10% de descuento en nuevas comandas durante 25 s',now);return;
 }
 if(d.kind==='comment'){u.challenge={owner:p.id,kind:'comment',question:Math.floor(Math.random()*cfg.comments.length),start:now,end:now+12000};return;}
 if(d.kind==='dance'||d.kind==='live'){
  const count=d.kind==='live'?12:8,beat=g.round>=6?780:920,keys=Array.from({length:count},()=>cfg.keys[Math.floor(Math.random()*4)]);
  u.challenge={owner:p.id,kind:d.kind,keys,start:now+1800,beat,index:0,hits:0,feedback:'',feedbackAt:0};p.input=null;return;
 }
 fail('Actividad no disponible.');
}
function tick(r,now,makeOrder){
 const g=r.game,m=g.marketing;
 for(const [id,u] of Object.entries(m.sessions)){const c=u.challenge;if(!c)continue;
  const p=r.players.find(p=>p.id===id);
  if(!p||!close(p,cfg.studio)){u.challenge=null;u.next=now+2000;}
  else if(c.kind==='comment'){if(now>c.end)reward(g,'comment',0,1,now,id);}
  else{
   while(c.index<c.keys.length&&now>c.start+c.index*c.beat+530){c.index++;c.feedback='miss';c.feedbackAt=now;}
   if(c.index>=c.keys.length)reward(g,c.kind,c.hits,c.keys.length,now,id);
  }
 }
 if(g.bonusQueue>0&&now>=g.nextBonus&&g.orders.length<12){makeOrder(g);g.bonusQueue--;g.nextBonus=now+2600;}
 if(now<g.nextEvent)return;g.nextEvent=now+Math.round((g.round>=6?22000:30000)*(g.difficulty?.eventInterval||1));
 const type=g.theme.event;
 if(['breakdown','kombat','final'].includes(type)){
  const avail=g.broken.map((v,i)=>v?-1:i).filter(i=>i>=0);
  if(avail.length&&g.broken.filter(Boolean).length<Math.min(g.round===8?2:1,g.difficulty?.breakdowns??2)){const i=avail[Math.floor(Math.random()*avail.length)];g.broken[i]=true;announce(g,'breakdown','¡MÁQUINA AVERIADA!', 'Máquina '+(i+1)+' · acércate y pulsa reparar',now);}
 }
 if(['rush','party','kombat','final'].includes(type)){g.bonusQueue=Math.min(g.difficulty?.bonusCap??4,g.bonusQueue+2);g.bonusUntil=now+12000;if(type!=='kombat'&&type!=='final')announce(g,'rush','¡HORA PICO!','Oleada de clientes · bonus de entrega activo',now);}
 if(type==='special'){g.specialOrders=2;announce(g,'special','RECETAS ESPECIALES','Los próximos pedidos llevan hasta '+(g.difficulty?.maxToppings??3)+' toppings',now);}
 if(type==='viral'){g.bonusQueue=Math.min(g.difficulty?.bonusCap??4,g.bonusQueue+2);announce(g,'viral','FROZEN ES TENDENCIA','Más clientes y doble alcance de publicaciones',now);}
 if(type==='welcome')announce(g,'welcome','¡VAMOS, EQUIPO!','Mantén las comandas al día',now);
}
function bot(r,p,now){const u=personal(r.game,p.id);if(now<u.next||u.challenge||!close(p,cfg.studio))return;reward(r.game,'dance',5,8,now,p.id);}
module.exports={cfg,init,interact,tick,bot,close,announce};
