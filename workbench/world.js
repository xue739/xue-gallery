import * as THREE from 'three'
import {groundHeight as groundY,makeHeadland,tidalWater} from './island-coast.mjs'
import {navigationHTML,localDate} from './bench-schema.mjs'

import {crops,plotsites,weather} from './island-catalog.mjs'
import {landscape,cottageRoom} from './island-landscape.mjs'
import {islandBook} from './island-book.js'
const COLS=6, ROWS=5
const $=id=>document.getElementById(id)
const canvas=$('island')
$('layout').insertAdjacentHTML('afterbegin',navigationHTML('world'))

let farm=null, tool='till', seed='radish', notes=[]
let renderer, scene, camera, raycaster, pointer, plotMeshes=[], cropGroup, farmer, dogs=[]
let theta=.25, phi=1.00, radius=37.4, dragging=false, lastX=0, lastY=0, moved=0
const GROUND=1.04, PLOT_Y=1.045
const target=new THREE.Vector3(.25,1.35,.25)
const farmerGoal=new THREE.Vector3(0.2,GROUND,3.7)
let rainfall,shadowFrame=0,interior,roomKey,tide, islandArt, cameraMode="overview", busy=false, frame=0, webglFailed=false
const reduced=matchMedia("(prefers-reduced-motion:reduce)").matches
const mats={}

let noticeTimer
function notice(text){$('notice').textContent=text||'';$('fieldNotice').textContent=text||'';clearTimeout(noticeTimer);if(!webglFailed)noticeTimer=setTimeout(()=>$('notice').textContent='',3200)}
const opener=document.createElement('button');opener.id='openBook';opener.className='book-toggle';opener.textContent='岛务手册';opener.hidden=true
opener.setAttribute('aria-controls','islandBook');opener.setAttribute('aria-expanded','false')
document.querySelector('.bench-rail nav').after(opener)
for(const a of document.querySelectorAll('.bench-rail a'))a.title=a.textContent.trim()
function showBook(open){$('islandBook').hidden=!open;opener.setAttribute('aria-expanded',String(open));if(open)$('closeBook').focus();else if($('islandBook').contains(document.activeElement))opener.focus()}
opener.onclick=()=>showBook($('islandBook').hidden)
$('closeBook').onclick=()=>showBook(false)
addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&!$('islandBook').hidden)showBook(false)})
function locked(){
 showBook(false);$('openBook').hidden=true;farm=null;$('play').hidden=true;$('gate').hidden=false;$('logout').hidden=true
 for(const id of ['journal','fieldsDialog'])if($(id).open)$(id).close()
}
async function api(url,method='GET',data){
 const opts={method,cache:'no-store'}
 if(data){opts.headers={'Content-Type':'application/json'};opts.body=JSON.stringify(data)}
 const response=await fetch(url,opts)
 if(response.ok)$('logout').hidden=response.headers.get('X-Studio-Access')==='local'
 if(response.status===401)locked()
 const value=await response.json()
 if(!response.ok)throw Error(value.error||'操作失败，请重试')
 return value
}
function plotIndex(x,z){return z*COLS+x}
function plotPos(x,z){return new THREE.Vector3((x-(COLS-1)/2)*1.22,PLOT_Y,(z-(ROWS-1)/2)*1.22+1.15)}

