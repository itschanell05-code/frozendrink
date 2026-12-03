import * as T from 'three';
import {buildStore,makeCustomer} from './store-models.js?v=060';
import {makeCharacter} from './avatar-fallback.js?v=052';
const MODEL={luna:'sophia',monie:'mia',tifa:'priya',trixie:'emma',guest:'olivia'};
const ROLE={cook:'Cocinera',waiter:'Mesera',cashier:'Cajera',marketing:'Marketing'};
const COLOR={cook:0xf46cae,waiter:0xc698df,cashier:0xffc477,marketing:0x6ddae0};
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const vec=a=>new T.Vector3(...a);
const lerpAngle=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
function badge(text,role,local){let c=document.createElement('canvas');c.width=512;c.height=96;let ctx=c.getContext('2d');ctx.fillStyle=local?'#a12d6b':'#342535';ctx.beginPath();ctx.roundRect(6,6,500,84,26);ctx.fill();ctx.strokeStyle='#'+COLOR[role].toString(16).padStart(6,'0');ctx.lineWidth=5;ctx.stroke();ctx.fillStyle='#fff';ctx.font='bold 31px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text.slice(0,24),256,38,474);ctx.fillStyle='#ffd9ee';ctx.font='22px Arial';ctx.fillText(ROLE[role]+(local?' · TÚ':''),256,70,474);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;const s=new T.Sprite(new T.SpriteMaterial({map:tx,depthTest:true,transparent:true}));s.scale.set(2.0,.375,1);s.position.y=2.18;return s;}
function actor(scene,p,local){let wrap=new T.Group();scene.add(wrap);const a=makeCharacter(MODEL[p.character]);const b=new T.Box3().setFromObject(a.root),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());const body=new T.Group();body.add(a.root);body.scale.setScalar(1.70/size.y);a.root.position.set(-center.x,-b.min.y,-center.z);wrap.add(body,badge(p.name,p.role,local));const ring=new T.Mesh(new T.RingGeometry(.34,.42,36),new T.MeshBasicMaterial({color:COLOR[p.role],transparent:true,opacity:local?.95:.50,side:T.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.018;wrap.add(ring);const shade=new T.Mesh(new T.CircleGeometry(.34,32),new T.MeshBasicMaterial({color:0x5b3245,transparent:true,opacity:.14,depthWrite:false}));shade.rotation.x=-Math.PI/2;shade.position.y=.012;wrap.add(shade);const joints={};a.root.traverse(o=>{if(o.isBone)joints[o.name]=o;if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});return {wrap,body,a,joints,p,tx:p.pos?.x||0,tz:p.pos?.z||0,angle:p.pos?.angle||0,moving:false,walk:0,prevX:p.pos?.x||0,prevZ:p.pos?.z||0};}
function dispose(o){const gs=new Set(),ms=new Set(),ts=new Set();o.traverse(x=>{if(x.geometry)gs.add(x.geometry);for(const m of Array.isArray(x.material)?x.material:[x.material])if(m){ms.add(m);for(const v of Object.values(m))if(v?.isTexture)ts.add(v);}});for(const g of gs)g.dispose();for(const t of ts)t.dispose();for(const m of ms)m.dispose();}
function introPose(t){const frames=[
[0,[-13,6.8,23],[0,1.9,7.6]],
[3,[0,5.1,19],[0,2.5,7.6]],
[5.5,[5.4,3.1,11.2],[5.2,1.2,1.5]],
[7.3,[-1.6,3.7,1.7],[-4.9,1.5,-6.4]],
[9.5,[2.5,3.5,3.3],[6.7,1.45,-4.9]],
[12,[12,16,19],[0,0,0]],
[15,[12,16,19],[0,0,0]]
];let i=0;while(i<frames.length-2&&t>frames[i+1][0])i++;const a=frames[i],b=frames[i+1],f=ease((t-a[0])/(b[0]-a[0]));return {pos:vec(a[1]).lerp(vec(b[1]),f),target:vec(a[2]).lerp(vec(b[2]),f)};}
export async function mountStore(host,initial,{motion,onInteract}){
 const L=await fetch('/world-layout.json?v=060').then(r=>{if(!r.ok)throw Error('No se encontró el plano');return r.json();});
 if(!host.isConnected)throw Error('Pantalla cerrada');
 const canvasHost=host.querySelector('.fd-viewport'),intro=host.querySelector('.fd-intro'),introTitle=host.querySelector('.fd-intro-title'),introSub=host.querySelector('.fd-intro-sub'),prompt=host.querySelector('.fd-prompt'),minimap=host.querySelector('.fd-minimap'),status=host.querySelector('.fd-net');
 let renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.35));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;canvasHost.prepend(renderer.domElement);
 const scene=new T.Scene();scene.background=new T.Color(0xe2d1e2);scene.fog=new T.Fog(0xe2d1e2,30,66);
 scene.add(new T.HemisphereLight(0xfff5f5,0x9d8299,2.0));
 const sun=new T.DirectionalLight(0xffe8d1,2.45);sun.position.set(-8,17,10);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:.5,far:50});sun.shadow.bias=-.00025;sun.shadow.normalBias=.045;scene.add(sun);
 const cool=new T.DirectionalLight(0xd8e9ff,1.15);cool.position.set(9,8,-7);scene.add(cool);
 const store=buildStore(scene,L),camera=new T.PerspectiveCamera(39,1,.1,100),look=new T.Vector3(),camGoal=new T.Vector3(),lookGoal=new T.Vector3();
 let room=initial,offset=(initial.serverNow||Date.now())-Date.now(),dead=false,raf=0,inflight=false,lastSend=0,lastFrame=performance.now(),elapsed=0,frameCount=0,frameTime=0,quality=renderer.getPixelRatio(),lastMini=0,lastPrompt='',lastIntro=-1,clockAt=performance.now(),lastSnapshot=0,wasIntro=true,near=false;
 const actors=new Map(),customers=new Map(),customerPool=[],keys=new Set(),touchKeys=new Set();
 camera.position.set(12,16,19);look.set(0,0,0);
 const updateActors=r=>{for(const p of r.players){if(!actors.has(p.id)){const a=actor(scene,p,p.id===r.you);actors.set(p.id,a);a.wrap.position.set(a.tx,0,a.tz);}else actors.get(p.id).p=p;}for(const [id,a] of actors)if(!r.players.some(p=>p.id===id)){scene.remove(a.wrap);dispose(a.wrap);actors.delete(id);}};
 updateActors(room);
 const resize=()=>{const w=canvasHost.clientWidth,h=canvasHost.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};
 const ro=new ResizeObserver(resize);ro.observe(canvasHost);resize();
 const keymap={KeyW:'w',ArrowUp:'w',KeyS:'s',ArrowDown:'s',KeyA:'a',ArrowLeft:'a',KeyD:'d',ArrowRight:'d',ShiftLeft:'shift',ShiftRight:'shift'};
 const keydown=e=>{if(e.target?.matches?.('input,textarea,select'))return;if(keymap[e.code]){e.preventDefault();keys.add(keymap[e.code]);}if(e.code==='KeyE'&&!e.repeat){e.preventDefault();if(near&&room.phase==='playing'&&Date.now()+offset>=room.game.starts)onInteract();}};
 const keyup=e=>{if(keymap[e.code])keys.delete(keymap[e.code]);};
 const clear=()=>{keys.clear();touchKeys.clear();};
 window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
 const touches=[];for(const b of host.querySelectorAll('[data-move]')){const k=b.dataset.move;const down=e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);touchKeys.add(k);};const up=e=>{touchKeys.delete(k);};b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up);touches.push([b,down,up]);}
 function input(){const has=k=>keys.has(k)||touchKeys.has(k);let u=Number(has('d'))-Number(has('a')),v=Number(has('s'))-Number(has('w'));let l=Math.hypot(u,v);if(l>1){u/=l;v/=l;} // Camera-relative world movement: right and screen-down.
 return {x:u*.832+v*.555,z:-u*.555+v*.832,sprint:has('shift')};}
 function localWalkable(x,z){const b=L.bounds,r=L.radius;return x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ&&!L.fixtures.some(o=>Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r);}
 function send(now){if(dead||inflight||now-lastSend<125||room.phase!=='playing'||document.hidden)return;lastSend=now;inflight=true;const started=Date.now(),data=input();motion(data).then(s=>{if(dead||!s||!Array.isArray(s.players))return;lastSnapshot=performance.now();offset=offset*.8+(s.serverNow-(started+Date.now())/2)*.2;status.textContent='EN LÍNEA';for(const p of s.players){const a=actors.get(p.id);if(a&&p.pos){a.tx=p.pos.x;a.tz=p.pos.z;a.angle=p.pos.angle;a.moving=p.pos.moving;}}}).catch(()=>{if(!dead)status.textContent='RECONECTANDO…';}).finally(()=>{inflight=false;});}
 function animateActor(a,dt,t,local,active){
  const pos=a.wrap.position;let desiredX=a.tx,desiredZ=a.tz,dir=a.angle,moving=a.moving;
  if(local&&active){const i=input(),mag=Math.hypot(i.x,i.z);if(mag>.01){const speed=i.sprint?4.6:3.05;const nx=pos.x+i.x*speed*dt,nz=pos.z+i.z*speed*dt;if(localWalkable(nx,pos.z))pos.x=nx;if(localWalkable(pos.x,nz))pos.z=nz;dir=Math.atan2(i.x,i.z);moving=true;}else moving=false;}
  const distance=Math.hypot(pos.x-desiredX,pos.z-desiredZ);const smooth=1-Math.exp(-dt*(local?(distance>1.1?12:3.6):11));pos.x+=(desiredX-pos.x)*smooth;pos.z+=(desiredZ-pos.z)*smooth;
  if(distance>4){pos.x=desiredX;pos.z=desiredZ;}
  a.body.rotation.y=lerpAngle(a.body.rotation.y,dir,1-Math.exp(-dt*13));a.a.animate(t);
  if(moving&&active){a.walk+=dt*(local&&input().sprint?13:9);const w=Math.sin(a.walk);for(const s of [-1,1]){const j=a.joints['thigh'+s],k=a.joints['shin'+s],arm=a.joints['upperArm'+s];if(j)j.rotation.x=w*s*.40;if(k)k.rotation.x=Math.max(0,-w*s)*.52;if(arm)arm.rotation.x=-w*s*.32;}a.body.position.y=Math.abs(w)*.035;}else{for(const s of [-1,1])for(const n of ['thigh','shin']){const j=a.joints[n+s];if(j)j.rotation.x*=Math.exp(-dt*12);}a.body.position.y*=Math.exp(-dt*12);}
 }
 function updateCustomers(dt,t){
  const orders=room.game?.orders||[],live=orders.slice(0,10);for(let i=0;i<live.length;i++){const o=live[i];let a=customers.get(o.id);if(!a){a=makeCustomer(store.moving,o.id);a.g.position.set(L.entry.x,0,L.entry.z);a.phase=0;customers.set(o.id,a);}
   let target;if(o.state==='cashier'){const q=live.filter(x=>x.state==='cashier').findIndex(x=>x.id===o.id);target={x:6.4-(q%2)*1.1,z:1.0+Math.floor(q/2)*1.04};}else{const n=(o.id-1)%4,table=L.fixtures.find(x=>x.id==='table'+(n+1));target={x:table.x+1.25,z:table.z+.65};}
   // Visual customer flow, not a pathfinding simulation. Move via central aisle when crossing the room.
   const p=a.g.position;if(o.state!=='cashier'&&p.x>1.4&&Math.abs(p.z-target.z)>.35)target={x:2.2,z:target.z};let dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz);if(d>.07){const step=Math.min(d,dt*1.75);p.x+=dx/d*step;p.z+=dz/d*step;a.g.rotation.y=lerpAngle(a.g.rotation.y,Math.atan2(dx,dz),Math.min(1,dt*9));a.phase+=dt*8;a.legs.forEach((l,j)=>l.rotation.x=Math.sin(a.phase+j*Math.PI)*.22);}else a.legs.forEach(l=>l.rotation.x*=.85);
  }
  for(const [id,a] of customers)if(!live.some(o=>o.id===id)){let p=a.g.position,dx=L.entry.x-p.x,dz=L.entry.z-p.z,d=Math.hypot(dx,dz);if(d<.22){a.g.removeFromParent();customers.delete(id);continue;}const step=Math.min(d,dt*2.3);p.x+=dx/d*step;p.z+=dz/d*step;a.g.rotation.y=Math.atan2(dx,dz);a.phase+=dt*8;a.legs.forEach((l,j)=>l.rotation.x=Math.sin(a.phase+j*Math.PI)*.25);}
 }
 function drawMini(){if(!minimap)return;const ctx=minimap.getContext('2d'),w=minimap.width,h=minimap.height;ctx.clearRect(0,0,w,h);ctx.fillStyle='#fbe5ef';ctx.fillRect(0,0,w,h);const X=x=>(x+10)*w/20,Z=z=>(z+8)*h/16;ctx.fillStyle='#b57898';for(const f of L.fixtures){ctx.fillRect(X(f.x-f.w/2),Z(f.z-f.d/2),f.w*w/20,f.d*h/16);}for(const [id,a] of actors){ctx.beginPath();ctx.arc(X(a.wrap.position.x),Z(a.wrap.position.z),id===room.you?5:3,0,Math.PI*2);ctx.fillStyle='#'+COLOR[a.p.role].toString(16).padStart(6,'0');ctx.fill();if(id===room.you){ctx.strokeStyle='#48213f';ctx.lineWidth=2;ctx.stroke();}}}
 function updateIntro(t){let phase=t<3?0:t<6?1:t<10?2:t<12?3:t<15?4:5;if(phase!==lastIntro){lastIntro=phase;intro.hidden=phase===5;host.classList.toggle('fd-cinematic',phase!==5);const msg=[['FROZEN DRINK','Una nueva historia comienza'],['GRAN INAUGURACIÓN','Las puertas se abren'],['EL EQUIPO FROZEN','Cocina · Servicio · Caja · Marketing'],['RONDA 01','Prepárate para abrir'],['','¡Abrimos, reinas!']][phase];if(msg){introTitle.textContent=msg[0];introSub.textContent=msg[1];}}
 if(phase===4)introTitle.textContent=String(Math.max(1,Math.ceil(15-t)));}
 function loop(now){if(dead)return;raf=requestAnimationFrame(loop);let dt=Math.min(.05,Math.max(0,(now-lastFrame)/1000));lastFrame=now;if(document.hidden)return;elapsed+=dt;const g=room.game,t=Math.max(0,(Date.now()+offset-(g.introAt||g.starts-15000))/1000),active=t>=15&&room.phase==='playing';send(now);
  for(const [id,a] of actors)animateActor(a,dt,elapsed,id===room.you,active);updateCustomers(dt,elapsed);
  updateIntro(t);store.front.visible=t<6.05;store.open(ease((t-3.1)/2.0));if(wasIntro&&t>=6.05){renderer.shadowMap.needsUpdate=true;wasIntro=false;}
  const me=actors.get(room.you);if(t<15){const c=introPose(t);camera.position.copy(c.pos);look.copy(c.target);}else if(me){const p=me.wrap.position;lookGoal.set(p.x*.65,0,p.z*.62);camGoal.copy(lookGoal).add(new T.Vector3(9.2,13.7,13.8));const f=1-Math.exp(-dt*3.2);camera.position.lerp(camGoal,f);look.lerp(lookGoal,f);}camera.lookAt(look);
  if(me){const stations=L.stations[me.p.role]||[];let best=stations.map(s=>({...s,d:Math.hypot(s.x-me.wrap.position.x,s.z-me.wrap.position.z)})).sort((a,b)=>a.d-b.d)[0];near=Boolean(active&&best&&best.d<1.7);let msg=active?(near?'E · Interactuar — '+best.label:'WASD · Ve a '+(best?.label||'tu estación')):t<15?'Preparando apertura…':'Ronda terminada';if(lastPrompt!==msg){prompt.textContent=msg;lastPrompt=msg;}}
  if(now-lastMini>160){drawMini();lastMini=now;}renderer.render(scene,camera);
  frameCount++;frameTime+=dt;if(frameTime>3){if(frameCount/frameTime<35&&quality>.86){quality=Math.max(.85,quality-.16);renderer.setPixelRatio(quality);resize();}frameCount=0;frameTime=0;}
 }
 let on=false;const api={update(next){room=next;updateActors(room);if(!lastSnapshot&&next.serverNow)offset=next.serverNow-Date.now();},destroy(){if(dead)return;dead=true;cancelAnimationFrame(raf);ro.disconnect();clear();window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);for(const [b,d,u] of touches){b.removeEventListener('pointerdown',d);b.removeEventListener('pointerup',u);b.removeEventListener('pointercancel',u);b.removeEventListener('lostpointercapture',u);}dispose(scene);store.dispose();renderer.dispose();renderer.domElement.remove();}};
 host.querySelector('.fd-load').hidden=true;loop(performance.now());return api;
}
