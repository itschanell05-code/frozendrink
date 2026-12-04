import * as T from 'three';
import {buildShop} from './shop.js?v=110';
import {createKitchen} from './kitchen3d.js?v=114';
import {createService} from './service3d.js?v=115';
import {createMarketing} from './marketing3d.js?v=111';
import {createGuide} from './guide3d.js?v=114';
import {createTaskPanel} from './task-panel.js?v=115';
import {createAdmin} from './admin3d.js?v=115';
import {createEffects} from './effects.js?v=110';
import {makeCharacter} from './avatar-fallback.js?v=100rc1';
import './motion.js?v=010';
import './snapshots.js?v=100rc1';
import './camera-controls.js?v=101';
const cameraControls=globalThis.FrozenCamera;
const snapshots=globalThis.FrozenSnapshots;
const {advance,blocked}=globalThis.FrozenMotion;
const models={luna:'sophia',monie:'mia',tifa:'priya',trixie:'emma',guest:'olivia'};
const roleNames={cook:'Cocinera',waiter:'Mesera',cashier:'Cajera',marketing:'Marketing'};
const clamp=T.MathUtils.clamp, smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const v=(x,y,z)=>new T.Vector3(x,y,z);
export async function createGame(host,initial,onAction){
 const [layout,kConfig,serviceConfig,marketingConfig]=await Promise.all(['/shop-layout.json?v=110','/kitchen-config.json?v=110','/service-config.json?v=110','/marketing-config.json?v=110'].map(async url=>{const r=await fetch(url);if(!r.ok)throw Error('No se pudo cargar '+url);return r.json();}));
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.4));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 host.prepend(renderer.domElement);renderer.domElement.setAttribute('aria-label','Establecimiento FrozenDrink en tres dimensiones');
 const scene=new T.Scene();scene.background=new T.Color(0xe9bdd3);scene.fog=new T.FogExp2(0xe9bdd3,.012);
 const camera=new T.PerspectiveCamera(43,1,.1,100),target=v(0,0,0);
 scene.add(new T.HemisphereLight(0xfffaf7,0xc2b8bd,1.55));
 const sun=new T.DirectionalLight(0xfff4ec,2.6);sun.position.set(9,19,13);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-24,right:20,top:20,bottom:-20,near:1,far:45});sun.shadow.normalBias=.045;sun.shadow.bias=-.0003;scene.add(sun);
 const fill=new T.DirectionalLight(0xf3e9ff,.70);fill.position.set(-8,10,-7);scene.add(fill);
 const ground=new T.Mesh(new T.PlaneGeometry(160,160),new T.MeshStandardMaterial({color:0xdcb6cd,roughness:.92}));ground.rotation.x=-Math.PI/2;ground.position.y=-.44;ground.receiveShadow=true;scene.add(ground);
 const shop=buildShop(scene,layout);const kitchen=createKitchen(scene,host,kConfig,d=>onAction(d));const service=createService(scene,host,serviceConfig,kConfig,d=>onAction(d));const marketing=createMarketing(scene,host,marketingConfig,d=>onAction(d));const effects=createEffects(host);const guide=createGuide(scene,host,{layout,kitchen:kConfig,service:serviceConfig,marketing:marketingConfig});const taskPanel=createTaskPanel(host,{layout,kitchen:kConfig,service:serviceConfig,marketing:marketingConfig});const admin=createAdmin(scene,host,serviceConfig,d=>onAction(d));const tint=new T.Color(initial.game.theme?.color||'#f3b5d7'),sunTint=new T.Color(initial.game.round===6?'#ff7c91':'#fff0e4'),fillTint=new T.Color(0xf3e9ff).lerp(tint,.16),keyTint=new T.Color(0xfff4ec).lerp(sunTint,.20);
 // Shared fixed wall display: all 20 active orders, no floating personal sprites.
 const boardCanvas=document.createElement('canvas');boardCanvas.width=4096;boardCanvas.height=768;const boardCtx=boardCanvas.getContext('2d');
 const boardTex=new T.CanvasTexture(boardCanvas);boardTex.colorSpace=T.SRGBColorSpace;boardTex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const board=new T.Mesh(new T.PlaneGeometry(24,4.5),new T.MeshBasicMaterial({map:boardTex,toneMapped:false}));board.position.set(-4,4.65,-7.66);scene.add(board);
 const frameBoard=new T.Mesh(new T.BoxGeometry(24.22,4.72,.15),new T.MeshStandardMaterial({color:0x503247,roughness:.38,metalness:.3}));frameBoard.position.set(-4,4.65,-7.79);scene.add(frameBoard);
 let boardKey='';
 function updateBoard(now){
  const orders=room.game.orders,sec=orders.length?Math.floor(now/2000):0,key=JSON.stringify([orders.map(o=>[o.id,o.state,o.flavor,o.size,o.drink,o.toppings,o.cook,o.carrier,o.table,o.deadline]),sec,room.players.map(p=>[p.id,p.name]),room.game.round]);if(key===boardKey)return;boardKey=key;
  const c=boardCtx;c.fillStyle='#1d1828';c.fillRect(0,0,4096,768);c.strokeStyle='#fa83cb';c.lineWidth=8;c.strokeRect(6,6,4084,756);
  c.font='bold 53px Arial';c.fillStyle='#ffb0dd';c.fillText('FROZEN DRINK  /  MURO DE COMANDAS',32,66);
  c.font='bold 28px Arial';c.fillStyle='#b1ffe0';c.textAlign='right';c.fillText(orders.length+' ACTIVAS  •  ASIGNACIÓN AUTOMÁTICA',4060,64);c.textAlign='left';
  const state={cashier:'POR COBRAR',cook:'COCINA',waiter:'LISTO',carrying:'EN CAMINO'};
  const colors={cashier:'#ffd082',cook:'#a7d9ff',waiter:'#9dffd4',carrying:'#e9b5ff'};
  function rowText(txt,x,y,font,color,max){c.font=font;c.fillStyle=color;c.fillText(txt,x,y,max);}
  for(let i=0;i<20;i++){
   const x=24+(i%10)*405,y=91+Math.floor(i/10)*328,w=391,h=314,o=orders[i];
   c.fillStyle=o?'#35263c':'#27212f';c.beginPath();c.roundRect(x,y,w,h,17);c.fill();
   if(!o){rowText('—',x+20,y+65,'bold 36px Arial','#68596f',w-40);continue;}
   const col=colors[o.state]||'#ffc6e4',owner=room.players.find(p=>p.id===(o.carrier||o.cook));
   c.fillStyle=col;c.fillRect(x+3,y+15,7,h-30);
   rowText('#'+o.id+'  '+(state[o.state]||o.state),x+22,y+42,'bold 29px Arial',col,w-44);
   rowText(o.flavor,x+22,y+88,'bold 34px Arial','#fff5fb',w-44);
   rowText(o.size+' · '+o.drink,x+22,y+129,'28px Arial','#f4d9ec',w-44);
   const ts=o.toppings||[];rowText(ts.length?ts[0]:'Sin toppings',x+22,y+168,'25px Arial','#f4d9ec',w-44);
   if(ts.length>1)rowText(ts.slice(1).join(' · '),x+22,y+199,'24px Arial','#f4d9ec',w-44);
   rowText(owner?owner.name:o.state==='cook'?'En cola':o.table?'Mesa '+o.table:'Caja',x+22,y+244,'bold 27px Arial',col,w-44);
   const remaining=Math.max(0,Math.ceil((o.deadline-now)/1000));rowText(remaining+' s  '+(o.table?'· Mesa '+o.table:''),x+22,y+282,'bold 26px Arial',remaining<15?'#ff927d':'#d9f8e8',w-44);
  }
  boardTex.needsUpdate=true;
 }

 const overlay=document.createElement('div');overlay.className='fd-cinema';overlay.innerHTML='<div class="fd-letterbox top"></div><div class="fd-letterbox bottom"></div><div class="fd-cinema-copy"><span>FROZEN DRINK • TEMPORADA 01</span><strong></strong><small></small></div>';host.append(overlay);
 const nameLayer=document.createElement('div');nameLayer.className='fd-names';host.append(nameLayer);
 const avatars=new Map(),keys=new Set(),viewFrustum=new T.Frustum(),viewMatrix=new T.Matrix4(),probe=new T.Vector3(),tagPoint=new T.Vector3();let lastTags=0;let firstPerson=false,lookYaw=Math.PI,lookPitch=-.13,drag=null,viewChanged=true;let room=initial,offset=(room.game.serverNow||Date.now())-Date.now(),dead=false,frame=0,last=performance.now(),shadowCounter=0,selected=false,lastSnapshot=performance.now(),lastServerTime=initial.game.serverNow||Date.now(),targetOffset=offset,history=[],quality=2,frameMean=16.7,qualityAt=performance.now(),lastStats=0,lastBoard=0,lastSize=0,width=host.clientWidth,height=host.clientHeight;
 function makeAvatar(p){
  const character=makeCharacter(models[p.character]||'sophia',{game:true}),root=new T.Group(),model=character.root;
  const b=new T.Box3().setFromObject(model),size=b.getSize(v(0,0,0)),center=b.getCenter(v(0,0,0)),scale=1.68/Math.max(size.y,.01);
  const centered=new T.Group();centered.add(model);model.position.x-=center.x;model.position.y-=b.min.y;model.position.z-=center.z;centered.scale.setScalar(scale);root.add(centered);
  model.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingSphere();const r=o.geometry.boundingSphere?.radius||0,scale=Math.max(o.scale.x,o.scale.y,o.scale.z);o.castShadow=r*scale>.12;o.receiveShadow=false;}});
  const ring=new T.Mesh(new T.RingGeometry(.27,.35,32),new T.MeshBasicMaterial({color:p.id===room.you?0xffffff:0xef64a8,side:T.DoubleSide,transparent:true,opacity:.75}));ring.rotation.x=-Math.PI/2;ring.position.y=.035;root.add(ring);scene.add(root);
  root.position.set(p.pos?.x||0,0,p.pos?.z||0);
  const tag=document.createElement('span');tag.className='fd-name'+(p.id===room.you?' self':'');tag.textContent=p.name+(p.bot?' · BOT':'');nameLayer.append(tag);
  const a={root,model,character,centered,ring,tag,p,phase:Math.random()*6,pred:{...p.pos},received:performance.now(),buffer:[],auth:null,correction:null,visualX:p.pos?.x||0,visualZ:p.pos?.z||0,lastAnim:0,hand: model.getObjectByName('hand1')};avatars.set(p.id,a);return a;
 }

 function pushPoses(packet){
  if(packet.roundKey!==room.game.introAt)return;
  const time=packet.serverNow;if(!Number.isFinite(time))return;
  if(time>=lastServerTime){lastServerTime=time;lastSnapshot=performance.now();const stats=window.FrozenNet?.stats();targetOffset=time-Date.now()+(stats?.mode==='ws'?(stats.rtt||100)/2:30);}
  for(const data of packet.poses){const a=avatars.get(data.id);if(!a||!snapshots.push(a.buffer,time,data.pos))continue;a.received=performance.now();a.auth={time,pose:data.pos,ack:data.ack};}
 }
 function reconcile(next){const changed=next.game.introAt!==room.game.introAt;if(changed){history=[];selected=false;keys.clear();lastServerTime=next.game.serverNow||Date.now();lastSnapshot=performance.now();boardKey='';tint.set(next.game.theme?.color||'#f3b5d7');sunTint.set(next.game.round===6?'#ff7c91':'#fff0e4');fillTint.set(0xf3e9ff).lerp(tint,.16);keyTint.set(0xfff4ec).lerp(sunTint,.20);for(const a of avatars.values()){a.buffer=[];a.auth=null;a.correction=null;a.lastCorrected=null;const p=next.players.find(p=>p.id===a.p.id);if(p?.pos){a.pred={...p.pos};a.root.position.set(p.pos.x,0,p.pos.z);a.root.rotation.y=p.pos.yaw||0;}}}room=next;for(const p of next.players){const a=avatars.get(p.id)||makeAvatar(p);a.p=p;const name=p.name+(p.bot?' · BOT':'')+' · '+roleNames[p.role];if(a.tag.textContent!==name)a.tag.textContent=name;}for(const [id,a] of avatars){if(!next.players.some(p=>p.id===id)){scene.remove(a.root);dispose(a.root);a.tag.remove();avatars.delete(id);}}pushPoses({roundKey:next.game.introAt,serverNow:next.game.serverNow||Date.now(),poses:next.players.filter(p=>p.pos).map(p=>({id:p.id,pos:p.pos,ack:p.motionAck||0}))});}

 reconcile(initial);
 const me=()=>room.players.find(p=>p.id===room.you);
 function motion(){const active=!document.hidden&&room.phase==='playing'&&Date.now()+offset>=room.game.starts;let x=0,z=0;if(active&&!marketing.locked()){x=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);z=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0);}if(firstPerson){const world=cameraControls.relative(x,z,lookYaw);x=world.x;z=world.z;}return {x,z,run:keys.has('ShiftLeft')||keys.has('ShiftRight')};}
 function keydown(e){if(e.target?.matches?.('input,textarea,select,[contenteditable=true]'))return;if(e.code==='KeyM'&&!e.repeat&&admin.use()){e.preventDefault();return;}if(e.code==='KeyC'&&!e.repeat){e.preventDefault();toggleView();return;}const danceKey={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right'}[e.code];if(danceKey&&marketing.locked()){e.preventDefault();if(!e.repeat)marketing.use(danceKey);return;}if(/^(Key[WASDEFQ]|Arrow|Shift|Digit[1-9])/.test(e.code)){e.preventDefault();keys.add(e.code);}if(!e.repeat&&['KeyR','KeyT','KeyG'].includes(e.code)){e.preventDefault();onAction({emote:{KeyR:'dance',KeyT:'wave',KeyG:'cheer'}[e.code]});return;}if(!e.repeat){const key=e.code==='KeyE'?'E':e.code==='KeyF'?'F':e.code==='KeyQ'?'Q':/^Digit[1-9]$/.test(e.code)?e.code.slice(-1):null;if(key&&!marketing.use(key)&&!kitchen.use(key)&&!service.use(key)&&key==='E')onAction();}}
 function keyup(e){keys.delete(e.code);}const clear=()=>keys.clear();window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);

 const feedback=document.createElement('div');feedback.className='fd-team-feedback';feedback.setAttribute('role','status');feedback.hidden=true;host.append(feedback);let previousProgress=null,feedbackUntil=0;
 const viewButton=document.createElement('button');viewButton.type='button';viewButton.className='fd-view-toggle';viewButton.setAttribute('aria-pressed','false');viewButton.textContent='Vista 3D · C';host.querySelector('.fd-gamebar')?.insertBefore(viewButton,host.querySelector('.fd-fullscreen'));
 const reticle=document.createElement('div');reticle.className='fd-reticle';reticle.hidden=true;reticle.setAttribute('aria-hidden','true');host.append(reticle);
 const lookHint=document.createElement('div');lookHint.className='fd-look-hint';lookHint.hidden=true;host.append(lookHint);
 const canvas=renderer.domElement;
 function toggleView(){firstPerson=!firstPerson;viewChanged=true;keys.clear();if(firstPerson){lookYaw=Math.PI;lookPitch=-.13;}else if(document.pointerLockElement===canvas)document.exitPointerLock();viewButton.textContent=firstPerson?'1.ª persona · C':'Vista 3D · C';viewButton.setAttribute('aria-pressed',String(firstPerson));host.classList.toggle('fd-first-person',firstPerson);}
 viewButton.onclick=toggleView;
 function rotate(dx,dy){const l=cameraControls.look(lookYaw,lookPitch,dx,dy);lookYaw=l.yaw;lookPitch=l.pitch;}
 function pointerDown(e){if(!firstPerson||room.phase!=='playing'||Date.now()+offset<room.game.starts)return;if(e.pointerType==='mouse'&&document.pointerLockElement!==canvas&&canvas.requestPointerLock){try{const result=canvas.requestPointerLock();result?.catch?.(()=>{});}catch{}}
 drag={id:e.pointerId,x:e.clientX,y:e.clientY};try{canvas.setPointerCapture(e.pointerId);}catch{}}
 function pointerMove(e){if(!firstPerson)return;if(document.pointerLockElement===canvas){rotate(e.movementX,e.movementY);return;}if(drag?.id===e.pointerId){rotate(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;}}
 function pointerUp(e){if(drag?.id===e.pointerId)drag=null;}
 canvas.addEventListener('pointerdown',pointerDown);window.addEventListener('pointermove',pointerMove);window.addEventListener('pointerup',pointerUp);window.addEventListener('pointercancel',pointerUp);
 function unlockForUI(e){if(firstPerson&&document.pointerLockElement===canvas&&e.target.closest?.('button,input,select'))document.exitPointerLock();}
 host.addEventListener('pointerdown',unlockForUI,true);
 const touch=document.createElement('div');touch.className='fd-touch';for(const [key,label] of [['KeyW','↑'],['KeyA','←'],['KeyS','↓'],['KeyD','→'],['KeyE','E']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-label',key==='KeyE'?'Interactuar':label);b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(key==='KeyE'){if(!marketing.use('E')&&!kitchen.use('E')&&!service.use('E'))onAction();}else if(marketing.locked()){marketing.use(({KeyW:'up',KeyA:'left',KeyS:'down',KeyD:'right'})[key]);}else keys.add(key);};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys.delete(key);touch.append(b);}host.append(touch);
 function resize(){width=host.clientWidth;height=host.clientHeight;if(width&&height){renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();}}const ro=new ResizeObserver(resize);ro.observe(host);resize();
 const meter=document.createElement('button');meter.type='button';meter.className='fd-performance';meter.title='Cambiar calidad gráfica';host.append(meter);const tiers=[{name:'Nítida ligera',ratio:1,shadow:0},{name:'Equilibrada',ratio:1,shadow:24},{name:'Alta',ratio:1.5,shadow:10}];let automatic=true;function applyQuality(q){quality=q;const tier=tiers[q];renderer.setPixelRatio(Math.max(1,Math.min(devicePixelRatio||1,tier.ratio)));renderer.shadowMap.enabled=!!tier.shadow;renderer.shadowMap.needsUpdate=true;resize();}meter.onclick=()=>{if(automatic){automatic=false;applyQuality(2);}else if(quality>0)applyQuality(quality-1);else{automatic=true;applyQuality(1);}qualityAt=performance.now();};applyQuality(1);
 let contextLost=false;const recovery=document.createElement('div');recovery.className='fd-loading';recovery.hidden=true;recovery.textContent='Recuperando el motor gráfico…';host.append(recovery);const lost=e=>{e.preventDefault();contextLost=true;recovery.hidden=false;};const restored=()=>{contextLost=false;recovery.hidden=true;applyQuality(0);qualityAt=performance.now();};renderer.domElement.addEventListener('webglcontextlost',lost);renderer.domElement.addEventListener('webglcontextrestored',restored);
 const camshots=[
  {p:v(15,10,25),a:v(3,1.8,10),to:v(7,4.6,16),at:v(4,1.7,11)},
  {p:v(7,4.6,16),a:v(4,1.7,11),to:v(10,9,1),at:v(-3,1.1,-5)},
  {p:v(10,9,1),a:v(-3,1.1,-5),to:v(3.4,3.2,-.1),at:v(-3,1,-4.4)},
  {p:v(3.4,3.2,-.1),a:v(-3,1,-4.4),to:v(-4,29,27),at:v(-4,0,2)}
 ];
 function cinematic(t){
  let i=t<3?0:t<6?1:t<10?2:3;const bounds=[0,3,6,10,15];const shot=camshots[i],u=smooth((t-bounds[i])/(bounds[i+1]-bounds[i]));camera.position.copy(shot.p).lerp(shot.to,u);target.copy(shot.a).lerp(shot.at,u);camera.lookAt(target);
  const title=t<3?'FROZEN DRINK':t<6?'Que se encienda la tienda':t<10?'El equipo Frozen':t<12?(room.game.roundName||'FrozenDrink'):String(Math.max(1,Math.ceil(15-t)));
  const subtitle=t<3?'Una nueva jornada comienza':t<6?'Ocho sabores • Una sola misión':t<10?room.players.map(p=>p.name+' · '+roleNames[p.role]).join('  /  '):t<12?'RONDA '+String(room.game.round).padStart(2,'0'): '¡ABRIMOS, REINAS!';
  overlay.classList.add('visible');overlay.querySelector('strong').textContent=title;overlay.querySelector('small').textContent=subtitle;
 }
 function update(){
  if(dead)return;frame=requestAnimationFrame(update);const n=performance.now(),raw=n-last,dt=Math.min(.10,Math.max(0,raw/1000));last=n;if(document.hidden||contextLost)return;
  if(raw<1000){frameMean=frameMean*.95+raw*.05;}if(automatic&&n-qualityAt>3500){if(frameMean>23&&quality>0){applyQuality(quality-1);qualityAt=n;}else if(frameMean<16.2&&quality<2&&n-qualityAt>20000){applyQuality(quality+1);qualityAt=n;}}
  offset+=(targetOffset-offset)*Math.min(1,dt*3);
  const now=Date.now()+offset,g=room.game,t=now/1000,elapsed=Math.max(0,(now-g.introAt)/1000),active=room.phase==='playing'&&now>=g.starts;const fp=firstPerson&&active;reticle.hidden=!fp;lookHint.hidden=!fp;const hint=document.pointerLockElement===canvas?'ESC · liberar ratón   |   C · cambiar vista':'Clic en el escenario para mirar · WASD para moverte';if(fp&&lookHint.textContent!==hint)lookHint.textContent=hint;if(!active&&document.pointerLockElement===canvas)document.exitPointerLock();
  shop.update(t,smooth((elapsed-3)/2),active,g.stock,g.broken,g.upgrades);if(g.theme){scene.background.lerp(tint,.015);scene.fog.color.copy(scene.background);fill.color.lerp(fillTint,.02);sun.color.lerp(keyTint,.025);}if(n-lastBoard>250){lastBoard=n;if(!boardKey||viewFrustum.intersectsObject(board))updateBoard(now);const progress={round:g.introAt,served:g.served,cleaned:g.cleaned,prepared:g.prepared,cash:g.cash,lost:g.lost,tips:g.finance?.tips||0};if(active&&previousProgress?.round===progress.round){let msg='';if(progress.served>previousProgress.served)msg='¡ENTREGA COMPLETADA! +$'+Math.max(0,progress.tips-previousProgress.tips).toLocaleString('es-CO')+' en propinas';else if(progress.prepared>previousProgress.prepared)msg='¡GRANIZADO LISTO! Llévalo a la mesa';else if(progress.cleaned>previousProgress.cleaned)msg='Mesa limpia · disponible para otro cliente';else if(progress.cash>previousProgress.cash)msg='Pago confirmado · comanda a cocina';else if(progress.lost>previousProgress.lost)msg='Un pedido venció · revisa las comandas';if(msg){feedback.textContent=msg;feedback.hidden=false;feedbackUntil=n+2600;feedback.classList.remove('fd-pop');void feedback.offsetWidth;feedback.classList.add('fd-pop');}}previousProgress=progress;}if(n>=feedbackUntil||!active)feedback.hidden=true;
  for(const a of avatars.values()){
   const p=a.auth?.pose||a.p.pos;if(!p)continue;const self=a.p.id===room.you,stats=window.FrozenNet?.stats(),age=n-lastSnapshot,blend=1-Math.exp(-dt*14);let pose=p;
   if(self&&active){
    const input=age>1200?{x:0,z:0,run:false}:motion(),pred=a.pred;
    if(!Number.isFinite(pred.x))Object.assign(pred,p);
    history.push({time:now,input});while(history.length>180||history.length>1&&history[0].time<now-1800)history.shift();
    pred.speedFactor=g.upgrades?.speed||1;
    advance(pred,input,dt,layout);
    // A correction is calculated only on a fresh authoritative snapshot.
    if(a.auth&&a.lastCorrected!==a.auth.time){
     a.lastCorrected=a.auth.time;const expected=snapshots.predict({...p,speedFactor:pred.speedFactor},a.auth.time-Math.min(120,(stats?.rtt||60)/2),now,history,advance,layout);
     const ex=expected.x-pred.x,ez=expected.z-pred.z,err=Math.hypot(ex,ez);
     if(err>5.5){Object.assign(pred,expected);a.correction=null;}else a.correction={x:ex,z:ez};
    }
    if(a.correction&&age<1200){const c=a.correction,err=Math.hypot(c.x,c.z),factor=err>.045?Math.min(1,dt*5,dt*2.2/err):0,dx=c.x*factor,dz=c.z*factor;
     if(!blocked(layout,pred.x+dx,pred.z)){pred.x+=dx;c.x-=dx;}else c.x=0;
     if(!blocked(layout,pred.x,pred.z+dz)){pred.z+=dz;c.z-=dz;}else c.z=0;
    }
    pose=pred;
    a.root.position.x=pred.x;a.root.position.z=pred.z;
   }else{
    if(self)Object.assign(a.pred,p);
    pose=self?p:(snapshots.sample(a.buffer,now-(stats?.delay||140),120)||p);
    // Extrapolation is bounded and may not cross furniture.
    if(blocked(layout,pose.x,pose.z))pose={...pose,x:p.x,z:p.z};
    a.root.position.x=T.MathUtils.lerp(a.root.position.x,pose.x,blend);a.root.position.z=T.MathUtils.lerp(a.root.position.z,pose.z,blend);
   }
   const angle=Math.atan2(Math.sin(pose.yaw-a.root.rotation.y),Math.cos(pose.yaw-a.root.rotation.y));a.root.rotation.y+=angle*(1-Math.exp(-dt*14));
   const voiceLevel=window.FrozenVoice?.level(a.p.id)||0;const gesture=active&&a.p.emote?.until>now?a.p.emote.kind:null;const work=active?a.p.prep?.task?.kind:null;a.tag.classList.toggle('fd-speaking',voiceLevel>.075);
   a.centered.visible=!(self&&fp);a.ring.visible=!(self&&fp);probe.copy(a.root.position);probe.y=1;const distant=camera.position.distanceToSquared(probe)>1600,offscreen=!viewFrustum.containsPoint(probe),carrying=Boolean(a.p.prep?.size||a.p.delivery),animInterval=self||carrying?0:offscreen?100:distant?33:0;if(n-a.lastAnim>=animInterval){a.lastAnim=n;a.character.animate(t+a.phase,active&&pose.moving,pose.run,active?(pose.speed||0):0,Boolean(a.p.prep?.size||a.p.delivery),active&&['dance','live'].includes(g.marketing?.sessions?.[a.p.id]?.challenge?.kind),{voice:voiceLevel,gesture,work});}a.ring.material.opacity=self?.85:.35;
  }
  if(elapsed<15&&room.phase==='playing'){if(camera.fov!==43){camera.fov=43;camera.updateProjectionMatrix();}cinematic(elapsed);}else if(fp){const a=avatars.get(room.you),p=a?.root.position||v(0,0,0);if(camera.fov!==72){camera.fov=72;camera.updateProjectionMatrix();}camera.position.set(p.x,1.52,p.z);target.set(p.x+Math.sin(lookYaw)*Math.cos(lookPitch),1.52+Math.sin(lookPitch),p.z+Math.cos(lookYaw)*Math.cos(lookPitch));camera.lookAt(target);selected=true;viewChanged=true;overlay.classList.remove('visible');}else{if(camera.fov!==43){camera.fov=43;camera.updateProjectionMatrix();}
   const first=!selected||viewChanged;selected=true;viewChanged=false;overlay.classList.toggle('visible',elapsed<15.8&&room.phase==='playing');if(elapsed<15.8){overlay.querySelector('strong').textContent='¡ABRIMOS, REINAS!';overlay.querySelector('small').textContent='';}
   const a=avatars.get(room.you),p=a?.root.position||v(0,0,0),wide=camera.aspect<1.1?1.25:1;
   const aim=v(-4+(p.x+4)*.43,0,2+(p.z-2)*.36),desired=v(aim.x,29*wide,aim.z+25*wide);
   camera.position.lerp(desired,first?1:1-Math.exp(-dt*3));target.lerp(aim,first?1:1-Math.exp(-dt*3));if(active&&g.round===6&&g.event?.type==='breakdown'&&now-g.event.at<750&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){const a=(1-(now-g.event.at)/750)*.12;camera.position.x+=Math.sin(t*31)*a;camera.position.z+=Math.cos(t*27)*a;}camera.lookAt(target);
  }
  camera.updateMatrixWorld();viewFrustum.setFromProjectionMatrix(viewMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));kitchen.update(room,avatars,now,active,fp?camera:null);service.update(room,avatars,now,active,fp?camera:null);marketing.update(room,avatars,now,active);effects.update(room,avatars.get(room.you),now,active);taskPanel.update(room,avatars.get(room.you)?.root.position,now,active);admin.update(room,avatars.get(room.you)?.root.position,now,active);guide.update(room,avatars.get(room.you)?.root.position,camera,now,active);
  if(n-lastTags>=30){lastTags=n;for(const a of avatars.values()){
   const p=tagPoint.copy(a.root.position);p.y+=1.94;p.project(camera);a.tag.style.transform='translate(-50%,-50%) translate('+((p.x*.5+.5)*width)+'px,'+((-p.y*.5+.5)*height)+'px)';a.tag.hidden=(fp&&a.p.id===room.you)||elapsed<6||p.z>1||p.z< -1||Math.abs(p.x)>1||Math.abs(p.y)>1;
  }}
  if(tiers[quality].shadow&&++shadowCounter%tiers[quality].shadow===0)renderer.shadowMap.needsUpdate=true;renderer.render(scene,camera);if(n-lastStats>1000){lastStats=n;const q=window.FrozenNet?.stats();meter.textContent=Math.round(1000/Math.max(1,frameMean))+' FPS · '+(q?.mode==='ws'?q.rtt+' ms':'HTTP')+' · '+tiers[quality].name+(automatic?' AUTO':'');meter.classList.toggle('fd-net-slow',n-lastSnapshot>800);meter.title=(n-lastSnapshot>800?'Reconectando: la imagen continúa localmente. ':'')+'Clic para cambiar calidad. Jitter: '+(q?.jitter||0)+' ms';}
 }
 update();
 return {update:reconcile,pushPoses,motion,destroy(){if(dead)return;dead=true;cancelAnimationFrame(frame);ro.disconnect();if(document.pointerLockElement===canvas)document.exitPointerLock();canvas.removeEventListener('pointerdown',pointerDown);window.removeEventListener('pointermove',pointerMove);window.removeEventListener('pointerup',pointerUp);window.removeEventListener('pointercancel',pointerUp);host.removeEventListener('pointerdown',unlockForUI,true);feedback.remove();viewButton.remove();reticle.remove();lookHint.remove();window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);admin.destroy();taskPanel.destroy();guide.destroy();kitchen.destroy();service.destroy();marketing.destroy();effects.destroy();dispose(scene);renderer.domElement.removeEventListener('webglcontextlost',lost);renderer.domElement.removeEventListener('webglcontextrestored',restored);recovery.remove();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();meter.remove();overlay.remove();nameLayer.remove();touch.remove();}};
}
function dispose(root){const gs=new Set(),ms=new Set(),ts=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){ms.add(m);for(const val of Object.values(m))if(val?.isTexture)ts.add(val);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());}
