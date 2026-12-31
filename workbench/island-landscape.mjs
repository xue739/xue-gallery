import * as T from 'three'
import {groundHeight,coastRadius} from './island-coast.mjs'
import {plotsites,roofs} from './island-catalog.mjs'

const cube=new T.BoxGeometry(),ball=new T.IcosahedronGeometry(1,1),pebble=new T.DodecahedronGeometry(1),post=new T.CylinderGeometry(1,1,1,10),cone=new T.ConeGeometry(1,1,12)
const seedRandom=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const rand=seedRandom(8025)
const surface=new T.MeshStandardMaterial({roughness:.88})
function texture(size,draw){
 const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
const grain=texture(128,(g,n)=>{
 g.fillStyle='#fbf8ee';g.fillRect(0,0,n,n)
 for(let j=0;j<48;j++){const y=rand()*n;g.strokeStyle=j%2?'#93684c32':'#fffef2a8';g.lineWidth=.7+rand();g.beginPath();g.moveTo(-3,y);g.bezierCurveTo(39,y-6,70,y+5,132,y+rand()*3);g.stroke()}
 for(let i=0;i<370;i++){g.fillStyle=i%3?'#816a4f1c':'#fffcf5';g.fillRect(rand()*128,rand()*128,.8+rand()*2,1)}
})
const timber=new T.MeshStandardMaterial({map:grain,bumpMap:grain,bumpScale:.014,roughness:.83})
const spray=new T.PlaneGeometry(1,1)
// Each transparent crown fragment contains branched, overlapping leaves with midribs.
const leaves=texture(256,(g)=>{
 function twig(x,y,angle,length,depth){
  const endX=x+Math.cos(angle)*length,endY=y+Math.sin(angle)*length
  g.strokeStyle=depth?'#8d8065':'#beb18d';g.lineWidth=depth+1
  g.beginPath();g.moveTo(x,y);g.lineTo(endX,endY);g.stroke()
  if(depth){for(let j=1;j<=4;j++){const t=j/4;twig(x+(endX-x)*t,y+(endY-y)*t,angle+(j%2?1:-1)*(.38+rand()*.48),length*(.5+rand()*.25),depth-1)}return}
  for(let j=0;j<9;j++){
   const t=j/9;g.save();g.translate(x+(endX-x)*t,y+(endY-y)*t);g.rotate(angle+(j%2?1:-1)*.88)
   const l=10+rand()*9,v=Math.floor(170+rand()*70)
   g.fillStyle='rgb('+v+','+(v+6)+','+(v-12)+')';g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(l*.53,-l*.43,l,.1);g.quadraticCurveTo(l*.46,l*.40,0,0);g.fill()
   g.strokeStyle='#f8f3ca77';g.lineWidth=.8;g.beginPath();g.moveTo(1,0);g.lineTo(l*.82,0);g.stroke();g.restore()
  }
 }
 for(let k=0;k<7;k++)twig(128,176,-Math.PI+.13+k*.51,48+rand()*22,2)
})
const airy=new T.MeshStandardMaterial({map:leaves,alphaTest:.42,side:T.DoubleSide,roughness:1})
const pinePlane=new T.PlaneGeometry(1,1,4,4)
for(let i=0;i<pinePlane.attributes.position.count;i++){
 const u=pinePlane.attributes.uv.getX(i),v=pinePlane.attributes.uv.getY(i)
 pinePlane.attributes.position.setXYZ(i,(u-.5)*(.25+.75*(1-v)),.20*Math.sin(v*Math.PI)-.13*Math.abs(u-.5),v)
}
pinePlane.computeVertexNormals()
const needles=texture(256,g=>{
 for(let i=0;i<100;i++){
  const y=i*2.40,x=128+5*Math.sin(y*.045),w=10+Math.sin(i/100*Math.PI*.75)*102
  for(const side of [-1,1]){
   const endX=x+side*w*(.65+.35*rand()),endY=y-12-rand()*22
   const hue=120+Math.floor(rand()*92)
   g.strokeStyle='rgb('+hue+','+(hue+17)+','+(hue-5)+')';g.lineWidth=2.5;g.beginPath();g.moveTo(x,y);g.lineTo(endX,endY);g.stroke()
   for(let k=0;k<10;k++){const t=k/10,xx=x+(endX-x)*t,yy=y+(endY-y)*t;g.beginPath();g.moveTo(xx,yy);g.lineTo(xx+side*(5+rand()*9),yy-6-rand()*8);g.stroke()}
  }
 }
})
const needlesMat=new T.MeshStandardMaterial({map:needles,alphaTest:.40,side:T.DoubleSide,roughness:.88})
const crag=new T.SphereGeometry(1,12,10),rockColors=[],rv=crag.attributes.position
for(let i=0;i<rv.count;i++){
 const x=rv.getX(i),y=rv.getY(i),z=rv.getZ(i)
 const n=1+.14*Math.sin(x*6+y*3)*Math.cos(z*5-y*2)+.07*Math.sin(y*13+x*3)
 rv.setXYZ(i,x*n+.14*y,Math.sign(y)*Math.pow(Math.abs(y),.77)*.88,z*n)
 const v=.64+.24*(y+1)/2+.105*Math.sin(y*29+.8*Math.sin(3*x+4*z))
 rockColors.push(v*.99,v,v*(1-.12*Math.max(y,0)))
}
crag.setAttribute('color',new T.Float32BufferAttribute(rockColors,3));crag.computeVertexNormals()
const stoneMat=new T.MeshStandardMaterial({roughness:.96,vertexColors:true,map:grain,bumpMap:grain,bumpScale:.055})
const tileShape=new T.Shape()
tileShape.moveTo(-.50,.50);tileShape.lineTo(.50,.50);tileShape.lineTo(.50,-.29)
tileShape.quadraticCurveTo(.43,-.49,.23,-.52);tileShape.quadraticCurveTo(-.22,-.59,-.48,-.39)
tileShape.closePath()
const slate=new T.ExtrudeGeometry(tileShape,{depth:.08,bevelEnabled:false,curveSegments:4})
slate.rotateX(-Math.PI/2);slate.rotateY(Math.PI/2)
const leaf=new T.IcosahedronGeometry(1,2)
const vertices=leaf.attributes.position,shades=[]
for(let i=0;i<vertices.count;i++){
 const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i)
 const ridge=1+.11*Math.sin(x*9+y*4)*Math.cos(z*7-y*3)
 vertices.setXYZ(i,x*ridge,y*ridge,z*ridge)
 const n=.72+.24*(y+1)/2+.05*Math.sin(11*x+7*y)
 shades.push(n,n*.99+.01,n*.93)
}
leaf.setAttribute('color',new T.Float32BufferAttribute(shades,3));leaf.computeVertexNormals()
const foliage=new T.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true})
const plank='#885a3d',beam='#583e32',cream='#f1d7a4',gold='#dfae63',stone='#938779'
function batch(parent){
 const queues=new Map(),o=new T.Object3D()
 function put(geo,x,y,z,w,h,d,color,rx=0,ry=0,rz=0){
  if(!queues.has(geo))queues.set(geo,[])
  o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);o.updateMatrix()
  queues.get(geo).push([o.matrix.clone(),new T.Color(color)])
 }
 const box=(...args)=>put(cube,...args)
 const oval=(x,y,z,w,h,d,c)=>put(ball,x,y,z,w,h,d,c)
 function strut(a,b,r,c,square=false){
  const v=new T.Vector3(...a),end=new T.Vector3(...b),axis=end.clone().sub(v)
  const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.clone().normalize()))
  put(square?cube:post,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,axis.length(),r,c,e.x,e.y,e.z)
 }
 function flush(){
  for(const [geo,items] of queues){
   const mesh=new T.InstancedMesh(geo,geo===crag?stoneMat:geo===pinePlane?needlesMat:geo===leaf?foliage:geo===spray?airy:geo===cube?timber:surface,items.length)
   items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
   mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh)
  }
 }
 return {put,box,oval,strut,flush}
}
function group(parent,x,y,z,scale=1,rotation=0){
 const g=new T.Group();g.position.set(x,y,z);g.scale.setScalar(scale);g.rotation.y=rotation;parent.add(g);return g
}
function cottage(parent,roof,level,market=false){
 const {put,box,oval,strut,flush}=batch(parent),w=1.35,d=1.07,wall=1.55,rise=1.08
 box(0,.16,0,2*w+.12,.32,2*d+.12,stone)
 for(let i=0;i<9;i++)for(let j=0;j<2;j++)box(-1.22+i*.30+(j%2)*.045,.09+j*.14,d+.065,.275,.118,.09,['#b0a28b','#a59985','#b5a88f'][(i+j)%3])
 box(0,.88,0,2*w,1.44,2*d,cream)
 for(let side of [-1,1]){
  for(let i=0;i<10;i++){
   const fraction=(i+.5)/10
   box(side*(fraction*w),wall+(1-fraction)*rise/2,0,w/10+.01,(1-fraction)*rise,2*d,cream)
  }
 }
 const roofShades=[.67,.81,.94,1.02,1.15,1.23].map(v=>new T.Color(roof).multiplyScalar(v))
 for(const side of [-1,1]){
  const slope=Math.atan(rise/w),span=Math.hypot(w+.26,(w+.26)*rise/w)
  box(side*(w+.26)/2,wall+rise-(w+.26)*rise/w/2,0,span,.12,2*d+.52,beam,0,0,-side*slope)
  for(let r=0;r<7;r++)for(let c=0;c<10;c++){
   const off=(r%2)*.065,along=(r+.55)/7*(w+.24)
   put(slate,side*along,wall+rise-along*rise/w+.105+(7-r)*.006,(c-4.5)*.264+off,span/7+.09,.48,.259,roofShades[Math.floor(rand()*6)],0,side>0?0:Math.PI,-slope)
  }
 }
 box(0,wall+rise+.12,0,.19,.15,2*d+.55,roof)
 for(let i=0;i<11;i++)put(post,0,wall+rise+.16,-1.24+i*.24,.11,.23,.11,roofShades[i%6],Math.PI/2)
 for(const z of [-d-.025,d+.025]){
  for(const x of [-w,0,w])box(x,.86,z,.105,1.44,.10,beam)
  for(const y of [.28,1.44,wall])box(0,y,z,2*w+.1,.095,.11,beam)
  strut([-w,wall,z],[0,wall+rise,z],.105,beam,true);strut([0,wall+rise,z],[w,wall,z],.105,beam,true)
  strut([0,wall,z],[0,wall+rise,z],.09,beam,true)
 }
 for(const side of [-1,1]){
  for(const z of [-.72,.05,.80])box(side*(w+.02),.87,z,.09,1.43,.105,beam)
  for(const y of [.29,1.47])box(side*(w+.02),y,0,.10,.09,2*d,beam)
  box(side*(w+.08),.99,.35,.08,.46,.43,beam);box(side*(w+.135),.99,.35,.04,.36,.32,'#e3bb74')
  box(side*(w+.16),1.01,.35,.04,.04,.34,plank)
 }
 function window(x,y,z,width,height){
  box(x,y,z,width+.1,height+.1,.08,beam);box(x,y,z+.05,width,height,.05,'#edcb81')
  box(x,y,z+.09,.043,height,.05,plank);box(x,y,z+.09,width,.043,.05,plank)
  for(let s of [-1,1]){
   box(x+s*(width/2+.105),y,z+.025,.15,height+.08,.055,'#68877b')
   for(let j=-1;j<=1;j++)box(x+s*(width/2+.105),y+j*.115,z+.066,.14,.025,.025,'#435f57')
  }
 }
 for(const x of [-.88,.88]){
  window(x,.99,d+.04,.44,.48)
  box(x,.66,d+.18,.69,.16,.24,'#946548')
  for(let i=0;i<8;i++)oval(x-.29+i*.08,.79+rand()*.07,d+.19,.075,.08,.07,i%3?'#b57290':'#849259')
 }
 box(0,.74,d+.06,.65,1.02,.13,beam);box(0,.72,d+.14,.49,.91,.06,'#4d736d')
 oval(0,1.22,d+.105,.325,.21,.079,beam);oval(0,1.19,d+.16,.235,.16,.04,'#e4bd74')
 box(0,1.21,d+.21,.038,.23,.025,plank)
 oval(.16,.72,d+.21,.045,.045,.04,gold)
 for(let i=0;i<3;i++)box(0,.09+i*.07,d+.53-i*.15,.92-i*.05,.14,.38,stone)
 const lampX=.45;box(lampX,1.33,d+.20,.10,.14,.12,'#ffdf87');box(lampX,1.44,d+.2,.16,.045,.17,beam)
 box(.83,2.16,-.4,.32,.92,.35,stone);box(.83,2.66,-.4,.43,.12,.46,'#765c53')
 for(let i=0;i<5;i++)box(.83+(i%2-.5)*.09,1.85+i*.16,-.21,.17,.06,.04,'#ad8a72')
 if(level>=2||market){
  for(const x of [-1.26,1.26])box(x,.73,d+.82,.09,1.45,.09,beam)
  for(let i=0;i<12;i++){
   const x=-1.35+(i+.5)*.225,c=i%2?(market?'#9d685e':'#758b72'):'#eee0b6'
   box(x,1.54,d+.47,.224,.06,.99,c,.19);box(x,1.39,d+.94,.224,.17,.06,c)
  }
  if(market){
   box(0,.48,d+.73,2.43,.56,.43,plank)
   for(let i=0;i<3;i++){
    box((i-1)*.75,.83,d+.69,.63,.12,.38,gold)
    for(let j=0;j<7;j++)oval((i-1)*.75+(j%4-1.5)*.13,.94,d+.60+Math.floor(j/4)*.14,.091,.085,.09,['#d5764f','#c4ab4d','#935d72'][i])
   }
  }else{box(.75,.52,d+.68,.63,.1,.45,plank);put(post,.76,.69,d+.68,.14,.19,.14,'#ba7655')}
 }
 if(level>=3){
  // The attic dormer faces the gable side of the sloped roof.
  box(.82,2.17,.18,.49,.46,.61,cream)
  box(1.075,2.19,.18,.045,.29,.35,beam);box(1.11,2.19,.18,.03,.22,.26,'#edca80')
  box(1.14,2.19,.18,.024,.23,.031,plank)
  for(const side of [-1,1])box(.79,2.49,.18+side*.19,.82,.075,.49,roof,side*.53)
  window(.10,1.91,d+.06,.35,.31)
  box(-1.65,.60,0,.67,1.04,1.32,cream);box(-1.65,1.23,0,.95,.12,1.55,roof,0,0,.2)
  for(let i=0;i<5;i++)box(-1.84+i*.10,1.11,.79,.06,.22,.03,gold)
 }
 for(let i=0;i<15;i++){
  const y=.35+i*.105,x=-1.21+.09*Math.sin(i*.7)
  oval(x,y,d+.10,.105,.082,.06,i%4?'#698252':'#bd7997')
 }
 flush()
}
function windmill(parent){
 const g=group(parent,1.1,1.06,-6.4,1.33,.05),b=batch(g)
 for(let i=0;i<11;i++)b.put(post,0,.14+i*.28,0,1.04-i*.045,.29,1.04-i*.045,i<2?'#a29b85':i%4===2?'#ead7af':'#f2dcaf')
 b.put(cone,0,3.37,0,.81,.95,.81,'#63817b')
 b.box(0,.67,.92,.47,.95,.14,plank);b.box(0,2.17,.63,.31,.45,.11,'#776356')
 for(const x of [-.46,.46])b.box(x,1.4,.76,.21,.31,.08,'#9cb6a4')
 b.flush();const wheel=group(g,0,2.70,.92),blades=batch(wheel)
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2,c=Math.cos(a),s=Math.sin(a)
  function pt(x,y){return [c*x-s*y,s*x+c*y,.04]}
  blades.strut(pt(0,.05),pt(0,1.62),.085,beam,true)
  for(let j=0;j<5;j++){
   const y=.54+j*.19
   blades.box(...pt(.13,y),.37,.182,.042,j%2?'#e9d6a9':'#f9e9bd',0,0,a)
   blades.strut(pt(-.065,y-.09),pt(.33,y-.09),.029,plank,true)
  }
  blades.strut(pt(.32,.43),pt(.32,1.43),.036,beam,true)
 }
 blades.oval(0,0,.10,.18,.18,.13,gold);blades.flush();return wheel
}
function orchard(b,x,z,size,colors){
 const y=groundHeight(x,z)-.03
 const trunk='#75604c'
 b.strut([x,y,z],[x-.09*size,y+.95*size,z+.06*size],.155*size,trunk)
 for(let j=0;j<5;j++){const a=j*1.4;b.strut([x,y+.42*size,z],[x+Math.sin(a)*size*.38,y+.02,z+Math.cos(a)*size*.38],.065*size,trunk)}
 for(let i=0;i<10;i++){
  const a=i*2.4+.35,spread=(i===9?.18:.44+rand()*.40)*size,dx=Math.cos(a)*spread,dz=Math.sin(a)*spread
  const h=y+(1.45+(i%4)*.26+rand()*.22)*size
  const joint=[x+dx*.55,y+1.04*size,z+dz*.55]
  b.strut([x-.09*size,y+.80*size,z+.06*size],joint,.075*size,trunk)
  b.strut(joint,[x+dx,h,z+dz],.044*size,trunk)
  for(let k=0;k<26;k++){
   const yaw=k*2.399+a,lat=Math.asin(2*(k+.5)/26-1),rad=Math.cos(lat)*.36*size
   b.put(spray,x+dx+Math.sin(yaw)*rad,h+Math.sin(lat)*.34*size,z+dz+Math.cos(yaw)*rad,.96*size,.89*size,1,colors[(k+i)%colors.length],-.40-lat*.56,yaw,.18*Math.sin(k))
  }
 }
}
function fir(b,x,y,z,h,shade=0){
 const cols=shade?['#557451','#688b60','#769664']:['#416853','#587d59','#799365']
 b.strut([x,y,z],[x+.045*h,y+h*.96,z],h*.036,'#705b48')
 for(let level=0;level<9;level++){
  const t=level/9,span=h*(.32*(1-t)+.035),branches=level>5?5:8
  for(let j=0;j<branches;j++){
   const a=2*Math.PI*j/branches+level*2.39+.11*rand(),cy=y+h*(.20+t*.84)
   b.put(pinePlane,x+.045*h*t,cy,z,span*.98,span*.92,span*(.91+rand()*.20),cols[(j+level)%3],0,a,-.05)
  }
 }
}
function coastVillage(scene,b){
 // The beacon is built on the western stone headland.
 const x=-8.65,z=-5.9,y=groundHeight(x,z),beacon=group(scene,x,y,z,1.00),q=batch(beacon)
 const taper=new T.CylinderGeometry(.69,.95,1,24)
 q.put(taper,0,1.75,0,1,3.5,1,'#e1ccac')
 for(let i=0;i<10;i++){
  const yy=.16+i*.32,r=.95-yy*.075
  if(i<2||i===7||i===8)q.put(post,0,yy,0,r,.30,r,i<2?'#8f8577':'#a86356')
 }
 for(let i=0;i<35;i++){const a=i*2.41,yy=.2+(i%9)*.34,r=.96-yy*.075;q.box(Math.sin(a)*r,yy,Math.cos(a)*r,.15,.069,.025,i%2?'#aa9b84':'#cabba0',0,a)}
 q.box(0,.60,.87,.46,1.08,.11,beam);q.box(0,.56,.94,.34,.86,.06,'#4d6960')
 for(const yy of [1.7,2.7]){const r=.96-yy*.075;q.box(0,yy,r,.23,.32,.06,beam);q.box(0,yy,r+.045,.16,.23,.04,'#d5c496')}
 q.put(post,0,3.55,0,.94,.16,.94,'#687773');q.put(post,0,3.7,0,.71,.17,.71,'#586967')
 q.oval(0,4.14,0,.30,.37,.30,'#ffdc89')
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5,n=a+Math.PI/5
  q.strut([Math.cos(a)*.58,3.75,Math.sin(a)*.58],[Math.cos(a)*.58,4.62,Math.sin(a)*.58],.03,'#48716d')
  q.strut([Math.cos(a)*.85,3.61,Math.sin(a)*.85],[Math.cos(a)*.85,3.94,Math.sin(a)*.85],.017,beam)
  q.strut([Math.cos(a)*.85,3.94,Math.sin(a)*.85],[Math.cos(n)*.85,3.94,Math.sin(n)*.85],.021,beam)
 }
 q.put(cone,0,4.86,0,.83,.57,.83,'#476f6f');q.put(post,0,5.22,0,.028,.36,.028,gold);q.flush()
 for(let i=0;i<22;i++){const t=i/21,xx=x+.4+1.7*t+.53*Math.sin(t*4),zz=z+.9+3*t;b.put(crag,xx,groundHeight(xx,zz)+.02,zz,.35,.09,.19,'#c1b094',0,-.35)}
 // Weathered, stratified outcrops at the foot of the cliffs, with moss on upper ledges.
 for(let i=0;i<165;i++){
  const a=i*2.399,rad=coastRadius(a),r=rad*(.85+rand()*.15),xx=Math.cos(a)*r,zz=Math.sin(a)*r
  if(Math.abs(xx-3.85)<1.1&&zz>4)continue
  const v=.29+rand()*.76,yy=groundHeight(xx,zz)-v*.18
  b.put(crag,xx,yy,zz,v*1.20,v*.75,v*.9,['#8c918d','#9c988d','#a39a88','#8d9388'][i%4],.06*Math.sin(i),a,.12*Math.cos(i))
 }
 for(let i=0;i<31;i++){
  const xx=-6.7+(i%12)*1.18+.28*Math.sin(i*2.4),zz=-8.65-Math.floor(i/12)*1.25-.53*Math.cos(i*.71)
  if(Math.hypot(xx,zz)>coastRadius(Math.atan2(zz,xx))*.90)continue
  fir(b,xx,groundHeight(xx,zz),zz,2.2+1.9*rand(),i%3===0)
 }
 // Islands across the channel: separate eroded rock, meadow and tree layers.
 for(let i=0;i<10;i++){
  const a=i*.64+.15,r=34+(i%3)*6,cx=r*Math.cos(a),cz=r*Math.sin(a),s=2.4+(i%4)*.7
  b.put(crag,cx,-.78,cz,s*2.2,s*.94,s*1.13,'#89948c',0,a)
  b.put(leaf,cx,s*.4,cz,s*1.59,s*.42,s*.88,'#829774',0,a)
  for(let k=0;k<5;k++){const offset=(k-2)*s*.38;fir(b,cx+offset*Math.cos(a),s*.66,cz-offset*Math.sin(a),1.45+rand()*1.5,1)}
 }
}
export function landscape(scene,groundY){
 const b=batch(scene),mill=windmill(scene),inn=group(scene,-3.55,1.07,-4.6,1.23,-.07)
 coastVillage(scene,b)
 cottage(inn,'#a85e54',3,true)
 const greens=['#688745','#8da45d','#567b46','#99ac62'],pink=['#c8839a','#e4aabd','#bb7797','#efb7ba']
 const trees=[[-7.5,-2.7,1.22],[-6.8,-5.3,1.45],[-4.8,-7.5,1.36],[-2.4,-8.3,1.12],[3.3,-8.0,1.32],[5,-6.1,1.22],[7.7,-3.6,1.34],[8.4,-1.1,1],[-8.7,.4,1.12],[-8.1,3.2,1.13],[-6.7,5.7,.86],[7.8,2.2,.9]]
 trees.forEach(([x,z,s],i)=>orchard(b,x,z,s,i%4===0?pink:greens))
 // Fieldstone path, edged borders, and a working pier.
 for(let i=0;i<52;i++){
  const x=-6.3+i*.255,z=-2.25+.33*Math.sin(i*.14)
  b.put(pebble,x,1.085,z+(i%2-.5)*.32,.26,.06,.23,['#bbab89','#ad9b80','#c5b496'][i%3],0,i,0)
 }
 for(let i=0;i<36;i++){
  const z=-2.15+i*.247,x=4.05+.2*Math.sin(i*.16)
  b.put(pebble,x+(i%2-.5)*.34,1.08,z,.32,.065,.20,'#baad8d',0,i,0)
 }
 for(let i=0;i<27;i++){
  const z=5.32+i*.25,y=1.21-Math.max(0,i-15)*.035
  b.box(3.85,y,z,1.35,.12,.232,i%4===0?'#977657':'#ac8560')
  if(i%5===0)for(let s of [-1,1]){b.put(post,3.85+s*.65,y-.2,z,.09,1.05,.09,beam);b.put(post,3.85+s*.65,y+.23,z,.105,.12,.105,'#cec19c')}
 }
 // Meadow clusters keep the farm and both building sites clear.
 for(let i=0;i<980;i++){
  const a=rand()*Math.PI*2,r=4.9+rand()*4.8,x=Math.cos(a)*r,z=Math.sin(a)*r
  if((Math.abs(x)<4.1&&z<4.4)||Math.abs(x-3.85)<.92||Object.values(plotsites).some(p=>Math.hypot(p.x-x,p.z-z)<2.1))continue
  const y=groundY(x,z)
  if(i%7===0)for(let j=0;j<4;j++)b.put(leaf,x+j*.10,y+.12+j%2*.06,z,.14,.21,.14,['#78955a','#859c61','#b18da3','#a69866'][i%4])
  for(let j=0;j<4;j++){
   const xx=x+(rand()-.5)*.36,zz=z+(rand()-.5)*.36,h=.10+rand()*.17
   b.put(cone,xx,y+h/2,zz,.037,h,.041,j%2?'#8ba450':'#9da95f',0,0,(rand()-.5)*.45)
   if(i%3===0)b.oval(xx,y+h,zz,.056,.043,.055,['#d8abc9','#f4d689','#f0e4c3'][i%5%3])
  }
 }
 b.flush()
 const targets=new Map([[inn,'trade'],[mill.parent,'trade']])
 const lumber=group(scene,-6.6,groundY(-6.6,-1.6),-1.6,1,.22),logs=batch(lumber)
 for(let i=0;i<6;i++){
  const x=(i%3)*.30-.36,y=.18+Math.floor(i/3)*.24
  logs.put(post,x,y,0,.16,1.15,.16,'#805c43',Math.PI/2)
  logs.put(post,x,y,.58,.139,.016,.139,'#c69d6c',Math.PI/2)
 }
 logs.flush();targets.set(lumber,'wood')
 const quarry=group(scene,6.2,groundY(6.2,-2.4),-2.4),rocks=batch(quarry)
 for(let i=0;i<12;i++){const s=.28+(i%3)*.13;rocks.put(crag,Math.cos(i*2.4)*.65,.17+i%3*.09,Math.sin(i*2.4)*.60,s,s*.87,s*.78,['#848e8e','#a0a09a','#9b8e8a'][i%3],0,i,.12)}
 rocks.strut([-.54,.26,.56],[-.85,.91,.50],.045,plank)
 rocks.box(-.84,.9,.5,.43,.08,.072,'#576665',0,0,.17);rocks.flush();targets.set(quarry,'stone')
 const boat=group(scene,5.40,.02,10.98,.96,-.22),hull=batch(boat)
 for(let i=0;i<15;i++){
  const t=i/14,z=(t-.5)*2.46,width=.12+.85*Math.sin(t*Math.PI)**.78
  hull.box(0,.10+.1*Math.abs(t-.5),z,width,.18,.17,'#806850')
  for(let side of [-1,1])hull.box(side*width*.52,.24+.18*Math.abs(t-.5),z,.093,.27,.18,'#577b77',0,0,-side*.15)
 }
 for(const z of [-.53,.24])hull.box(0,.31,z,.74,.07,.24,'#c59c70')
 hull.strut([.12,.29,-.87],[.12,2.15,-.87],.041,plank)
 for(let i=0;i<9;i++){const v=(9-i)/9;hull.box(.12+v*.36,.80+i*.14,-.86,v*.75,.149,.035,i%3?'#eee1bc':'#be9190')}
 hull.flush()
 const flock=[],pen=group(scene,-2.9,groundY(-2.9,6.3),6.3,.83,.15),yard=batch(pen)
 for(let i=0;i<=6;i++)for(const z of [-1.1,1.1]){
  yard.box(-1.8+i*.60,.34,z,.077,.65,.077,plank);if(i<6)yard.box(-1.5+i*.6,.37,z,.60,.062,.055,'#b0986a')
 }
 for(const x of [-1.8,1.8])for(const y of [.23,.44])yard.box(x,y,0,.07,.055,2.2,'#ab885f')
 yard.box(-.88,.68,-.37,1.15,.85,.97,'#bb8765')
 for(const side of [-1,1])yard.box(-.88+side*.33,1.30,-.37,.85,.10,1.23,'#647b6c',0,0,-side*.51)
 yard.box(-.88,.62,.128,.40,.42,.06,beam)
 yard.box(-.88,.22,.44,.39,.064,.77,plank,.39)
 for(let i=0;i<4;i++)yard.box(-.88,.34-i*.051,.19+i*.14,.41,.035,.043,'#ddbd88')
 yard.flush();targets.set(pen,'farm')
 for(let i=0;i<3;i++){
  const hen=group(pen,.18+i*.42,0,.22-i*.18,.8);flock.push(hen)
  const q=batch(hen),feather=['#f0dfaf','#ca9065','#ede7d3'][i]
  q.oval(0,.30,0,.21,.21,.27,feather);q.oval(0,.53,.16,.136,.14,.13,feather)
  q.oval(0,.665,.16,.065,.07,.065,'#b85d54');q.oval(0,.51,.292,.05,.037,.063,'#deaa55')
  for(const side of [-1,1]){q.oval(side*.083,.55,.246,.016,.019,.014,beam);q.strut([side*.07,.03,0],[side*.07,.17,0],.023,gold)}
  q.oval(0,.40,-.22,.09,.15,.11,feather);q.flush()
 }
 let home,previous=''
 function update(farm,previewSite,previewRoof){
  pen.visible=farm.coop
  const h=farm.home,site=h.level?h.site:previewSite,roof=h.level?h.roof:previewRoof,key=[site,roof,h.level].join(':')
  if(key===previous)return;previous=key
  if(home){targets.delete(home);scene.remove(home);home.traverse(o=>{if(o.isInstancedMesh)o.dispose()})}
  const p=plotsites[site];home=group(scene,p.x,1.08,p.z,1,site==='orchard'?.32:-.31)
  targets.set(home,'house')
  if(h.level){cottage(home,roofs[roof].color,h.level);return}
  const mark=batch(home)
  for(let x of [-1.38,1.38])for(let z of [-1.06,1.06]){mark.put(post,x,.31,z,.08,.62,.08,plank);mark.oval(x,.62,z,.11,.07,.11,gold)}
  for(let x of [-1.38,1.38])mark.box(x,.25,0,.035,.04,2.12,'#e2cd9a')
  for(let z of [-1.06,1.06])mark.box(0,.25,z,2.76,.04,.035,'#e2cd9a')
  for(let i=0;i<4;i++)mark.box(-.6+i*.16,.13,-.38,.14,.22,1.14,plank)
  mark.box(.62,.5,.4,.62,.46,.07,cream);mark.box(.62,.22,.4,.09,.5,.09,plank)
  mark.flush()
 }
 function animate(t){
  mill.rotation.z=-t/5500;boat.rotation.z=Math.sin(t/1850)*.029;boat.position.y=.03+Math.sin(t/1240)*.034
  if(pen.visible)flock.forEach((hen,i)=>{hen.rotation.y=Math.sin(t/2100+i)*1.6;hen.rotation.x=Math.max(0,Math.sin(t/370+i))*.29})
 }
 return {update,animate,targets}
}


