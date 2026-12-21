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
// Distant ridges recede into blue haze. Closer firs have radial boughs.
scene.fog=new T.Fog(0x344f6e,19.5,34)
const woods=new T.Group();out.add(woods)
for(let j=0;j<2;j++){
 const m=new T.MeshBasicMaterial({map:forestMap(j),transparent:true,opacity:.55+j*.18,alphaTest:.035,depthWrite:false,color:j?0x99bbd4:0x7997b7})
 const ridge=new T.InstancedMesh(new T.PlaneGeometry(),m,48)
 for(let i=0;i<48;i++){
 const x=(i-24+rand())*.68,z=-15.7+3.2*j-rand()*1.8
 let crest=1.35+.49*Math.sin(x*1.13+j)+.24*Math.sin(x*2.75)+rand()*1.27
 if(Math.abs(x)<.94)crest*=.72
 const h=crest+.155*z+3.32
 dummy.position.set(x,-3.32+h*.5,z)
 dummy.rotation.set(0,0,(rand()-.5)*.125);dummy.scale.set(h*(.35+rand()*.32),h,1);dummy.updateMatrix();ridge.setMatrixAt(i,dummy.matrix)
 }
 ridge.renderOrder=-12+j;woods.add(ridge)
}
// Each spray includes dark, hanging needles and broken caps of snow on its upper edge.
const sprays=texture(512,512,c=>{
 function line(x,y,u,v,t,color){
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=t;c.stroke()
 }
 c.lineCap='round'
 for(let row=0;row<2;row++){
 let top=row*256+51
 line(5,top,483,top+37,10,'#163146')
 for(let i=0;i<135;i++){
 let t=i/135,x=5+t*478,y=top+37*t+6*Math.sin(t*17)
 let l=(.35+rand()*.63)*(168-t*127)
 line(x,y,x+l*.39,y+l,7,'#10273a')
 for(let k=0;k<19;k++){
 let u=k/19,r=x+l*.39*u,b=y+l*u
 line(r,b,r+rand()*40-12,b+rand()*22,3+rand()*4,['#1d394e','#26465c','#0e283a','#132e44'][k%4])
 }
 }
 for(let k=0;k<(row?6:13);k++){
 let t=rand()*.91,x=5+472*t,y=top+37*t+6*Math.sin(t*17)
 for(let n=0;n<10;n++){
 let f=n/10
 c.fillStyle=n%3?'#8aa5bf':'#adc2d5';c.beginPath()
 c.ellipse(x+f*44,y+rand()*8,9+rand()*13,5+rand()*18*(1-t*.68),.12,0,tau);c.fill()
 }
 }
}})
const firSurface=new T.MeshBasicMaterial({map:sprays,alphaTest:.35,vertexColors:true,side:T.DoubleSide})
function firShape(type){
 const verts=[],colors=[],uv=[],ix=[]
 function emit(x,y,z,u,v,lum){
 verts.push(x,y,z);colors.push(lum*.83,lum*.97,lum);uv.push(u,v)
 }
 const levels=18+type*2,lean=(rand()-.5)*.078
 for(let j=0;j<levels;j++){
 const h=.08+.9*j/levels,r=(.014+.255*Math.pow(1-h,.79))*(.75+.31*rand())
 const count=6+Math.floor(rand()*4)
 for(let k=0;k<count;k++){
 const a=(k+rand()*.7)*tau/count+2*j,b=rand()*.054
 const length=r*(.58+.65*rand()),drop=length*(.19+rand()*.54),lum=.48+rand()*.48
 const start=verts.length/3,base=rand()<(.8-.14*type)?.5:0
 for(let e=0;e<3;e++){
 let f=e*.5,x=lean*h+Math.sin(a)*length*f,z=Math.cos(a)*length*f
 let y=h+b-drop*f+length*.29*f*f
 for(let t=0;t<2;t++)emit(x,y+(.24-t)*(.021+length*.39),z,f,base+.496*(1-t)+.002,lum*(.54+.46*f))
 if(e){let n=start+2*e;ix.push(n-2,n-1,n,n,n-1,n+1)}
 }
 }
 }
 const g=new T.BufferGeometry()
 for(let [n,v,d] of [['position',verts,3],['uv',uv,2],['color',colors,3]])g.setAttribute(n,new T.Float32BufferAttribute(v,d))
 g.setIndex(ix);return g
}
const forms=Array.from({length:4},(_,i)=>firShape(i))
const trunks=new T.InstancedMesh(new T.CylinderGeometry(.002,.014,1,6),new T.MeshBasicMaterial({color:0x132738}),36)
woods.add(trunks)
const flank=[]
for(let j=0;j<4;j++){
 const cluster=new T.InstancedMesh(forms[j],firSurface,9)
 for(let i=0;i<9;i++){
 const n=i*4+j,x=(n-17.5+rand()*.89)*.78,z=-8.15-rand()*3.75
 let top=.58+rand()*2.14+.21*Math.sin(x*2.1)
 if(Math.abs(x)<1.5)top*=.61
 const h=top+2.64+z*.155
 dummy.position.set(x,-2.64,z);dummy.rotation.set(0,rand()*tau,0);dummy.scale.set(h*(.78+rand()*.51),h,h*.81)
 dummy.updateMatrix();cluster.setMatrixAt(i,dummy.matrix)
 dummy.position.y+=h*.5;dummy.scale.set(h*.87,h,h*.87);dummy.updateMatrix();trunks.setMatrixAt(n,dummy.matrix)
 }
 woods.add(cluster)
 const fir=new T.Mesh(forms[j],firSurface);woods.add(fir);flank.push(fir)
}
function frameForest(width){
 flank.forEach((fir,i)=>{
 let h=[4.83,4.37,3.82,3.99][i],side=i%2?1:-1
 fir.rotation.y=i*1.77
 fir.position.set(side*(width*.5+(i<2?.06:width<8?.68:-.81)),-2.61,i<2?-4.93:-6.18)
 fir.scale.set(h*.85,h,h*.81)
 })
}
glow(out,2.18,2.24,-5.25,3.75,0xb0d2ff,.105)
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
// One draw, immutable particle data. Drift is in seconds, independent of display refresh.
const snowGeo=new T.BufferGeometry(),flakes=[],params=[]
for(let i=0;i<1200;i++){
 const layer=i<408?0:i<1092?1:2
 const z=[-12.4,-5.25,2.8][layer]+rand()*[7.1,7.99,4.15][layer]
 flakes.push(rand(),rand(),z)
 params.push(rand(),rand()*tau,layer,rand())
}
snowGeo.setAttribute('position',new T.Float32BufferAttribute(flakes,3))
snowGeo.setAttribute('variation',new T.Float32BufferAttribute(params,4))
const weather=new T.ShaderMaterial({
 transparent:true,depthWrite:false,depthTest:true,
 uniforms:{seconds:{value:0},span:{value:18},unit:{value:1}},
 vertexShader:`
 attribute vec4 variation;
 uniform float seconds,span,unit;
 varying vec4 shape;
 void main(){
  float seed=variation.x, phase=variation.y, layer=variation.z, jitter=variation.w;
  float nearLayer=step(1.5,layer),mid=step(.5,layer)-nearLayer;
  float speed=(.19+.23*mid+.51*nearLayer)*(.67+.64*seed);
  float y=mod(position.y*12.-seconds*speed,12.)-2.56;
  float wind=seconds*speed*(.18+.16*jitter)+.19*sin(seconds*.54+phase)+.09*sin(seconds*.97+seed*18.);
  float x=mod(position.x*span+wind,span)-span*.5;
  vec4 clip=projectionMatrix*modelViewMatrix*vec4(x,y,position.z,1.);
  gl_Position=clip;
  float size=mix(1.65,3.25,jitter)+mid*(1.15+2.5*seed)+nearLayer*(6.+11.*seed);
  float alpha=(.31+.26*mid-.035*nearLayer)*(.52+.48*jitter);
  alpha*=smoothstep(-2.5,-1.98,y)*(1.-smoothstep(.55,.91,abs(clip.y)));
  alpha*=.85+.15*sin(phase+seconds*(.62+seed));
  float angle=phase+seconds*(.13+.37*jitter);
  gl_PointSize=unit*size*(.96+.09*sin(angle));
  shape=vec4(alpha,nearLayer,cos(angle),sin(angle));
 }`,
 fragmentShader:`
 varying vec4 shape;
 void main(){
  vec2 v=gl_PointCoord*2.-1.;
  v.x-=.18*v.y;
  v.y*=1.-.22*shape.y;
  vec2 q=mat2(shape.z,shape.w,-shape.w,shape.z)*v;
  float hex=max(abs(q.y),dot(abs(q),vec2(.866,.5)));
  float d=mix(length(v),hex,.32);
  float core=1.-smoothstep(.065,.66-.12*shape.y,d);
  float haze=1.-smoothstep(.0,1.,d);
  float opacity=mix(core,.52*core+.48*haze,shape.y)+.11*haze;
  gl_FragColor=vec4(.90,.96,1.,shape.x*opacity);
 }`
})
const snowfall=new T.Points(snowGeo,weather);snowfall.frustumCulled=false;snowfall.renderOrder=4;out.add(snowfall)
let used=[],drag=null,auto=true
function resize(){
 const ratio=innerWidth/innerHeight,h=Math.max(11.6,6.15/ratio),w=h*ratio
 frameForest(w);arrange(w);Object.assign(camera,{left:-w/2,right:w/2,top:h*.5+(ratio<.65?.12:0),bottom:-h*.5+(ratio<.65?.12:0),near:.1,far:60})
 camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.setSize(innerWidth,innerHeight)
 weather.uniforms.span.value=Math.max(16,w+1.2)
 weather.uniforms.unit.value=renderer.getPixelRatio()*Math.min(1.2,Math.max(.83,innerHeight/820))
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
 weather.uniforms.seconds.value=t*.001
 renderer.render(scene,camera)
})
return {letters,toggle(){out.visible=!out.visible;room.visible=!out.visible;return room.visible},face(i){auto=false;tree.rotation.y=-slots[i].a}}
}