function makeTex(size,paint){
 const c=document.createElement('canvas');c.width=c.height=size
 paint(c.getContext('2d'),size)
 const tex=new THREE.CanvasTexture(c)
 tex.wrapS=tex.wrapT=THREE.RepeatWrapping
 tex.magFilter=THREE.LinearFilter
 tex.minFilter=THREE.LinearMipmapLinearFilter;tex.anisotropy=4
 tex.colorSpace=THREE.SRGBColorSpace
 tex.needsUpdate=true
 return tex
}
function speck(g,s,base,colors,n){
 g.fillStyle=base;g.fillRect(0,0,s,s)
 for(let i=0;i<n;i++){
  g.fillStyle=colors[i%colors.length]
  g.fillRect((Math.random()*s)|0,(Math.random()*s)|0,1+(Math.random()*2)|0,1+(Math.random()*2)|0)
 }
}
function buildMats(){
 mats.grass=new THREE.MeshLambertMaterial({map:makeTex(128,(g,s)=>speck(g,s,'#99aa6b',['#94a267','#97a966','#8b995f','#a6ad6e','#899a5d'],730))})
 const earth=makeTex(256,(g,s)=>{
  speck(g,s,'#91684c',['#795339','#996f53','#73503c','#ba9270'],4800)
  for(let i=0;i<130;i++){
   const x=Math.random()*s,y=Math.random()*s,r=.7+Math.random()*2
   g.fillStyle=i%3?'#bb9c78':'#5c493c';g.beginPath();g.ellipse(x,y,r,r*.57,.45,0,Math.PI*2);g.fill()
  }
 })
 mats.dirt=new THREE.MeshStandardMaterial({map:earth,bumpMap:earth,bumpScale:.023,roughness:.97})
 mats.rock=new THREE.MeshLambertMaterial({map:makeTex(64,(g,s)=>speck(g,s,'#8d8a82',['#6f6c66','#a8a49a','#5c5954','#b7b1a6'],800)),side:THREE.DoubleSide})
 mats.sand=new THREE.MeshLambertMaterial({map:makeTex(64,(g,s)=>speck(g,s,'#e2c98a',['#d2b574','#f0dca4','#c8aa68','#ead7a0'],700)),side:THREE.DoubleSide})
 mats.wood=new THREE.MeshLambertMaterial({map:makeTex(64,(g,s)=>{
  g.fillStyle='#8a5a32';g.fillRect(0,0,s,s)
  for(let y=0;y<s;y+=8){g.fillStyle=y%16?'#7a4c28':'#9a6840';g.fillRect(0,y,s,7);g.fillStyle='#5a381e';g.fillRect(0,y+7,s,1)}
 })})
 mats.roof=new THREE.MeshLambertMaterial({map:makeTex(64,(g,s)=>{
  g.fillStyle='#b84332';g.fillRect(0,0,s,s)
  for(let y=0;y<s;y+=8)for(let x=0;x<s;x+=10){g.fillStyle=(x+y)%20?'#c4533c':'#9a3428';g.fillRect(x+(y%16?5:0),y,9,7)}
 })})
 mats.leaf=new THREE.MeshLambertMaterial({map:makeTex(32,(g,s)=>speck(g,s,'#3f8f3a',['#2f742c','#57b04a','#246024','#6bc45a'],280)),flatShading:true})
 mats.plaster=new THREE.MeshLambertMaterial({map:makeTex(32,(g,s)=>speck(g,s,'#f0ddb4',['#e4cc9a','#f7e8c8','#d8be8c'],180))})
 mats.water=new THREE.MeshLambertMaterial({color:'#2aa8c4',transparent:true,opacity:0.88})
 mats.deep=new THREE.MeshLambertMaterial({color:'#1b7f9a'})
}
function lambert(color,map){return new THREE.MeshLambertMaterial({color,map,flatShading:true})}
function addMesh(geo,material,x,y,z,sx=1,sy=1,sz=1){
 const mesh=new THREE.Mesh(geo,material)
 mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.castShadow=true;mesh.receiveShadow=true
 scene.add(mesh);return mesh
}
function gardenBed(){
 const geo=new THREE.PlaneGeometry(1.18,1.18,32,16)
 geo.rotateX(-Math.PI/2)
 const pos=geo.attributes.position
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i)
  const rim=Math.min(1,Math.max(0,(.59-Math.max(Math.abs(x),Math.abs(z)))*13))
  const ridge=.5+.5*Math.cos(x*20+.24*Math.sin(z*4))
  pos.setY(i,.008+rim*(.032+.098*ridge+.012*Math.sin(23*z+34*x)))
 }
 geo.computeVertexNormals();return geo
}
function makeFence(){
 const posts=[]
 for(let x=-4.1;x<=4.1;x+=1.15){posts.push([x,-1.55],[x,4.15])}
 for(let z=-0.4;z<=3.1;z+=1.15){posts.push([-4.15,z],[4.15,z])}
 for(const [x,z] of posts)addMesh(new THREE.BoxGeometry(0.1,0.7,0.1),mats.wood,x,GROUND+0.35,z)
 for(let x=-4.1;x<=3.0;x+=1.15){
  addMesh(new THREE.BoxGeometry(1.15,0.07,0.07),mats.wood,x+0.55,GROUND+0.48,-1.55)
  addMesh(new THREE.BoxGeometry(1.15,0.07,0.07),mats.wood,x+0.55,GROUND+0.28,-1.55)
  addMesh(new THREE.BoxGeometry(1.15,0.07,0.07),mats.wood,x+0.55,GROUND+0.48,4.15)
  addMesh(new THREE.BoxGeometry(1.15,0.07,0.07),mats.wood,x+0.55,GROUND+0.28,4.15)
 }
}
function makeFarmer(){
 const g=new THREE.Group()
 function piece(geo,color,x,y,z,sx=1,sy=1,sz=1){
  const m=new THREE.Mesh(geo,lambert(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;g.add(m);return m
 }
 const sphere=new THREE.SphereGeometry(1,14,10)
 const blob=(c,x,y,z,w,h,d)=>piece(sphere,c,x,y,z,w,h,d)
 for(const i of [-1,1]){
  blob('#5d5446',i*.105,.12,.03,.105,.12,.15);blob('#6b7b78',i*.10,.31,0,.104,.19,.11)
  blob('#f2d9a8',i*.23,.64,0,.11,.14,.12);blob('#d8a882',i*.26,.50,.05,.078,.13,.08)
 }
 blob('#d6bb8a',0,.61,0,.21,.27,.17);blob('#598584',0,.59,.11,.19,.22,.075)
 blob('#7b5143',0,.98,-.015,.245,.245,.22);blob('#e8bd99',0,.95,.07,.21,.21,.185)
 for(const i of [-1,1])blob('#44362e',i*.086,.97,.235,.022,.03,.02)
 blob('#c68572',0,.90,.25,.025,.02,.017)
 piece(new THREE.CylinderGeometry(.35,.37,.045,24),'#d6aa64',0,1.14,0)
 piece(new THREE.CylinderGeometry(.18,.24,.16,22),'#ecc687',0,1.23,0)
 piece(new THREE.CylinderGeometry(.24,.25,.045,22),'#89586b',0,1.18,0)
 g.position.copy(farmerGoal);scene.add(g);return g
}
function makeDog(kind,x,z){
 const group=new THREE.Group()
 const fur=lambert(kind==='golden'?'#d9a15a':'#f3efe6')
 const body=new THREE.Mesh(new THREE.CapsuleGeometry(0.22,0.42,4,8),fur);body.rotation.z=Math.PI/2;body.position.y=0.38;body.castShadow=true
 const head=new THREE.Mesh(new THREE.SphereGeometry(0.22,8,7),fur);head.position.set(0.38,0.5,0);head.castShadow=true
 const earL=new THREE.Mesh(new THREE.BoxGeometry(0.08,0.18,0.1),fur);earL.position.set(0.34,0.68,0.12)
 const earR=earL.clone();earR.position.z=-0.12
 const tail=new THREE.Mesh(new THREE.BoxGeometry(0.28,0.08,0.08),fur);tail.position.set(-0.42,0.48,0);tail.rotation.z=0.5
 group.add(body,head,earL,earR,tail)
 for(const a of [-1,1])for(const b of [-1,1]){
  const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.062,.14,3,7),fur);leg.position.set(a*.21,.18,b*.13);group.add(leg)
 }
 for(const side of [-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.028,7,5),lambert('#423128'));eye.position.set(.54,.54,side*.11);group.add(eye)}
 const nose=new THREE.Mesh(new THREE.SphereGeometry(.052,8,6),lambert('#44352f'));nose.position.set(.59,.47,0);group.add(nose)
 group.position.set(x,GROUND,z)
 scene.add(group)
 return {group,x,z,tx:x,tz:z,wait:0}
}
function cropMesh(plot){
 const group=new THREE.Group()
 const info=crops[plot.crop]
 const ripe=plot.stage>=info.days
 const h=0.22+plot.stage*0.16
 for(const ox of [-0.22,0.22]){
  const stem=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.04,h,5),mats.leaf)
  stem.position.set(ox,h/2,0);group.add(stem)
  if(plot.crop==='radish'){
   const leaf=new THREE.Mesh(new THREE.IcosahedronGeometry(0.12+plot.stage*0.03,0),mats.leaf)
   leaf.position.set(ox,h+0.04,0);group.add(leaf)
   if(ripe){const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.13,7,6),lambert('#e85d4c'));bulb.position.set(ox,0.08,0);bulb.scale.y=0.7;group.add(bulb)}
  }else if(plot.crop==='tomato'){
   const bush=new THREE.Mesh(new THREE.IcosahedronGeometry(0.14+plot.stage*0.035,0),mats.leaf)
   bush.position.set(ox,h+0.02,0);group.add(bush)
   if(ripe){const fruit=new THREE.Mesh(new THREE.SphereGeometry(0.08,7,6),lambert('#ef3b2d'));fruit.position.set(ox+0.08,h,0.06);group.add(fruit)}
  }else if(plot.crop==='corn'){
   const stalk=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.05,h+0.28,5),lambert('#d8c24a'))
   stalk.position.set(ox,(h+0.28)/2,0);group.add(stalk)
   if(ripe){const cob=new THREE.Mesh(new THREE.CapsuleGeometry(0.06,0.16,3,6),lambert('#f0c43a'));cob.position.set(ox+0.08,h+0.1,0);group.add(cob)}
  }else{
   const vine=new THREE.Mesh(new THREE.IcosahedronGeometry(0.14+plot.stage*0.03,0),mats.leaf)
   vine.position.set(ox,0.12,0);vine.scale.y=0.55;group.add(vine)
   if(ripe){const fruit=new THREE.Mesh(new THREE.SphereGeometry(0.18,8,6),lambert('#e8892d'));fruit.position.set(ox,0.16,0);fruit.scale.y=0.78;group.add(fruit)}
  }
 }
 if(plot.watered){
  const drop=new THREE.Mesh(new THREE.SphereGeometry(0.05,6,5),lambert('#6ec8ea'))
  drop.position.set(-0.28,0.12,0.16);group.add(drop)
 }
 return group
}
function refreshFarm(){
 if(renderer&&!webglFailed){
  const wet=weather(farm.day)==='春雨';rainfall.visible=wet;tide.wet.value=Number(wet);scene.fog.color.set(wet?'#aabbb6':'#bfd1bd');scene.background.copy(scene.fog.color);renderer.shadowMap.needsUpdate=true
  for(const mesh of plotMeshes){
   const p=farm.plots[plotIndex(mesh.userData.x,mesh.userData.z)]
   mesh.material.visible=Boolean(p.tilled||p.crop)
   mesh.material.color.set(p.watered?'#a3978c':'#f2e2cf')
   mesh.castShadow=mesh.material.visible
  }
  cropGroup.traverse(m=>{if(m.isMesh){m.geometry.dispose();if(m.material!==mats.leaf)m.material.dispose()}})
  cropGroup.clear()
  farm.plots.forEach((plot,i)=>{
   if(!plot.crop)return
   const plant=cropMesh(plot);plant.position.copy(plotPos(i%COLS,Math.floor(i/COLS))).setY(PLOT_Y+.068);cropGroup.add(plant)
  })
 }
 if(cameraMode==="room")ensureRoom()
 $("roomCam").hidden=!farm.home.level||webglFailed
 book.render(farm)
}
function syncTools(){
 for(const b of document.querySelectorAll('[data-tool]'))b.setAttribute('aria-pressed',String(b.dataset.tool===tool))
}
const actionText={coop:'鸡舍已经落成',feed:'玉米已添入食槽',eggs:'鲜蛋已收入背包',build:'施工完成',decorate:'家园布置已保存',gather:'材料已收入仓库',craft:'加工完成，成品已入库',deliver:'交货成功，报酬已到账',nextDay:'新的一天开始了',sellAll:'货物已出售',plant:'已播种',till:'已开垦',buy:'种子已放入种子袋',waterAll:'农田已浇水',water:'已浇水',harvest:'收成已入库',harvestAll:'成熟作物已入库'}
async function act(payload){
 if(busy||!farm)return
 busy=true
 try{
  farm=await api('/api/admin/island','POST',{version:farm.version,...payload});refreshFarm();notice(actionText[payload.action])
 }catch(error){notice(error.message);if(farm){farm=await api('/api/admin/island').catch(()=>farm);if(farm)refreshFarm()}}
 finally{busy=false}
}
function usePlot(x,z){
 farmerGoal.copy(plotPos(x,z)).setY(GROUND)
 if(tool==='till')return act({action:'till',x,z})
 if(tool==='plant')return act({action:'plant',x,z,crop:seed})
 if(tool==='water')return act({action:'water',x,z})
 if(tool==='harvest')return act({action:'harvest',x,z})
 const plot=farm.plots[plotIndex(x,z)]
 if(plot.crop&&plot.stage>=crops[plot.crop].days)return act({action:'harvest',x,z})
}
function placeCamera(){
 if(!camera)return
 camera.position.set(
  target.x+radius*Math.sin(phi)*Math.sin(theta),
  target.y+radius*Math.cos(phi),
  target.z+radius*Math.sin(phi)*Math.cos(theta)
 )
 camera.lookAt(target)
}
function buildScene(){
 renderer=new THREE.WebGLRenderer({canvas,antialias:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<760?1.45:1.75))
 renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.94
 renderer.outputColorSpace=THREE.SRGBColorSpace
 scene=new THREE.Scene()
 scene.background=new THREE.Color('#b7d5cb')
 scene.fog=new THREE.Fog('#bfd1bd',33,78)
 camera=new THREE.PerspectiveCamera(37,1,0.1,90)
 scene.add(new THREE.HemisphereLight('#eef2ef','#a6a087',1.35))
 const sun=new THREE.DirectionalLight('#ffebc7',2.18)
 sun.position.set(-12,16,7);sun.shadow.normalBias=.024;sun.shadow.bias=-.0003;sun.castShadow=true
 const shadowSize=innerWidth<760?1024:2048;sun.shadow.mapSize.set(shadowSize,shadowSize)
 sun.shadow.camera.left=-20;sun.shadow.camera.right=20;sun.shadow.camera.top=20;sun.shadow.camera.bottom=-20
 scene.add(sun)
 buildMats()
 const rainLines=[]
 for(let i=0;i<230;i++){const x=Math.random()*26-13,y=1+Math.random()*7,z=Math.random()*22-11;rainLines.push(x,y,z,x-.046,y+.27,z+.02)}
 const drops=new THREE.BufferGeometry();drops.setAttribute('position',new THREE.Float32BufferAttribute(rainLines,3))
 rainfall=new THREE.LineSegments(drops,new THREE.LineBasicMaterial({color:'#bdd0cd',transparent:true,opacity:.48,depthWrite:false}));scene.add(rainfall)
 tide=tidalWater(scene);makeHeadland(scene)
 islandArt=landscape(scene,groundY);makeFence()
 cropGroup=new THREE.Group();scene.add(cropGroup)
 const dirt=gardenBed()
 for(let z=0;z<ROWS;z++)for(let x=0;x<COLS;x++){
  const mesh=new THREE.Mesh(dirt,mats.dirt.clone())
  mesh.position.copy(plotPos(x,z));mesh.receiveShadow=true;mesh.castShadow=true
  mesh.userData={x,z};scene.add(mesh);plotMeshes.push(mesh)
 }
 farmer=makeFarmer()
 dogs=[makeDog('golden',-2.2,-2.4),makeDog('shiba',-3.3,-1.6)]
 dogs.forEach(dog=>dog.group.scale.setScalar(1.06))
 raycaster=new THREE.Raycaster();pointer=new THREE.Vector2()
 placeCamera();resize()
}
function resize(){
 if(!renderer||webglFailed)return
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 renderer.setSize(w,h,false)
 camera.aspect=w/h;camera.zoom=Math.min(1,Math.max(.23,w/h*.96));camera.updateProjectionMatrix()
}
function ensureRoom(){
 const key=farm.home.level+farm.home.roof
 if(interior&&key===roomKey)return
 if(interior)interior.scene.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.isLight)o.dispose()})
 interior=cottageRoom(farm);roomKey=key
}
function objectAt(event){
 if(!raycaster||!farm)return null
 const rect=canvas.getBoundingClientRect()
 pointer.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2)
 raycaster.setFromCamera(pointer,camera)
 const inside=cameraMode==='room',targets=inside?interior.targets:islandArt.targets
 const objects=[...targets.keys()].filter(g=>g.visible)
 const hit=raycaster.intersectObjects(inside?objects:[...plotMeshes,...objects],true)[0]
 if(!hit)return null
 if(plotMeshes.includes(hit.object))return {key:'plot',...hit.object.userData}
 let parent=hit.object;while(parent&&!targets.has(parent))parent=parent.parent
 return {key:targets.get(parent)}
}
const labels={house:'查看我的宅地',farm:'查看鸡舍与农事',trade:'查看集市与加工',wood:'林场 · 采集木料',stone:'石坡 · 采集石料',journal:'书桌 · 写手记',rest:'床铺 · 休息到明天'}
function hover(event){
 const hit=objectAt(event)
 if(!hit){$('mapTip').textContent='';return}
 if(hit.key==='plot'){
  const p=farm.plots[plotIndex(hit.x,hit.z)]
  $('mapTip').textContent=(hit.z+1)+' 行 '+(hit.x+1)+' 列 · '+(p.crop?crops[p.crop].name+' · '+(p.stage>=crops[p.crop].days?'可收获':p.watered?'已浇水':'待浇水'):p.tilled?'已开垦':'草地')
 }else $('mapTip').textContent=labels[hit.key]||''
}
function pick(event){
 const hit=objectAt(event);if(!hit)return
 const {key,x,z}=hit
 if(key==='plot')return usePlot(x,z)
 if(['wood','stone','trade','farm'].includes(key)||(key==='house'&&!farm.home.level))showBook(true)
 if(key==='wood'||key==='stone'){book.openTab('build');act({action:'gather',resource:key})}
 else if(key==='house'){book.openTab('build');focusCamera(farm.home.level?'room':'house')}
 else if(key==='journal')openJournal().catch(e=>notice(e.message))
 else if(key==='rest'){if(confirm('休息到明天？已浇水的作物将继续生长。'))act({action:'nextDay'})}
 else if(key)book.openTab(key)
}
function tick(){
 requestAnimationFrame(tick)
 if(!renderer||webglFailed||!farm||document.hidden||performance.now()-frame<(reduced?120:32))return
 frame=performance.now()
 if(rainfall?.visible&&!reduced)rainfall.position.y=1-frame/290%2
 if(frame-shadowFrame>450){renderer.shadowMap.needsUpdate=true;shadowFrame=frame}
 farmer.position.lerp(farmerGoal,0.08)
 farmer.position.y=GROUND+Math.sin(performance.now()/280)*0.015
 dogs.forEach((dog,i)=>{
  dog.wait-=0.016
  if(dog.wait<=0){dog.tx=-3.1+Math.sin(performance.now()/1400+i)*1.3;dog.tz=-2.1+Math.cos(performance.now()/1600+i)*1;dog.wait=1.6+i}
  dog.x+=(dog.tx-dog.x)*0.02;dog.z+=(dog.tz-dog.z)*0.02
  dog.group.position.set(dog.x,GROUND,dog.z)
  dog.group.rotation.y=Math.atan2(dog.tx-dog.x,dog.tz-dog.z)
 })
 if(!reduced){islandArt?.animate(performance.now());tide.clock.value=performance.now()*.001}
 renderer.render(cameraMode==='room'?interior.scene:scene,camera)
}
function renderJournal(){
 const box=$('journalRows');box.replaceChildren()
 if(!notes.length){box.append(Object.assign(document.createElement('p'),{textContent:'还没有手记。'}));return}
 for(const row of notes){
  const card=document.createElement('article')
  const title=document.createElement('h3');title.textContent=row.title
  const meta=document.createElement('small');meta.textContent=row.date+' · '+row.kind
  card.append(title,meta)
  if(row.note){const p=document.createElement('p');p.textContent=row.note;card.append(p)}
  const del=document.createElement('button');del.type='button';del.textContent='删除'
  del.onclick=async()=>{if(!confirm('删除「'+row.title+'」？'))return;await api('/api/admin/desk/world/'+row.id,'DELETE',{version:row.version});notes=await api('/api/admin/desk/world');renderJournal()}
  card.append(del);box.append(card)
 }
}
async function openJournal(){
 notes=await api('/api/admin/desk/world')
 $('journalForm').date.value=localDate()
 renderJournal();$('journal').showModal()
}
async function start(){
 farm=await api('/api/admin/island')
 $('gate').hidden=true;$('play').hidden=false
 $('openBook').hidden=false
 if(!renderer&&!webglFailed){try{buildScene()}catch{webglFailed=true;showBook(true);notice("当前浏览器暂不能显示三维海湾。可使用田块清单耕作，家园和集市照常保存。")}}
 refreshFarm();if(!webglFailed)resize()
 if(new URLSearchParams(location.search).has('new'))openJournal()
}
$('login').onsubmit=async e=>{
 e.preventDefault()
 try{await api('/api/login','POST',{password:e.target.password.value});e.target.reset();await start()}catch(error){notice(error.message)}
}
$('logout').onclick=async()=>{try{await api('/api/logout','POST',{});locked()}catch(error){notice(error.message)}}
function focusCamera(mode){
 if(!camera||webglFailed)return
 cameraMode=mode;renderer.shadowMap.needsUpdate=true
 const p=plotsites[farm?.home.level?farm.home.site:book.site]
 $('mapTip').textContent=''
 $('hint').textContent=mode==='room'?'点书桌写手记，点床休息；扩建厨房后可点炉台加工。':'拖动环顾海湾，点击田块耕作；木堆、石坡和集市也可点选。'
 if(mode==='room'){ensureRoom();target.set(0,.91,-.14);theta=.42;phi=1.00;radius=8.4}
 else if(mode==='house'){target.set(p.x,2.0,p.z);theta=.27;phi=1.04;radius=11}
 else if(mode==='farm'){target.set(0,1.1,1.15);theta=.15;phi=.64;radius=15}
 else{target.set(.25,1.35,.25);theta=.25;phi=1.00;radius=37.4}
 placeCamera()
}
const book=islandBook({act,preview:(site,roof)=>islandArt?.update(farm,site,roof),focusCamera,currentTool:()=>tool,usePlot,selectSeed:k=>{seed=k;tool='plant';syncTools()}})
for(const mode of ['overview','house','farm','room'])$(mode+'Cam').onclick=()=>focusCamera(mode)
for(const b of document.querySelectorAll('[data-tool]'))b.onclick=()=>{tool=b.dataset.tool;if(cameraMode==='room')focusCamera('farm');syncTools();book.refreshList();if(tool==='plant')book.openTab('farm')}

