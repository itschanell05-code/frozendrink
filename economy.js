'use strict';
const catalog=require('./public/upgrades.json');
const fail=message=>{throw Object.assign(Error(message),{status:400});};
const fresh=()=>({opening:80000,balance:80000,revenue:0,tips:0,costs:0,refunds:0,invested:0,purchased:[],ledger:[],settled:[],lastRound:null});
function init(r){r.economy=fresh();}
function benefits(e){const has=id=>e.purchased.includes(id);return {prepFactor:has('turbo')?.75:1,capacity:has('storage')?10:6,speed:has('shoes')?1.2:1,views:has('studio')?1.5:1,patience:has('comfort')?15:0,tipRate:has('comfort')?.12:.05,autoChange:has('pos')};}
function attach(r,g){g.upgrades=benefits(r.economy);g.finance={sales:0,tips:0,costs:0,refunds:0,paid:0};}
function pay(g,o){if(!g.finance||o.paid)return;o.paid=true;g.finance.paid+=o.price;}
function recipeCost(o){return ({Pequeño:3500,Mediano:4500,Grande:5500}[o.size]||4500)+o.toppings.length*450;}
function prepared(g,o){if(!g.finance||o.costed)return;o.costed=true;g.finance.costs+=recipeCost(o);}
function delivered(g,o){if(!g.finance||o.delivered)return;o.delivered=true;g.finance.sales+=o.price;g.finance.tips+=Math.round(o.price*(g.upgrades?.tipRate||.05));}
function refund(g,o){if(!g.finance||!o.paid||o.delivered||o.refunded)return;o.refunded=true;g.finance.refunds+=o.price;}
function waste(g,v){if(g.finance&&v?.size)g.finance.costs+=({Pequeño:1400,Mediano:1800,Grande:2200}[v.size]||1800)+(v.flavor||v.fill?1200:0)+(v.drink?700:0)+(v.toppings?.length||0)*450;}
function settle(r){const g=r.game,e=r.economy;if(!g?.finance||e.settled.includes(g.round))return e.lastRound;
 for(const o of g.orders)refund(g,o);for(const p of r.players)if(p.prep?.size){waste(g,p.prep);p.prep=null;}
 const f=g.finance,bonus=g.served>=g.goal?30000:0,net=f.sales+f.tips+bonus-f.costs;
 // No debt: a negative round can consume existing funds, but cannot create a negative budget.
 const before=e.balance;e.balance=Math.max(0,before+net);e.revenue+=f.sales+bonus;e.tips+=f.tips;e.costs+=f.costs;e.refunds+=f.refunds;
 const row={round:g.round,sales:f.sales,tips:f.tips,costs:f.costs,refunds:f.refunds,bonus,net,balance:e.balance,at:Date.now()};e.lastRound=row;e.settled.push(g.round);e.ledger.push({type:'round',...row});return row;
}
function purchase(r,p,id){if(r.phase!=='intermission')fail('Las mejoras se compran entre rondas.');if(r.host!==p.id)fail('Solo la anfitriona puede comprar mejoras.');if(Date.now()>=r.game.nextRoundAt)fail('La tienda está cerrada.');const item=catalog.find(x=>x.id===id);if(!item)fail('Mejora desconocida.');const e=r.economy;if(e.purchased.includes(id))fail('Ya compraron esta mejora.');if(e.balance<item.price)fail('Fondos insuficientes.');e.balance-=item.price;e.invested+=item.price;e.purchased.push(id);e.ledger.push({type:'purchase',id,price:item.price,round:r.game.round,at:Date.now()});}
function proceed(r,p){if(r.phase!=='intermission'||r.host!==p.id)fail('Solo la anfitriona puede continuar desde la tienda.');r.game.nextRoundAt=Date.now();}
module.exports={catalog,init,attach,benefits,pay,prepared,delivered,refund,waste,settle,purchase,proceed};
