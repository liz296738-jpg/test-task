import {village} from './village'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
export function world(select){
const scene=new T.Scene(),camera=new T.OrthographicCamera(),renderer=new T.WebGLRenderer({alpha:true,antialias:true})
const canvas=renderer.domElement
document.body.prepend(canvas)
const tree=new T.Group(),out=new T.Group(),room=new T.Group(),cards=new T.Group()
scene.add(out,room,tree);tree.add(cards);room.visible=false
camera.position.set(0,2.5,16);camera.lookAt(0,0,0)
const sun=new T.DirectionalLight(0xdfeaff,1.98);sun.position.set(-5,8,5)
scene.add(sun,new T.HemisphereLight(0xfff1df,0x879ec8,1.62))
let seed=17
function rand(){return (seed=seed*16807%2147483647)/2147483647}
const tau=Math.PI*2,ball=new T.SphereGeometry(1,10,7),box=new T.BoxGeometry(),gold=0xffb931,cream=0xfff4db,red=0x990f1c
function obj(g,geo,c,x,y,z,w,h=w,d=w,lit=false){
 const m=new T.Mesh(geo,lit?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,roughness:.42}))
 m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m
}
function bake(g){
 const groups={}
 for(let m of [...g.children]){
 if(!m.isMesh)continue
 m.updateMatrix()
 let k=m.material.type+m.material.color.getHex()
 let a=groups[k]??={mat:m.material,parts:[]}
 let v=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
 a.parts.push(v.applyMatrix4(m.matrix));g.remove(m)
 }
 for(let {mat,parts} of Object.values(groups))g.add(new T.Mesh(mergeGeometries(parts),mat))
}
function ring(y,r,i){return [Math.sin(i)*r,y,Math.cos(i)*r]}
const slots=[]
function glow(g,x,y,z,d,c,o){
 const el=document.createElement('canvas');el.width=el.height=96
 const ctx=el.getContext('2d'),grad=ctx.createRadialGradient(48,48,0,48,48,48)
 grad.addColorStop(0,'white');grad.addColorStop(1,'transparent');ctx.fillStyle=grad;ctx.fillRect(0,0,96,96)
 const m=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(el),color:c,opacity:o,transparent:true,depthWrite:false}))
 m.position.set(x,y,z);m.scale.set(d,d,1);g.add(m)
}
glow(tree,0,2.93,.23,1.44,0xffda64,.42)
glow(out,2.18,2.24,-5.5,2.5,0xffde99,.38)
for(let x of [-3.1,3.1])glow(room,x,-1.9,-.95,3.7,0xff7022,.59)
for(let g of [room]){
 const m=obj(g,new T.SphereGeometry(1,40,12),g===room?0x68262a:0x586f93,0,-2.5,0,2.19,.041,2.02)
}

