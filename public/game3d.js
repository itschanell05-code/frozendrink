import * as T from 'three';
import {buildShop} from './shop.js?v=010';
import {createKitchen} from './kitchen3d.js?v=010';
import {createService} from './service3d.js?v=010';
import {createMarketing} from './marketing3d.js?v=090';
import {createEffects} from './effects.js?v=090';
import {makeCharacter} from './avatar-fallback.js?v=011';
import './motion.js?v=010';
const {advance,blocked}=globalThis.FrozenMotion;
const models={luna:'sophia',monie:'mia',tifa:'priya',trixie:'emma',guest:'olivia'};
const roleNames={cook:'Cocinera',waiter:'Mesera',cashier:'Cajera',marketing:'Marketing'};
const clamp=T.MathUtils.clamp, smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const v=(x,y,z)=>new T.Vector3(x,y,z);
export async function createGame(host,initial,onAction){
 const res=await fetch('/shop-layout.json?v=060');if(!res.ok)throw Error('No se pudo cargar el plano');const layout=await res.json();const kRes=await fetch('/kitchen-config.json?v=070');if(!kRes.ok)throw Error('No se pudo cargar la cocina');const kConfig=await kRes.json();const sRes=await fetch('/service-config.json?v=080');if(!sRes.ok)throw Error('No se pudo cargar el servicio');const serviceConfig=await sRes.json();const mRes=await fetch('/marketing-config.json?v=090');if(!mRes.ok)throw Error('No se pudo cargar Marketing');const marketingConfig=await mRes.json();
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.4));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 host.prepend(renderer.domElement);renderer.domElement.setAttribute('aria-label','Establecimiento FrozenDrink en tres dimensiones');
 const scene=new T.Scene();scene.background=new T.Color(0xe9bdd3);scene.fog=new T.FogExp2(0xe9bdd3,.012);
 const camera=new T.PerspectiveCamera(43,1,.1,100),target=v(0,0,0);
 scene.add(new T.HemisphereLight(0xfff0f8,0xbba3b3,2.0));
 const sun=new T.DirectionalLight(0xfff0e4,3);sun.position.set(9,19,13);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-15,right:15,top:14,bottom:-14,near:1,far:45});sun.shadow.normalBias=.045;sun.shadow.bias=-.0003;scene.add(sun);
 const fill=new T.DirectionalLight(0xf3d1fa,1.0);fill.position.set(-8,10,-7);scene.add(fill);
 const ground=new T.Mesh(new T.PlaneGeometry(160,160),new T.MeshStandardMaterial({color:0xdcb6cd,roughness:.92}));ground.rotation.x=-Math.PI/2;ground.position.y=-.44;ground.receiveShadow=true;scene.add(ground);
 const shop=buildShop(scene,layout);const kitchen=createKitchen(scene,host,kConfig,d=>onAction(d));const service=createService(scene,host,serviceConfig,kConfig,d=>onAction(d));const marketing=createMarketing(scene,host,marketingConfig,d=>onAction(d));const effects=createEffects(host);const tint=new T.Color(initial.game.theme?.color||'#f3b5d7'),sunTint=new T.Color(initial.game.round===6?'#ff7c91':'#fff0e4');
 // Actual world-space order display: a live texture attached to the player's work station.
 const boardCanvas=document.createElement('canvas');boardCanvas.width=768;boardCanvas.height=384;const boardCtx=boardCanvas.getContext('2d');
 const boardTex=new T.CanvasTexture(boardCanvas);boardTex.colorSpace=T.SRGBColorSpace;
 const boardMat=new T.SpriteMaterial({map:boardTex,transparent:true,depthTest:true,depthWrite:false});
 const board=new T.Sprite(boardMat);board.scale.set(3.25,1.625,1);scene.add(board);let boardKey='';
 function updateBoard(now){
  const self=room.players.find(p=>p.id===room.you),station=layout.stations.find(s=>s.role===self?.role);if(!station){board.visible=false;return;}
  board.visible=room.phase==='playing'&&now>=room.game.starts;
  const orders=room.game.orders.filter(o=>o.state===self.role&&(!o.cook||o.cook===self.id)),first=orders.find(o=>o.id===self.prep?.orderId)||orders[0],second=orders.find(o=>o!==first),remaining=first?Math.max(0,Math.ceil((first.deadline-now)/1000)):0;
  board.position.set(station.x,2.65,station.z);
  const key=JSON.stringify([self.role,first,second,remaining,orders.length,Math.ceil(Math.max(0,room.game.nextPromo-now)/1000)]);if(key===boardKey)return;boardKey=key;
  const c=boardCtx;c.clearRect(0,0,768,384);c.fillStyle='#301729ed';c.beginPath();c.roundRect(12,12,744,360,36);c.fill();c.strokeStyle='#ffc4e3';c.lineWidth=5;c.stroke();
  c.fillStyle='#ff9fd2';c.font='bold 27px Arial';c.fillText(station.label.toUpperCase(),38,57,692);
  c.fillStyle='#fff7fc';c.font='bold 39px Arial';c.fillText(self.role==='marketing'?'FROZEN LIVE':first?'#'+first.id+' '+first.flavor:'Sin comandas',38,120,692);
  c.font='25px Arial';c.fillStyle='#f5d3e6';c.fillText(first?first.size+' • '+(first.drink||'')+' • '+first.toppings.join(', '):self.role==='marketing'?'Publica una promoción':'Esperando pedidos',38,167,692);
  c.fillStyle=remaining>15?'#9ce8c3':'#ffb18d';c.font='bold 30px Arial';c.fillText(first?remaining+' s restantes':self.role==='marketing'?'Pulsa E para publicar':'Todo al día',38,218,692);
  c.fillStyle='#ffc0e1';c.font='24px Arial';c.fillText(second?'Siguiente: #'+second.id+' '+second.flavor:orders.length+' pedidos pendientes',38,264,692);
  c.fillStyle='#d74b98';c.beginPath();c.roundRect(38,291,692,54,16);c.fill();c.fillStyle='#fff';c.font='bold 26px Arial';c.fillText('E  ·  '+(self.role==='marketing'?'PUBLICAR':self.role==='cook'?'ESTACIONES DE COCINA':self.role==='cashier'?'COBRAR':'ENTREGAR'),58,328,650);boardTex.needsUpdate=true;
 }

 const overlay=document.createElement('div');overlay.className='fd-cinema';overlay.innerHTML='<div class="fd-letterbox top"></div><div class="fd-letterbox bottom"></div><div class="fd-cinema-copy"><span>FROZEN DRINK • TEMPORADA 01</span><strong></strong><small></small></div>';host.append(overlay);
 const nameLayer=document.createElement('div');nameLayer.className='fd-names';host.append(nameLayer);
 const avatars=new Map(),keys=new Set();let room=initial,offset=(room.game.serverNow||Date.now())-Date.now(),dead=false,frame=0,last=performance.now(),shadowCounter=0,selected=false;
 function makeAvatar(p){
  const character=makeCharacter(models[p.character]||'sophia'),root=new T.Group(),model=character.root;
  const b=new T.Box3().setFromObject(model),size=b.getSize(v(0,0,0)),center=b.getCenter(v(0,0,0)),scale=1.68/Math.max(size.y,.01);
  const centered=new T.Group();centered.add(model);model.position.x-=center.x;model.position.y-=b.min.y;model.position.z-=center.z;centered.scale.setScalar(scale);root.add(centered);
  model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=false;}});
  const ring=new T.Mesh(new T.RingGeometry(.27,.35,32),new T.MeshBasicMaterial({color:p.id===room.you?0xffffff:0xef64a8,side:T.DoubleSide,transparent:true,opacity:.75}));ring.rotation.x=-Math.PI/2;ring.position.y=.035;root.add(ring);scene.add(root);
  root.position.set(p.pos?.x||0,0,p.pos?.z||0);
  const tag=document.createElement('span');tag.className='fd-name'+(p.id===room.you?' self':'');tag.textContent=p.name+(p.bot?' · BOT':'');nameLayer.append(tag);
  const a={root,model,character,centered,ring,tag,p,phase:Math.random()*6,pred:{...p.pos},received:performance.now()};avatars.set(p.id,a);return a;
 }
 function reconcile(next){room=next;offset=(next.game.serverNow||Date.now())-Date.now();for(const p of next.players){const a=avatars.get(p.id)||makeAvatar(p);a.p=p;a.received=performance.now();}for(const [id,a] of avatars){if(!next.players.some(p=>p.id===id)){scene.remove(a.root);dispose(a.root);a.tag.remove();avatars.delete(id);}}}
 reconcile(initial);
 const me=()=>room.players.find(p=>p.id===room.you);
 function motion(){const active=room.phase==='playing'&&Date.now()+offset>=room.game.starts;let x=0,z=0;if(active&&!marketing.locked()){x=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);z=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0);}return {x,z,run:keys.has('ShiftLeft')||keys.has('ShiftRight')};}
 function keydown(e){if(e.target?.matches?.('input,textarea,select,[contenteditable=true]'))return;const danceKey={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right'}[e.code];if(danceKey&&marketing.locked()){e.preventDefault();if(!e.repeat)marketing.use(danceKey);return;}if(/^(Key[WASDEFQ]|Arrow|Shift|Digit[1-8])/.test(e.code)){e.preventDefault();keys.add(e.code);}if(!e.repeat&&['KeyR','KeyT','KeyG'].includes(e.code)){e.preventDefault();onAction({emote:{KeyR:'dance',KeyT:'wave',KeyG:'cheer'}[e.code]});return;}if(!e.repeat){const key=e.code==='KeyE'?'E':e.code==='KeyF'?'F':e.code==='KeyQ'?'Q':/^Digit[1-8]$/.test(e.code)?e.code.slice(-1):null;if(key&&!marketing.use(key)&&!kitchen.use(key)&&!service.use(key)&&key==='E')onAction();}}
 function keyup(e){keys.delete(e.code);}const clear=()=>keys.clear();window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
 const touch=document.createElement('div');touch.className='fd-touch';for(const [key,label] of [['KeyW','↑'],['KeyA','←'],['KeyS','↓'],['KeyD','→'],['KeyE','E']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-label',key==='KeyE'?'Interactuar':label);b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(key==='KeyE'){if(!marketing.use('E')&&!kitchen.use('E')&&!service.use('E'))onAction();}else if(marketing.locked()){marketing.use(({KeyW:'up',KeyA:'left',KeyS:'down',KeyD:'right'})[key]);}else keys.add(key);};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys.delete(key);touch.append(b);}host.append(touch);
 function resize(){const w=host.clientWidth,h=host.clientHeight;if(w&&h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}}const ro=new ResizeObserver(resize);ro.observe(host);resize();
 const camshots=[
  {p:v(13,7,18),a:v(3,1.8,5),to:v(7,4.6,12),at:v(4,1.7,7)},
  {p:v(7,4.6,12),a:v(4,1.7,7),to:v(10,9,1),at:v(-3,1.1,-5)},
  {p:v(10,9,1),a:v(-3,1.1,-5),to:v(3.4,3.2,-.1),at:v(-3,1,-4.4)},
  {p:v(3.4,3.2,-.1),a:v(-3,1,-4.4),to:v(0,22,19),at:v(0,0,0)}
 ];
 function cinematic(t){
  let i=t<3?0:t<6?1:t<10?2:3;const bounds=[0,3,6,10,15];const shot=camshots[i],u=smooth((t-bounds[i])/(bounds[i+1]-bounds[i]));camera.position.copy(shot.p).lerp(shot.to,u);target.copy(shot.a).lerp(shot.at,u);camera.lookAt(target);
  const title=t<3?'FROZEN DRINK':t<6?'Que se encienda la tienda':t<10?'El equipo Frozen':t<12?(room.game.roundName||'FrozenDrink'):String(Math.max(1,Math.ceil(15-t)));
  const subtitle=t<3?'Una nueva jornada comienza':t<6?'Ocho sabores • Una sola misión':t<10?room.players.map(p=>p.name+' · '+roleNames[p.role]).join('  /  '):t<12?'RONDA '+String(room.game.round).padStart(2,'0'): '¡ABRIMOS, REINAS!';
  overlay.classList.add('visible');overlay.querySelector('strong').textContent=title;overlay.querySelector('small').textContent=subtitle;
 }
 function update(){
  if(dead)return;frame=requestAnimationFrame(update);const n=performance.now(),dt=Math.min(.05,(n-last)/1000);last=n;if(document.hidden)return;
  const now=Date.now()+offset,g=room.game,t=now/1000,elapsed=Math.max(0,(now-g.introAt)/1000),active=room.phase==='playing'&&now>=g.starts;
  shop.update(t,smooth((elapsed-3)/2),active,g.stock,g.broken,g.upgrades);if(g.theme){scene.background.lerp(tint,.015);scene.fog.color.copy(scene.background);fill.color.lerp(tint,.02);sun.color.lerp(sunTint,.025);}updateBoard(now);
  for(const a of avatars.values()){
   const p=a.p.pos;if(!p)continue;const self=a.p.id===room.you,blend=1-Math.exp(-dt*(self?16:12));let pose=p;
   if(self&&active){
    const input=motion(),pred=a.pred;if(!Number.isFinite(pred.x)||Math.hypot(pred.x-p.x,pred.z-p.z)>2.8)Object.assign(pred,p);
    // Predict on the very first rendered frame after a key event, never wait for a network request.
    pred.speedFactor=g.upgrades?.speed||1;advance(pred,input,dt,layout);
    // Correct gradually against the server snapshot, with a short bounded extrapolation.
    const lag=Math.min(.17,.055+(n-a.received)/1000),serverX=p.x+(p.vx||0)*lag,serverZ=p.z+(p.vz||0)*lag;
    const sx=blocked(layout,serverX,p.z)?p.x:serverX,sz=blocked(layout,sx,serverZ)?p.z:serverZ;
    const ex=sx-pred.x,ez=sz-pred.z,err=Math.hypot(ex,ez),held=Math.hypot(input.x,input.z)>.01;
    const sameDirection=!held||input.x*(p.vx||0)+input.z*(p.vz||0)>0.2;
    const correction=err>(held?.23:.045)?Math.min(1,dt*(held?(sameDirection?3.6:1.0):8),dt*(held?1.35:2.6)/Math.max(err,.001)):0;
    if(!blocked(layout,pred.x+ex*correction,pred.z))pred.x+=ex*correction;if(!blocked(layout,pred.x,pred.z+ez*correction))pred.z+=ez*correction;
    pose=pred;a.root.position.x=pred.x;a.root.position.z=pred.z;
   }else{if(self)Object.assign(a.pred,p);a.root.position.x=T.MathUtils.lerp(a.root.position.x,p.x,blend);a.root.position.z=T.MathUtils.lerp(a.root.position.z,p.z,blend);}
   const angle=Math.atan2(Math.sin(pose.yaw-a.root.rotation.y),Math.cos(pose.yaw-a.root.rotation.y));a.root.rotation.y+=angle*(1-Math.exp(-dt*14));
   const voiceLevel=window.FrozenVoice?.level(a.p.id)||0;const gesture=active&&a.p.emote?.until>now?a.p.emote.kind:null;const work=active?a.p.prep?.task?.kind:null;a.tag.classList.toggle('fd-speaking',voiceLevel>.075);
   a.character.animate(t+a.phase,active&&pose.moving,pose.run,active?(pose.speed||0):0,Boolean(a.p.prep?.size||a.p.delivery),active&&g.marketing?.challenge?.owner===a.p.id&&['dance','live'].includes(g.marketing.challenge.kind),{voice:voiceLevel,gesture,work});a.ring.material.opacity=self?.85:.35;
  }
  kitchen.update(room,avatars,now,active);service.update(room,avatars,now,active);marketing.update(room,avatars,now,active);effects.update(room,avatars.get(room.you),now,active);
  if(elapsed<15&&room.phase==='playing')cinematic(elapsed);else{
   const first=!selected;selected=true;overlay.classList.toggle('visible',elapsed<15.8&&room.phase==='playing');if(elapsed<15.8){overlay.querySelector('strong').textContent='¡ABRIMOS, REINAS!';overlay.querySelector('small').textContent='';}
   const a=avatars.get(room.you),p=a?.root.position||v(0,0,0),wide=camera.aspect<1.1?1.25:1;
   const aim=v(p.x*.28,0,p.z*.22),desired=v(aim.x,22*wide,aim.z+19*wide);
   camera.position.lerp(desired,first?1:1-Math.exp(-dt*3));target.lerp(aim,first?1:1-Math.exp(-dt*3));if(active&&g.round===6&&g.event?.type==='breakdown'&&now-g.event.at<750&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){const a=(1-(now-g.event.at)/750)*.12;camera.position.x+=Math.sin(t*31)*a;camera.position.z+=Math.cos(t*27)*a;}camera.lookAt(target);
  }
  camera.updateMatrixWorld();
  for(const a of avatars.values()){
   const p=a.root.position.clone().add(v(0,1.94,0)).project(camera);a.tag.style.transform='translate(-50%,-50%) translate('+((p.x*.5+.5)*host.clientWidth)+'px,'+((-p.y*.5+.5)*host.clientHeight)+'px)';a.tag.hidden=elapsed<6||p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1;
  }
  if(++shadowCounter%7===0)renderer.shadowMap.needsUpdate=true;renderer.render(scene,camera);
 }
 update();
 return {update:reconcile,motion,destroy(){if(dead)return;dead=true;cancelAnimationFrame(frame);ro.disconnect();window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);kitchen.destroy();service.destroy();marketing.destroy();effects.destroy();dispose(scene);renderer.dispose();renderer.domElement.remove();overlay.remove();nameLayer.remove();touch.remove();}};
}
function dispose(root){const gs=new Set(),ms=new Set(),ts=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){ms.add(m);for(const val of Object.values(m))if(val?.isTexture)ts.add(val);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());}
