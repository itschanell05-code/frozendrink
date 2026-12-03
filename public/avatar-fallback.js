import * as T from 'three';
// FrozenDrink custom adult characters. Local articulated meshes, no network dependencies.
const styles={
 sophia:{label:'Luna Gil',skin:0xefbd9d,hair:0xe9cb72,top:0xed81b8,bottom:0xf7a7cf,shoe:0xffffff,iris:0x687e88,hip:1.24,waist:.84,bust:1.22,thigh:1.17,kind:'pink',length:.40},
 mia:{label:'Monie Gil',skin:0xe9b894,hair:0xe6c96b,top:0x232129,bottom:0x313039,shoe:0x18171c,iris:0x84906e,hip:1.17,waist:.91,bust:1.04,thigh:1.08,kind:'dj',length:.24},
 priya:{label:'Tifa Daza',skin:0xd6a17e,hair:0x201c24,top:0xfffaf7,bottom:0x4779bd,shoe:0x201f25,iris:0x54352c,hip:1.02,waist:.93,bust:1,thigh:1,kind:'jeans',length:.24},
 emma:{label:'Trixie - La Zorra',skin:0xefc2a2,hair:0x523226,top:0xf18fbe,bottom:0x92c9ed,shoe:0x222129,iris:0x65462f,hip:1.08,waist:.92,bust:1,thigh:1.04,kind:'vest',length:.28},
 olivia:{label:'Invitada Frozen',skin:0xd6a17e,hair:0x201a20,top:0xddc7ae,bottom:0xddc7ae,shoe:0xffffff,iris:0x493128,hip:1,waist:.96,bust:1,thigh:1,kind:'beige',length:.27}
};
export function makeCharacter(name,{game=false}={}){
 const v=styles[name]||styles.sophia, {skin,hair,top,bottom,shoe,iris,hip,waist,bust,thigh,kind}=v;
 const skirt=['pink','dj','beige'].includes(kind), jacket=['pink','dj'].includes(kind), boots=kind==='dj';
 const root=new T.Group(), cache=new Map();
 const mat=(c,rough=.65,metal=0)=>{const k=[c,rough,metal].join();if(!cache.has(k))cache.set(k,new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal,side:T.DoubleSide}));return cache.get(k);};
 const mesh=(p,g,c,x=0,y=0,z=0,rough=.65,metal=0)=>{const o=new T.Mesh(g,mat(c,rough,metal));o.position.set(x,y,z);p.add(o);return o;};
 const oval=(p,c,x,y,z,a,b,d,rough=.65,metal=0)=>{const o=mesh(p,new T.SphereGeometry(1,game?14:24,game?10:16),c,x,y,z,rough,metal);o.scale.set(a,b,d);return o;};
 const bone=(p,x,y,z,n)=>{const b=new T.Bone();b.name=n;b.position.set(x,y,z);p.add(b);return b;};
 const curve=(p,c,points,r=.004,rough=.65)=>mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q))),Math.max(game?8:14,points.length*(game?3:5)),r,game?5:8,false),c,0,0,0,rough);
 // Smooth cross-section interpolation: sculpted silhouette, seamless contours, optional tailored panel.
 function loft(p,c,rows,{start=0,end=Math.PI*2,segments=48,pleat=0,rough=.65}={}){
   if(game)segments=Math.min(segments,24);rows=[...rows].sort((a,b)=>a[0]-b[0]);const positions=[],indices=[],samples=[];
   const interp=(i,j,t)=>{const a=rows[Math.max(0,i-1)][j]||0,b=rows[i][j]||0,d=rows[i+1][j]||0,e=rows[Math.min(rows.length-1,i+2)][j]||0;return .5*((2*b)+(-a+d)*t+(2*a-5*b+4*d-e)*t*t+(-a+3*b-3*d+e)*t*t*t);};
   for(let i=0;i<rows.length-1;i++)for(let j=0;j<(game?3:5);j++){const t=j/(game?3:5);samples.push([T.MathUtils.lerp(rows[i][0],rows[i+1][0],t),Math.max(0,interp(i,1,t)),Math.max(0,interp(i,2,t)),interp(i,3,t)]);}
   samples.push(rows.at(-1));
   samples.forEach(([y,rx,rz,off=0],j)=>{for(let i=0;i<=segments;i++){const a=start+(end-start)*i/segments,w=1+pleat*Math.cos(a*12)*(1-j/(samples.length-1));positions.push(rx*Math.cos(a)*w,y,rz*Math.sin(a)*w+off);}});
   for(let j=0;j<samples.length-1;j++)for(let i=0;i<segments;i++){const a=j*(segments+1)+i,b=a+segments+1;indices.push(a,b,a+1,b,b+1,a+1);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return mesh(p,g,c,0,0,0,rough);
 }
 const hips=bone(root,0,.94,0,'pelvis'),chest=bone(hips,0,.06,0,'spine');
 const pelvisRows=[[-.13,.12*hip,.087],[-.09,.174*hip,.113,-.012],[-.025,.18*hip,.125,-.013],[.04,.152*hip,.108],[.10,.118*waist,.086]];
 loft(hips,skirt?skin:bottom,pelvisRows);
 const bodyRows=[[0,.126*waist,.087],[.07,.119*waist,.084],[.14,.132*waist,.092],[.21,.153,.111*bust,.015],[.27,.165,.119*bust,.018],[.33,.171,.092],[.37,.14,.073],[.40,.063,.056],[.41,.048,.046]];
 loft(chest,skin,bodyRows);
 const fabric=bodyRows.map(([y,x,z,o=0])=>[y,x+.008,z+.009,o]);
 if(kind==='jeans'){
   loft(chest,top,[[.143,.142,.103],[.19,.158,.117,.015],[.27,.176,.132,.017],[.33,.178,.103],[.37,.15,.083],[.394,.071,.061]]);
   curve(chest,0xded9d9,[[-.11,.151,.063],[0,.144,.111],[.11,.151,.063]],.003);
 }else{
   loft(chest,kind==='pink'?bottom:top,fabric.filter(r=>r[0]<=.37));
 }
 if(skirt){
   const hem=kind==='dj'?-.22:kind==='pink'?-.35:-.41;
   const skirtRows=[[hem,(kind==='dj'?.235:.228)*hip,.15*hip],[hem+.05,.208*hip,.145*hip],[-.08,.188*hip,.13,-.009],[.00,.181*hip,.127,-.008],[.10,.129*waist,.095]];
   loft(hips,bottom,skirtRows,{pleat:kind==='dj'?.105:kind==='pink'?.025:.045,rough:.75});
   const hemR=skirtRows[0];const hemPath=Array.from({length:49},(_,i)=>{const a=i*Math.PI*2/48;return [hemR[1]*Math.cos(a)*(1+(kind==='dj'?.105:kind==='pink'?.025:.045)*Math.cos(a*12)),hem+.003,hemR[2]*Math.sin(a)*(1+(kind==='dj'?.105:kind==='pink'?.025:.045)*Math.cos(a*12))];});
   curve(hips,kind==='dj'?0x1e1d24:bottom,hemPath,.0028);
 }else{
   loft(hips,bottom,[[.075,.139*waist,.103],[.104,.128*waist,.09],[.116,.12*waist,.085]]);
   oval(hips,0xd5c5aa,0,.098,.096,.008,.008,.003,.26,.6);
   for(const s of [-1,1]){curve(hips,kind==='jeans'?0x345990:0x6daddb,[[s*.13,.08,.065],[s*.11,.025,.108],[s*.055,.01,.118]],.003);curve(hips,kind==='jeans'?0x345990:0x6daddb,[[s*.09,.023,-.139],[s*.13,-.045,-.116],[s*.055,-.069,-.132],[s*.045,.02,-.135]],.0025);}
 }
 if(jacket||kind==='vest'){
   const rows=fabric.filter(r=>r[0]>= (kind==='vest'?.03:.0)&&r[0]<=.40).map(([y,x,z,o=0])=>[y,x+.012,z+.016,o]);
   loft(chest,top,rows,{start:Math.PI*.65,end:Math.PI*2.35,rough:kind==='dj'?.40:.62});
   for(const s of [-1,1]){
     curve(chest,kind==='dj'?0x55505f:kind==='pink'?0xc75993:0xc76f9b,[[s*.068,.394,.06],[s*.115,.33,.111],[s*.075,.245,.15],[s*.051,.125,.113],[s*.045,.015,.10]],.006);
     if(jacket)curve(chest,kind==='dj'?0x57515e:0xf4b5d8,[[s*.16,.15,.041],[s*.08,.15,.103]],.003);
   }
   for(let j=0;j<4;j++)oval(chest,kind==='dj'?0xc9c3ce:0xfce3ed,.055,.07+j*.047,.119,.005,.005,.003,.3,.5);
 }
 if(kind==='beige'||kind==='dj'){
   loft(hips,kind==='dj'?0x16151a:0xc5ad96,[[.064,.142*waist,.105],[.09,.137*waist,.104],[.112,.126*waist,.092]],{rough:.5});
   oval(hips,0xd8c6a3,0,.088,.109,.019,.011,.004,.24,.65);
 }
 const neck=bone(chest,0,.40,0,'neck');
 loft(neck,skin,[[0,.048,.045],[.047,.05,.046],[.087,.046,.044]]);
 const head=bone(neck,0,.085,0,'head');
 loft(head,skin,[[-.027,.02,.033,.028],[.002,.054,.06,.015],[.037,.078,.075,.007],[.084,.089,.084],[.13,.089,.086],[.175,.076,.076],[.204,.042,.044],[.216,0,0]]);
 const lids=[],hairJoints=[],brows=[];
 for(const s of [-1,1]){
   oval(head,skin,s*.087,.076,-.002,.012,.023,.015);
   oval(head,0xfff8f2,s*.035,.101,.076,.023,.011,.008,.35);
   oval(head,iris,s*.035,.101,.084,.009,.01,.0035,.24);
   oval(head,0x201b24,s*.035,.101,.087,.004,.006,.002,.2);
   oval(head,0xffffff,s*.032,.105,.089,.0025,.0025,.001,.25);
   curve(head,0x48313a,[[s*.012,.103,.081],[s*.035,.112,.084],[s*.057,.103,.074]],.0026);
   brows.push(curve(head,hair,[[s*.015,.126,.081],[s*.035,.131,.081],[s*.057,.125,.070]],.003));
   const lid=oval(head,skin,s*.035,.101,.085,.024,.0115,.005);lid.visible=false;lids.push(lid);
   oval(head,0xdca18c,s*.053,.068,.069,.014,.006,.002);
   oval(head,0xe8ca88,s*.094,.057,.006,.006,.009,.005,.25,.65);
 }
 oval(head,skin,0,.070,.084,.013,.024,.020);
 oval(head,skin,0,.052,.091,.014,.008,.012);
 curve(head,0xb85d79,[[-.023,.033,.073],[-.010,.038,.083],[0,.035,.086],[.010,.038,.083],[.023,.033,.073]],.0038,.46);
 const lowerLip=curve(head,0xd990a0,[[-.020,.031,.074],[0,.025,.084],[.020,.031,.074]],.0044,.35);
 const mouth=oval(head,0x572c3a,0,.030,.085,.019,.002,.0035,.78);const teeth=oval(head,0xfff3e7,0,.035,.088,.013,.002,.0015,.5);mouth.visible=false;teeth.visible=false;
 // Sculpted hair shell plus individual curved locks; not a single cylinder.
 loft(head,hair,[[.11,.092,.087,-.01],[.16,.098,.092,-.008],[.20,.076,.071,-.008],[.224,.025,.026,-.01],[.229,0,0]],{rough:.46});
 const highlight=new T.Color(hair).lerp(new T.Color(0xffffff),.12).getHex();
 for(let i=0;i<21;i++){
   const a=Math.PI*(1.02+i*.96/20),x=.09*Math.cos(a),z=.09*Math.sin(a);
   const h=bone(head,x,.15,z,'hairBack'+i);hairJoints.push(h);
   const len=kind==='vest'?.12:v.length,wiggle=Math.sin(i*1.6)*.009;
   curve(h,i%5===0?highlight:hair,[[0,.034,0],[x*.12,-.035,z*.08],[x*.18,-len*.55,-.028],[wiggle,-len,-.034]],.0145,.46);
 }
 for(const s of [-1,1]){
   for(let i=0;i<6;i++){
     const x=s*(.064+i*.005),h=bone(head,x,.153,.043-i*.004,'hairSide'+s+'_'+i);hairJoints.push(h);
     curve(h,i%3===0?highlight:hair,[[0,.045,-.006],[s*.025,.005,.012],[s*.018,-.075,.006],[s*.005,-(kind==='pink'?.29:kind==='vest'?.065:.19),-.012]],.011,.46);
   }
   if(kind==='vest'){
     const pony=bone(head,s*.10,.16,-.035,'ponytail'+s);hairJoints.push(pony);
     oval(pony,0xf49cc7,0,0,0,.025,.021,.025);
     for(let i=0;i<9;i++){const a=i*Math.PI*2/9;curve(pony,i%4===0?highlight:hair,[[0,0,0],[s*.055,.013,0],[s*.078+Math.cos(a)*.018,-.055,Math.sin(a)*.018],[s*.042,-.22,-.02]],.012,.45);}
   }
 }
 if(kind==='dj'){
   const band=[];for(let i=0;i<=24;i++){const a=Math.PI*i/24;band.push([.111*Math.cos(a),.102+.139*Math.sin(a),-.004]);}
   curve(head,0x26232e,band,.012,.4);
   for(const s of [-1,1]){oval(head,0x22212a,s*.104,.087,0,.023,.048,.04,.4);oval(head,0x9a75bd,s*.122,.087,0,.008,.034,.03,.38,.2);}
 }
 const arms=[],knees=[],legs=[],feet=[],elbows=[];
 for(const s of [-1,1]){
   const upper=bone(chest,s*.174,.325,0,'upperArm'+s);upper.rotation.z=s*.13;arms.push(upper);
   const sleeve=jacket?top:skin;
   loft(upper,sleeve,[[.046,.01,.012],[.025,.058,.054],[-.035,.057,.05],[-.10,.046,.042],[-.17,.041,.038],[-.221,.037,.035],[-.235,.028,.026]]);
   const elbow=bone(upper,0,-.226,0,'foreArm'+s);elbow.rotation.x=-.08;elbows.push(elbow);
   loft(elbow,sleeve,[[.024,.032,.032],[0,.039,.037],[-.08,.038,.033],[-.155,.028,.026],[-.19,.026,.024]]);
   if(jacket)loft(elbow,kind==='dj'?0x141319:0xe16da8,[[-.19,.029,.027],[-.168,.032,.029]],{rough:.5});
   const hand=bone(elbow,0,-.19,0,'hand'+s);
   oval(hand,skin,0,-.031,0,.027,.041,.015);
   for(let i=0;i<4;i++){const f=bone(hand,(i-1.5)*.012,-.052,0,'finger'+s+i);oval(f,skin,0,-.014,0,.006,.021-(i===0?.006:0),.006);oval(f,kind==='dj'?0x482c48:0xe8a0b8,0,-.026,.005,.004,.008,.0015,.34);}
   oval(hand,skin,-s*.024,-.028,.006,.008,.023,.009);
   const leg=bone(hips,s*.086*hip,-.075,0,'thigh'+s),legMat=skirt?skin:bottom;
   loft(leg,legMat,[[.07,.065*thigh,.065],[0,.087*thigh,.093,-.008],[-.09,.080*thigh,.078],[-.22,.060*thigh,.060],[-.32,.05,.049],[-.36,.043,.043]]);
   legs.push(leg);const knee=bone(leg,0,-.345,0,'shin'+s);knees.push(knee);
   loft(knee,boots?shoe:legMat,[[.05,.045,.047],[0,.05,.05],[-.09,.055,.052],[-.21,.041,.044],[-.32,.032,.035],[-.35,.031,.033]],{rough:boots?.38:.71});
   if(boots){loft(leg,shoe,[[-.36,.046,.047],[-.29,.052,.054],[-.268,.055,.053]],{rough:.38});curve(knee,0x55505c,[[s*.031,-.02,.034],[s*.029,-.17,.031],[s*.024,-.31,.029]],.003);}
   if(!skirt){curve(leg,kind==='jeans'?0x365e9e:0x73a8d2,[[s*.081,-.02,0],[s*.068,-.14,0],[s*.047,-.32,0]],.0027);curve(knee,kind==='jeans'?0x365e9e:0x73a8d2,[[s*.051,-.01,0],[s*.049,-.12,0],[s*.033,-.32,0]],.0027);}
   const foot=bone(knee,0,-.335,0,'foot'+s);feet.push(foot);
   if(boots){
      oval(foot,shoe,0,-.018,.034,.044,.038,.091,.35);oval(foot,shoe,0,-.055,-.024,.017,.045,.018,.35);
      oval(foot,0x151419,0,-.061,.059,.045,.009,.061);
   }else{
      oval(foot,shoe,0,-.025,.037,.049,.038,.102,.45);oval(foot,shoe===0xffffff?0xded6d6:0x111015,0,-.055,.037,.05,.011,.103);
      for(let j=0;j<3;j++)curve(foot,shoe===0xffffff?0xc3bdc3:0x53505b,[[-.024,.006,.029+j*.014],[0,.014,.033+j*.014],[.024,.006,.029+j*.014]],.0025);
   }
 }
 let last=null,phase=0,weight=0,pace=0,speech=0,actionWeight=0,gestureWeight=0,gestureKind='',workKind='';
 return {root,label:v.label,animate(t,moving=false,run=false,actualSpeed,carrying=false,dancing=false,expression={}){
   const dt=last===null?1/60:T.MathUtils.clamp(t-last,0,.07);last=t;
   head.rotation.x=0;
   const speed=Number.isFinite(actualSpeed)?actualSpeed:moving?(run?4.6:3.1):0;
   const targetWeight=T.MathUtils.clamp(speed/1.4,0,1);
   weight=T.MathUtils.lerp(weight,targetWeight,1-Math.exp(-dt*13));pace=T.MathUtils.lerp(pace,T.MathUtils.clamp((speed-3.1)/1.5,0,1),1-Math.exp(-dt*7));
   phase=(phase+dt*(5.1+Math.min(speed,5.52)*1.45))%(Math.PI*2);
   const stride=.39+pace*.19,twist=Math.sin(phase),bounce=Math.abs(Math.cos(phase));
   hips.rotation.y=twist*.08*weight;hips.rotation.z=Math.cos(phase)*.035*weight;
   hips.position.y=.94+(.006+(.016+pace*.015)*bounce)*weight;
   chest.rotation.y=-twist*.105*weight;chest.rotation.x=-(.025+pace*.10)*weight;
   chest.rotation.z=Math.sin(t*1.5)*.012*(1-weight)-Math.cos(phase)*.045*weight;
   head.rotation.y=Math.sin(t*.85)*.13*(1-weight);head.rotation.z=Math.sin(t*1.1)*.025*(1-weight)-hips.rotation.z*.5;
   legs.forEach((leg,i)=>{
     const a=phase+i*Math.PI,step=Math.sin(a),swing=Math.max(0,-Math.cos(a));
     // Two-bone sagittal IK: stance sweeps backward near ground, swing lifts and returns.
     const u=((a/(2*Math.PI))%1+1)%1,stance=.60,reach=.16+pace*.065;
     const k=u<stance?u/stance:(u-stance)/(1-stance);
     const z=(u<stance?1-2*k:-Math.cos(Math.PI*k))*reach;
     const lift=u<stance?0:Math.sin(Math.PI*k)*(.085+pace*.055);
     const L1=.345,L2=.335,down=.642-lift+(.012+pace*.012)*bounce;
     const len=T.MathUtils.clamp(Math.hypot(z,down),.08,L1+L2-.004);
     const knee=Math.acos(T.MathUtils.clamp((len*len-L1*L1-L2*L2)/(2*L1*L2),-1,1));
     const hipAngle=-Math.atan2(z,down)-Math.acos(T.MathUtils.clamp((L1*L1+len*len-L2*L2)/(2*L1*len),-1,1));
     leg.rotation.x=hipAngle*weight;leg.rotation.z=(i===0?-1:1)*.017*weight;
     knees[i].rotation.x=knee*weight;feet[i].rotation.x=-(hipAngle+knee)*weight+(u>=stance?Math.sin(Math.PI*k)*.11:0)*weight;
     arms[i].rotation.x=-step*(.33+pace*.19)*weight+Math.sin(t*.9+i)*.025*(1-weight);
     arms[i].rotation.z=(i===0?-1:1)*(.14+.02*Math.sin(a)*weight);
     elbows[i].rotation.x=-.08-(.18+pace*.48+Math.max(0,step)*.22)*weight;
   });
   const gesture=expression.gesture||null,work=expression.work||null;if(gesture)gestureKind=gesture;if(work)workKind=work;gestureWeight=T.MathUtils.lerp(gestureWeight,gesture&&!moving&&!carrying&&!dancing?1:0,1-Math.exp(-dt*9));actionWeight=T.MathUtils.lerp(actionWeight,work&&!moving?1:0,1-Math.exp(-dt*11));
   if(dancing||gestureKind==='dance'&&gestureWeight>.5){const a=t*6,b=Math.sin(a),c=Math.cos(a);hips.rotation.y=b*.23;hips.rotation.z=c*.095;hips.position.y=.94+Math.abs(b)*.035;chest.rotation.y=-b*.26;chest.rotation.z=-c*.12;head.rotation.z=c*.07;legs.forEach((leg,i)=>{const x=Math.sin(a+i*Math.PI);leg.rotation.x=x*.18;knees[i].rotation.x=.13+Math.max(0,x)*.27;arms[i].rotation.z=(i===0?-1:1)*(.8+.35*Math.sin(a+i));arms[i].rotation.x=-.65+Math.cos(a+i*Math.PI)*.35;elbows[i].rotation.x=-.85+.25*x;});}
   if(carrying){arms[1].rotation.x=-.35;arms[1].rotation.z=.16;elbows[1].rotation.x=-1.04;}
   if(actionWeight>.01){const w=actionWeight,pulse=Math.sin(t*(workKind==='topping'?9:5));chest.rotation.x=T.MathUtils.lerp(chest.rotation.x,.14,w);head.rotation.x=T.MathUtils.lerp(head.rotation.x,.15,w);arms[0].rotation.x=T.MathUtils.lerp(arms[0].rotation.x,-.72+pulse*.12,w);elbows[0].rotation.x=T.MathUtils.lerp(elbows[0].rotation.x,-.85,w);arms[0].rotation.z=T.MathUtils.lerp(arms[0].rotation.z,-.20,w);}
   if(gestureWeight>.01&&!dancing&&gestureKind!=='dance'){const w=gestureWeight,cheer=gestureKind==='cheer';for(let i=0;i<2;i++){if(!cheer&&i===0)continue;const side=i===0?-1:1;arms[i].rotation.z=T.MathUtils.lerp(arms[i].rotation.z,side*(cheer?2.35:1.45),w);arms[i].rotation.x=T.MathUtils.lerp(arms[i].rotation.x,-.35,w);elbows[i].rotation.x=T.MathUtils.lerp(elbows[i].rotation.x,-.85+Math.sin(t*10+i)*.35,w);}head.rotation.z+=Math.sin(t*3)*.07*w;}
   speech=T.MathUtils.lerp(speech,T.MathUtils.clamp(Number(expression.voice)||0,0,1),1-Math.exp(-dt*15));
   const jaw=speech>.035?speech*(.65+.35*Math.abs(Math.sin(t*17))):0;
   mouth.visible=jaw>.04;teeth.visible=jaw>.22;mouth.scale.y=.002+jaw*.012;mouth.position.y=.030-jaw*.003;lowerLip.position.y=-jaw*.011;head.rotation.x+=Math.sin(t*5)*.035*speech;
   for(let i=0;i<brows.length;i++){brows[i].position.y=.003*speech+.006*gestureWeight;brows[i].rotation.z=(i===0?-1:1)*.055*speech;}
   hairJoints.forEach((b,i)=>{b.rotation.z=Math.sin(t*1.9+i*.21)*.025+Math.sin(phase-.2+i*.08)*.025*weight;b.rotation.x=Math.sin(t*1.6+i*.15)*.02+pace*.04;});
   lids.forEach(o=>o.visible=t%4.6>4.46);root.rotation.y=Math.sin(t*.46)*.055*(1-weight);
 }};
}
