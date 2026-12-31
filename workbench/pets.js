export function activatePets(){
const room=document.getElementById("room");
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
const rnd=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pets=[
 {key:"gold",node:document.getElementById("gold"),x:51,y:94,tx:29,ty:90,speed:15,face:-1,wait:0,anim:true,run:"/xue-gallery/workbench/assets/study/golden-run.gif",rest:"/xue-gallery/workbench/assets/study/golden-rest.png",width:19},
 {key:"shiba",node:document.getElementById("shiba"),x:26,y:93,tx:59,ty:96,speed:14,face:1,wait:0,anim:true,run:"/xue-gallery/workbench/assets/study/shiba-run.gif",rest:"/xue-gallery/workbench/assets/study/shiba-rest.png",width:12.5}
];
let paused=reduced || localStorage.getItem("study-pets-paused")==="1",selected="both",previous=0;
function idle(p,idle){const im=p.node.querySelector("img");if(p.anim===!idle)return;p.anim=!idle;im.src=idle?p.rest:p.run;}
function target(p,x,y){let margin=p.width*.5;p.tx=clamp(x,17+margin,73-margin);p.ty=clamp(y,85,97);p.wait=0;}
function redraw(p){p.node.style.left=p.x+"%";p.node.style.top=p.y+"%";p.node.style.zIndex=String(20+Math.round(p.y));p.node.querySelector("img").style.transform="scaleX("+p.face+")";const depth=0.82+(p.y-85)*.015;p.node.style.width=(p.width*depth)+"%";}
function tick(now){const dt=Math.min((now-previous)/1000||0,.05);previous=now;
for(const p of pets){
 if(paused||document.hidden){idle(p,true);redraw(p);continue;}
 if(p.wait>0){p.wait-=dt;idle(p,true);if(p.wait<=0)target(p,rnd(25,64),rnd(86,96));redraw(p);continue;}
 const dx=p.tx-p.x,dy=p.ty-p.y,dist=Math.hypot(dx,dy*.65);
 if(dist<.4){p.x=p.tx;p.y=p.ty;p.wait=rnd(.8,2.2);idle(p,true);}
 else{if(Math.abs(dx)>.25)p.face=dx>0?1:-1;const step=Math.min(dist,p.speed*dt);p.x+=dx/dist*step;p.y+=dy/dist*step;idle(p,false);}
 redraw(p);
}
requestAnimationFrame(tick);}
function choose(key){selected=key;["both","onlyGold","onlyShiba"].forEach(id=>document.getElementById(id).setAttribute("aria-pressed",String((key==="both"&&id==="both")||(key==="gold"&&id==="onlyGold")||(key==="shiba"&&id==="onlyShiba"))));}
document.getElementById("both").onclick=()=>choose("both");
document.getElementById("onlyGold").onclick=()=>choose("gold");
document.getElementById("onlyShiba").onclick=()=>choose("shiba");
document.getElementById("floor").addEventListener("click",e=>{const r=room.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*100,y=(e.clientY-r.top)/r.height*100;
for(const p of pets)if(selected==="both"||p.key===selected)target(p,x+(p.key==="gold"?4:-4),y+(p.key==="gold"?-1:1));});
for(const p of pets){p.node.onclick=e=>{e.stopPropagation();p.tx=p.x;p.ty=p.y;p.wait=2.4;p.node.classList.add("greet");setTimeout(()=>p.node.classList.remove("greet"),1400);};}
const toggle=document.getElementById("pause");
function showPause(){toggle.textContent=paused?"继续活动":"暂停活动";toggle.setAttribute("aria-pressed",String(paused));}
toggle.onclick=()=>{paused=!paused;localStorage.setItem("study-pets-paused",paused?"1":"0");showPause();};showPause();
pets.forEach(redraw);requestAnimationFrame(tick);
}
