import * as T from 'three';
const arrow={up:'↑',left:'←',down:'↓',right:'→'};
const labels={dance:'Grabar TikTok',live:'Transmitir en vivo',comment:'Responder comentario',promo:'Lanzar promoción',photo:'Fotografiar granizado'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const near=(p,s)=>p&&Math.hypot(p.x-s.x,p.z-s.z)<=s.reach+.12;
const fmt=n=>Number(n||0).toLocaleString('es-CO');
export function createMarketing(scene,host,cfg,send){
 const ring=new T.Mesh(new T.RingGeometry(.58,.69,48),new T.MeshBasicMaterial({color:0xf695e8,side:T.DoubleSide,transparent:true,opacity:.9}));ring.rotation.x=-Math.PI/2;ring.position.y=.05;scene.add(ring);ring.visible=false;
 const confetti=new T.Group();scene.add(confetti);const cg=new T.PlaneGeometry(.11,.06),colors=[0xf85aaa,0xffd56d,0x80e8d1,0xd3b0ff];const cm=colors.map(color=>new T.MeshBasicMaterial({color,side:T.DoubleSide}));for(let i=0;i<48;i++){const o=new T.Mesh(cg,cm[i%4]);confetti.add(o);}confetti.visible=false;
 const lamp=new T.PointLight(0xff4bac,0,4,2);lamp.position.set(7.9,2.15,-5.4);scene.add(lamp);
 const panel=document.createElement('div');panel.className='fd-marketing';panel.hidden=true;host.append(panel);
 const event=document.createElement('div');event.className='fd-event-banner';event.hidden=true;event.setAttribute('role','status');host.append(event);
 const challenge=document.createElement('div');challenge.className='fd-rhythm';challenge.hidden=true;challenge.innerHTML='<div class="fd-rhythm-head"><span class="fd-live-dot">● FROZEN LIVE</span><button data-kind="cancel" aria-label="Cancelar grabación">✕</button></div><div class="fd-rhythm-title"></div><div class="fd-beats"></div><div class="fd-beat-track"><div></div><i></i></div><div class="fd-rhythm-result"></div><div class="fd-rhythm-buttons">'+['left','up','down','right'].map(k=>'<button data-beat="'+k+'">'+arrow[k]+'</button>').join('')+'</div><small>Presiona cuando la flecha llegue a la zona central</small>';host.append(challenge);
 const beatEls=challenge.querySelector('.fd-beats'),fill=challenge.querySelector('.fd-beat-track>div'),result=challenge.querySelector('.fd-rhythm-result');
 let room=null,atStudio=false,atPhoto=false,active=false,lastKey='',lastEvent=-1,lastBeat='',lastSent='',now=0;
 const self=()=>room?.players.find(p=>p.id===room.you);
 const own=()=>room?.game.marketing?.sessions?.[room.you]?.challenge||null;
 const rhythm=()=>{const c=own();return c&&['dance','live'].includes(c.kind)?c:null;};
 function act(d){send({marketing:true,...d});}
 function use(key){
  if(!active||self()?.role!=='marketing')return false;
  const c=rhythm();if(c&&arrow[key]){const target=c.start+c.index*c.beat;if(now>=target-320&&now<=target+530){const id=c.start+':'+c.index;if(lastSent!==id){lastSent=id;act({kind:'beat',index:c.index,key});}}return true;}
  if(own())return true;
  if(key==='E'||key==='F'){if(atStudio)act({kind:'dance'});else if(atPhoto)act({kind:'photo'});else send({kind:'hint',message:'Acércate al estudio o al mostrador.'});return true;}
  return false;
 }
 panel.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.dataset.answer!==undefined)act({kind:'reply',answer:Number(b.dataset.answer)});else if(b.dataset.kind)act({kind:b.dataset.kind});});
 challenge.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.beat)use(b.dataset.beat);else if(b.dataset.kind==='cancel')act({kind:'cancel'});});
 function update(next,avatars,time,isActive){
  if(room?.game.introAt!==next.game.introAt){lastEvent=-1;lastKey='';lastBeat='';lastSent='';}room=next;now=time;active=isActive;const g=room.game,m=g.marketing;if(!m)return;const p=self(),pos=avatars.get(room.you)?.root.position;
  const show=active&&p?.role==='marketing';atStudio=near(pos,cfg.studio);atPhoto=near(pos,cfg.photo);const c=own(),d=rhythm(),u=m.sessions?.[room.you]||{next:0,last:null};
  lamp.intensity=active&&Object.values(m.sessions||{}).some(x=>x.challenge)?2.8+Math.sin(now*.005)*.55:0;
  const age=(now-(m.last?.at||0))/1000;confetti.visible=active&&!!m.last?.viral&&age>=0&&age<2.8;if(confetti.visible){confetti.children.forEach((o,i)=>{const a=i*2.399,vel=.8+(i%8)*.12;o.position.set(cfg.studio.x+Math.cos(a)*age*vel,1.6+age*(2.3+i%4*.18)-age*age*1.1,cfg.studio.z+Math.sin(a)*age*vel);o.visible=o.position.y>.05;o.rotation.set(age*3+i,age*4+i*.4,age*2);});}
  ring.visible=show&&!c;const target=atPhoto?cfg.photo:cfg.studio;ring.position.set(target.x,.05,target.z);
  event.hidden=!active||!g.event||now<g.event.at||now>=g.event.until;
  if(!event.hidden&&lastEvent!==g.event.serial){lastEvent=g.event.serial;event.innerHTML='<small>EVENTO DE RONDA</small><strong>'+esc(g.event.label)+'</strong><span>'+esc(g.event.description)+'</span>';event.classList.remove('fd-pop');void event.offsetWidth;event.classList.add('fd-pop');}
  panel.hidden=!show||!!d;challenge.hidden=!show||!d;
  if(show&&!d){
   const cool=Math.max(0,Math.ceil((u.next-now)/1000)),promo=Math.max(0,Math.ceil((m.promoUntil-now)/1000)),key=JSON.stringify([atStudio,atPhoto,c,u.last,m.views,m.likes,m.followers,m.posts,m.live,m.comments,m.viral,!!(u.last&&now-u.last.at<16000),cool,promo,g.orders.some(o=>o.state==='waiter'&&o.cup)]);
   if(key!==lastKey){lastKey=key;let body='<div class="fd-mkt-head"><small>FROZEN SOCIAL CLUB</small><strong>Marketing Studio</strong></div><div class="fd-mkt-stats"><div><b>'+fmt(m.views)+'</b>Vistas</div><div><b>'+fmt(m.likes)+'</b>Likes</div><div><b>'+fmt(m.followers)+'</b>Seguidores</div></div>';
    if(c?.kind==='comment'){const q=cfg.comments[c.question];body+='<p class="fd-comment">'+esc(q.question)+'</p>'+q.answers.map((a,i)=>'<button data-answer="'+i+'">'+esc(a)+'</button>').join('')+'<button data-kind="cancel">Cancelar</button>';}
    else {body+='<small>'+(cool?'Recargando · '+cool+' s':atStudio?'Estudio disponible':atPhoto?'Mostrador de fotografías':'Acércate al estudio rosa o al mostrador')+'</small><div class="fd-mkt-actions">'+['dance','live','comment','promo','photo'].map(k=>'<button data-kind="'+k+'" '+(cool||(k==='photo'?!atPhoto||!g.orders.some(o=>o.state==='waiter'&&o.cup):!atStudio)||(k==='promo'&&promo)?'disabled':'')+'>'+labels[k]+'</button>').join('')+'</div>';}
    if(promo)body+='<small>Descuento del 10 % activo · '+promo+' s</small>';
    if(u.last&&now-u.last.at<16000)body+='<div class="fd-mkt-result">'+(u.last.viral?'¡VIRAL! ':labels[u.last.kind]+' · ')+'+'+fmt(u.last.views)+' vistas</div>';
    panel.innerHTML=body;
   }
  }
  if(show&&d){
   const target=d.start+d.index*d.beat,delta=target-now,key=d.start+':'+d.index+':'+d.hits+':'+d.feedback;
   challenge.querySelector('.fd-rhythm-title').textContent=d.kind==='live'?'LIVE DANCE SESSION':'TIKTOK CHALLENGE';
   if(key!==lastBeat){lastBeat=key;beatEls.innerHTML=d.keys.slice(d.index,d.index+4).map((k,i)=>'<div class="'+(i===0?'current':'')+'">'+arrow[k]+'</div>').join('');}
   fill.style.width=Math.max(0,Math.min(100,50-delta/d.beat*50))+'%';
   challenge.classList.toggle('fd-hit-window',delta<=320&&delta>=-530);
   result.textContent=now<d.start-320?'Prepárate · '+Math.max(1,Math.ceil((d.start-now)/1000)):d.hits+'/'+d.keys.length+' aciertos'+(now-d.feedbackAt<500?(d.feedback==='perfect'?' · ¡PERFECTO!':' · Fallo'):'');
  }
 }
 return {update,use,locked:()=>!!own(),rhythm:()=>!!rhythm(),destroy(){panel.remove();event.remove();challenge.remove();}};
}
