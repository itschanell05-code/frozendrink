// Original synthesized game effects. Independent of the round soundtrack.
export function createEffects(host){
 let ctx=null,master=null,noise=null,last=null,lastStep=0,lastBeat='',enabled=true,closed=false;
 const toggle=document.createElement('button');toggle.className='fd-sfx';toggle.type='button';toggle.textContent='SFX ON';toggle.setAttribute('aria-label','Activar o desactivar efectos sonoros');host.append(toggle);
 function unlock(){if(closed||!enabled)return;try{if(!ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;ctx=new C();master=ctx.createGain();master.gain.value=.20;master.connect(ctx.destination);noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;}if(ctx.state==='suspended')ctx.resume().catch(()=>{});}catch{}}
 host.addEventListener('pointerdown',unlock);window.addEventListener('keydown',unlock);
 toggle.onclick=()=>{enabled=!enabled;toggle.textContent=enabled?'SFX ON':'SFX OFF';if(master)master.gain.value=enabled?.20:0;if(enabled)unlock();};
 function tone(f,d=.12,vol=.25,delay=0,type='sine',end=f){if(!enabled||!ctx||ctx.state!=='running')return;const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+d);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(master);o.start(t);o.stop(t+d+.025);}
 function hiss(d=.12,vol=.12,f=1100){if(!enabled||!ctx||ctx.state!=='running')return;const t=ctx.currentTime,b=ctx.createBufferSource(),g=ctx.createGain(),filter=ctx.createBiquadFilter();b.buffer=noise;filter.type='bandpass';filter.frequency.value=f;filter.Q.value=.65;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+d);b.connect(filter);filter.connect(g);g.connect(master);b.start(t);b.stop(t+d);}
 function chime(){tone(740,.13,.23);tone(990,.2,.18,.09);}
 function update(room,avatar,now,active){
  if(!active){last=null;return;}const g=room.game,p=room.players.find(p=>p.id===room.you),m=g.marketing,c=m?.sessions?.[room.you]?.challenge;
  const a={cash:g.cash,served:g.served,lost:g.lost,waste:g.waste,event:g.event?.serial,broken:g.broken?.filter(Boolean).length,task:p?.prep?.task?.kind,last:m?.last?.at,cleaned:g.cleaned};
  if(last){if(a.cash>last.cash)chime();if(a.served>last.served){tone(523,.16,.2);tone(659,.16,.2,.08);tone(784,.2,.2,.16);}if(a.lost>last.lost)tone(185,.24,.15,0,'triangle',115);if(a.waste>last.waste)hiss(.25,.25,1600);if(a.broken>last.broken){hiss(.28,.24,2400);tone(90,.23,.13,0,'square',45);}if(a.cleaned>last.cleaned)hiss(.22,.1,2000);if(a.task&&a.task!==last.task){hiss(a.task==='pour'?.6:.22,.14,1000);tone(120,.24,.08,0,'triangle',150);}if(a.last!==last.last&&m?.last?.viral){for(let i=0;i<4;i++)tone([440,554,659,880][i],.22,.18,i*.09);}}
  last=a;
  const speed=avatar?.pred?.speed||0;if(speed>.3&&now-lastStep>(speed>3.4?245:390)){lastStep=now;hiss(.075,.08,420);}
  if(c?.owner===room.you&&c.keys){const key=c.start+':'+c.index;if(key!==lastBeat&&now>=c.start+c.index*c.beat-50){lastBeat=key;tone(740,.065,.1);}}
 }
 return {update,destroy(){closed=true;host.removeEventListener('pointerdown',unlock);window.removeEventListener('keydown',unlock);toggle.remove();if(ctx)ctx.close().catch(()=>{});}};
}
