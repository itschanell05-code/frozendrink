/* Same navigation grid and collision checks as bot movement. */
(function(){
function createNavigator(layout,blocked){
const step=.5,minX=Math.ceil((layout.bounds.minX+.28)/step)*step,minZ=Math.ceil((layout.bounds.minZ+.28)/step)*step,NX=Math.floor((layout.bounds.maxX-.28-minX)/step)+1,NZ=Math.floor((layout.bounds.maxZ-.28-minZ)/step)+1;
const nodes=Array.from({length:NX*NZ},(_,i)=>({x:minX+i%NX*step,z:minZ+Math.floor(i/NX)*step}));
const walkable=nodes.map(p=>!blocked(layout,p.x,p.z));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function line(a,b){const n=Math.ceil(dist(a,b)/.12);for(let i=0;i<=n;i++){const t=i/Math.max(1,n);if(blocked(layout,a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t))return false;}return true;}
function nearest(p){let best=-1,d=Infinity;for(let i=0;i<nodes.length;i++){if(!walkable[i])continue;const dd=dist(p,nodes[i]);if(dd<d&&line(p,nodes[i])){best=i;d=dd;}}return best;}
function route(from,to){
 if(line(from,to))return [{x:to.x,z:to.z}];
 const start=nearest(from),end=nearest(to);if(start<0||end<0)return [];
 const open=new Set([start]),cost=new Map([[start,0]]),parents=new Map(),closed=new Set();
 while(open.size){let at=-1,best=Infinity;for(const i of open){const f=cost.get(i)+dist(nodes[i],nodes[end]);if(f<best){best=f;at=i;}}if(at===end){const out=[{x:to.x,z:to.z}];for(let i=end;i!==start;i=parents.get(i))out.unshift(nodes[i]);out.unshift(nodes[start]);let a=from;const smooth=[];while(out.length){let i=out.length-1;while(i>0&&!line(a,out[i]))i--;a=out[i];smooth.push(a);out.splice(0,i+1);}return smooth;}
 open.delete(at);closed.add(at);const x=at%NX,z=Math.floor(at/NX);
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){const xx=x+dx,zz=z+dz;if(xx<0||xx>=NX||zz<0||zz>=NZ)continue;const k=zz*NX+xx;if(!walkable[k]||closed.has(k)||!line(nodes[at],nodes[k]))continue;const c=cost.get(at)+Math.hypot(dx,dz)*step;if(c<(cost.get(k)??Infinity)){cost.set(k,c);parents.set(k,at);open.add(k);}}
 }return [];
}

return {route,line};
}
const api={createNavigator};if(typeof module!=='undefined'&&module.exports)module.exports=api;else globalThis.FrozenNavigation=api;
})();