$('waterAll').onclick=()=>act({action:'waterAll'})
$('harvestAll').onclick=()=>act({action:'harvestAll'})
$('nextDay').onclick=()=>act({action:'nextDay'})
$('sellAll').onclick=()=>act({action:'sellAll'})
$('openJournal').onclick=()=>openJournal().catch(error=>notice(error.message))
$('closeJournal').onclick=()=>$('journal').close()
$('journalForm').onsubmit=async e=>{
 e.preventDefault()
 try{
  await api('/api/admin/desk/world','POST',Object.fromEntries(new FormData(e.target)))
  e.target.reset();$('journalForm').date.value=localDate()
  notes=await api('/api/admin/desk/world');renderJournal()
 }catch(error){notice(error.message)}
}
canvas.addEventListener('pointerdown',e=>{dragging=true;moved=0;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId)})
let lastHover=0
canvas.onpointerleave=()=>$('mapTip').textContent=''
canvas.addEventListener('pointermove',e=>{
 if(!dragging){if(performance.now()-lastHover>100){lastHover=performance.now();hover(e)}return}
 const dx=e.clientX-lastX,dy=e.clientY-lastY
 moved+=Math.hypot(dx,dy);lastX=e.clientX;lastY=e.clientY
 theta-=dx*0.008;if(cameraMode==='room')theta=Math.min(1.3,Math.max(-.22,theta));phi=Math.min(1.28,Math.max(0.48,phi+dy*0.006));placeCamera()
})
canvas.addEventListener('pointerup',e=>{dragging=false;if(moved<7)pick(e)})
canvas.addEventListener('wheel',e=>{e.preventDefault();radius=Math.min(43,Math.max(cameraMode==='room'?5.8:9.5,radius+e.deltaY*0.018));placeCamera()},{passive:false})
addEventListener('resize',resize)
new ResizeObserver(resize).observe(canvas);canvas.onpointercancel=()=>dragging=false
syncTools();tick()
start().catch(error=>{if($('gate').hidden)notice(error.message)})
