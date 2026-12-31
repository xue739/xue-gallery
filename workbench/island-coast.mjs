import * as T from 'three'

const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
function hill(x,z,cx,cz,sx,sz){return Math.exp(-(((x-cx)/sx)**2+((z-cz)/sz)**2))}
export function coastRadius(a){
 return 11.25-2.15*Math.sin(a)+1.03*Math.sin(2*a+.3)+.73*Math.cos(3*a-.2)+.56*Math.sin(5*a+.7)+.29*Math.sin(9*a)
}
export function groundHeight(x,z){
 const a=Math.atan2(z,x),t=Math.hypot(x,z)/coastRadius(a)
 if(t>=1)return -.02
 const high=2.7*hill(x,z,-8.8,-5.8,3.15,3.3)+3.8*hill(x,z,1,-10.9,5.2,2.6)+1.1*hill(x,z,8,-7.7,3.2,2.1)
 const rough=.11*Math.sin(x*1.12+z*.75)+.10*Math.cos(z*1.74-x*.63)
 const managed=1-smooth(.68,.86,t)
 const y=1.04+high+rough*(1-managed)
 const lip=.78+.09*Math.sin(a*3+.4)
 return y*(1-smooth(lip,1,t))-.025*smooth(.94,1,t)
}
const seed=n=>()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
const random=seed(27819)
function surface(scene,points,colors,uv,indices,material){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals()
 const mesh=new T.Mesh(geo,material);mesh.receiveShadow=true;scene.add(mesh);return mesh
}
export function makeHeadland(scene){
 const points=[],colors=[],uv=[],indices=[],rows=96,slices=192
 const turf=new T.Color('#939f57'),olive=new T.Color('#526f42'),stone=new T.Color('#838685'),sand=new T.Color('#c9b792'),color=new T.Color()
 for(let i=0;i<=rows;i++)for(let j=0;j<=slices;j++){
  const t=i/rows,a=j/slices*Math.PI*2,r=t*coastRadius(a),x=Math.cos(a)*r,z=Math.sin(a)*r,y=groundHeight(x,z)
  const patch=clamp(.48+.19*Math.sin(z*.75+x*.4)+.16*Math.cos(x*2.1-z*.31)+.09*Math.sin(z*3))
  const slope=Math.hypot(groundHeight(x+.08,z)-groundHeight(x-.08,z),groundHeight(x,z+.08)-groundHeight(x,z-.08))/.16
  color.copy(turf).lerp(olive,patch).lerp(stone,smooth(.52,1.6,slope)*.95).lerp(sand,smooth(.96,1,t))
  color.multiplyScalar(.95+.05*Math.cos(y*18+x*1.3)+.025*Math.sin(z*5))
  points.push(x,y,z);colors.push(color.r,color.g,color.b);uv.push(x*.32,z*.32)
  if(i<rows&&j<slices){const p=i*(slices+1)+j,n=p+slices+1;indices.push(p,p+1,n,p+1,n+1,n)}
 }
 const grain=document.createElement('canvas');grain.width=grain.height=256;const g=grain.getContext('2d')
 g.fillStyle='#f7f4da';g.fillRect(0,0,256,256)
 for(let i=0;i<5300;i++){const x=random()*256,y=random()*256;g.strokeStyle=i%3?'#766b5140':'#fff9d0a8';g.beginPath();g.moveTo(x,y);g.lineTo(x+random()*3-1,y-1-random()*3);g.stroke()}
 const map=new T.CanvasTexture(grain);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 surface(scene,points,colors,uv,indices,new T.MeshStandardMaterial({vertexColors:true,map,bumpMap:map,bumpScale:.035,roughness:1}))
 const shore=[],tints=[],coords=[],faces=[]
 for(let row=0;row<6;row++)for(let j=0;j<=slices;j++){
  const a=j/slices*2*Math.PI,r=coastRadius(a)+[-.04,.14,.42,.68,1.1,1.9][row]*(1+.24*Math.sin(a*3))
  const x=Math.cos(a)*r,z=Math.sin(a)*r
  shore.push(x,[-.018,-.04,-.095,-.17,-.3,-.55][row],z);coords.push(x*.6,z*.6)
  color.set(['#b5a37d','#d2bd91','#dfcda1','#bcaf88','#a3ae91','#728f87'][row]).multiplyScalar(.96+.04*Math.sin(a*32))
  tints.push(color.r,color.g,color.b)
  if(row<5&&j<slices){const p=row*(slices+1)+j,n=p+slices+1;faces.push(p,p+1,n,p+1,n+1,n)}
 }
 surface(scene,shore,tints,coords,faces,new T.MeshStandardMaterial({vertexColors:true,map,roughness:.84}))
}
export function tidalWater(scene){
 const uniforms={clock:{value:0},wet:{value:0}}
 const material=new T.ShaderMaterial({uniforms,vertexShader:`
 varying vec3 world;
 uniform float clock;
 void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  p.y+=.018*sin(p.x*1.5+p.z*.83+clock)+.012*sin(p.z*2.2-clock*.83);
  world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;
 }`,fragmentShader:`
 varying vec3 world;uniform float clock;uniform float wet;
 float shore(float a){return 11.25-2.15*sin(a)+1.03*sin(2.*a+.3)+.73*cos(3.*a-.2)+.56*sin(5.*a+.7)+.29*sin(9.*a);}
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
  vec2 p=world.xz;float d=length(p)-shore(atan(p.y,p.x));float t=clock*.58;
  float swell=sin(p.x*1.27+p.y*.94+t)+.48*sin(p.y*2.23-p.x*1.33-t*.78);
  float grain=noise(p*vec2(1.9,5.4)+vec2(t*.25,0.));
  float bottom=noise(p*.42)+.38*noise(p*1.4);
  vec3 lagoon=mix(vec3(.20,.59,.48),vec3(.065,.44,.42),bottom*.78);
  vec3 c=mix(lagoon,vec3(.034,.22,.29),smoothstep(.5,11.,d+bottom*1.5));
  float caustic=abs(sin(p.x*4.3+sin(p.y*3.1+t)*1.8+t)+sin(p.y*4.4+.9*sin(p.x*3.4)-t));
  c+=vec3(.09,.15,.085)*(1.-smoothstep(.03,.18,caustic))*(1.-smoothstep(.6,4.5,d));
  float line=d-.67-.12*sin(t*1.8+p.y*1.9)-.10*noise(p*4.);
  float foam=1.-smoothstep(.025,.17,abs(line));
  foam+=.50*(1.-smoothstep(.025,.12,abs(line-.57-.06*swell)))*smoothstep(.32,.75,grain);
  c=mix(c,vec3(.80,.90,.78),clamp(foam,0.,1.)*.90);
  vec3 n=normalize(vec3(.15*cos(p.x*1.27+p.y*.94+t)+.06*(grain-.5),1.,.13*cos(p.y*2.23-p.x*1.33-t*.78)+.10*(noise(p*4.)-.5)));
  vec3 view=normalize(cameraPosition-world),h=normalize(normalize(vec3(-.62,.64,-.46))+view);
  c+=vec3(.94,.77,.43)*pow(max(0.,dot(n,h)),96.)*(.12+.64*grain);
  c+=.022*swell+.085*smoothstep(.90,.99,grain);
  c=mix(c,vec3(.47,.66,.68),.26*pow(1.-max(view.y,0.),2.5));
  c=mix(c,vec3(.54,.67,.65),smoothstep(35.,85.,length(cameraPosition-world)));
  c=mix(c,c*vec3(.72,.86,.96),wet);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`})
 const mesh=new T.Mesh(new T.PlaneGeometry(170,170,100,100),material);mesh.rotation.x=-Math.PI/2;mesh.position.y=-.16;scene.add(mesh)
 return uniforms
}

