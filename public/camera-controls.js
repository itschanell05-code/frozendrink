// Camera-relative controls; yaw=PI faces the rear wall, matching the overhead W direction.
(function(){
 function relative(x,z,yaw){const f=-z;return {x:f*Math.sin(yaw)-x*Math.cos(yaw),z:f*Math.cos(yaw)+x*Math.sin(yaw)};}
 function look(yaw,pitch,dx,dy){return {yaw:yaw-dx*.0028,pitch:Math.max(-1.15,Math.min(.85,pitch-dy*.0028))};}
 const api={relative,look};if(typeof module!=='undefined'&&module.exports)module.exports=api;else globalThis.FrozenCamera=api;
})();