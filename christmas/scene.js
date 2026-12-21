import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
export function world(select){
const scene=new T.Scene(),camera=new T.OrthographicCamera(),renderer=new T.WebGLRenderer({alpha:true,antialias:true})
const canvas=renderer.domElement
document.body.prepend(canvas)
const tree=new T.Group(),out=new T.Group(),room=new T.Group(),cards=new T.Group()
scene.add(out,room,tree);tree.add(cards);room.visible=false
camera.position.set(0,2.5,16);camera.lookAt(0,0,0)
const sun=new T.DirectionalLight(0xffe0bd,2.1);sun.position.set(-5,8,5)
scene.add(sun,new T.HemisphereLight(0xffefff,0x9981cd,1.8))
let seed=17
function rand(){return (seed=seed*16807%2147483647)/2147483647}
const tau=Math.PI*2,ball=new T.SphereGeometry(1,10,7),box=new T.BoxGeometry(),gold=0xffb931,cream=0xfff4db,red=0xd62644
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
function star(g,x,y,z,size){
 const s=new T.Shape()
 for(let i=0;i<10;i++){
 let a=i*Math.PI/5,r=i%2?.51:1
 s[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)}
 s.closePath()
 return obj(g,new T.ExtrudeGeometry(s,{depth:.22,bevelSize:.07,bevelThickness:.08,bevelSegments:3}),0xffce4f,x,y,z,size)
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
glow(tree,0,2.93,.23,1.65,0xffda64,.42)
glow(out,2.14,2.32,-5.5,2.5,0xffde99,.38)
for(let x of [-3.1,3.1])glow(room,x,-1.9,-.95,3.7,0xff7022,.59)
for(let g of [out,room]){
 const m=obj(g,ball,g===room?0x68262a:0x96a4db,0,-2.485,0,2.67,.028,2.55)
}

obj(tree,box,0x784134,0,-2,0,.48,1,.5)
for(let j=0;j<5;j++){
 const y=-1.68+j*.81,r=2.03-.31*j,n=16-2*j
 obj(tree,new T.ConeGeometry(r,1.65,40),0x086054,0,y+.76,0,1)
 for(let i=0;i<n;i++){
 let a=i*tau/n+j
 for(let k of [0,1]){
 let m=obj(tree,ball,k?0xdaf4ff:[0x08785e,0x119375,0x08695a][i%3],...ring(y+.34+k*.17,r*(k?.675:.67),a),r*.255,k?.16:.32,r*.425)
 m.rotation.order='YXZ';m.rotation.y=a;m.rotation.x=.53
 }}
 for(let i=0;i<100;i++){
 let a=i*tau/100,h=y+.05+.12*Math.cos(5*a+j)
 obj(tree,ball,i%4?gold:0xfff09b,...ring(h,r+.035,a),i%4?.019:.055,undefined,undefined,true)
 }
 for(let i=0;i<n;i++){
 let a=(i+.45)*tau/n+j
 obj(tree,ball,[red,gold,0xff6783,0x52d9fb,0xff5841][(i+j)%5],...ring(y+.3,r*.96,a),.147)
 }
 for(let i=0;i<2*n;i++)slots.push({a:i*tau/(2*n)+j,y:y+.18,r:r+.17})
}
star(tree,0,2.93,0,.49)
function gift(x,z,c,s){
 let y=-2.49+s/2
 obj(tree,box,c,x,y,z,s);obj(tree,box,cream,x,y,z,s*.18,s*1.02,s*1.02)
 obj(tree,box,gold,x,y,z,s*1.02,s*1.01,s*.16)
 for(let k of [-1,1])obj(tree,new T.TorusGeometry(.18,.045,6,15),gold,x+k*s*.15,y+s*.61,z,s,s*.65,s).rotation.z=k*.45
}
for(let i=0;i<11;i++)gift(...[Math.sin(i*2.4)*1.93,Math.cos(i*2.4)*1.8],[red,0x10a999,0xf8a941,0x8151b4][i%4],.4+rand()*.44)
bake(tree)
obj(out,box,0xc1dbff,0,-2.62,8,80,.2,60)
for(let i=0;i<34;i++){
 let x=rand()*34-17,z=-4-rand()*10
 obj(out,ball,0xc6d9ff,x,-2.6,z,4,rand()*1.1,2)
 for(let j=0;j<3;j++)obj(out,new T.ConeGeometry(1-j*.2,2,8),0x526f99,x,-1+j*.75,z,1)
}
for(let x of [-10,-6,-2.95,2.95,6,10]){
 let z=-3-Math.abs(x)*.5
 obj(out,box,0x994953,x,-1.55,z,2,2,1.8)
 for(let k of [-1,1]){
 obj(out,box,0xe4f4ff,x+k*.6,-.12,z,1.83,.26,2.4).rotation.z=-k*.65
 obj(out,box,0xffbd58,x+k*.45,-1.35,z+1,.45,.62,.05,true)
 }
 obj(out,box,0x763951,x+.59,-.1,z,.29,1.5,.4)
}
obj(out,ball,0xffedbd,2.14,2.32,-6,.42,.42,.42,true)
for(let i=0;i<180;i++)obj(out,ball,cream,rand()*26-13,rand()*8-1,-9,.009+rand()*.014,undefined,undefined,true)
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
let points=new Float32Array(1300*3)
for(let i=0;i<points.length;i++)points[i]=rand()*(i%3===0?26:14)-(i%3===0?13:7)
let geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(points,3))
out.add(new T.Points(geo,new T.PointsMaterial({color:0xffffff,size:.034,transparent:true,opacity:.8})))
let used=[],drag=null,auto=true
function resize(){
 const ratio=innerWidth/innerHeight,h=Math.max(11.6,6.15/ratio),w=h*ratio
 Object.assign(camera,{left:-w/2,right:w/2,top:h*.5+(ratio<.65?.12:0),bottom:-h*.5+(ratio<.65?.12:0),near:.1,far:60})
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
 bake(g)
 }}
let last=0
renderer.setAnimationLoop(t=>{
 if(t-last<33)return
 last=t;if(auto)tree.rotation.y+=.0022
 for(let i=1;i<points.length;i+=3)if((points[i]-=.009+i%11*.001)<-4)points[i]=7
 geo.attributes.position.needsUpdate=true
 renderer.render(scene,camera)
})
return {letters,toggle(){out.visible=!out.visible;room.visible=!out.visible;return room.visible},face(i){auto=false;tree.rotation.y=-slots[i].a}}
}
