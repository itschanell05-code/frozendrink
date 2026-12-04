const {test}=require('node:test'),assert=require('node:assert/strict');
const {resolveTask}=require('../public/task-logic.js');
function fixture(role){const p={id:'me',role},g={starts:0,ends:100000,orders:[],tables:[{id:7,state:'free'}],marketing:{views:100,likes:12,sessions:{}}},r={you:p.id,players:[p],game:g,phase:'playing'};return {p,g,r,task:()=>resolveTask(r,1000,{title:'Siguiente paso'})};}
const order=()=>({id:18,flavor:'Pink Chanel',size:'Grande',drink:'Sin alcohol',toppings:[],table:7,deadline:50000,state:'waiter',cup:{}});
test('V1.1.4 waiter card tracks real ownership, pickup, cleaning and expiry',()=>{
 const {p,g,r,task}=fixture('waiter');assert.equal(task().title,'Esperando granizado');
 const o=order();g.orders.push(o);assert.equal(task().status,'LISTO PARA RECOGER');assert.equal(task().table,7);assert.equal(task().deadline,50000);
 o.state='carrying';o.carrier='other';assert.equal(task().order,null);
 o.carrier=p.id;p.delivery={orderId:18,table:7};assert.equal(task().status,'EN TU BANDEJA');assert.equal(task().title,'Entrega en mesa 7');
 g.orders=[];g.tables[0].state='dirty';assert.equal(task().title,'Limpia mesa 7');assert.equal(task().deadline,null);
 r.phase='intermission';assert.equal(task(),null);
});
test('V1.1.4 cook card reads only assigned recipe and tracks completion',()=>{
 const {p,g,task}=fixture('cook'),o=order();o.state='cook';o.cook='other';g.orders.push(o);p.prep={orderId:o.id,size:'Grande',flavor:null,drink:null,toppings:[]};
 assert.equal(task().order,null);o.cook=p.id;assert.equal(task().steps.length,4);assert.equal(task().steps[0].done,true);assert.equal(task().steps[1].done,false);
 p.prep.flavor=o.flavor;p.prep.drink=o.drink;assert.ok(task().steps.every(s=>s.done));p.prep.task={kind:'pour'};assert.equal(task().status,'PREPARANDO');
});
test('V1.1.4 cashier card respects arrival and table availability',()=>{
 const {g,task}=fixture('cashier'),o=order();o.state='cashier';o.arrives=2000;o.method='cash';o.price=18000;o.tender=50000;g.orders.push(o);assert.equal(task().order,null);
 o.arrives=0;assert.equal(task().metrics[0][1],18000);assert.equal(task().metrics[1][1],50000);g.tables[0].state='occupied';assert.equal(task().status,'MESAS OCUPADAS');
});
test('V1.1.4 marketing card uses personal session and remains hidden outside active play',()=>{
 const {g,r,task}=fixture('marketing');g.marketing.sessions.other={challenge:{kind:'dance'}};assert.equal(task().status,'DISPONIBLE');
 g.marketing.sessions.me={next:5000};assert.equal(task().status,'RECARGANDO');g.marketing.sessions.me.challenge={kind:'live'};assert.equal(task().status,'EN DIRECTO');
 g.starts=2000;assert.equal(task(),null);g.starts=0;r.phase='finished';assert.equal(task(),null);
});
