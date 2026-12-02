const fs=require('node:fs/promises'),path=require('node:path');
const root=path.join(__dirname,'..','public','assets');
const base='https://raw.githubusercontent.com/memoriesrohit/avatar-studio/main/models/';
async function get(file,url,magic){const dest=path.join(root,file);try{const h=await fs.readFile(dest);if(magic(h))return;}catch{}try{const r=await fetch(url,{signal:AbortSignal.timeout(50000)});if(!r.ok)throw Error('HTTP '+r.status);const b=Buffer.from(await r.arrayBuffer());if(b.length>40*1024*1024||!magic(b))throw Error('formato inválido');await fs.mkdir(path.dirname(dest),{recursive:true});await fs.writeFile(dest,b);console.log('Guardado',file,b.length);}catch(e){console.warn('No se pudo guardar '+file+': '+e.message);}}
const gif=b=>['GIF89a','GIF87a'].includes(b.subarray(0,6).toString());const glb=b=>b.length>20&&b.subarray(0,4).toString()==='glTF'&&b.readUInt32LE(8)===b.length;
Promise.all([get('lobby.gif','https://media1.tenor.com/m/u4Ghr9mMuFoAAAAd/ay-eso-si-jamas.gif',gif),...['sophia','mia','priya','emma','olivia'].map(n=>get('models/'+n+'.glb',base+n+'.glb',glb))]);
