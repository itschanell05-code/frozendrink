const fs=require('node:fs/promises'),path=require('node:path');
const root=path.join(__dirname,'..','public','assets');
const sources=require('../public/assets/model-sources.json');
const gif=b=>b.length>13&&['GIF89a','GIF87a'].includes(b.subarray(0,6).toString());
function glb(b){
  try {
    if(b.length<24||b.subarray(0,4).toString()!=='glTF'||b.readUInt32LE(4)!==2||b.readUInt32LE(8)!==b.length||b.readUInt32LE(16)!==0x4e4f534a)return false;
    const data=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString().trim());
    return data.meshes?.length>0&&data.skins?.some(s=>s.joints?.length>=10);
  }catch{return false;}
}
async function get(file,urls,validate){
  const dest=path.join(root,file);
  try{const b=await fs.readFile(dest);if(validate(b)){console.log('[assets] Local válido:',file,b.length);return {ok:true,source:'local',bytes:b.length};}}catch{}
  const errors=[];
  for(const url of urls){
    try{
      const res=await fetch(url,{signal:AbortSignal.timeout(18000),headers:{'User-Agent':'FrozenDrink/0.5.1','Accept':'application/octet-stream, model/gltf-binary, image/gif, */*'}});
      if(!res.ok)throw Error('HTTP '+res.status);
      if(Number(res.headers.get('content-length'))>40*1024*1024)throw Error('archivo demasiado grande');
      const b=Buffer.from(await res.arrayBuffer());
      if(b.length>40*1024*1024||!validate(b))throw Error('archivo no válido o sin rig');
      await fs.mkdir(path.dirname(dest),{recursive:true});
      await fs.writeFile(dest+'.tmp',b);await fs.rename(dest+'.tmp',dest);
      console.log('[assets] Guardado',file,b.length,url);
      return {ok:true,source:url,bytes:b.length};
    }catch(e){const detail=e.cause?.code||e.message;errors.push({url,error:detail});console.warn('[assets]',file,url,detail);}
  }
  return {ok:false,errors};
}
async function main(){
  const result=await Promise.all([get('lobby.gif',['https://media1.tenor.com/m/u4Ghr9mMuFoAAAAd/ay-eso-si-jamas.gif'],gif),...Object.entries(sources).map(([name,urls])=>get('models/'+name+'.glb',urls,glb))]);
  await fs.writeFile(path.join(root,'model-status.json'),JSON.stringify(Object.fromEntries(['lobby',...Object.keys(sources)].map((k,i)=>[k,result[i]])),null,2));
  console.log('[assets] Modelos validados:',result.slice(1).filter(x=>x.ok).length+'/'+Object.keys(sources).length);
}
main().catch(e=>console.warn('[assets] Error:',e.message));
