import './task-logic.js?v=115';
import './guide-logic.js?v=115';
export function createTaskPanel(host,cfg){
 const panel=document.createElement('aside');panel.className='fd-personal-task';panel.hidden=true;panel.setAttribute('aria-label','Tu tarea actual');
 panel.innerHTML='<div class="fd-task-header"><div><span class="fd-task-kicker"></span><span class="fd-task-mini"></span></div><button type="button" class="fd-task-minimize" aria-label="Reducir panel de tarea" aria-expanded="true">−</button></div><div class="fd-task-body"><div class="fd-task-status"></div><h3></h3><div class="fd-task-order"></div><div class="fd-task-details"></div><div class="fd-task-clock" hidden><span>TIEMPO RESTANTE</span><strong></strong></div><div class="fd-task-action"></div></div>';
 host.append(panel);const body=panel.querySelector('.fd-task-body'),button=panel.querySelector('button'),slot=panel.querySelector('.fd-task-action'),clock=panel.querySelector('.fd-task-clock'),clockValue=clock.querySelector('strong');
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let last=0,key='',deadline=null,previous='',compact=false,role='',servicePanel=null;
 function collapse(v){compact=v;panel.classList.toggle('fd-task-collapsed',v);button.textContent=v?'+':'−';button.setAttribute('aria-expanded',String(!v));button.setAttribute('aria-label',v?'Ampliar panel de tarea':'Reducir panel de tarea');}
 button.onclick=()=>collapse(!compact);
 function update(room,pos,now,active){
  if(!active){panel.hidden=true;key='';return;}
  const tick=performance.now();if(tick-last<100&&!panel.hidden)return;last=tick;
  const guide=globalThis.FrozenGuideLogic.resolve(room,cfg,now,false,pos);
  const d=globalThis.FrozenTaskLogic.resolveTask(room,now,guide);
  if(!d){panel.hidden=true;return;}panel.hidden=false;
  if(role!==d.role){role=d.role;panel.dataset.role=role;collapse(false);}
  const sig=JSON.stringify(d);if(sig!==key){
   key=sig;panel.querySelector('.fd-task-kicker').textContent='FROZEN / '+d.label;panel.querySelector('.fd-task-status').textContent=d.status;panel.querySelector('.fd-task-mini').textContent=(d.table!=null?'Mesa '+d.table+' · ':'')+d.title;panel.querySelector('h3').textContent=d.title;
   const o=d.order;const orderEl=panel.querySelector('.fd-task-order');
   orderEl.innerHTML=(o?'<span class="fd-task-number">#'+esc(o.id)+'</span>':'')+(d.table!=null?'<span class="fd-task-table"><small>MESA</small><b>'+esc(d.table)+'</b></span>':'');
   orderEl.hidden=!o&&d.table==null;
   const details=panel.querySelector('.fd-task-details');
   let html='';
   if(o&&d.role==='waiter'){const color=cfg.kitchen.colors[cfg.kitchen.flavors.indexOf(o.flavor)]||'#ec95be';
    html+='<div class="fd-task-drink"><svg viewBox="0 0 48 65" aria-hidden="true"><defs><linearGradient id="fdCupShade"><stop stop-color="#fff" stop-opacity=".65"/><stop offset="1" stop-color="#fff" stop-opacity=".04"/></linearGradient></defs><path d="M11 15h26l-5 44H16z" fill="'+esc(color)+'" stroke="#ffeaf6" stroke-width="1.5"/><path d="M11 15h26l-5 44H16z" fill="url(#fdCupShade)"/><path d="M29 16l7-12" stroke="#ffcee6" stroke-width="3" stroke-linecap="round"/><ellipse cx="24" cy="15" rx="13" ry="4" fill="#fff4fa"/></svg><div><b>'+esc(o.flavor)+'</b><span>'+esc(o.size)+' · '+esc(o.drink)+'</span><span>'+esc(o.toppings.join(' · ')||'Sin toppings')+'</span></div></div>';}
   if(d.steps.length)html+='<div class="fd-task-checks">'+d.steps.map(s=>'<div class="'+(s.done?'done':'')+'"><span aria-hidden="true">'+(s.done?'✓':'○')+'</span>'+esc(s.name)+'</div>').join('')+'</div>';
   if(d.metrics.length)html+='<div class="fd-task-metrics">'+d.metrics.map(([name,value])=>'<div><small>'+esc(name)+'</small><b>'+ (value==null?'Tarjeta':(d.role==='cashier'?'$':'')+Number(value).toLocaleString('es-CO'))+'</b></div>').join('')+'</div>';
   if(d.detail)html+='<p>'+esc(d.detail)+'</p>';details.innerHTML=html;
   deadline=d.deadline;clock.hidden=!Number.isFinite(deadline);
  }
  if(!clock.hidden){const left=Math.max(0,Math.ceil((deadline-now)/1000)),value=String(left)+' s';if(value!==previous){previous=value;clockValue.textContent=value;clock.classList.toggle('urgent',left<=15);}}
  // Move existing waiter controls, retaining their handlers and server validation.
  if(role==='waiter'&&!servicePanel){servicePanel=host.querySelector('.fd-service');if(servicePanel)slot.append(servicePanel);}
 }
 return {update,destroy(){if(servicePanel)host.append(servicePanel);panel.remove();}};
}