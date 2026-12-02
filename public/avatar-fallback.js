import * as T from 'three';
// Local stylized backup, not a replacement for the downloaded scanned/textured avatars.
const styles={
  sophia:[0xeebf9f,0x4a2526,0xdc438e,0x30263a,0x6b4335],
  mia:[0xd6a17e,0x261e2a,0x8752bb,0x2a2939,0x4f3327],
  priya:[0xc28a68,0x19151c,0x38a9b9,0x222b45,0x352321],
  emma:[0xf3d0b3,0xbb7738,0xe98a43,0x334258,0x648b65],
  olivia:[0xebbc98,0x663a30,0x468e85,0x353548,0x775640]
};
export function makeBackup(name){
 const [skin,hair,shirt,pants,iris]=styles[name]||styles.sophia;
 const root=new T.Group(),materials={};
 const mat=(c,roughness=.75)=>materials[c]||(materials[c]=new T.MeshStandardMaterial({color:c,roughness}));
 const add=(p,g,c,x=0,y=0,z=0)=>{const m=new T.Mesh(g,mat(c));m.position.set(x,y,z);p.add(m);return m;};
 const oval=(p,c,x,y,z,a,b,d)=>{const m=add(p,new T.SphereGeometry(1,24,18),c,x,y,z);m.scale.set(a,b,d);return m;};
 function loft(p,c,rows,x=0,y=0,z=0){
  const n=32,positions=[],indices=[];
  for(const [h,rx,rz,offset=0] of rows)for(let i=0;i<=n;i++){const a=i*2*Math.PI/n;positions.push(rx*Math.cos(a),h,rz*Math.sin(a)+offset);}
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1;if(rows[j+1][0]>rows[j][0])indices.push(a,b,a+1,b,b+1,a+1);else indices.push(a,a+1,b,b,a+1,b+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return add(p,g,c,x,y,z);
 }
 function curve(p,c,points,r=.004){return add(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q))),18,r,7,false),c);}
 const joint=(p,x,y,z)=>{const b=new T.Bone();b.position.set(x,y,z);p.add(b);return b;};
 const hips=joint(root,0,.94,0);
 loft(hips,pants,[[-.13,.08,.065],[-.10,.17,.1],[-.03,.182,.117],[.04,.16,.105],[.09,.122,.088],[.1,0,0]]);
 const chest=joint(hips,0,.06,0);
 loft(chest,shirt,[[0,.12,.087],[.06,.132,.092],[.13,.115,.08],[.22,.155,.103,.008],[.30,.18,.112,.004],[.35,.176,.088],[.39,.125,.07],[.41,.055,.052],[.42,0,0]]);
 curve(chest,0xfbf2f8,[[-.095,.35,.065],[0,.30,.11],[.095,.35,.065]],.006);
 for(let i=0;i<3;i++)oval(chest,0xf7e5eb,0,.14+i*.05,.094,.007,.007,.004);
 const neck=joint(chest,0,.40,0);
 loft(neck,skin,[[0,.046,.045],[.045,.05,.046],[.093,.05,.044],[.1,.0,0]]);
 const head=joint(neck,0,.09,0);
 loft(head,skin,[[-.025,.022,.04,.025],[.001,.051,.061,.013],[.037,.075,.075,.004],[.085,.088,.082],[.135,.089,.085],[.18,.072,.072],[.205,.043,.045],[.215,0,0]]);
 for(const s of [-1,1]){
   oval(head,skin,s*.085,.082,-.003,.012,.024,.015);
   oval(head,0xfdf5f0,s*.034,.099,.075,.023,.010,.008);
   oval(head,iris,s*.034,.099,.082,.0085,.009,.0035);
   oval(head,0x18151e,s*.034,.099,.085,.004,.006,.002);
   oval(head,0xffffff,s*.032,.103,.087,.0025,.0025,.001);
   curve(head,hair,[[s*.054,.119,.071],[s*.034,.124,.083],[s*.016,.120,.08]],.003);
   curve(head,0x5c3440,[[s*.013,.103,.083],[s*.034,.111,.081],[s*.056,.102,.071]],.0025);
   oval(head,0xf1c878,s*.093,.065,.005,.006,.009,.006);
 }
 oval(head,skin,0,.070,.084,.013,.023,.019);
 curve(head,0x9f4a61,[[-.022,.033,.070],[0,.030,.079],[.022,.033,.070]],.004);
 const cap=oval(head,hair,0,.166,-.018,.094,.065,.087);cap.rotation.x=-.12;
 for(let i=0;i<13;i++){
   const a=Math.PI*(.12+i*.76/12),x=Math.cos(a)*.088,z=-Math.sin(a)*.071;
   curve(head,hair,[[x*.45,.205,z*.4],[x,.156,z],[x*1.01,.085,z-.016],[x*1.06,name==='mia'?.015:-.08,z-.025]],.014);
 }
 if(name==='mia')oval(head,hair,0,.199,-.085,.052,.055,.05);
 else for(const s of [-1,1])curve(head,hair,[[s*.02,.20,.051],[s*.065,.16,.058],[s*.083,.083,.014],[s*.082,-.005,-.013]],.018);
 const arms=[];
 for(const s of [-1,1]){
  const upper=joint(chest,s*.17,.32,0);upper.rotation.z=s*.18;arms.push(upper);
  loft(upper,shirt,[[.05,0,0],[.035,.066,.057],[-.035,.059,.052],[-.10,.048,.041],[-.17,.042,.039],[-.215,.037,.035],[-.23,.0,0]]);
  const elbow=joint(upper,0,-.226,0);elbow.rotation.x=-.07;
  loft(elbow,shirt,[[.026,.035,.034],[0,.042,.037],[-.08,.039,.035],[-.16,.029,.027],[-.185,.029,.026],[-.195,0,0]]);
  const hand=joint(elbow,0,-.19,0);
  oval(hand,skin,0,-.025,0,.029,.044,.016);
  for(let i=0;i<4;i++)oval(hand,skin,(i-1.5)*.013,-.058,0,.0065,.023-(i===0?.005:0),.007);
  oval(hand,skin,-s*.028,-.028,.008,.008,.022,.009);
  const leg=joint(hips,s*.085,-.07,0);
  loft(leg,pants,[[.075,.059,.065],[0,.087,.087],[-.09,.078,.073],[-.24,.058,.058],[-.34,.047,.048],[-.36,0,0]]);
  const knee=joint(leg,0,-.347,0);
  loft(knee,pants,[[.04,.042,.047],[0,.05,.049],[-.09,.053,.052],[-.21,.042,.043],[-.315,.032,.033],[-.33,0,0]]);
  const foot=joint(knee,0,-.32,0);
  oval(foot,0xf8f2f4,0,-.035,.036,.055,.037,.11);
  oval(foot,0xcdb8ca,0,-.06,.035,.056,.014,.11);
 }
 root.position.y=-.02;
 return {root,animate(t){chest.rotation.z=Math.sin(t*1.7)*.018;head.rotation.y=Math.sin(t*.8)*.13;head.rotation.z=Math.sin(t*1.1)*.035;arms.forEach((a,i)=>{a.rotation.z=(i===0?-1:1)*(.18+Math.sin(t*1.3+i)*.025);a.rotation.x=Math.sin(t*.9+i)*.035;});root.rotation.y=Math.sin(t*.5)*.12;}};
}
