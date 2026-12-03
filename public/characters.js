import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {makeCharacter} from './avatar-fallback.js?v=100rc1';
let stop=()=>{};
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
 let dead=false,frame,display,firstResize=true,elapsed=0;
 const clock=new THREE.Clock();
 function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(firstResize){firstResize=false;camera.position.set(0,1.05,Math.max(3.85,2.05/Math.max(.38,camera.aspect)));controls.update();}else if(camera.aspect<.65){const min=2.05/Math.max(.38,camera.aspect);const dir=camera.position.clone().sub(controls.target);if(dir.length()<min){camera.position.copy(controls.target).add(dir.setLength(min));controls.update();}}}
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
 const character=makeCharacter(file);put(character.root);message.hidden=true;caption.textContent=character.label+' · Arrastra para girar';
 function draw(){if(dead)return;frame=requestAnimationFrame(draw);if(document.hidden||!host.clientWidth)return;const dt=Math.min(clock.getDelta(),.05);elapsed+=dt;character.animate(elapsed);controls.update();renderer.render(scene,camera);}
 draw();
 stop=()=>{dead=true;cancelAnimationFrame(frame);ro.disconnect();controls.dispose();dispose(scene);renderer.dispose();renderer.domElement.remove();};
}
function dispose(root){const geometries=new Set(),materials=new Set(),textures=new Set();root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});geometries.forEach(x=>x.dispose());materials.forEach(x=>x.dispose());textures.forEach(x=>x.dispose());}
