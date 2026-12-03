import * as T from 'three';
import './guide-logic.js?v=111';
export function createGuide(scene,host,cfg){
 const pref=()=>window.FrozenHelp?.enabled()!==false;
 const panel=document.createElement('aside');panel.className='fd-guide';panel.hidden=true;panel.innerHTML='<div class="fd-guide-top"><span class="fd-guide-role"></span><span class="fd-guide-progress"></span></div><strong></strong><p></p><div class="fd-guide-foot"><kbd></kbd><span></span><button type="button" aria-label="Ocultar instrucciones">Ocultar</button></div>';panel.setAttribute('aria-live','polite');panel.setAttribute('aria-atomic','true');host.append(panel);
 panel.querySelector('button').onclick=()=>window.FrozenHelp?.set(false);
 const ring=new T.Mesh(new T.RingGeometry(.66,.76,48),new T.MeshBasicMaterial({color:0x8bffd5,side:T.DoubleSide,transparent:true,opacity:.85,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.065;scene.add(ring);ring.visible=false;
 const label=document.createElement('div');label.className='fd-guide-marker';label.hidden=true;label.innerHTML='<span></span><i></i>';host.append(label);
 const arrow=document.createElement('div');arrow.className='fd-guide-arrow';arrow.hidden=true;arrow.innerHTML='<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M18 3 31 26 18 21 5 26Z" fill="currentColor" stroke="#18392e" stroke-width="1.5" stroke-linejoin="round"/></svg><small></small>';host.append(arrow);
 const focus=document.createElement('div');focus.className='fd-guide-focus';focus.hidden=true;host.append(focus);
 let current=null,lastKey='',lastCheck=0,oldTarget=null,dead=false,shown=false;
 const proj=new T.Vector3(),view=new T.Vector3(),dir=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),yAxis=new T.Vector3(0,1,0);
 function clear(){panel.hidden=label.hidden=arrow.hidden=focus.hidden=true;ring.visible=false;if(oldTarget){oldTarget.classList.remove('fd-guide-target');oldTarget=null;}shown=false;current=null;lastKey='';}
 function update(room,pos,camera,now,active){
  if(dead)return;if(!active||!pref()){if(shown)clear();return;}
  const tick=performance.now();
  if(tick-lastCheck>=125||!current){lastCheck=tick;current=globalThis.FrozenGuideLogic.resolve(room,cfg,now,host.querySelector('.fd-ticket-toggle')?.getAttribute('aria-expanded')==='true',pos);if(!current){clear();return;}
   const g=current,key=JSON.stringify([g.id,g.title,g.detail,g.key,g.step,g.total,g.arrived]);if(key!==lastKey){lastKey=key;panel.querySelector('.fd-guide-role').textContent='GUÍA · '+g.role;panel.querySelector('.fd-guide-progress').textContent=g.step+' / '+g.total;panel.querySelector('strong').textContent=g.title;panel.querySelector('p').textContent=g.detail;panel.querySelector('kbd').textContent=g.key;panel.querySelector('kbd').hidden=!g.key;panel.querySelector('.fd-guide-foot span').textContent=g.target&&!g.arrived?'Sigue la señal':g.arrived?'Estás en la estación':'Ayuda contextual';}
   panel.hidden=false;shown=true;
   const el=g.selector?host.querySelector(g.selector):null;if(oldTarget!==el){oldTarget?.classList.remove('fd-guide-target');oldTarget=el;if(el&&!el.hidden&&!el.disabled)el.classList.add('fd-guide-target');}
  }
  const g=current;if(!g)return;const w=host.clientWidth,h=host.clientHeight,hr=host.getBoundingClientRect();
  if(oldTarget&&oldTarget.isConnected&&!oldTarget.disabled&&oldTarget.getClientRects().length){const r=oldTarget.getBoundingClientRect();if(r.width>0&&r.height>0&&r.top>=hr.top&&r.bottom<=hr.bottom&&r.left>=hr.left&&r.right<=hr.right){focus.hidden=false;focus.style.transform='translate('+Math.round(r.left-hr.left-4)+'px,'+Math.round(r.top-hr.top-4)+'px)';focus.style.width=(r.width+8)+'px';focus.style.height=(r.height+8)+'px';}else focus.hidden=true;}else focus.hidden=true;
  ring.visible=!!g.target;label.hidden=arrow.hidden=true;
  if(!g.target||!pos||!w||!h)return;
  const t=g.target,distance=Math.hypot(t.x-pos.x,t.z-pos.z);ring.position.set(t.x,.065,t.z);ring.scale.setScalar(Math.max(.7,Math.min(1.45,t.reach||1)));ring.material.opacity=.73+.12*Math.sin(tick*.003);
  if(g.arrived)return;
  proj.set(t.x,.30,t.z).project(camera);
  view.set(t.x,.30,t.z).applyMatrix4(camera.matrixWorldInverse);
  const px=(proj.x*.5+.5)*w,py=(-proj.y*.5+.5)*h;
  const blockedUI=(x,y)=>[panel,host.querySelector('.fd-hud'),host.querySelector('.fd-kitchen:not([hidden])'),host.querySelector('.fd-marketing:not([hidden])')].some(el=>{if(!el||el.hidden||!el.getClientRects().length)return false;const r=el.getBoundingClientRect();return x+hr.left>r.left-40&&x+hr.left<r.right+40&&y+hr.top>r.top-30&&y+hr.top<r.bottom+30;});
  if(view.z<0&&Math.abs(proj.x)<.83&&Math.abs(proj.y)<.72&&!blockedUI(px,py)){
   label.hidden=false;label.style.transform='translate('+Math.round(px)+'px,'+Math.round(py)+'px) translate(-50%,-100%)';label.querySelector('span').textContent=t.label+' · '+distance.toFixed(1)+' m';return;
  }
  // Off-screen compass relative to the actual camera, including when target is behind.
  camera.getWorldDirection(dir);right.crossVectors(dir,yAxis).normalize();up.crossVectors(right,dir).normalize();view.set(t.x-pos.x,0,t.z-pos.z);
  let dx=view.dot(right),dy=-view.dot(up);if(Math.hypot(dx,dy)<.08){dy=view.dot(dir)>0?-1:1;dx=0;}if(Math.abs(dy)<.12&&view.dot(dir)<0)dy=.35;
  const angle=Math.atan2(dy,dx)*180/Math.PI+90;
  // Keep the compass centered below the top bar rather than overlapping action panels.
  arrow.hidden=false;arrow.style.left='50%';arrow.style.top=Math.min(h*.62,panel.offsetTop+panel.offsetHeight+8)+'px';arrow.querySelector('svg').style.transform='rotate('+angle+'deg)';arrow.querySelector('small').textContent=t.label+' · '+distance.toFixed(1)+' m';
 }
 return {update,destroy(){dead=true;clear();panel.remove();label.remove();arrow.remove();focus.remove();scene.remove(ring);ring.geometry.dispose();ring.material.dispose();}};
}