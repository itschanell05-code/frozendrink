'use strict';
// Ephemeral signaling only. No audio is received or recorded by this module.
const TTL=18000,MAX_QUEUE=96;
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
function state(r){return r.voice||(r.voice={next:1,peers:new Map()});}
function prune(r,now=Date.now()){const v=state(r);for(const [id,p] of v.peers)if(now-p.seen>TTL||!r.players.some(x=>x.id===id&&!x.bot))v.peers.delete(id);return v;}
function leave(r,p){state(r).peers.delete(p.id);}
function ice(){
 const out=[{urls:'stun:stun.l.google.com:19302'}];
 const urls=process.env.VOICE_TURN_URLS?.split(',').map(s=>s.trim()).filter(s=>/^turns?:/.test(s)).slice(0,4);
 if(urls?.length&&process.env.VOICE_TURN_USERNAME&&process.env.VOICE_TURN_CREDENTIAL)out.push({urls,username:process.env.VOICE_TURN_USERNAME,credential:process.env.VOICE_TURN_CREDENTIAL});
 return out;
}
function action(r,p,d,now=Date.now()){
 if(r.mode!=='online'||p.bot)fail('La voz está disponible en salas multijugador.');
 const v=prune(r,now),kind=d.kind;
 if(kind==='join'){
  const epoch=v.next++;v.peers.set(p.id,{epoch,seen:now,queue:[],serial:0,window:now,count:0});
  return {epoch,iceServers:ice(),peers:[],messages:[]};
 }
 if(kind==='leave'){if(v.peers.get(p.id)?.epoch===d.epoch)leave(r,p);return {ok:true};}
 const me=v.peers.get(p.id);
 if(!me||d.epoch!==me.epoch)fail('Sesión de voz vencida.',409);
 me.seen=now;
 if(now-me.window>=10000){me.window=now;me.count=0;}
 if(kind==='signal'){
  const target=v.peers.get(d.to);
  if(!target||d.to===p.id||d.toEpoch!==target.epoch) return {ok:false,stale:true};
  if(++me.count>180)fail('Demasiados mensajes de voz.',429);
  const signal=d.signal;
  if(!signal||typeof signal!=='object')fail('Señal inválida.');
  let clean;
  if(signal.type==='offer'||signal.type==='answer'){
   if(typeof signal.sdp!=='string'||signal.sdp.length>24000)fail('Descripción de voz inválida.');
   clean={type:signal.type,sdp:signal.sdp};
  }else if(signal.type==='candidate'){
   const c=signal.candidate;
   if(!c||typeof c.candidate!=='string'||c.candidate.length>2048||!(c.sdpMid===null||typeof c.sdpMid==='string')||!(c.sdpMLineIndex===null||Number.isInteger(c.sdpMLineIndex)))fail('Candidato inválido.');
   clean={type:'candidate',candidate:{candidate:c.candidate,sdpMid:c.sdpMid,sdpMLineIndex:c.sdpMLineIndex,usernameFragment:typeof c.usernameFragment==='string'?c.usernameFragment.slice(0,256):undefined}};
  }else fail('Señal desconocida.');
  if(target.queue.length>=MAX_QUEUE)fail('Cola de voz ocupada.',429);
  target.queue.push({seq:++target.serial,from:p.id,fromEpoch:me.epoch,signal:clean});
  return {ok:true};
 }
 if(kind!=='poll')fail('Acción de voz desconocida.');
 const ack=Number(d.ack);if(Number.isSafeInteger(ack)&&ack>=0&&ack<=me.serial)me.queue=me.queue.filter(m=>m.seq>ack);
 return {epoch:me.epoch,peers:[...v.peers].filter(([id])=>id!==p.id).map(([id,x])=>({id,epoch:x.epoch})),messages:me.queue.slice(0,32)};
}
module.exports={action,leave,prune};
