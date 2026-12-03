// Shared deterministic movement integrator, used by Node and Three.js.
(function(){
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function blocked(layout,x,z){
  const b=layout.bounds,r=.28;
  return x<b.minX+r||x>b.maxX-r||z<b.minZ+r||z>b.maxZ-r||layout.obstacles.some(o=>Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r);
 }
 function advance(p,input,dt,layout){
  dt=clamp(Number(dt)||0,0,.25);let dx=clamp(Number(input?.x)||0,-1,1),dz=clamp(Number(input?.z)||0,-1,1);const len=Math.hypot(dx,dz);
  if(len>1){dx/=len;dz/=len;}
  const run=Boolean(input?.run),speed=(run?4.6:3.1)*clamp(Number(p.speedFactor)||1,1,1.2),tx=dx*speed,tz=dz*speed;
  let vx=Number(p.vx)||0,vz=Number(p.vz)||0;
  // Acceleration and braking are frame-rate independent; diagonal speed is normalized.
  const blend=1-Math.exp(-dt*(len>.001?17:26));
  vx+=(tx-vx)*blend;vz+=(tz-vz)*blend;if(Math.abs(vx)<.012)vx=0;if(Math.abs(vz)<.012)vz=0;
  const beforeX=p.x,beforeZ=p.z,steps=Math.max(1,Math.ceil(dt/.025)),step=dt/steps;
  for(let i=0;i<steps;i++){const x=p.x+vx*step,z=p.z+vz*step;if(!blocked(layout,x,p.z))p.x=x;else vx=0;if(!blocked(layout,p.x,z))p.z=z;else vz=0;}
  p.vx=vx;p.vz=vz;p.speed=dt>0?Math.hypot(p.x-beforeX,p.z-beforeZ)/dt:0;p.moving=p.speed>.045;p.run=run&&p.moving;
  if(p.moving)p.yaw=Math.atan2(vx,vz);else if(len>.001)p.yaw=Math.atan2(dx,dz);
  return p;
 }
 const api={advance,blocked};if(typeof module!=='undefined'&&module.exports)module.exports=api;else globalThis.FrozenMotion=api;
})();
