import * as T from 'three';
import {buildShop} from './shop.js?v=060';
import {makeCharacter} from './avatar-fallback.js?v=060';
const models={luna:'sophia',monie:'mia',tifa:'priya',trixie:'emma',guest:'olivia'};
const roleNames={cook:'Cocinera',waiter:'Mesera',cashier:'Cajera',marketing:'Marketing'};
const clamp=T.MathUtils.clamp, smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const v=(x,y,z)=>new T.Vector3(x,y,z);
export async function createGame(host,initial,onAction){
 const res=await fetch('/shop-layout.json?v=060');if(!res.ok)throw Error('No se pudo cargar el plano');const layout=await res.json();
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.4));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 host.prepend(renderer.domElement);renderer.domElement.setAttribute('aria-label','Establecimiento FrozenDrink en tres dimensiones');
 const scene=new T.Scene();scene.background=new T.Color(0xe9bdd3);scene.fog=new T.FogExp2(0xe9bdd3,.012);
 const camera=new T.PerspectiveCamera(43,1,.1,100),target=v(0,0,0);
 scene.add(new T.HemisphereLight(0xfff0f8,0xbba3b3,2.0));
 const sun=new T.DirectionalLight(0xfff0e4,3);sun.position.set(9,19,13);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-15,right:15,top:14,bottom:-14,near:1,far:45});sun.shadow.normalBias=.045;sun.shadow.bias=-.0003;scene.add(sun);
 const fill=new T.DirectionalLight(0xf3d1fa,1.0);fill.position.set(-8,10,-7);scene.add(fill);
 const ground=new T.Mesh(new T.PlaneGeometry(160,160),new T.MeshStandardMaterial({color:0xdcb6cd,roughness:.92}));ground.rotation.x=-Math.PI/2;ground.position.y=-.44;ground.receiveShadow=true;scene.add(ground);
 const shop=buildShop(scene,layout);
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
  const a={root,model,character,centered,ring,tag,p,phase:Math.random()*6};avatars.set(p.id,a);return a;
 }
 function reconcile(next){room=next;offset=(next.game.serverNow||Date.now())-Date.now();for(const p of next.players){const a=avatars.get(p.id)||makeAvatar(p);a.p=p;}for(const [id,a] of avatars){if(!next.players.some(p=>p.id===id)){scene.remove(a.root);dispose(a.root);a.tag.remove();avatars.delete(id);}}}
 reconcile(initial);
 const me=()=>room.players.find(p=>p.id===room.you);
 function motion(){const active=room.phase==='playing'&&Date.now()+offset>=room.game.starts;let x=0,z=0;if(active){x=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);z=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0);}return {x,z,run:keys.has('ShiftLeft')||keys.has('ShiftRight')};}
 function keydown(e){if(e.target.matches('input,textarea,select'))return;if(/^(Key[WASDE]|Arrow|Shift)/.test(e.code)){e.preventDefault();keys.add(e.code);}if(e.code==='KeyE'&&!e.repeat)onAction();}
 function keyup(e){keys.delete(e.code);}const clear=()=>keys.clear();window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
 const touch=document.createElement('div');touch.className='fd-touch';for(const [key,label] of [['KeyW','↑'],['KeyA','←'],['KeyS','↓'],['KeyD','→'],['KeyE','E']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-label',key==='KeyE'?'Interactuar':label);b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(key==='KeyE')onAction();else keys.add(key);};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys.delete(key);touch.append(b);}host.append(touch);
 function resize(){const w=host.clientWidth,h=host.clientHeight;if(w&&h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}}const ro=new ResizeObserver(resize);ro.observe(host);resize();
 const camshots=[
  {p:v(13,7,18),a:v(3,1.8,5),to:v(7,4.6,12),at:v(4,1.7,7)},
  {p:v(7,4.6,12),a:v(4,1.7,7),to:v(10,9,1),at:v(-3,1.1,-5)},
  {p:v(10,9,1),a:v(-3,1.1,-5),to:v(3.4,3.2,-.1),at:v(-3,1,-4.4)},
  {p:v(3.4,3.2,-.1),a:v(-3,1,-4.4),to:v(0,22,19),at:v(0,0,0)}
 ];
 function cinematic(t){
  let i=t<3?0:t<6?1:t<10?2:3;const bounds=[0,3,6,10,15];const shot=camshots[i],u=smooth((t-bounds[i])/(bounds[i+1]-bounds[i]));camera.position.copy(shot.p).lerp(shot.to,u);target.copy(shot.a).lerp(shot.at,u);camera.lookAt(target);
  const title=t<3?'FROZEN DRINK':t<6?'Que se encienda la tienda':t<10?'El equipo Frozen':t<12?'Gran inauguración':String(Math.max(1,Math.ceil(15-t)));
  const subtitle=t<3?'Una nueva jornada comienza':t<6?'Ocho sabores • Una sola misión':t<10?room.players.map(p=>p.name+' · '+roleNames[p.role]).join('  /  '):t<12?'RONDA 01': '¡ABRIMOS, REINAS!';
  overlay.classList.add('visible');overlay.querySelector('strong').textContent=title;overlay.querySelector('small').textContent=subtitle;
 }
 function update(){
  if(dead)return;frame=requestAnimationFrame(update);const n=performance.now(),dt=Math.min(.05,(n-last)/1000);last=n;if(document.hidden)return;
  const now=Date.now()+offset,g=room.game,t=now/1000,elapsed=Math.max(0,(now-g.introAt)/1000),active=room.phase==='playing'&&now>=g.starts;
  shop.update(t,smooth((elapsed-3)/2),active);
  for(const a of avatars.values()){
   const p=a.p.pos;if(!p)continue;const lerp=1-Math.exp(-dt*(a.p.id===room.you?18:11));a.root.position.x=T.MathUtils.lerp(a.root.position.x,p.x,lerp);a.root.position.z=T.MathUtils.lerp(a.root.position.z,p.z,lerp);
   const angle=Math.atan2(Math.sin(p.yaw-a.root.rotation.y),Math.cos(p.yaw-a.root.rotation.y));a.root.rotation.y+=angle*lerp;
   a.character.animate(t+a.phase,active&&p.moving,p.run);a.ring.material.opacity=a.p.id===room.you?.85:.35;
  }
  if(elapsed<15&&room.phase==='playing')cinematic(elapsed);else{
   const first=!selected;selected=true;overlay.classList.toggle('visible',elapsed<15.8&&room.phase==='playing');if(elapsed<15.8){overlay.querySelector('strong').textContent='¡ABRIMOS, REINAS!';overlay.querySelector('small').textContent='';}
   const a=avatars.get(room.you),p=a?.root.position||v(0,0,0),wide=camera.aspect<1.1?1.25:1;
   const aim=v(p.x*.28,0,p.z*.22),desired=v(aim.x,22*wide,aim.z+19*wide);
   camera.position.lerp(desired,first?1:1-Math.exp(-dt*3));target.lerp(aim,first?1:1-Math.exp(-dt*3));camera.lookAt(target);
  }
  camera.updateMatrixWorld();
  for(const a of avatars.values()){
   const p=a.root.position.clone().add(v(0,1.94,0)).project(camera);a.tag.style.transform='translate(-50%,-50%) translate('+((p.x*.5+.5)*host.clientWidth)+'px,'+((-p.y*.5+.5)*host.clientHeight)+'px)';a.tag.hidden=elapsed<6||p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1;
  }
  if(++shadowCounter%7===0)renderer.shadowMap.needsUpdate=true;renderer.render(scene,camera);
 }
 update();
 return {update:reconcile,motion,destroy(){if(dead)return;dead=true;cancelAnimationFrame(frame);ro.disconnect();window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);dispose(scene);renderer.dispose();renderer.domElement.remove();overlay.remove();nameLayer.remove();touch.remove();}};
}
function dispose(root){const gs=new Set(),ms=new Set(),ts=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){ms.add(m);for(const val of Object.values(m))if(val?.isTexture)ts.add(val);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());}
