const {test}=require('node:test'),assert=require('node:assert/strict'),http=require('node:http');
const WebSocket=require('ws');const {install}=require('../realtime');
test('realtime transport: authenticated snapshots, input, isolation and ping',async()=>{
 const server=http.createServer((req,res)=>res.end('ok'));
 const a={id:'A',token:'aa',pos:{x:1,z:1}},b={id:'B',token:'bb',pos:{x:2,z:2}},c={id:'C',token:'cc',pos:{x:3,z:3}};
 const r={code:'ONE',phase:'playing',game:{introAt:100},players:[a,b]},other={code:'TWO',phase:'playing',game:{introAt:101},players:[c]};
 const rooms=new Map([[r.code,r],[other.code,other]]),calls=[];
 const wss=install(server,{rooms,authenticate(d){const room=rooms.get(d.code),p=room?.players.find(p=>p.token===d.token);if(!p)throw Error('invalid');return [room,p];},publicRoom:(r,p)=>({code:r.code,you:p.id,players:r.players.map(({token,...p})=>p)}),applyMotion(r,p,m){calls.push({room:r.code,id:p.id,m});}});
 const sockets=[];
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const url='ws://127.0.0.1:'+server.address().port+'/realtime';
  async function open(code,token){const ws=new WebSocket(url),messages=[];sockets.push(ws);ws.on('message',m=>messages.push(JSON.parse(m.toString())));await new Promise((resolve,reject)=>{ws.once('open',resolve);ws.once('error',reject);});ws.send(JSON.stringify({type:'auth',code,token}));return {ws,messages};}
  async function wait(fn){for(let i=0;i<100;i++){const value=fn();if(value)return value;await new Promise(r=>setTimeout(r,20));}throw Error('Timed out waiting for frame');}
  const A=await open('ONE','aa'),B=await open('ONE','bb'),C=await open('TWO','cc');
  await wait(()=>A.messages.find(m=>m.type==='ready'));await wait(()=>B.messages.find(m=>m.type==='ready'));
  const one=await wait(()=>A.messages.find(m=>m.type==='poses')),two=await wait(()=>C.messages.find(m=>m.type==='poses'));
  assert.deepEqual(one.poses.map(p=>p.id),['A','B']);assert.deepEqual(two.poses.map(p=>p.id),['C']);assert.ok(!JSON.stringify(A.messages).includes('"token"'));
  A.ws.send(JSON.stringify({type:'input',motion:{seq:1,x:1,z:0,roundKey:100}}));await wait(()=>calls.length);assert.equal(calls[0].id,'A');assert.equal(calls[0].room,'ONE');
  A.ws.send(JSON.stringify({type:'ping',sent:123}));assert.equal((await wait(()=>A.messages.find(m=>m.type==='pong'))).sent,123);
  const bad=await open('ONE','bad');await wait(()=>bad.ws.readyState===WebSocket.CLOSED);assert.equal(bad.messages.length,0);
 }finally{for(const ws of sockets)ws.terminate();for(const ws of wss.clients)ws.terminate();await new Promise(resolve=>server.close(resolve));}
});
