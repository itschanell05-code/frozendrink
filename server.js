const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, 'public');
const routes = {
  '/': ['index.html','text/html; charset=utf-8'],
  '/index.html': ['index.html','text/html; charset=utf-8'],
  '/assets/lobby.gif': ['assets/lobby.gif','image/gif'],
  '/assets/lobby.png': ['assets/lobby.png','image/png'],
  '/assets/musica.mp3': ['assets/musica.mp3','audio/mpeg']
};
const server = http.createServer((req,res)=>{
  const url = new URL(req.url,'http://localhost');
  if(url.pathname==='/health'){res.writeHead(200,{'Content-Type':'text/plain'});return res.end('ok');}
  const route=routes[url.pathname];
  if(!route||!['GET','HEAD'].includes(req.method)){res.writeHead(404);return res.end('Not found');}
  const [name,type]=route,p=path.join(root,name);
  fs.stat(p,(err,stat)=>{
    if(err||!stat.isFile()){res.writeHead(404);return res.end('Not found');}
    const headers={'Content-Type':type,'Content-Length':stat.size,'Cache-Control':'no-cache','Accept-Ranges':'bytes'};
    let start=0,end=stat.size-1,code=200;
    if(req.headers.range){
      const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
      if(m&&(m[1]||m[2])){
        if(m[1]){start=Number(m[1]);end=m[2]?Math.min(Number(m[2]),end):end;}
        else {start=Math.max(0,stat.size-Number(m[2]));}
        if(start<=end&&start>=0){code=206;headers['Content-Range']=`bytes ${start}-${end}/${stat.size}`;headers['Content-Length']=end-start+1;}
      }
      if(code!==206){res.writeHead(416,{'Content-Range':`bytes */${stat.size}`});return res.end();}
    }
    res.writeHead(code,headers);if(req.method==='HEAD')return res.end();
    const stream=fs.createReadStream(p,{start,end});stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
  });
});server.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('FrozenDrink lobby listo'));
