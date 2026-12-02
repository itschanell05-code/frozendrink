import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {makeBackup} from './avatar-fallback.js';
let stop=()=>{};
let sourcePromise;
const sourceList=()=>sourcePromise||=(fetch('/assets/model-sources.json?v=051').then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();}).catch(()=>({})));
export function destroy(){stop();stop=()=>{};}
export function preview(host,file){
 destroy();
 const message=host.querySelector('.model-msg'),caption=host.querySelector('.model-caption');
 message.hidden=false;message.textContent='Preparando personaje…';
 let renderer;try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});}catch(e){message.textContent='Este navegador no tiene WebGL habilitado. Activa la aceleración gráfica.';console.warn('[FrozenDrink] WebGL:',e);return;}
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.16;host.prepend(renderer.domElement);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(32,1,.05,50),controls=new OrbitControls(camera,renderer.domElement);
 controls.enablePan=false;controls.enableDamping=true;controls.minDistance=2.8;controls.maxDistance=7;controls.target.set(0,.93,0);camera.position.set(0,1.05,4);controls.update();
 scene.add(new THREE.HemisphereLight(0xfff7fc,0xb386a7,2.1));
 const key=new THREE.DirectionalLight(0xffffff,2.9);key.position.set(3,5,4);scene.add(key);
 const rim=new THREE.DirectionalLight(0xffc1df,1.8);rim.position.set(-3,2,-2);scene.add(rim);
 const fill=new THREE.DirectionalLight(0xe0f0ff,1.2);fill.position.set(-3,3,4);scene.add(fill);
 const floor=new THREE.Mesh(new THREE.CylinderGeometry(.63,.70,.075,64),new THREE.MeshStandardMaterial({color:0xffe0f0,roughness:.45,metalness:.1}));floor.position.y=-.045;scene.add(floor);
 let dead=false,frame,mixer,display,animateBackup,firstResize=true,abort=new AbortController(),elapsed=0;
 const clock=new THREE.Clock(),loader=new GLTFLoader();
 function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(firstResize){firstResize=false;camera.position.set(0,1.05,Math.max(3.85,2.05/Math.max(.38,camera.aspect)));controls.update();}}
 const ro=new ResizeObserver(resize);ro.observe(host);resize();
 function put(model){
  const b=new THREE.Box3().setFromObject(model),s=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());
  if(!Number.isFinite(s.y)||s.y<=0)throw Error('Geometría vacía');
  if(display){scene.remove(display);dispose(display);}
  const group=new THREE.Group(),scale=1.78/s.y;
  group.add(model);group.scale.setScalar(scale);
  model.position.x-=c.x;model.position.y-=b.min.y;model.position.z-=c.z;
  display=group;scene.add(group);
 }
 const backup=makeBackup(file);put(backup.root);animateBackup=backup.animate;message.hidden=true;caption.textContent='Vista provisional 3D · Cargando modelo detallado…';
 async function getGLB(url){
  const timer=new AbortController(),id=setTimeout(()=>timer.abort(),14000);
  let relay=()=>timer.abort();if(abort.signal.aborted)timer.abort();else abort.signal.addEventListener('abort',relay,{once:true});
  try{
   const response=await fetch(url,{signal:timer.signal,cache:'force-cache'});
   if(!response.ok)throw Error('HTTP '+response.status);
   if(Number(response.headers.get('content-length'))>40*1024*1024)throw Error('Archivo demasiado grande');
   const b=await response.arrayBuffer();
   if(b.byteLength<24||b.byteLength>40*1024*1024)throw Error('Tamaño GLB inválido');
   const header=new DataView(b);
   if(header.getUint32(0,true)!==0x46546c67||header.getUint32(4,true)!==2||header.getUint32(8,true)!==b.byteLength)throw Error('No es un GLB válido');
   return await loader.parseAsync(b,new URL('.',new URL(url,location.href)).href);
  }finally{clearTimeout(id);abort.signal.removeEventListener('abort',relay);}
 }
 async function load(){
  const sources=await sourceList();
  const urls=['/assets/models/'+file+'.glb',...(sources[file]||[])];
  for(const url of urls){
   if(dead)return;
   try{
    const g=await getGLB(url);if(dead){dispose(g.scene);return;}
    let bones=0,mesh=0;g.scene.traverse(o=>{if(o.isBone)bones++;if(o.isSkinnedMesh)mesh++;});
    if(!mesh||bones<10){dispose(g.scene);throw Error('No contiene esqueleto humano');}
    // Avatar Studio stores swappable outfits in the same model; use the default formal variant where present.
    const outfitGroups=['formal','shirt','tee','original'];let variants={};
    g.scene.traverse(o=>{const n=o.name.toLowerCase();if(o.isGroup&&outfitGroups.includes(n))variants[n]=o;});
    if(variants.formal){for(const k of outfitGroups)if(variants[k])variants[k].visible=k==='formal';}
    put(g.scene);animateBackup=null;
    const idle=g.animations.find(a=>/idle|stand|breath/i.test(a.name));
    if(idle){mixer=new THREE.AnimationMixer(g.scene);mixer.clipAction(idle).play();}
    caption.textContent=bones+' huesos · Arrastra para girar';console.info('[FrozenDrink] Modelo cargado',file,url,bones);return;
   }catch(e){if(!dead)console.warn('[FrozenDrink] Modelo',file,url,e.message);}
  }
  if(!dead)caption.textContent='Vista provisional 3D · GLB externo no disponible';
 }
 load().catch(e=>{if(!dead){caption.textContent='Vista provisional 3D · No se pudo descargar el GLB';console.warn('[FrozenDrink] Modelos',e);}});
 function draw(){if(dead)return;frame=requestAnimationFrame(draw);if(document.hidden||!host.clientWidth)return;const dt=Math.min(clock.getDelta(),.05);elapsed+=dt;if(mixer)mixer.update(dt);if(animateBackup)animateBackup(elapsed);controls.update();renderer.render(scene,camera);}
 draw();
 stop=()=>{dead=true;abort.abort();cancelAnimationFrame(frame);ro.disconnect();controls.dispose();if(mixer)mixer.stopAllAction();dispose(scene);renderer.dispose();renderer.domElement.remove();};
}
function dispose(root){const geometries=new Set(),materials=new Set(),textures=new Set();root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});geometries.forEach(x=>x.dispose());materials.forEach(x=>x.dispose());textures.forEach(x=>x.dispose());}
