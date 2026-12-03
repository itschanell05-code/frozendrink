import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const P={pink:0xf5a2c6,dark:0x9c386b,cream:0xfff6f0,wood:0xc88f75,steel:0xc6d1d9,black:0x38303a,gold:0xcaa36d,cyan:0x73d9de};
const flavors=[['MANGO',0xf5b333],['FRESA',0xf23c76],['MORA AZUL',0x39b7e8],['MANZANA',0x83cc50],['UVA',0xaa75cc],['MARACUYÁ',0xf8da62],['SANDÍA',0xf76e9a],['COCO',0xf4e5c8]];
const palette=new Map(),geo=new Map();
const material=(c,rough=.65,metal=0)=>{const k=[c,rough,metal].join();if(!palette.has(k))palette.set(k,new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal}));return palette.get(k);};
const glow=(c,p=.65)=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:p,roughness:.5});
function geom(type,args){const k=type+args.join(',');if(!geo.has(k))geo.set(k,type==='box'?new T.BoxGeometry(...args):type==='round'?new RoundedBoxGeometry(...args):type==='cyl'?new T.CylinderGeometry(...args):new T.SphereGeometry(...args));return geo.get(k);}
const group=(p,x=0,y=0,z=0)=>{let g=new T.Group();g.position.set(x,y,z);p.add(g);return g;};
function mesh(p,g,m,x=0,y=0,z=0){let o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;}
const box=(p,w,h,d,x,y,z,m,r=0)=>mesh(p,r?geom('round',[w,h,d,2,Math.min(r,w/3,h/3,d/3)]):geom('box',[w,h,d]),m,x,y,z);
const cyl=(p,a,b,h,x,y,z,m,n=24)=>mesh(p,geom('cyl',[a,b,h,n]),m,x,y,z);
const ball=(p,x,y,z,r,m)=>mesh(p,geom('ball',[r,16,12]),m,x,y,z);
function torus(p,x,y,z,r,t,m){return mesh(p,new T.TorusGeometry(r,t,10,32),m,x,y,z);}
function line(p,points,r,m){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),16,r,6,false),m);}
function texture(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');draw(ctx,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
function label(p,txt,x,y,z,w,h,opts={}){const t=texture(768,Math.max(96,Math.round(768*h/w)),(c,W,H)=>{c.fillStyle=opts.bg||'#70264d';c.fillRect(0,0,W,H);c.strokeStyle=opts.border||'#f9c9dd';c.lineWidth=6;c.strokeRect(6,6,W-12,H-12);c.textAlign='center';c.textBaseline='middle';c.fillStyle=opts.fg||'#fff4f8';c.font='800 '+Math.min(H*.51, W/(txt.length*.62))+'px Arial';c.fillText(txt,W/2,H/2,W*.91);});const m=new T.MeshBasicMaterial({map:t,side:T.DoubleSide});let o=mesh(p,new T.PlaneGeometry(w,h),m,x,y,z);o.castShadow=false;return o;}
function floorTexture(){return texture(512,512,(c,w,h)=>{c.fillStyle='#fbede8';c.fillRect(0,0,w,h);for(let i=0;i<4;i++)for(let j=0;j<4;j++){c.fillStyle=(i+j)%2?'#f6dce3':'#fff5ef';c.fillRect(i*128+2,j*128+2,124,124);c.strokeStyle='#dfbfc6';c.lineWidth=2;c.strokeRect(i*128+2,j*128+2,124,124);for(let k=0;k<6;k++){c.strokeStyle='rgba(170,123,138,.06)';c.beginPath();c.moveTo(i*128+6,j*128+10+k*19);c.lineTo(i*128+120,j*128+26+k*16);c.stroke();}}});}
function cup(p,x,y,z,color=0xf69ab7,size=1){const g=group(p,x,y,z);g.scale.setScalar(size);cyl(g,.095,.067,.23,0,.115,0,material(color,.32));cyl(g,.103,.103,.025,0,.24,0,material(0xfff6f3,.35));const cap=ball(g,0,.243,0,.087,material(color,.36));cap.scale.y=.5;const straw=cyl(g,.012,.012,.15,.028,.32,0,material(0xfffaf4));straw.rotation.z=-.2;return g;}
function cabinet(g,w,d,h=.95){box(g,w,h,d,0,h/2,0,material(P.pink),.075);box(g,w+.08,.10,d+.09,0,h+.05,0,material(P.cream,.31),.035);box(g,w-.06,.07,d-.03,0,.05,0,material(P.dark,.5));const n=Math.max(1,Math.round(w/.78));for(let i=0;i<n;i++){let x=-w/2+w/n*(i+.5);box(g,w/n-.035,h-.22,.035,x,h/2,d/2+.015,material(0xfbd2e3),.035);box(g,.20,.028,.052,x,h*.72,d/2+.045,material(P.gold,.3,.6),.009);}return h+.1;}
function machine(p,x,y,z,n){const g=group(p,x,y,z),[name,color]=flavors[n];box(g,.83,.30,.73,0,.15,0,material(P.steel,.28,.64),.045);box(g,.74,.12,.68,0,.36,0,material(P.black,.4),.04);const tank=new T.MeshPhysicalMaterial({color:0xe1f6fc,transparent:true,opacity:.23,roughness:.16,metalness:0,depthWrite:false});box(g,.67,.69,.59,0,.78,0,tank,.06);box(g,.57,.56,.50,0,.73,-.015,material(color,.35),.075);box(g,.72,.10,.64,0,1.17,0,material(P.black,.5),.035);box(g,.68,.10,.61,0,1.23,0,material(P.pink),.04);let tap=cyl(g,.046,.046,.19,0,.49,.36,material(P.steel,.25,.7));tap.rotation.x=Math.PI/2;box(g,.08,.19,.08,0,.61,.44,material(P.black),.024);cyl(g,.067,.067,.07,0,.42,.45,material(P.steel,.2,.65));box(g,.53,.035,.23,0,.045,.42,material(P.black),.025);for(let j=0;j<6;j++)box(g,.045,.013,.21,-.19+j*.077,.071,.42,material(P.steel,.38,.7));label(g,name,0,.91,.309,.60,.19,{bg:'#4d2940'});ball(g,.29,.18,.376,.025,glow(0x8bf7a5,1));return g;}
function plant(g){cyl(g,.31,.23,.44,0,.22,0,material(0xe1a5b6),32);cyl(g,.27,.27,.025,0,.45,0,material(0x6c544b));for(let j=0;j<8;j++){let a=j*Math.PI*2/8;let stem=line(g,[[0,.45,0],[Math.cos(a)*.16,.85,Math.sin(a)*.16],[Math.cos(a)*.29,1.24+(j%3)*.15,Math.sin(a)*.29]],.017,material(0x557c59));let leaf=ball(g,Math.cos(a)*.27,1.12+(j%3)*.12,Math.sin(a)*.27,.20,material(j%2?0x499471:0x80b38a));leaf.scale.set(.50,1.7,.28);leaf.rotation.z=-Math.cos(a)*.58;leaf.rotation.x=Math.sin(a)*.58;}}
function seat(p,x,z,rot){let g=group(p,x,0,z);g.rotation.y=rot;for(const a of [-1,1])for(const b of [-1,1])cyl(g,.035,.036,.42,a*.20,.21,b*.19,material(P.gold,.34,.5),12);box(g,.52,.12,.50,0,.47,0,material(0xe995b5),.055);box(g,.52,.45,.11,0,.74,-.22,material(P.pink),.05);return g;}
function table(g,id){cyl(g,.63,.63,.10,0,.77,0,material(P.cream,.32),48);cyl(g,.09,.14,.69,0,.365,0,material(P.gold,.31,.65));cyl(g,.38,.38,.06,0,.05,0,material(P.gold,.35,.6));for(let i=0;i<4;i++){let a=i*Math.PI/2;seat(g,Math.sin(a)*.91,Math.cos(a)*.91,a+Math.PI);}cyl(g,.095,.07,.16,0,.90,0,material(0xd787a7));for(let j=0;j<3;j++){line(g,[[0,.95,0],[.07*(j-1),1.1,.04],[.10*(j-1),1.23,.03]],.009,material(0x54865a));ball(g,.10*(j-1),1.23,.03,.049,material(j%2?0xf7b6d1:0xffeee3));}label(g,'MESA '+id,0,.825,.38,.43,.17,{bg:'#9d4872'}).rotation.x=-Math.PI/2;}
function topper(g,x,z,y,i){box(g,.48,.15,.46,x,y+.075,z,material(P.steel,.33,.65),.025);box(g,.42,.04,.40,x,y+.16,z,material(0x533743),.02);for(let j=0;j<12;j++){let xx=x+((j%4)-1.5)*.087,zz=z+(Math.floor(j/4)-1)*.11;ball(g,xx,y+.2+(j%3)*.016,zz,.045,material([0xf65791,0xbd3056,0xeedc58,0xb47944,0x8ad4e5][i]));}}
function fridge(g,w,d){box(g,w,2.52,d,0,1.26,0,material(P.steel,.28,.58),.08);for(const s of [-1,1]){box(g,w*.48,2.21,.095,s*w*.25,1.32,d/2+.015,material(0xd9edf1,.24),.035);box(g,w*.39,1.72,.025,s*w*.25,1.38,d/2+.068,material(0x718f9f,.24),.025);for(let i=0;i<4;i++){box(g,w*.38,.035,.03,s*w*.25,.63+i*.39,d/2+.092,material(0xe2edef));for(let j=0;j<3;j++)box(g,.10,.19,.035,s*w*.25+(j-1)*.15,.75+i*.39,d/2+.098,material(flavors[(j+i)%8][1]),.015);}box(g,.035,.34,.05,s*.06,1.24,d/2+.13,material(P.black),.01);}label(g,'FRÍO',0,2.39,d/2+.065,w*.65,.18);}
function shelf(g,w,d){for(const s of [-1,1])for(const z of [-1,1])box(g,.055,2.05,.055,s*(w/2-.04),1.025,z*(d/2-.04),material(P.steel,.4,.6));for(let i=0;i<4;i++){box(g,w,.07,d,0,.20+i*.54,0,material(P.steel,.4,.55));for(let j=0;j<3;j++){box(g,w*.76,.30,d*.25,0,.39+i*.54,(j-1)*d*.29,material([0xd6a677,0xf9e1d0,0xd4a6b7][(i+j)%3]),.025);}}}
function backdrop(p,x,y,z,w,h,text){let g=group(p,x,y,z);box(g,w,h,.14,0,0,0,material(0x8a3d65),.06);for(let i=0;i<16;i++)box(g,.055,h-.15,.04,-w/2+.1+i*(w-.2)/15,0,.09,material(i%2?0xd77caa:0xb65382));label(g,text,0,0,.135,w*.86,h*.39,{bg:'#6d2850',fg:'#ffd7f0'});return g;}
export function buildStore(scene,L){
 const staticWorld=group(scene),front=group(scene),moving=group(scene);
 const tile=floorTexture();tile.wrapS=tile.wrapT=T.RepeatWrapping;tile.repeat.set(5,4);const fm=new T.MeshStandardMaterial({map:tile,roughness:.77});
 box(staticWorld,20,.20,16,0,-.11,0,fm);box(staticWorld,23,.17,19,0,-.23,0,material(0xa999a6),.14);
 box(staticWorld,20,3.55,.24,0,1.77,-8,material(0xf2c3d3),.035);box(staticWorld,.20,1.1,16,-10,.55,0,material(0xedbed0),.04);box(staticWorld,.20,1.0,16,10,.50,0,material(0xedbed0),.04);
 box(staticWorld,19.8,.10,.13,0,.11,-7.82,material(P.gold,.42,.42));box(staticWorld,19.8,.10,.13,0,3.41,-7.82,material(P.cream));for(let i=0;i<34;i++)box(staticWorld,.046,3.2,.035,-9.7+i*.588,1.77,-7.85,material(0xe4a8bf));
 backdrop(staticWorld,-4.6,2.96,-7.78,6.8,.78,'FROZEN DRINK · ICE BAR');
 backdrop(staticWorld,7.1,2.85,-7.78,3.5,.68,'FROZEN LIVE');
 const neon=glow(0xff87cf,1.4);box(staticWorld,19.65,.055,.045,0,3.23,-7.78,neon);for(let s of [-1,1])box(staticWorld,.045,.035,15.6,s*9.86,.95,0,neon);
 for(let i=0;i<5;i++){const x=-7.8+i*3.9;line(staticWorld,[[x,3.4,-7.78],[x,3.4,-6.9],[x,3.16,-6.8]],.025,material(P.gold,.4,.5));let a=cyl(staticWorld,.19,.28,.15,x,3.08,-6.8,material(P.gold,.4,.5));ball(staticWorld,x,3.00,-6.8,.11,glow(0xffe3b5,.85));}
 // Real room furniture and counter props use shared layout; collision volumes match furniture footprint.
 for(const o of L.fixtures){let g=group(staticWorld,o.x,0,o.z);
  if(o.kind==='slush'){const y=cabinet(g,o.w,o.d);for(let i=0;i<8;i++)machine(g,-o.w/2+.57+i*(o.w-1.14)/7,y,0,i);}
  else if(o.kind==='prep'){let y=cabinet(g,o.w,o.d);for(let i=0;i<5;i++)topper(g,-2.38+i*.61,-.14,y,i);for(let i=0;i<3;i++){for(let j=0;j<4;j++)cyl(g,.085,.06,.15,1.15+i*.29,y+.075+j*.07,-.14,material(0xfff4f0,.38));}for(let i=0;i<2;i++)cup(g,2.15+i*.38,y,.25,flavors[i][1]);label(g,'PREPARACIÓN / TOPPINGS',0,.72,o.d/2+.065,3.2,.22,{bg:'#9b3c6a'});}
  else if(o.kind==='register'){const y=cabinet(g,o.w,o.d);box(g,.73,.14,.44,.0,y+.08,0,material(P.black),.04);let screen=box(g,.73,.48,.075,0,y+.42,.02,material(P.black),.055);screen.rotation.x=-.15;let scr=label(g,'$  FROZEN POS',0,y+.43,.068,.60,.32,{bg:'#183e42',fg:'#b9f8d1'});scr.rotation.x=-.15;box(g,.33,.055,.24,.79,y+.03,.2,material(P.steel),.03);label(g,'CAJA',0,.52,o.d/2+.07,1.2,.29);for(let i=0;i<3;i++)cup(g,-.9-i*.30,y,.15,flavors[i+4][1],.82);}
  else if(o.kind==='studio'){const y=cabinet(g,o.w,o.d,.78);let ring=torus(g,0,y+1.03,.25,.39,.042,glow(0xffeefb,1.5));for(let i=0;i<3;i++)line(g,[[0,y+.76,.25],[0,y+.35,.25],[Math.cos(i*2.094)*.32,y+.03,.25+Math.sin(i*2.094)*.32]],.021,material(P.black));box(g,.17,.29,.055,0,y+1.02,.28,material(P.black),.027);label(g,'LIVE',0,y+1.02,.312,.13,.24,{bg:'#d42e70'});box(g,.64,.36,.33,-1.05,y+.18,0,material(P.black),.06);for(let i=0;i<3;i++)ball(g,-1.23+i*.18,y+.18,.18,.07,material(0xa27ac5));label(g,'ON AIR',1.0,y+.20,.21,.63,.30,{bg:'#c12e65'});}
  else if(o.kind==='table')table(g,o.id.slice(-1));
  else if(o.kind==='stock'){shelf(g,o.w,o.d);}
  else if(o.kind==='fridge')fridge(g,o.w,o.d);
  else if(o.kind==='bar'){let y=cabinet(g,o.w,o.d);for(let j=0;j<8;j++){let x=-1.05+j*.30;cyl(g,.068,.07,.28,x,y+.14,-.13,material(flavors[j][1],.34));cyl(g,.034,.039,.15,x,y+.34,-.13,material(flavors[j][1],.28));cyl(g,.04,.04,.05,x,y+.43,-.13,material(P.gold,.35,.5));}label(g,'SABORES',0,.65,o.d/2+.06,1.6,.24);}
  else if(o.kind==='bench'){box(g,o.w,.32,o.d,0,.24,0,material(P.gold,.45,.5),.08);box(g,o.w,.23,o.d,0,.45,0,material(0xeaa4c4),.085);box(g,.24,.61,o.d, o.w/2-.14,.76,0,material(P.pink),.07);for(let i=0;i<5;i++)box(g,.85,.04,.018,-.12,.58,-o.d/2+.4+i*.8,material(0xd487aa));}
  else if(o.kind==='plant')plant(g);
 }
 // Opening facade, removed after the cinematic to keep the isometric view unobstructed.
 const glass=new T.MeshPhysicalMaterial({color:0xf1dff0,roughness:.12,transparent:true,opacity:.19,depthWrite:false});
 box(front,20,.29,.52,0,3.25,7.96,material(P.dark),.05);box(front,20,.08,.56,0,3.08,7.96,neon);for(const x of [-9.8,-5.4,-1.0,3.4,7.25,9.8])box(front,.18,3.15,.27,x,1.55,7.94,material(P.gold,.32,.5),.025);
 for(const [x,w] of [[-7.6,4.2],[-3.2,4.2],[1.2,4.2],[8.5,2.35]])box(front,w,2.75,.09,x,1.48,7.98,glass);
 label(front,'FROZEN DRINK',0,3.62,8.24,7.0,.72,{bg:'#a13d75',fg:'#fff1fa'});
 label(front,'GRANIZADOS · FIESTA · SABOR',0,2.85,8.18,6,.29,{bg:'#f6b4d3',fg:'#76345a'});
 const doors=[];for(const s of [-1,1]){let g=group(front,5.35+s*.87,0,7.99);box(g,1.68,2.83,.075,0,1.42,0,glass);for(let x of [-.82,.82])box(g,.07,2.85,.11,x,1.42,0,material(P.gold,.35,.65));box(g,.085,.54,.14,-s*.59,1.35,.08,material(P.gold,.3,.6),.025);doors.push({g,s});}
 // Sidewalk and facade planters.
 box(staticWorld,22.5,.11,2.3,0,-.04,9.3,material(0xd8cbd0),.05);for(let i=0;i<12;i++)box(staticWorld,.018,.015,2.1,-10.7+i*1.94,.025,9.3,material(0xa99ca4));
 // Floor decals at stations.
 for(const [role,stations] of Object.entries(L.stations))for(const s of stations){const c=role==='cook'?0xed6cae:role==='waiter'?0xb885c4:role==='cashier'?0xe0aa55:0x68c4cb;let m=new T.MeshBasicMaterial({color:c,transparent:true,opacity:.23,depthWrite:false});let disc=mesh(staticWorld,new T.RingGeometry(.58,.67,48),m,s.x,.015,s.z);disc.rotation.x=-Math.PI/2;disc.castShadow=false;}
 // Merge opaque static meshes by material: avoid thousands of draw calls while retaining shadows.
 staticWorld.updateMatrixWorld(true);const bins=new Map(),remove=[];
 staticWorld.traverse(o=>{if(!o.isMesh||o.material.transparent||Array.isArray(o.material))return;let g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);if(!g.index){}else{let q=g.toNonIndexed();g.dispose();g=q;}if(!bins.has(o.material))bins.set(o.material,[]);bins.get(o.material).push(g);remove.push(o);});
 for(const o of remove)o.removeFromParent();
 for(const [m,gs] of bins){const g=mergeGeometries(gs,false);if(g)mesh(staticWorld,g,m);for(const q of gs)q.dispose();}
 return {front,moving,doors,open(t){for(const {g,s} of doors)g.position.x=5.35+s*(.87+Math.max(0,Math.min(1,t))*1.55);},dispose(){for(const g of geo.values())g.dispose();for(const m of palette.values())m.dispose();palette.clear();geo.clear();}};
}
export function makeCustomer(parent,i){
 const g=group(parent),skin=material([0xe6ae8a,0xc88d68,0x925e48,0xf1c4a9][i%4]),cloth=material([0x81c0bd,0xb69acc,0xefb276,0x81a8cc,0xe98cb3][i%5]),hair=material([0x392831,0x805032,0xd8b163][i%3]);
 const body=group(g,0,.91,0);box(body,.44,.51,.29,0,.27,0,cloth,.12);cyl(body,.066,.07,.11,0,.58,0,skin);let head=ball(body,0,.76,0,.155,skin);head.scale.y=1.13;let cap=ball(body,0,.83,-.025,.157,hair);cap.scale.set(1,.65,1);for(let s of [-1,1]){ball(body,s*.056,.782,.139,.012,material(0x38313b));let a=group(body,s*.24,.42,0);a.rotation.z=s*.17;cyl(a,.066,.054,.32,0,-.16,0,cloth);ball(a,0,-.34,0,.056,skin);}
 const legs=[];for(let s of [-1,1]){let leg=group(g,s*.115,.94,0);cyl(leg,.088,.062,.43,0,-.215,0,material(0x494655));cyl(leg,.061,.05,.39,0,-.63,0,material(0x494655));box(leg,.15,.095,.24,0,-.86,.04,material(P.black),.04);legs.push(leg);}return {g,legs};
}
