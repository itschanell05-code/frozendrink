// Pure snapshot interpolation and frame-rate independent correction.
(function(){
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t;
 const angle=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
 function push(buffer,time,pose){if(!Number.isFinite(time)||!pose||!Number.isFinite(pose.x)||!Number.isFinite(pose.z))return false;
  if(buffer.length&&time<=buffer.at(-1).time)return false;buffer.push({time,pose:{...pose}});while(buffer.length>32||buffer.length>2&&time-buffer[0].time>2500)buffer.shift();return true;}
 function sample(buffer,time,maxExtrap=120){
  if(!buffer.length)return null;const first=buffer[0],last=buffer.at(-1);if(time<=first.time)return {...first.pose};
  for(let i=1;i<buffer.length;i++){const b=buffer[i];if(time<=b.time){const a=buffer[i-1],u=clamp((time-a.time)/(b.time-a.time),0,1),p=a.pose,q=b.pose;
   const speed=lerp(p.speed||0,q.speed||0,u);return {...q,x:lerp(p.x,q.x,u),z:lerp(p.z,q.z,u),yaw:angle(p.yaw||0,q.yaw||0,u),speed,moving:speed>.05};}}
  const age=time-last.time,p=last.pose,dt=clamp(age,0,maxExtrap)/1000,fade=1-clamp((age-maxExtrap)/160,0,1);
  return {...p,x:p.x+(p.vx||0)*dt,z:p.z+(p.vz||0)*dt,speed:(p.speed||0)*fade,moving:fade>.05&&p.moving};
 }
 // Reconcile to authoritative pose plus recent local input, not a stale point.
 function predict(base,from,to,history,advance,layout){const p={...base};let at=Math.max(from,to-400),input=history[0]?.input||{x:0,z:0};for(const h of history){if(h.time<=at)input=h.input;else if(h.time<=to){while(at<h.time){const dt=Math.min(25,h.time-at);advance(p,input,dt/1000,layout);at+=dt;}input=h.input;}}while(at<to){const dt=Math.min(25,to-at);advance(p,input,dt/1000,layout);at+=dt;}return p;}
 const api={push,sample,predict,angle};if(typeof module!=='undefined'&&module.exports)module.exports=api;else globalThis.FrozenSnapshots=api;
})();