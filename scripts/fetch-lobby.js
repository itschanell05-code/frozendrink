const fs = require('node:fs/promises');
const path = require('node:path');
const target = path.join(__dirname, '..', 'public', 'assets', 'lobby.gif');
const url = 'https://media1.tenor.com/m/u4Ghr9mMuFoAAAAd/ay-eso-si-jamas.gif';
function isGif(b) {return b.length > 6 && ['GIF87a','GIF89a'].includes(b.subarray(0,6).toString('ascii'));}
(async()=>{
  try {if(isGif(await fs.readFile(target))) {console.log('GIF local disponible');return;}} catch {}
  try {
    const response = await fetch(url,{signal:AbortSignal.timeout(15000)});
    if(!response.ok) throw new Error(`HTTP ${response.status}`);
    const b=Buffer.from(await response.arrayBuffer());
    if(!isGif(b)||b.length>40*1024*1024) throw new Error('Archivo GIF no válido');
    await fs.writeFile(target,b);
    console.log(`GIF guardado localmente: ${b.length} bytes`);
  } catch(e) {console.warn(`GIF no descargado (${e.message}); se usará la alternativa del navegador.`);}
})();