export function cottageRoom(farm){
 const room=new T.Scene();room.background=new T.Color('#b9b49d')
 const sky=new T.HemisphereLight('#fff1d6','#959183',1.65),sun=new T.DirectionalLight('#ffe3b5',2.4)
 sun.position.set(3,8,5);sun.castShadow=true;sun.shadow.normalBias=.015;sun.shadow.mapSize.set(1024,1024)
 room.add(sky,sun)
 const b=batch(room),cloth=roofs[farm.home.roof].color, targets=new Map()
 b.box(0,-.16,0,5.34,.3,4.26,beam)
 for(let row=0;row<16;row++){
  const z=-2.01+row*.267,offset=row%2*.62
  for(let x=-2.62-offset;x<2.62;x+=1.38){
   const l=Math.max(-2.62,x),r=Math.min(2.62,x+1.38)
   if(r>l)b.box((l+r)/2,.022,z,r-l-.014,.061,.252,['#bf9870','#c5a17b','#b68f68','#bca07a'][(row+Math.round(x*4)+24)%4])
  }
 }
 // Window opening between the two limewashed wall panels.
 for(const [x,w] of [[-1.75,1.75],[1.75,1.75]])b.box(x,1.36,-2.06,w,2.70,.13,cream)
 b.box(0,.56,-2.06,1.77,1.12,.13,cream);b.box(0,2.51,-2.06,1.77,.39,.13,cream)
 b.box(-2.65,1.36,0,.14,2.70,4.16,'#dfcba3')
 for(const x of [-2.60,-1.57,1.55,2.60])b.box(x,1.33,-1.97,.115,2.66,.14,plank)
 for(let i=0;i<22;i++)b.box(-2.5+i*.237,.34,-1.955,.222,.58,.10,i%2?'#899582':'#80917f')
 for(let i=0;i<18;i++)b.box(-2.54,.34,-1.94+i*.228,.10,.58,.213,i%2?'#899582':'#80917f')
 for(const y of [.1,.65,2.70]){b.box(0,y,-1.93,5.38,.10,.18,plank);b.box(-2.52,y,0,.19,.10,4.23,plank)}
 // A glazed casement with a painted view, linen curtains and window sill.
 b.box(0,1.73,-2.12,1.84,1.27,.07,'#a4c8c1')
 for(let i=0;i<11;i++)b.oval(-.82+i*.16,1.23+.12*Math.sin(i),-2.055,.26,.16+i%3*.07,.014,['#91ab98','#b6c2a2','#9aa893'][i%3])
 for(let x of [-.91,0,.91])b.box(x,1.74,-1.96,.065,1.34,.12,plank)
 for(let y of [1.10,1.73,2.37])b.box(0,y,-1.92,1.89,.065,.12,plank)
 b.box(0,1.05,-1.86,2,.085,.37,plank)
 for(let side of [-1,1])for(let k=0;k<4;k++)b.box(side*(.74+k*.086),1.77,-1.83,.109,1.33,.11,k%2?'#ecdabe':'#dac6ad',0,0,side*.06)
 b.box(0,2.48,-1.83,2.29,.072,.076,beam)
 // A braided oval rug.
 for(let i=0;i<9;i++)b.put(post,.20,.062+i*.003,.65,1.09-i*.089,.012,.72-i*.06,[cloth,'#dfc49a','#a7987c','#746e62'][i%4])
 const bed=group(room,-1.80,0,-.39),linen=batch(bed)
 for(let side of [-1,1])for(let z of [-1.10,1.1]){
  linen.put(post,side*.53,.31,z,.069,.62,.069,plank)
  linen.oval(side*.53,.64,z,.086,.082,.086,gold)
 }
 linen.box(0,.28,0,1.18,.13,2.27,beam);linen.box(0,.42,0,1.10,.21,2.21,'#e8dbc1')
 linen.box(0,.74,-1.12,1.15,.66,.10,plank);linen.oval(0,.98,-1.12,.57,.21,.055,plank)
 linen.oval(0,.57,-.76,.45,.12,.25,'#eee2c9')
 for(let r=0;r<6;r++)for(let c=0;c<5;c++)
  linen.box(-.465+c*.233,.543+(c%2)*.006,-.34+r*.259,.232,.06,.256,[cloth,'#cba99b','#8f987c','#d3bc97'][(r*3+c*7)%4])
 for(let side of [-1,1])linen.box(side*.58,.43,.31,.046,.25,1.56,cloth)
 linen.flush();targets.set(bed,'rest')
 // A writing desk, paper, lamp and an upholstered stool.
 const desk=group(room,.50,0,-1.24),d=batch(desk)
 d.box(0,.83,0,1.48,.095,.69,plank)
 for(const x of [-.60,.60])for(const z of [-.23,.24])d.strut([x*1.06,.05,z*1.16],[x,.80,z],.048,beam)
 d.box(0,.72,.20,1.11,.18,.11,'#946b4b');d.oval(0,.73,.27,.044,.032,.026,gold)
 d.box(-.13,.90,.01,.49,.026,.34,'#f1dfbf',0,.19);d.box(-.11,.92,.01,.36,.012,.027,plank,0,-.33)
 d.put(post,.46,.925,-.12,.12,.078,.12,'#ba995b');d.put(post,.46,1.08,-.12,.035,.25,.035,gold)
 d.put(cone,.46,1.32,-.12,.19,.25,.19,'#e7bd7e')
 d.put(post,-.05,.45,.64,.27,.13,.27,cloth)
 for(const x of [-.16,.16])for(const z of [.48,.78])d.strut([x,.08,z],[x*.8,.4,z],.034,plank)
 d.flush();targets.set(desk,'journal')
 for(let i=0;i<2;i++){
  const z=.6+i*.72;b.box(-2.37,1.71,z,.45,.08,.66,plank)
  for(let k=0;k<5;k++)b.box(-2.37,1.91+k%2*.025,z-.24+k*.112,.27,.33+k%2*.055,.089,['#855d65','#6c837b','#b68a61','#8d8966'][k%4])
 }
 if(farm.home.level>=2){
  const kitchen=group(room,1.91,0,-1.24),k=batch(kitchen)
  k.box(0,.44,0,.98,.76,.89,'#849380');k.box(0,.87,0,1.08,.11,.98,stone)
  k.box(0,.46,.46,.74,.47,.065,beam);k.box(0,.47,.509,.59,.32,.034,'#8a6b53')
  k.put(post,.03,1.02,0,.24,.21,.24,'#bb825b');k.put(post,.03,1.16,0,.255,.055,.255,gold)
  k.oval(.03,1.21,0,.049,.043,.053,beam);k.box(.33,1.06,0,.24,.047,.055,beam)
  k.flush();targets.set(kitchen,'trade')
 }
 if(farm.home.level>=3){
  for(let i=0;i<5;i++)b.box(2.2,.29+i*.22,.95-i*.15,.48,.11,.21,plank)
  b.box(2.08,1.48,-.25,.90,.10,1.25,beam)
  for(let i=0;i<4;i++)b.put(post,1.78+i*.19,1.68,-.34,.081,.26,.081,i%2?'#b9996f':'#926b65')
 }
 b.flush();return {scene:room,targets}
}