// Individual radial boughs carry overlapping sprays, snow and ornaments.
document.body.style.background='radial-gradient(ellipse at 50% 66%,#8395b1 0%,#2c4a6b 38%,#0c2340 64%,#041025 92%)'
const spruce=new T.Group();tree.add(spruce)
const V=(...p)=>new T.Vector3(...p)
const mat=(color,metalness=0,roughness=.64)=>new T.MeshStandardMaterial({color,metalness,roughness})
const mesh=(g,m,parent=spruce)=>{let o=new T.Mesh(g,m);parent.add(o);return o}
function texture(w,h,paint){
 let c=document.createElement('canvas');c.width=w;c.height=h
 paint(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
const env=texture(512,256,(c,w,h)=>{
 let sky=c.createLinearGradient(0,0,0,h)
 ;['#adcfff','#576988','#081222','#0d1016','#dfecff'].forEach((v,i)=>sky.addColorStop(i/4,v))
 c.fillStyle=sky;c.fillRect(0,0,w,h)
 for(let x of [35,170,330,470]){
 c.fillStyle='#ffdea2';c.fillRect(x,94,13,32);c.fillRect(x+16,94,10,32)
 }
 c.fillStyle='white';c.fillRect(60,30,95,18);c.fillRect(370,50,60,6)
})
env.mapping=T.EquirectangularReflectionMapping
function shiny(c,metal=.53,rough=.15){
 let m=mat(c,metal,rough);m.envMap=env;m.envMapIntensity=1.55;return m
}
const tips=texture(512,256,c=>{
 function line(x,y,u,v,w,color){
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=w;c.stroke()
 }
 function shoot(x,y,u,v,size){
 let angle=Math.atan2(v-y,u-x)
 line(x,y,u,v,4,'#635035')
 for(let i=0;i<120;i++){
 const f=rand(),a=angle+(i%2?1:-1)*(.35+rand()*.97)*(1-f*.42),d=(16+rand()*19)*size
 let px=x+(u-x)*f,py=y+(v-y)*f
 line(px,py,px+Math.cos(a)*d,py+Math.sin(a)*d,1.4+rand()*2,['#071d17','#183e2c','#31553b','#496845','#254932','#658251'][i%6])
 }}
 for(let i=0;i<22;i++){
 let f=i/22,x=415*f,y=128+(rand()-.5)*11
 shoot(x,y,x+68+rand()*48,y+(i%2?1:-1)*(70+rand()*41)*(1-f*.77),1-f*.25)
 }
 shoot(0,128,477,128,1.3)
})
const foliage=new T.MeshBasicMaterial({map:tips,side:T.DoubleSide,alphaTest:.33,vertexColors:true})
const pos=[],uv=[],col=[],ind=[]
function spray(A,B,width,side,light){
 let first=pos.length/3
 for(let i=0;i<=3;i++){
 let f=i/3,p=A.clone().lerp(B,f);p.y+=Math.sin(f*Math.PI)*width*.2
 for(let k of [-1,1]){
 let v=p.clone().addScaledVector(side,width*k*.5)
 pos.push(...v.toArray());uv.push(f,k>0?1:0)
 let l=light*(.34+.66*f);col.push(l*.92,l,l*1.03)
 }
 let b=first+i*2;if(i)ind.push(b-2,b-1,b,b,b-1,b+1)
 }}
const batches=new Map(),dummy=new T.Object3D()
function add(geo,m,p,x,y,z,a=0,b=0,c=0){
 if(!batches.has(m))batches.set(m,{geo,items:[]})
 dummy.position.copy(p);dummy.scale.set(x,y,z);dummy.rotation.set(b,a,c,'YXZ');dummy.updateMatrix()
 batches.get(m).items.push(dummy.matrix.clone())
}
const snow=mat(0xc1d2e9),bark=mat(0x332218),bronze=shiny(0xdca345,.8,.32),wire=mat(0x34210f)
const baubles=[shiny(0xba0813),shiny(0x083d95),shiny(0xd69b47,.6,.39),shiny(0x890516)]
const orb=new T.SphereGeometry(1,22,14),flake=new T.SphereGeometry(1,8,5),cap=new T.CylinderGeometry(1,1,1,10)
mesh(new T.CylinderGeometry(.021,.14,5.3,14),bark).position.y=.13
const R=y=>Math.max(.08,2.21-(y+1.68)*.469)
for(let j=0;j<15;j++){
 const y=-1.61+j*.295,n=16-Math.floor(j*.68)
 for(let i=0;i<n;i++){
 const a=(i+rand()*.43)*tau/n+j*2.4,r=R(y)*(.82+.32*rand()),h=y+(rand()-.5)*.21
 const D=V(Math.sin(a),0,Math.cos(a)),S=V(Math.cos(a),0,-Math.sin(a))
 const scale=Math.min(1,.28+r*.58),slope=(.22+rand()*.31)*scale
 function point(t){return D.clone().multiplyScalar(t*r).setY(h+slope*(1-t)-.095*Math.sin(Math.PI*t))}
 const tip=point(1),root=point(0)
 add(cap,bark,point(.5),.023*scale,tip.distanceTo(root),.023*scale,a,Math.PI/2+Math.atan2(slope,r))
 let count=Math.ceil(7+r*5)
 for(let k=0;k<count;k++){
 const f=k/count,t=point(f),side=k%2?1:-1
 let end=point(f+(1-f)*(.46+rand()*.26)).addScaledVector(S,side*(.07+.32*(1-f)+rand()*.15)*scale)
 end.y+=scale*(rand()*.28-.19)
 let width=(.24+rand()*.26)*scale
 const L=(.45+.65*f)*(.7+rand()*.59)
 spray(t,end,width,S.clone().multiplyScalar(.6).setY(.85),L)
 spray(t,end,width,S.clone().multiplyScalar(.92).setY(-.43),L*.83)
 }
 spray(point(.43),tip,.4*scale,V(0,1,0),1.04)
 if(rand()<.87){
 let start=.26+rand()*.35,len=.2+rand()*.26
 for(let q=0;q<7;q++){
 let t=start+len*q/7,p=point(t);p.y+=scale*(.158+rand()*.05)
 p.addScaledVector(S,(rand()-.5)*.112*scale)
 let size=scale*(.56+.49*Math.sin(Math.PI*q/7))
 add(flake,snow,p,(.116+rand()*.13)*size,(.059+rand()*.074)*size,.135*size,a,.1+rand()*.18,(rand()-.5)*.29)
 }}
 }}
let fg=new T.BufferGeometry()
for(let [name,values,n] of [['position',pos,3],['color',col,3],['uv',uv,2]])fg.setAttribute(name,new T.Float32BufferAttribute(values,n))
fg.setIndex(ind);mesh(fg,foliage)
for(let j=0;j<5;j++){
 let n=16-2*j,y=-1.68+j*.81
 for(let i=0;i<2*n;i++)slots.push({a:i*tau/(2*n)+j,y:y+.18,r:R(y+.18)+.245})
}
for(let j=0;j<7;j++){
 const n=11-j
 for(let i=0;i<n;i++){
 let y=-1.49+j*.55+rand()*.27,a=(i+rand()*.49)*tau/n+j*2.3,r=R(y)+.035,p=V(...ring(y,r,a)),s=(.093+rand()*.082)*(1-j*.043)
 add(orb,baubles[(i+j)%4],p,s,s,s)
 add(cap,bronze,p.clone().setY(y+s),s*.23,.044,s*.23)
 add(cap,wire,p.clone().setY(y+s+.067),.004,.127,.004)
 }}
const bulbs=[],bulb=new T.MeshBasicMaterial({color:0xfff5c8})
let cable=[]
for(let i=0;i<=420;i++){
 let a=i*.111,y=-1.65+i*.0102+.103*Math.sin(a*3.1)+.036*Math.cos(a*5),r=R(y)+.13+.038*Math.cos(a*2.3)
 let p=V(...ring(y,r,a));cable.push(p)
 if(i%2===0&&(r>.82||i%4===0)){
 bulbs.push(...p.toArray());let s=.018+rand()*.013;add(ball,bulb,p,s,s*1.1,s)
 }}
mesh(new T.TubeGeometry(new T.CatmullRomCurve3(cable),440,.006,4),wire)
const halo=texture(64,64,c=>{
 let g=c.createRadialGradient(32,32,0,32,32,32)
 g.addColorStop(0,'#ffefae');g.addColorStop(.15,'rgba(255,172,57,.62)');g.addColorStop(.48,'rgba(255,137,26,.16)');g.addColorStop(1,'rgba(255,125,14,0)')
 c.fillStyle=g;c.fillRect(0,0,64,64)
})
const lights=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(bulbs,3)),new T.PointsMaterial({map:halo,opacity:.76,size:19,sizeAttenuation:false,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
spruce.add(lights)
lights.renderOrder=2
const vertices=[]
for(let i=0;i<10;i++){
 function edge(n){let r=n%2?.185:.434;return [Math.sin(n*Math.PI/5)*r,Math.cos(n*Math.PI/5)*r,0]}
 vertices.push(0,0,.144,...edge(i+1),...edge(i),0,0,-.144,...edge(i),...edge(i+1))
}
let sg=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(vertices,3));sg.computeVertexNormals()
const crown=mesh(sg,shiny(0xffc458,.73,.26));crown.position.y=2.89
 
for(let [m,{geo,items}] of batches){
 let batch=new T.InstancedMesh(geo,m,items.length);items.forEach((v,i)=>batch.setMatrixAt(i,v));spruce.add(batch)
}
const parcels=new T.Group();spruce.add(parcels)
const paperMap=texture(512,512,c=>{
 c.fillStyle='#f7f0e9';c.fillRect(0,0,512,512)
 for(let i=0;i<380;i++){
 let a=rand()*512,b=rand()*512
 c.strokeStyle='rgba(96,67,35,.08)';c.beginPath();c.moveTo(a,b);c.lineTo(a+rand()*64,b+rand()*44);c.stroke()
 }
})
function gift(x,z,c,s){
 let g=new T.Group();parcels.add(g);g.position.set(x,-2.49,z);g.rotation.y=rand()*.8-.4
 let w=s*(.94+.32*rand()),h=s*(.67+.41*rand()),d=s*.95,paper=mat(c),silk=shiny(0xffcf78,.43,.43)
 paper.map=paperMap;paper.bumpMap=paperMap;paper.bumpScale=.005
 for(let k=0;k<3;k++){
 const o=mesh(flake,snow,g);o.scale.set(w*(.075+rand()*.127),.018+rand()*.013,d*.082)
 o.position.set((k-1)*w*.31,h+.004,d*(.38+rand()*.064))
 }
 mesh(new RoundedBoxGeometry(w,h,d,2,.027),paper,g).position.y=h/2
 mesh(new RoundedBoxGeometry(w+.032,h*.18,d+.032,2,.015),paper,g).position.y=h*.91
 mesh(new RoundedBoxGeometry(w*.145,h+.012,d+.041,2,.014),silk,g).position.y=h/2
 mesh(new RoundedBoxGeometry(w+.041,h+.021,d*.125,2,.014),silk,g).position.y=h/2
 for(let k of [-1,1]){
 let o=mesh(new T.TorusGeometry(.146*s,.024*s,7,24),silk,g)
 o.position.set(k*.12*s,h+.078*s,0);o.scale.set(1,.54,1.52);o.rotation.z=k*.38
 }
}
for(let i=0;i<10;i++)gift(Math.sin(i*2.4)*1.73,Math.cos(i*2.4)*1.68,[red,0x064534,0x9e621e,0x621115][i%4],.39+rand()*.37)
function flatten(group){
 const byMaterial=new Map()
 group.updateWorldMatrix(true,true)
 const inverse=group.matrixWorld.clone().invert()
 group.traverse(o=>{
 if(!o.isMesh)return
 const m=o.material,key=m.color.getHex()+':'+m.metalness+':'+m.roughness
 if(!byMaterial.has(key))byMaterial.set(key,{m,list:[]})
 const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
 byMaterial.get(key).list.push(geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld)))
 })
 group.clear()
 for(const {m,list} of byMaterial.values())group.add(new T.Mesh(mergeGeometries(list),m))
}
flatten(parcels)
bake(tree)
const arrange=village(out,texture,glow,rand)
function forestMap(layer){return texture(384,640,c=>{
 function stroke(x,y,u,v,w,color){
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=w;c.stroke()
 }
 const tint=['#12253a','#172d42','#244259','#355374']
 stroke(192,640,192,16,7,'#1a3044')
 for(let level=0;level<31;level++){
 let y=611-level*19.4
 for(let k of [-1,1]){
 let width=(y*.285+1)*(.37+.69*rand()),drop=width*(.16+rand()*.5)
 let snow=rand()>.26
 for(let i=0;i<24;i++){
 let t=i/24,x=192+t*k*width,h=y+drop*(t-.37*t*t),b=(.3+rand()*.62)*(.19*y+12)*(1-t*.77)
 stroke(x,h,x+k*b*.47,h+b*.62,4+rand()*8,tint[Math.floor(rand()*3)])
 for(let n=0;n<8;n++){
 let f=n/8
 stroke(x+k*f*b*.47,h+f*b*.62,x+k*f*b*.47+k*rand()*16,h+f*b*.62+rand()*22,1+rand()*3,tint[Math.floor(rand()*4)])
 }
 if(snow&&rand()>.12)stroke(x,h-4,x+k*10,h-4+rand()*6,rand()*7+3,rand()>.5?'#839bb2':'#536e89')
 }
 }
 }
 c.globalCompositeOperation='source-atop'
 let shade=c.createLinearGradient(0,50,0,635)
 shade.addColorStop(0,'rgba(9,23,47,0)');shade.addColorStop(1,'rgba(19,39,58,.52)');c.fillStyle=shade;c.fillRect(0,0,384,640)
 if(layer<2){c.globalCompositeOperation='copy';c.filter='blur('+ (2-layer)*1.5+'px)';c.drawImage(c.canvas,0,0)}
})}
scene.fog=new T.Fog(0x3c5773,20.4,36.7)
const woods=new T.Group();out.add(woods)
for(let j=0;j<3;j++){
 const firMat=new T.MeshBasicMaterial({opacity:.67+j*.16,map:forestMap(j),alphaTest:.18,transparent:true,depthWrite:false,color:[0x738fa6,0x95add0,0xc3d9ff][j]})
 const firs=new T.InstancedMesh(new T.PlaneGeometry(1,1),firMat,30)
 for(let i=0;i<30;i++){
 let h=(1.94+rand()*2.71)*(.77+.097*j),x=(i-15+rand())*.82
 dummy.position.set(x,-2.39+h/2,-13.9+j*3.12-rand()*1.6)
 dummy.rotation.set(0,0,(rand()-.5)*.08);dummy.scale.set(h*(.47+rand()*.29),h,1);dummy.updateMatrix();firs.setMatrixAt(i,dummy.matrix)
 }
 firs.renderOrder=-10+j;woods.add(firs)
}
obj(out,new T.SphereGeometry(1,40,24),0xfff4d6,2.18,2.24,-6,.335,.335,.335,true)
for(let i=0;i<100;i++)obj(out,ball,cream,rand()*26-13,rand()*8-1,-9,.009+rand()*.014,undefined,undefined,true)
bake(out)
obj(room,box,0x7c3238,0,2,-4,50,14,.1)
obj(room,box,0x9f573d,0,-2.6,8,50,.2,60)
for(let i=-18;i<=18;i++)obj(room,box,0x54253b,i,2,-3.9,.055,14,.1)
for(let x of [-3.5,3.5,-8,8]){
 obj(room,box,0x422443,x,.9,-3.6,2.5,4,.3)
 for(let a of [-1,1])for(let b of [-1,1])obj(room,box,0x324d96,x+a*.54,.9+b*.92,-3.4,.99,1.71,.08)
}
for(let x of [-3.1,3.1]){
 obj(room,box,0x643035,x,-1.55,-2,2.5,1.9,1)
 obj(room,box,0xedab6c,x,-.54,-2,2.8,.22,1.3)
 obj(room,box,0x281424,x,-1.75,-1.4,1.65,1.4,.1)
 for(let i=0;i<9;i++)obj(room,ball,i%2?gold:0xff5828,x+.5*Math.sin(i*4),-2.31,-1.2+i*.02,.18,.23+rand()*.49,.15,true)
}
bake(room)
let points=new Float32Array(920*3)
for(let i=0;i<points.length;i++)points[i]=rand()*(i%3===0?26:14)-(i%3===0?13:7)
let geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(points,3))
out.add(new T.Points(geo,new T.PointsMaterial({color:0xf2f8ff,size:.025,transparent:true,opacity:.68,depthWrite:false})))
let used=[],drag=null,auto=true
function resize(){
 const ratio=innerWidth/innerHeight,h=Math.max(11.6,6.15/ratio),w=h*ratio
 arrange(w);Object.assign(camera,{left:-w/2,right:w/2,top:h*.5+(ratio<.65?.12:0),bottom:-h*.5+(ratio<.65?.12:0),near:.1,far:60})
 camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.setSize(innerWidth,innerHeight)
}
resize();window.addEventListener('resize',resize)
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,tree.rotation.y];auto=false;canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(drag)tree.rotation.y=drag[2]+(e.clientX-drag[0])*.012}
canvas.onpointercancel=()=>drag=null
canvas.onpointerup=e=>{
 if(!drag)return
 const moved=Math.hypot(e.clientX-drag[0],e.clientY-drag[1]);drag=null;if(moved>8)return
 let best=1e5,pick
 slots.forEach(({a,y,r},i)=>{
 let b=a+tree.rotation.y;if(Math.cos(b)<.06)return
 let v=new T.Vector3(...ring(y,r,b)).project(camera)
 let d=Math.hypot((v.x+1)*innerWidth/2-e.clientX,(1-v.y)*innerHeight/2-e.clientY)
 if(used.includes(i)&&d<23)d*=.18
 if(d<best){pick=i;best=d}
 })
 if(best<Math.max(48,innerHeight*.09))select(pick)
}
function letters(s){
 used=s
 for(let c of cards.children)c.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}})
 cards.clear()
 for(let i of s){
 let {a,y,r}=slots[i],g=new T.Group()
 g.position.set(...ring(y,r,a));g.rotation.y=a;cards.add(g)
 obj(g,box,cream,0,0,0,.39,.26,.048)
 for(let k of [-1,1])obj(g,box,0xc48749,k*.09,.055,.028,.225,.014,.009).rotation.z=k*.54
 obj(g,ball,red,0,-.015,.044,.049)
 obj(g,box,gold,0,.19,0,.012,.14,.01)
 }
 flatten(cards)
}
let last=0
renderer.setAnimationLoop(t=>{
 if(t-last<33)return
 if(auto)tree.rotation.y+=Math.min(80,t-last)*.000055;last=t;crown.rotation.y=-tree.rotation.y;lights.material.size=innerHeight*renderer.getPixelRatio()*.022
 for(let i=1;i<points.length;i+=3)if((points[i]-=.009+i%11*.001)<-4)points[i]=7
 geo.attributes.position.needsUpdate=true
 renderer.render(scene,camera)
})
return {letters,toggle(){out.visible=!out.visible;room.visible=!out.visible;return room.visible},face(i){auto=false;tree.rotation.y=-slots[i].a}}
}
