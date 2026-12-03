'use strict';
// Persistent movement channel; authoritative gameplay remains on the server.
const {WebSocketServer,WebSocket}=require('ws');
function install(server,{authenticate,publicRoom,rooms,applyMotion}){
 const wss=new WebSocketServer({server,path:'/realtime',maxPayload:4096,perMessageDeflate:false});
 const clients=new Map();
 function send(ws,data){if(ws.readyState!==WebSocket.OPEN||ws.bufferedAmount>65536)return false;ws.send(JSON.stringify(data));return true;}
 wss.on('connection',(ws,req)=>{
  let auth=null,last=Date.now(),windowStart=last,count=0,fullAt=0,poseAt=0;ws.on('error',()=>{});
  const deadline=setTimeout(()=>{if(!auth)ws.close(1008,'auth required');},5000);deadline.unref();
  ws.on('message',raw=>{
   const now=Date.now();if(now-windowStart>=1000){windowStart=now;count=0;}if(++count>80){ws.close(1008,'rate limit');return;}
   let m;try{m=JSON.parse(raw.toString());}catch{return;}
   if(!auth){if(m.type!=='auth'){ws.close(1008,'auth required');return;}
    try{const [r,p]=authenticate(m);auth={r,p};const key=r.code+':'+p.id,old=clients.get(key);if(old&&old!==ws)old.close(4001,'replaced');clients.set(key,ws);send(ws,{type:'ready',room:publicRoom(r,p)});clearTimeout(deadline);}catch{ws.close(1008,'invalid session');}return;}
   const {r,p}=auth;if(rooms.get(r.code)!==r||!r.players.includes(p)||p.bot){ws.close(1008,'session ended');return;}
   last=now;p.seen=now;r.updated=now;
   if(m.type==='input')applyMotion(r,p,m.motion,now);
   else if(m.type==='ping'&&Number.isFinite(m.sent))send(ws,{type:'pong',sent:m.sent,serverNow:now});
  });
  ws.on('close',()=>{clearTimeout(deadline);if(auth){const key=auth.r.code+':'+auth.p.id;if(clients.get(key)===ws){clients.delete(key);auth.p.input=null;}}});
  ws.pushFrame=now=>{
   if(now-last>12000){ws.terminate();return;}if(!auth)return;const {r,p}=auth;
   if(rooms.get(r.code)!==r||!r.players.includes(p)||p.bot){ws.close(1008,'session ended');return;}
   if(now-fullAt>=(r.phase==='playing'?200:500)){if(send(ws,{type:'state',room:publicRoom(r,p)}))fullAt=now;}
   if(r.phase==='playing'&&now-poseAt>=45){const g=r.game;const poses=r.players.filter(x=>x.pos).map(x=>({id:x.id,pos:x.pos,ack:x.motionAck||0}));if(send(ws,{type:'poses',roundKey:g.introAt,serverNow:now,poses}))poseAt=now;}
  };
 });
 const timer=setInterval(()=>{const now=Date.now();for(const ws of wss.clients)ws.pushFrame?.(now);},50);timer.unref();
 server.on('close',()=>{clearInterval(timer);for(const ws of wss.clients)ws.terminate();wss.close();});
 return wss;
}
module.exports={install};
