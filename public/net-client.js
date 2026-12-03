/* Real-time channel; keep rendering and input independent of gameplay requests. */
(function(){
 let session=null,ws=null,ready=false,retryAt=0,retries=0,lastPacket=0,lastPing=0,lastInput=0,seq=0,clock=0,rtt=100,jitter=0,lastPose=0,mode='http',hooks=null;
 const now=()=>performance.now();
 function close(){if(ws){const old=ws;ws=null;old.onclose=null;old.close();}ready=false;mode='http';}
 function set(s,h){hooks=h;if(!s){close();session=null;return;}if(!session||session.token!==s.token){close();session={...s};seq=0;clock=0;rtt=100;jitter=0;lastPose=0;retryAt=0;retries=0;}if(!ws&&now()>=retryAt)connect();}
 function send(m){if(!ws||ws.readyState!==1||ws.bufferedAmount>16384)return false;try{ws.send(JSON.stringify(m));return true;}catch{return false;}}
 function connect(){if(!session||typeof WebSocket!=='function'){retryAt=now()+10000;return;}let socket;try{socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/realtime');}catch{retryAt=now()+4000;return;}ws=socket;lastPacket=now();
 socket.onopen=()=>{if(ws===socket)send({type:'auth',...session});};
 socket.onmessage=e=>{if(ws!==socket)return;let m;try{m=JSON.parse(e.data);}catch{return;}lastPacket=now();
 if(m.type==='ready'){ready=true;mode='ws';retries=0;hooks?.state(m.room);ping();}
 else if(m.type==='state'){hooks?.state(m.room);}
 else if(m.type==='poses'){if(lastPose){const gap=now()-lastPose;jitter=.9*jitter+.1*Math.abs(gap-50);}lastPose=now();hooks?.poses(m);}
 else if(m.type==='pong'){const sample=Math.max(0,now()-m.sent);const off=m.serverNow-Date.now()+sample/2;clock=clock===0?off:clock*.85+off*.15;rtt=.8*rtt+.2*sample;}
 };
 socket.onerror=()=>{};socket.onclose=()=>{if(ws!==socket)return;ws=null;ready=false;mode='http';retryAt=now()+Math.min(10000,600*2**Math.min(4,retries++));};
 }
 function ping(){lastPing=now();send({type:'ping',sent:lastPing});}
 function motion(m){return {...m,seq:++seq};}
 function loop(){if(!session)return;if(ws&&now()-lastPacket>3500){close();retryAt=now()+800;}if(!ws&&now()>=retryAt)connect();if(!ready)return;if(now()-lastPing>1000)ping();if(now()-lastInput>=45){lastInput=now();const m=hooks?.motion();if(m)send({type:'input',motion:motion(m)});}}
 setInterval(loop,25);
 function stop(){const m=hooks?.motion();if(m&&ready)send({type:'input',motion:motion({...m,x:0,z:0,run:false})});}
 window.addEventListener('blur',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
 window.FrozenNet={set,close:()=>set(null,null),ready:()=>ready,stamp:motion,stats:()=>({mode,rtt:Math.round(rtt),jitter:Math.round(jitter),offset:clock,age:now()-lastPacket,delay:Math.max(100,Math.min(260,100+jitter*2+rtt*.35))})};
})();