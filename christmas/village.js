import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import alpine from './Alpine.glb'
export function village(out,texture,glow,rand){
 const houses=[],w=38,d=24
 const wood=texture(1024,1024,(c,W,H)=>{
 c.fillStyle='#c19876';c.fillRect(0,0,W,H)
 for(let i=0;i<3100;i++){
 let y=rand()*H;c.strokeStyle=i%3?'rgba(61,25,12,.28)':'rgba(255,214,148,.35)'
 c.lineWidth=rand()*1.8;c.beginPath()
 for(let x=0;x<=W;x+=8)c.lineTo(x,y+3*Math.sin(x*.014+y*.02)+2*Math.cos(x*.013+y*.005)+rand())
 c.stroke()
 }})
 wood.wrapS=wood.wrapT=T.RepeatWrapping
 const ground=new T.PlaneGeometry(w,d,156,106);ground.rotateX(-Math.PI/2)
 const p=ground.attributes.position,colors=new T.BufferAttribute(new Float32Array(3*p.count),3)
 ground.setAttribute('color',colors)
 const grain=texture(512,512,(c,W,H)=>{
 const b=c.createImageData(W,H)
 for(let i=0;i<b.data.length;i+=4){let v=180+rand()*73;b.data.set([v,v,v,255],i)}
 c.putImageData(b,0,0)
 })
 grain.colorSpace=T.NoColorSpace;grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(15,15)
 const terrain=new T.Mesh(ground,new T.MeshStandardMaterial({vertexColors:true,roughness:.91,bumpMap:grain,bumpScale:.013}))
 terrain.position.z=3;const hills=new T.Group();hills.add(terrain);out.add(hills)
 let width=6.15
 function layout(viewWidth){
 width=viewWidth
 const spread=Math.min(1.82,width/6.15)
 const sites=[[-2.02*spread,-6.5,.71,.16],[2.02*spread,-7,.68,-.17],[-2.91*spread,-2.65,.81,.29],[2.92*spread,-2.85,.87,-.27]]
 sites.forEach(([x,z,s,a],i)=>{
 const home=houses[i];if(!home)return
 home.position.set(x,-2.53,z);home.rotation.y=a;home.scale.setScalar(s)
 })
 const cold=new T.Color(0x92accf),warm=new T.Color(0xffb25f),shade=new T.Color(0x364b70),v=new T.Color()
 for(let i=0;i<p.count;i++){
 let x=p.getX(i),z=p.getZ(i)+3,r=Math.hypot(x,z)
 let wave=.11*Math.sin(x*2.23+z)*Math.sin(z*1.24)+.052*Math.cos(x*3.67-z*.9)+.018*Math.sin(x*9+z*8)
 let h=-2.51-1.66*T.MathUtils.smoothstep(z,7,15)+T.MathUtils.smoothstep(r,1.52,3.4)*(.092+wave)+.19*T.MathUtils.smoothstep(z,2.4,5.8)
 h+=T.MathUtils.smoothstep(-z,6.6,13)*(.39+.27*Math.sin(x*1.45))
 let amber=0,dark=.99*Math.exp(-.35*(x*x+z*z))
 for(let [cx,cz,s,a] of sites){
 let dx=x-cx,dz=z-cz
 dark+=.6*Math.exp(-1.55*(dx*dx+dz*dz))
 let spill=(dx-1.6*a)**2*.93+(dz-1.3*s)**2*.63
 amber+=.69*Math.exp(-spill)
 if(Math.abs(dx)<1.1*s&&Math.abs(dz)<s)h=Math.min(-2.435,h)
 }
 v.copy(cold).lerp(shade,Math.min(.95,dark)).lerp(warm,Math.min(.79,amber)).multiplyScalar(.94+.17*Math.sin(x*.62+z*.65)+.08*wave)
 colors.setXYZ(i,v.r,v.g,v.b);p.setY(i,h)
 }
 p.needsUpdate=colors.needsUpdate=true;ground.computeVertexNormals()
 }
 new GLTFLoader().parse(Uint8Array.from(atob(alpine),c=>c.charCodeAt(0)).buffer,'',({scene})=>{
 scene.traverse(o=>{
 if(!o.isMesh)return
 let m=o.material
 if(m.name==='Cedar'||m.name==='Oak'){
 m.map=wood;m.color.multiplyScalar(1.67);m.bumpMap=wood;m.bumpScale=.016;m.roughnessMap=wood
 }
 if(m.name==='Powder'){m.color.setHex(0xb9cde6);m.bumpMap=grain;m.bumpScale=.012}
 if(m.name==='Amber')m.emissiveIntensity=1.45
 })
 for(let i=0;i<4;i++){
 const home=scene.clone();home.name='Cabin_'+i
 for(let x of [-.54,.54,0])glow(home,x,x?.86:1.95,1.22,x?2.3:1.45,0xff9d39,.62)
 houses.push(home);out.add(home)
 }
 layout(width)
 },console.error)
 return layout
}
