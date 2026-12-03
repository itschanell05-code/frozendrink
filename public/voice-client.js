/* Voice chat: opt-in WebRTC mesh, no recording. Kept alive across rounds. */
(function(){
 const levels=new Map(),peers=new Map();let session=null,room=null,epoch=0,ack=0,ice=[],stream=null,context=null,localMeter=null,joined=false,joining=false,busy=false,muted=false,held=false,openMic=false,volume=.8,generation=0,lastStatus='',lastError='',lastRetry=0,micPending=false;
 const panel=document.createElement('section');panel.className='fd-voice';panel.hidden=true;panel.setAttribute('aria-label','Chat de voz de la sala');
 panel.innerHTML='<div class="fd-voice-bar"><span class="fd-voice-dot"></span><strong>VOZ DEL EQUIPO</strong><button type="button" data-v="join">Conectar voz</button><button type="button" data-v="expand" aria-label="Controles de voz" aria-expanded="false">⌄</button></div><div class="fd-voice-body" hidden><div class="fd-voice-status" role="status"></div><div class="fd-voice-actions"><button type="button" data-v="mic">Activar micrófono</button><button type="button" data-v="mode">Mantener V</button><button type="button" data-v="mute">Silenciar escucha</button></div><button type="button" data-v="ptt" class="fd-ptt">Mantén para hablar · V</button><label>Volumen de voz <input type="range" min="0" max="100" value="80" aria-label="Volumen de voz"></label><div class="fd-voice-roster"></div><small>Solo las personas conectadas a esta sala. No se graba el audio. El micrófono está apagado hasta que lo actives.</small></div>';
 const body=panel.querySelector('.fd-voice-body'),roster=panel.querySelector('.fd-voice-roster'),status=panel.querySelector('.fd-voice-status'),btn=k=>panel.querySelector('[data-v="'+k+'"]');
 const supported=()=>typeof RTCPeerConnection==='function'&&window.isSecureContext;
 async function rpc(data,s=session){if(!s)throw Error('No hay sala activa.');const res=await fetch('/api/voice',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...s,...data}),signal:AbortSignal.timeout(9000)});const j=await res.json();if(!res.ok){const e=Error(j.error||'Error de conexión de voz');e.status=res.status;throw e;}return j;}
 function meter(s){try{if(!context){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;context=new C();}context.resume().catch(()=>{});const source=context.createMediaStreamSource(s),analyser=context.createAnalyser();analyser.fftSize=256;source.connect(analyser);return {source,analyser,buf:new Float32Array(256),smooth:0};}catch{return null;}}
 function unmeter(m){try{m?.source.disconnect();m?.analyser.disconnect();}catch{}}
 function level(m){if(!m||context?.state!=='running')return 0;m.analyser.getFloatTimeDomainData(m.buf);let sum=0;for(const v of m.buf)sum+=v*v;const x=Math.min(1,Math.max(0,(Math.sqrt(sum/m.buf.length)-.012)*10));m.smooth+=(x-m.smooth)*(x>m.smooth?.52:.16);return m.smooth;}
 function syncMic(){for(const t of stream?.getAudioTracks()||[])t.enabled=joined&&(openMic||held)&&!document.hidden;}
 function detachMic(){held=false;openMic=false;for(const t of stream?.getTracks()||[])t.stop();stream=null;unmeter(localMeter);localMeter=null;for(const p of peers.values())p.sender?.replaceTrack(null).catch(()=>{});}
 function drop(id){const p=peers.get(id);if(!p)return;peers.delete(id);levels.delete(id);p.closed=true;unmeter(p.meter);p.audio.srcObject=null;p.audio.remove();p.pc.close();}
 function clearPeers(){for(const id of [...peers.keys()])drop(id);levels.clear();}
 async function signal(p,sig){if(p.closed||!joined)return;const v=await rpc({kind:'signal',epoch,to:p.id,toEpoch:p.epoch,signal:sig});if(v.stale&&peers.get(p.id)===p)drop(p.id);}
 function makePeer(info){
  const pc=new RTCPeerConnection({iceServers:ice,bundlePolicy:'max-bundle'}),a=document.createElement('audio');a.autoplay=true;a.playsInline=true;a.volume=volume;a.muted=muted;a.hidden=true;document.body.append(a);
  const p={id:info.id,epoch:info.epoch,pc,audio:a,sender:null,meter:null,candidates:[],chain:Promise.resolve(),closed:false,failedAt:0,created:Date.now()};peers.set(info.id,p);
  const initiator=room.you<info.id;
  // Both peers negotiate a single bidirectional audio transceiver. Only the smaller ID offers.
  if(initiator)p.sender=pc.addTransceiver('audio',{direction:'sendrecv'}).sender;
  pc.ontrack=e=>{const media=e.streams[0]||new MediaStream([e.track]);a.srcObject=media;unmeter(p.meter);p.meter=meter(media);a.play().catch(()=>{lastError='Pulsa los controles de voz para habilitar la escucha.';});};
  pc.onicecandidate=e=>{if(e.candidate)signal(p,{type:'candidate',candidate:e.candidate.toJSON()}).catch(()=>{});};
  pc.onconnectionstatechange=()=>{const s=pc.connectionState;if(s==='failed'||s==='disconnected')p.failedAt=p.failedAt||Date.now();else p.failedAt=0;};
  if(initiator)p.chain=p.chain.then(async()=>{await p.sender.replaceTrack(stream?.getAudioTracks()[0]||null);await pc.setLocalDescription(await pc.createOffer());await signal(p,{type:pc.localDescription.type,sdp:pc.localDescription.sdp});}).catch(()=>{p.failedAt=Date.now();});
  return p;
 }
 async function receive(p,s){
  if(p.closed)return;
  if(s.type==='candidate'){if(!p.pc.remoteDescription)p.candidates.push(s.candidate);else await p.pc.addIceCandidate(s.candidate);return;}
  await p.pc.setRemoteDescription({type:s.type,sdp:s.sdp});
  for(const c of p.candidates.splice(0))try{await p.pc.addIceCandidate(c);}catch{}
  if(s.type==='offer'){p.sender=p.pc.getTransceivers().find(t=>t.receiver.track.kind==='audio')?.sender;if(!p.sender)throw Error('Canal de voz inválido');await p.sender.replaceTrack(stream?.getAudioTracks()[0]||null);await p.pc.setLocalDescription(await p.pc.createAnswer());await signal(p,{type:p.pc.localDescription.type,sdp:p.pc.localDescription.sdp});}
 }
 async function connect(retry=false){
  if(joining||!session||room?.mode!=='online')return;if(!supported()){lastError='La voz necesita HTTPS y un navegador compatible.';render();return;}
  joining=true;busy=false;lastError='';const gen=++generation,s={...session};clearPeers();
  try{const data=await rpc({kind:'join'},s);if(gen!==generation){rpc({kind:'leave',epoch:data.epoch},s).catch(()=>{});return;}epoch=data.epoch;ack=0;ice=data.iceServers||[];joined=true;lastError='';syncMic();if(!retry){try{const C=window.AudioContext||window.webkitAudioContext;if(C&&!context)context=new C();context?.resume().catch(()=>{});}catch{}body.hidden=false;btn('expand').setAttribute('aria-expanded','true');}}
  catch(e){if(gen===generation){joined=false;lastError=e.message;syncMic();}}finally{if(gen===generation)joining=false;render();}
 }
 async function disconnect(notify=true){const s=session?{...session}:null,oldEpoch=epoch;generation++;joined=false;joining=false;busy=false;clearPeers();detachMic();epoch=0;ack=0;lastError='';if(context){context.close().catch(()=>{});context=null;}if(notify&&s)rpc({kind:'leave',epoch:oldEpoch},s).catch(()=>{});render();}
 async function mic(){if(!joined||micPending)return;if(stream){detachMic();render();return;}const gen=generation;micPending=true;render();
  try{if(!navigator.mediaDevices?.getUserMedia)throw Error('El navegador no permite acceder al micrófono.');const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});if(gen!==generation||!joined){s.getTracks().forEach(t=>t.stop());return;}stream=s;held=false;openMic=false;syncMic();localMeter=meter(s);for(const p of peers.values())if(p.sender)await p.sender.replaceTrack(s.getAudioTracks()[0]).catch(()=>{});s.getAudioTracks()[0].onended=()=>{if(stream===s){detachMic();render();}};lastError='';}catch(e){lastError=e.name==='NotAllowedError'?'Permiso de micrófono denegado. Puedes escuchar sin activarlo.':e.message;}finally{micPending=false;render();}
 }
 function press(v){held=!!v&&joined&&!!stream&&!openMic;syncMic();render();}
 panel.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;for(const p of peers.values())p.audio.play().catch(()=>{});context?.resume().catch(()=>{});switch(b.dataset.v){case 'join':if(joined)disconnect();else {try{const C=window.AudioContext||window.webkitAudioContext;if(C&&!context)context=new C();context?.resume().catch(()=>{});}catch{}connect();}break;case 'expand':body.hidden=!body.hidden;b.setAttribute('aria-expanded',String(!body.hidden));break;case 'mic':mic();break;case 'mode':if(stream){openMic=!openMic;held=false;syncMic();render();}break;case 'mute':muted=!muted;for(const p of peers.values())p.audio.muted=muted;render();break;}});
 const pt=btn('ptt');pt.onpointerdown=e=>{e.preventDefault();pt.setPointerCapture(e.pointerId);press(true);};pt.onpointerup=pt.onpointercancel=pt.onlostpointercapture=()=>press(false);
 panel.querySelector('input').oninput=e=>{volume=Number(e.target.value)/100;for(const p of peers.values())p.audio.volume=volume;};
 window.addEventListener('keydown',e=>{if(e.code==='KeyV'&&joined&&stream&&!e.target?.matches?.('input,textarea,select,[contenteditable=true]')){e.preventDefault();if(!e.repeat)press(true);}});
 window.addEventListener('keyup',e=>{if(e.code==='KeyV')press(false);});window.addEventListener('blur',()=>press(false));document.addEventListener('visibilitychange',()=>{if(document.hidden)press(false);else syncMic();});window.addEventListener('pagehide',()=>{disconnect(false);});
 function render(){
  btn('join').textContent=joining?'Conectando…':joined?'Desconectar':'Conectar voz';btn('join').disabled=joining;
  btn('mic').disabled=!joined||micPending;btn('mic').textContent=micPending?'Solicitando permiso…':stream?'Apagar micrófono':'Activar micrófono';
  btn('mode').disabled=!stream;btn('mode').textContent=openMic?'Micrófono abierto':'Mantener V';
  btn('mute').textContent=muted?'Activar escucha':'Silenciar escucha';pt.disabled=!joined||!stream||openMic;pt.textContent=openMic?'Micrófono abierto':held?'● HABLANDO':'Mantén para hablar · V';
  panel.classList.toggle('transmitting',!!stream&&(held||openMic)&&!document.hidden);
  const ready=[...peers.values()].filter(p=>p.pc.connectionState==='connected').length;
  status.textContent=lastError||(!joined?'Activa voz para escuchar. Micrófono opcional.':ready+' conexión(es) activa(s) · '+(stream?'Micrófono listo':'Solo escucha'));
  panel.querySelector('.fd-voice-dot').classList.toggle('online',joined);
  const key=JSON.stringify(room?.players.filter(p=>!p.bot).map(p=>[p.id,p.name,p.id===room.you?(joined?'Tú conectada':'Tú'):peers.get(p.id)?.pc.connectionState||'Sin voz']));
  if(key!==lastStatus){lastStatus=key;roster.replaceChildren();for(const p of room?.players.filter(p=>!p.bot)||[]){const row=document.createElement('div');row.className='fd-voice-person';row.dataset.id=p.id;const name=document.createElement('span');name.textContent=p.name;const state=document.createElement('small');state.textContent=p.id===room.you?(joined?'Tú · conectada':'Tú'):({connected:'Conectada',connecting:'Conectando',failed:'Sin conexión',disconnected:'Reconectando'}[peers.get(p.id)?.pc.connectionState]||'Sin voz');row.append(name,state);roster.append(row);}}
 }
 async function poll(){if(!joined||joining||busy||!session)return;busy=true;const gen=generation;
  try{const d=await rpc({kind:'poll',epoch,ack});if(gen!==generation)return;for(const [id,p] of peers)if(!d.peers.some(x=>x.id===id&&x.epoch===p.epoch))drop(id);
   for(const info of d.peers)if(!peers.has(info.id))makePeer(info);
   for(const m of d.messages){if(m.seq<=ack)continue;ack=m.seq;const p=peers.get(m.from);if(p&&p.epoch===m.fromEpoch)p.chain=p.chain.then(()=>receive(p,m.signal)).catch(()=>{p.failedAt=Date.now();});}
   if([...peers.values()].some(p=>(p.failedAt&&Date.now()-p.failedAt>6500)||(p.pc.connectionState!=='connected'&&Date.now()-p.created>20000))&&Date.now()-lastRetry>22000){lastRetry=Date.now();lastError='Reconectando voz. Algunas redes necesitan un servidor TURN.';connect(true);}
  }catch(e){if(gen===generation){lastError=e.message;if(e.status===409)connect(true);}}finally{if(gen===generation)busy=false;render();}
 }
 setInterval(poll,500);
 function sample(){if(joined&&room){levels.set(room.you,stream&&(held||openMic)&&!document.hidden?level(localMeter):0);for(const [id,p] of peers)levels.set(id,muted?0:level(p.meter));for(const row of roster.children)row.classList.toggle('speaking',(levels.get(row.dataset.id)||0)>.075);}
  requestAnimationFrame(sample);
 }requestAnimationFrame(sample);
 window.FrozenVoice={update(s,r){if(!s||!r||r.mode!=='online'){if(session)disconnect();session=null;room=null;panel.hidden=true;panel.remove();return;}if(session&&session.code!==s.code)disconnect();session={...s};room=r;const host=document.getElementById('fdArena')||document.getElementById('lobbyVoice')||document.getElementById('screen');if(host&&panel.parentNode!==host)host.append(panel);panel.hidden=false;render();},leave(){disconnect();session=null;room=null;panel.remove();},level(id){return levels.get(id)||0;},speaking(){return joined&&!muted&&[...levels.entries()].some(([id,v])=>id!==room?.you&&v>.09);}};
})();
