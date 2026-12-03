import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const flavors=[['MANGO',0xffac26],['FRESA',0xf74478],['MORA AZUL',0x41a7ed],['MANZANA',0x78d947],['UVA',0x9d65c8],['MARACUYÁ',0xffd34a],['SANDÍA',0xff7296],['COCO',0xf2e4cc]];
export function buildShop(scene,layout){
 const world=new T.Group();scene.add(world);
 const mats=new Map(),geo=new Map();
 const mat=(c,r=.65,m=0,e=0)=>{const k=[c,r,m,e].join();if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,emissive:c,emissiveIntensity:e}));return mats.get(k);};
 const mesh=(g,m,x,y,z,p=world,shadow=true)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;p.add(o);return o;};
 const box=(w,h,d,c,x,y,z,p=world,r=.04,rough=.55,metal=0)=>{const k=[w,h,d,r].join();if(!geo.has(k))geo.set(k,r?new RoundedBoxGeometry(w,h,d,2,Math.min(r,w*.49,h*.49,d*.49)):new T.BoxGeometry(w,h,d));return mesh(geo.get(k),mat(c,rough,metal),x,y,z,p);};
 const cyl=(rt,rb,h,c,x,y,z,p=world,rough=.5,metal=0,n=24)=>{const k=[rt,rb,h,n].join();if(!geo.has(k))geo.set(k,new T.CylinderGeometry(rt,rb,h,n));return mesh(geo.get(k),mat(c,rough,metal),x,y,z,p);};
 const sphere=(r,c,x,y,z,p=world)=>{const k='s'+r;if(!geo.has(k))geo.set(k,new T.SphereGeometry(r,16,12));return mesh(geo.get(k),mat(c),x,y,z,p);};
 const group=(x,y,z,p=world)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;};
 function tube(points,r,c,p=world,metal=0){return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q))),24,r,8,false),mat(c,.4,metal),0,0,0,p);}
 function label(text,w,h,x,y,z,p=world,opt={}){
   const cv=document.createElement('canvas');cv.width=1536;cv.height=Math.max(192,Math.round(1536*h/w));const ctx=cv.getContext('2d');
   if(opt.bg){ctx.fillStyle=opt.bg;ctx.beginPath();ctx.roundRect(0,0,cv.width,cv.height,25);ctx.fill();}
   ctx.font='800 '+Math.floor(cv.height*(opt.size||.48))+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=opt.color||'#fff';if(opt.glow){ctx.shadowColor=opt.glow;ctx.shadowBlur=24;}ctx.fillText(text,cv.width/2,cv.height/2,cv.width*.94);
   const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;return mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide}),x,y,z,p,false);
 }
 const cream=0xfff1eb,pink=0xf0a0c3,rose=0xbd4a86,deep=0x65304f,gold=0xcba363,steel=0xbfc5ca,white=0xfff9f4;
 const cv=document.createElement('canvas');cv.width=cv.height=512;const ctx=cv.getContext('2d');ctx.fillStyle='#f9e7ed';ctx.fillRect(0,0,512,512);let seed=812;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<1100;i++){ctx.fillStyle=['#e5b7c6','#fff6f1','#d6cad5','#d8a3b7'][i%4];ctx.beginPath();ctx.ellipse(rnd()*512,rnd()*512,1+rnd()*4,1+rnd()*2,rnd()*6.28,0,6.28);ctx.fill();}
 const floorTex=new T.CanvasTexture(cv);floorTex.colorSpace=T.SRGBColorSpace;floorTex.wrapS=floorTex.wrapT=T.RepeatWrapping;floorTex.repeat.set(11,8);floorTex.anisotropy=8;
 box(28.6,.38,20.6,deep,-4,-.23,2,world,.12);
 mesh(new T.PlaneGeometry(28,20),new T.MeshStandardMaterial({map:floorTex,roughness:.66}),-4,-.025,2,world,false).rotation.x=-Math.PI/2;
 const tileMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.67,transparent:true,opacity:.35});
 const tiles=new T.InstancedMesh(new T.BoxGeometry(.975,.018,.975),tileMat,560);const mx=new T.Matrix4();let i=0;for(let x=0;x<28;x++)for(let z=0;z<20;z++){mx.makeTranslation(x-17.5,0,z-7.5);tiles.setMatrixAt(i,mx);tiles.setColorAt(i,new T.Color((x+z)%2?0xfff7f3:0xf8c8dc));i++;}tiles.receiveShadow=true;world.add(tiles);
 box(30,.16,3.3,0x9c9aa9,-4,-.18,13.6,world,.03);for(let x=-18;x<11;x++)box(.98,.035,3.2,0xbbb8c0,x,-.075,13.6,world,.02);
 box(28.2,3.5,.23,cream,-4,1.75,-8.05);box(.23,3.5,20.2,cream,-18.05,1.75,2);
 for(const x of [-17.5,-13.5,-9.5,-5,-.5,4,8.5]){box(.1,3.3,.13,rose,x,1.65,-7.89);box(.13,.12,.15,gold,x,3.28,-7.86);}
 box(28,.12,.18,gold,-4,3.45,-7.9);box(28,.16,.22,pink,-4,.13,-7.87);box(.18,.13,20,pink,-17.89,.13,2);
 for(let z=-6.5;z<11;z+=2.6){box(.09,2.4,2.25,0xf5cbdd,-17.90,1.53,z);box(.12,.06,2.35,gold,-17.83,2.8,z);}
 box(21.1,.26,.2,pink,-7.45,.13,12.02);box(3.4,.26,.2,pink,8.25,.13,12.02);box(.2,.26,20,pink,10.02,.13,2);
 for(const x of [3.1,6.5]){box(.19,3.05,.22,rose,x,1.52,12.04);box(.27,.16,.26,gold,x,3.04,12.04);}
 const glass=new T.MeshStandardMaterial({color:0xc8e9e9,transparent:true,opacity:.18,roughness:.12,depthWrite:false,side:T.DoubleSide});
 const doors=[];for(const s of [-1,1]){const g=group(4.8+s*.75,0,12.03);g.userData.dynamic=true;mesh(new T.BoxGeometry(1.43,2.58,.045),glass,0,1.32,0,g,false);box(.045,2.63,.065,gold,s*.70,1.32,0,g);box(.045,2.63,.065,gold,-s*.70,1.32,0,g);box(1.45,.045,.07,gold,0,2.62,0,g);box(.06,.28,.09,gold,-s*.57,1.28,.09,g);doors.push({g,s});}
 const facade=group(4.8,3.25,12.04);box(5,.66,.34,deep,0,0,0,facade,.13);label('FROZEN DRINK',4.75,.59,0,0,.18,facade,{color:'#ffd1e9',glow:'#ff54a8',size:.53});
 const backSign=group(0,2.85,-7.86);box(6.8,.82,.12,deep,0,0,0,backSign,.12);label('FROZEN DRINK',6.5,.75,0,0,.075,backSign,{color:'#ffb5dc',glow:'#ff67aa',size:.52});
 label('SLUSH • CLUB • GOOD VIBES',5,.29,0,2.28,-7.77,world,{color:'#8e4270',size:.57});
 function counter(x,z,w,d,c=pink){const g=group(x,0,z);box(w,.92,d,c,0,.46,0,g,.085);box(w+.09,.115,d+.09,white,0,.97,0,g,.045);box(w-.16,.08,d-.11,deep,0,.07,0,g);for(let a=-w/2+.48;a<w/2-.2;a+=.95){box(.82,.61,.045,c,a,.49,d/2+.02,g,.04);box(.30,.055,.065,gold,a,.68,d/2+.06,g,.025);}return g;}
 counter(-3.5,-6.6,11.8,1.55);
 const machines=[];
 function machine(x,z,name,color){const g=group(x,1.03,z);
  box(1.14,.25,1.02,steel,0,.13,0,g,.08,.28,.45);box(1.05,.09,.9,deep,0,.285,0,g);
  box(1.04,.16,.82,0x30333c,0,1.43,0,g,.065);box(1.08,.14,.9,steel,0,1.53,0,g,.06,.3,.4);
  const drink=mesh(new RoundedBoxGeometry(.85,.87,.65,3,.14),mat(color,.48),0,.8,0,g);drink.userData.dynamic=true;
  mesh(new RoundedBoxGeometry(.99,1.04,.79,4,.13),glass,0,.86,0,g,false);
  const auger=cyl(.035,.035,.69,0xeae9e7,0,.76,0,g,.35,.2);auger.rotation.z=Math.PI/2;
  const coil=[];for(let j=0;j<48;j++){const a=j/47*Math.PI*5;coil.push([-.34+j/47*.68,.76+Math.cos(a)*.13,.13*Math.sin(a)]);}tube(coil,.021,0xfff1ee,g,.15);
  for(let j=0;j<8;j++){const a=j*2.399;sphere(.021,color,Math.cos(a)*.32,.48+(j%5)*.14,.32,g);}
  box(.38,.21,.23,steel,0,.33,.48,g,.04,.25,.45);cyl(.047,.047,.20,deep,0,.27,.64,g);box(.12,.23,.13,0x28242d,0,.47,.62,g,.04);
  box(.67,.055,.36,0x48434b,0,.055,.53,g,.035);for(let j=0;j<7;j++)box(.035,.012,.28,steel,-.24+j*.08,.087,.53,g,0);
  label(name,.94,.16,0,1.43,.43,g,{color:'#ffffff',size:.65});const led=box(.09,.05,.014,0x7ffa9d,.40,.15,.517,g,.015);led.material=mat(0x64f599,.4,0,.9);led.userData.dynamic=true;machines.push({drink,led});
 }
 flavors.forEach(([n,c],j)=>machine(-8.1+j*1.31,-6.55,n,c));
 counter(-.6,-2.7,5,1.05,0xd77fae);label('PICK UP / ENTREGA',4.5,.28,-.6,.57,-2.145,world,{color:'#fff9f6',size:.67});
 function cup(x,y,z,c,p=world){const g=group(x,y,z,p);cyl(.105,.074,.25,c,0,.125,0,g,.35);cyl(.112,.112,.025,white,0,.26,0,g);const s=cyl(.012,.012,.25,0xf598c6,.04,.35,0,g);s.rotation.z=-.18;return g;}
 // The pickup counter now displays actual completed cups, managed by kitchen3d.js.
 for(let j=0;j<5;j++){const x=-.6+j*.47;box(.39,.18,.63,steel,x,1.13,-2.7,world,.035);box(.33,.15,.54,[0xf1658e,0xb51f4d,0x81b4e2,0xe0af5b,0x9d71d0][j],x,1.175,-2.7,world,.03);for(let k=0;k<6;k++)sphere(.035,[0xff8eb1,0xfbd683,0x9edac2][k%3],x-.11+(k%3)*.10,1.26,-2.85+Math.floor(k/3)*.2);}
 const fridge=group(-8.8,0,-3.9);box(1.1,2.25,3.2,steel,0,1.125,0,fridge,.08,.38,.35);for(let k=0;k<2;k++){const z=-.77+k*1.54;box(.075,1.83,1.38,0x90b9c0,.58,1.15,z,fridge,.045,.24,.15);box(.09,.72,.06,deep,.65,1.25,z+.48,fridge,.03);for(let j=0;j<3;j++)box(.08,.04,1.22,white,.64,.55+j*.55,z,fridge);}
 const store=group(9,0,4.8);for(let y=.28;y<2.5;y+=.55){box(.85,.07,3.6,steel,0,y,0,store);for(let z=-1.35;z<1.5;z+=.7){box(.56,.38,.56,0xc6a081,0,y+.23,z,store,.035);box(.58,.04,.08,0xe4c8aa,0,y+.43,z,store);}}for(const z of [-1.7,1.7])for(const x of [-.4,.4])box(.06,2.65,.06,deep,x,1.32,z,store);
 const cash=counter(6.2,.3,3.3,1.25,0xd6a080);label('CAJA / CHECK OUT',3,.25,6.2,.55,.96,world,{color:'#fff',size:.65});
 const pos=group(6.0,1.035,.25);box(.51,.10,.36,deep,0,.05,0,pos);box(.11,.32,.11,steel,0,.22,0,pos);const monitor=box(.66,.41,.09,0x25242d,0,.52,0,pos,.04);monitor.rotation.x=-.14;label('FROZEN POS',.58,.30,0,.53,.06,pos,{bg:'#263f3b',color:'#9ff9c2',size:.37});
 box(.37,.09,.25,0x45404c,6.72,1.08,.55);for(let j=0;j<9;j++)box(.055,.02,.045,0xcac7d0,6.61+j%3*.08,1.14,.49+Math.floor(j/3)*.065);
 box(.37,.16,.38,white,7.12,1.11,.12);box(.27,.014,.16,0x57515a,7.12,1.2,.15);
 // Dining booths: padded curved backs, brass legs, marble tables.
 for(const [x,z] of layout.obstacles.filter(o=>o.w===2.65).map(o=>[o.x,o.z])){
   const g=group(x,0,z);const num=layout.obstacles.filter(o=>o.w===2.65).findIndex(o=>o.x===x&&o.z===z)+1;const tableSign=label('MESA '+num,.8,.23,0,1.35,0,g,{bg:'#48283e',color:'#e7fdff',size:.61});cyl(.67,.67,.095,white,0,.82,0,g,.35);cyl(.08,.15,.74,gold,0,.40,0,g,.4,.65);cyl(.41,.45,.065,gold,0,.04,0,g,.4,.6);
   for(const side of [-1,1]){const c=group(side*.94,0,0,g);box(.58,.16,.71,pink,0,.46,0,c,.08);box(.15,.56,.73,0xe383af,side*.26,.77,0,c,.07);for(const xx of [-.19,.19])for(const zz of [-.25,.25])cyl(.026,.025,.40,gold,xx,.21,zz,c,.4,.6);for(let j=0;j<3;j++)box(.02,.35,.018,0xf4b2d0,side*.176,.78,-.21+j*.21,c,.006);}
   cyl(.09,.06,.20,0xe2bb8c,0,.98,0,g);for(let k=0;k<5;k++)sphere(.06,[0xf284ac,0xffdbe5,0xefaac5][k%3],Math.cos(k*2.4)*.08,1.10+Math.sin(k)*.04,Math.sin(k*2.4)*.08,g);
   for(const xx of [-.37,.37]){cyl(.14,.14,.015,0xebc6d5,xx,.877,.18,g);cup(xx,.89,.18,0xff98be,g);}
 }
 // Studio: acoustic wall, photo backdrop, neon, tripod and ring lamp.
 const studio=group(8.5,0,-6.4);box(2.4,.12,1.45,0xd28bad,0,.06,0,studio,.07);box(2.25,2.65,.17,0x734361,0,1.45,-.59,studio,.08);
 for(let j=0;j<12;j++)box(.105,2.40,.08,0xac628f,-1.03+j*.187,1.45,-.48,studio,.035);
 label('FROZEN LIVE',2.05,.32,0,2.40,-.42,studio,{color:'#ffc1e8',glow:'#ff62af',size:.57});
 const ring=group(8.35,0,-5.98);for(let j=0;j<3;j++){const a=j*Math.PI*2/3;const v=new T.Vector3(Math.cos(a)*.35,.04,Math.sin(a)*.35),u=new T.Vector3(0,.65,0);const d=v.clone().sub(u);const o=cyl(.027,.027,d.length(),0x34313c,0,0,0,ring);o.position.copy(u.clone().add(v).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());}
 cyl(.028,.028,1.62,0x37323d,0,.86,0,ring);const tor=mesh(new T.TorusGeometry(.33,.052,12,48),mat(0xffe6ef,.3,0,1.5),0,1.78,0,ring);box(.17,.31,.07,0x222129,0,1.78,.04,ring);box(.14,.26,.009,0x72bbba,0,1.78,.08,ring,.01);
 // Wall menu and decorative neon sconces.
 for(const [x,title,sub] of [[-7.5,'FROZEN MENU','8 SABORES'],[5.4,'GOOD VIBES','ICE COLD']]){
   box(2.7,.8,.10,deep,x,2.92,-7.82,world,.08);label(title,2.5,.35,x,3.06,-7.75,world,{color:'#ffe4f2',size:.62});label(sub,2.45,.23,x,2.76,-7.75,world,{color:'#f6afca',size:.57});
 }
 for(const x of [-9.3,3.1,8.5]){const g=group(x,2.4,-7.72);box(.18,.42,.17,gold,0,0,0,g);cyl(.12,.16,.23,0xffeadb,0,.23,.17,g);sphere(.10,0xffe6c4,0,.25,.18,g).material=mat(0xffdec1,.35,0,.8);}
 function plant(x,z){const g=group(x,0,z);cyl(.31,.23,.44,0xf5ccda,0,.22,0,g);cyl(.30,.30,.025,0x594538,0,.45,0,g);for(let j=0;j<10;j++){const a=j*2.4,stem=cyl(.014,.014,.68,0x437a64,Math.cos(a)*.11,.75,Math.sin(a)*.11,g);stem.rotation.z=Math.cos(a)*.42;const l=sphere(.16,0x609a79,Math.cos(a)*(.23+j%2*.08),.98+j%3*.15,Math.sin(a)*.24,g);l.scale.set(.65,1.8,.38);l.rotation.z=Math.cos(a)*.65;l.rotation.y=a;}}
 plant(-17.1,10.8);plant(9.4,-1.7);plant(2.1,12.8);plant(7.5,12.8);

 // Emissive strips and soft halos: no extra shadow-casting lights.
 const neonMat=(c)=>new T.MeshBasicMaterial({color:c});
 function neon(w,h,d,x,y,z,c){const n=mesh(new T.BoxGeometry(w,h,d),neonMat(c),x,y,z,world,false);n.material.toneMapped=false;return n;}
 neon(27.7,.07,.06,-4,3.25,-7.72,0xff5ab3);neon(27.7,.05,.06,-4,.30,-7.72,0x6eeeff);
 neon(.07,.07,19.5,-17.70,3.12,2,0xff6cbd);neon(.06,.05,19.5,-17.69,.28,2,0x81edff);
 neon(11.4,.065,.055,-3.5,.82,-5.77,0xff8bce);neon(4.8,.07,.06,-.6,.80,-2.12,0x72ecff);
 neon(3.12,.07,.06,6.2,.83,.99,0xff73c4);
 for(const x of [-16.9,-13.1,-9.6,3.8,9.2])neon(.06,2.45,.05,x,1.66,-7.70,0xff92d1);
 const lounge=group(-13.7,2.57,-7.77);box(5.8,1,.10,deep,0,0,0,lounge,.10);label('FROZEN SOCIAL CLUB',5.5,.66,0,.07,.075,lounge,{color:'#b6f8ff',glow:'#6deaff',size:.53});
 label('DANCE • SLUSH • REPEAT',5.4,.25,0,-.30,.08,lounge,{color:'#ffb3db',size:.58});
 for(const x of [-14,-7.8,-1.6,5.8]){const g=group(x,3.6,-.2);cyl(.22,.38,.20,deep,0,0,0,g);const disk=cyl(.34,.34,.035,0xffe5ed,0,-.11,0,g);disk.material=mat(0xffc6e7,.4,0,.9);}
 const neonL=new T.PointLight(0xff67bd,9,8,2);neonL.position.set(-13,2.6,-6.7);scene.add(neonL);
 const neonR=new T.PointLight(0x80dfff,7,7,2);neonR.position.set(7.2,2.7,-4.9);scene.add(neonR);
 
 // Station markers live on the ground and are shared with collision map.
 const markers=layout.stations.map((s,i)=>{const colors=[0xef67af,0xa56be5,0xe0a05b,0x5cb7c9],g=group(s.x,.025,s.z);const r=mesh(new T.RingGeometry(.72,.79,64),new T.MeshBasicMaterial({color:colors[i],transparent:true,opacity:.75,side:T.DoubleSide}),0,0,0,g,false);r.rotation.x=-Math.PI/2;return r;});
 const sparks=machines.map((_,i)=>{const g=group(-8.1+i*1.31,2.23,-6.1);for(let j=0;j<7;j++){const p=mesh(new T.SphereGeometry(.035,6,5),new T.MeshBasicMaterial({color:j%2?0xffb52f:0xfff5bb}),0,0,0,g,false);p.userData.dynamic=true;}g.visible=false;return g;});
 // Upgraded fixtures are actual scene objects, shown only when purchased.
 const premium={turbo:group(0,0,0),storage:group(0,0,0),studio:group(0,0,0),comfort:group(0,0,0),pos:group(0,0,0)};
 for(const g of Object.values(premium))g.userData.dynamic=true;
 for(let i=0;i<8;i++){const x=-8.1+i*1.31;box(.98,.085,.82,0xd9b76b,x,2.64,-6.55,premium.turbo,.035,.28,.5);label('TURBO',.7,.13,x,2.72,-6.08,premium.turbo,{color:'#fff4ce',size:.65});}
 box(1.07,.15,3.15,0xc8ecf6,-8.8,2.29,-3.9,premium.storage,.04,.3,.4);label('XL • 10',.8,.24,-8.8,2.38,-2.26,premium.storage,{color:'#e6faff'});
 for(const [x,z] of layout.obstacles.filter(o=>o.w===2.65).map(o=>[o.x,o.z])){cyl(.64,.64,.023,0xe9c48b,x,.879,z,premium.comfort,.3,.4);cyl(.59,.59,.025,white,x,.896,z,premium.comfort,.35);for(const side of [-1,1])box(.54,.035,.66,0xa94c7b,x+side*.94,.555,z,premium.comfort,.016);}
 box(.65,.34,.08,0x272538,7.05,1.56,.2,premium.pos,.035);label('SMART POS',.59,.28,7.05,1.56,.25,premium.pos,{bg:'#214b3d',color:'#b5ffe0',size:.43});
 for(const x of [7.67,9.32]){box(.09,1.7,.09,0x34313b,x,1.08,-6.55,premium.studio,.025);box(.29,.56,.12,0xffd0ee,x,1.94,-6.49,premium.studio,.045);label('LIVE+',.3,.15,x,2.28,-6.41,premium.studio,{color:'#ffb9e3',glow:'#ff69b7'});}
 for(const g of Object.values(premium))g.visible=false;
 batchStatic(world);world.updateMatrixWorld(true);world.traverse(o=>{for(let p=o;p&&p!==world;p=p.parent)if(p.userData.dynamic)return;o.updateMatrix();o.matrixAutoUpdate=false;});return {world,update(t,opening,active,stock,broken,upgrades){premium.turbo.visible=upgrades?.prepFactor<1;premium.storage.visible=upgrades?.capacity>6;premium.studio.visible=upgrades?.views>1;premium.comfort.visible=upgrades?.patience>0;premium.pos.visible=!!upgrades?.autoChange;sparks.forEach((g,i)=>{g.visible=active&&!!broken?.[i];if(g.visible)g.children.forEach((p,j)=>{const a=t*3+j*2.39,h=(t*1.8+j*.13)%1;p.position.set(Math.cos(a)*h*.28,h*.62,Math.sin(a)*h*.17);p.scale.setScalar(1-h*.7);});});for(const {g,s} of doors)g.position.x=4.8+s*(.75+1.15*opening);markers.forEach((m,i)=>m.material.opacity=(active?.56:.2)+Math.sin(t*2+i)*.12);machines.forEach(({drink,led},i)=>{const amount=Array.isArray(stock)?Math.max(.035,Math.min(1,stock[i]/(upgrades?.capacity||6))):1;drink.scale.y=amount*(1+Math.sin(t*.9+i)*.008);drink.position.y=.365+.435*amount;if(led){led.material=mat(broken?.[i]?0xff8a31:stock?.[i]===0?0xf35a64:0x64f599,.4,0,.9);}});},stationLabels:layout.stations};
}

// Bake opaque, stationary geometry into a small number of material batches.
function batchStatic(root){
 root.updateMatrixWorld(true);const groups=new Map(),allOriginal=new Set();
 root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||Array.isArray(o.material)||o.material.transparent||o.material.map||!o.geometry.attributes.normal||!o.geometry.attributes.uv)return;for(let n=o;n&&n!==root;n=n.parent)if(n.userData.dynamic)return;const k=o.material.uuid+'|'+o.castShadow;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(o);});
 for(const entries of groups.values()){if(entries.length<3)continue;const copies=entries.map(o=>{const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrixWorld);return g;});let combined;try{combined=mergeGeometries(copies,false);}finally{copies.forEach(g=>g.dispose());}if(!combined)continue;const batch=new T.Mesh(combined,entries[0].material);batch.castShadow=entries[0].castShadow;batch.receiveShadow=true;root.add(batch);for(const o of entries){allOriginal.add(o.geometry);o.removeFromParent();}}
 const used=new Set();root.traverse(o=>{if(o.geometry)used.add(o.geometry);});for(const g of allOriginal)if(!used.has(g))g.dispose();
}
