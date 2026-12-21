// Traditional carol, arranged for soft music box, piano and strings.
// Each bar has a chord followed by notes. Lower case is the upper octave.
const wish=[
 'C C C.5 D.5 C.5 b-.5','F a-2 a-','D D D.5 E.5 D.5 C.5','G b-2 g-',
 'E E E.5 F.5 E.5 D.5','Am C2 a-','F g-.5 g-.5 a- D','G b- C g-',
 'C C C C','G b-2 b-','Am C b- a-','G g-2 D',
 'C E D C','F G2 g-','G g-.5 g-.5 a- D','G b- C g-'
]

const song={name:'祝你圣诞快乐',bpm:116,beats:3,bars:['G -2 g-',...wish,...wish.slice(0,7),'G b- C2','C -3'],lift:7}
const roots={C:48,D:50,E:52,F:41,G:43,Am:45}
function note(s){
 const [,n,sharp,low,len]=s.match(/^([A-Ga-g-])(#?)(-?)([.0-9]*)$/)
 return [n==='-'?null:60+({C:0,D:2,E:4,F:5,G:7,A:9,B:11})[n.toUpperCase()]+(sharp?1:0)+(low?-12:n===n.toLowerCase()?12:0),Number(len||1)]
}
function score(){
 const beat=60/song.bpm,events=[]
 function put(start,n,length,vel,tone){events.push([.08+start*beat,n+song.lift,length*beat,vel,tone])}
 song.bars.forEach((line,i)=>{
 const [ch,...mel]=line.split(' '),root=roots[ch],third=ch==='Am'?3:4,bar=i*song.beats
 let off=0
 for(const token of mel){
 const [pitch,len]=note(token)
 if(pitch!==null){
 put(bar+off,pitch,len,.85+(off===0?.13:0),'keys')
 if(off===0||len>=2)put(bar+off+.012,pitch+12,len,.22,'chime')
 }
 off+=len
 }
 const arp=song.beats===4?[0,7,12,12+third,7,12,12+third,7]:[0,7,12,third+12,12,7]
 if(i===song.bars.length-1){
 for(const [j,p] of [0,7,12,12+third,19,24].entries())put(bar+j*.09,root+p,3,.38,'harp')
 }else{
 arp.forEach((p,j)=>put(bar+j/2,root+p,1.6,j===0?.52:.28,'harp'))
 for(let p of [12,12+third,19])put(bar,root+p,song.beats,.105,'pad')
 }
 })
 return {events,duration:(song.bars.length*song.beats-2)*beat}
}
// Reuse sampled notes while mixing the track.
const cache=new Map()
function sample(ctx,midi,tone){
 const id=midi+tone
 if(cache.has(id))return cache.get(id)
 const rate=24000,sec=tone==='pad'?5:3.2,b=ctx.createBuffer(1,Math.ceil(rate*sec),rate)
 const d=b.getChannelData(0),w=2*Math.PI*440*2**((midi-69)/12)
 const pad=tone==='pad',harp=tone==='harp',chime=tone==='chime'
 for(let i=0;i<d.length;i++){
 let t=i/rate,x=t*w
 const env=Math.min(1,t/(pad?.32:harp?.012:.006))*Math.min(1,(sec-t)*3)*Math.exp(-t*(pad?.22:harp?2.4:1.55))
 let v=Math.sin(x)+.23*Math.sin(x*1.0019)
 if(pad)v+=.38*Math.sin(x*.997)+.13*Math.sin(2*x)
 else v+=Math.exp(-t*3)*(.31*Math.sin(2.002*x)+.17*Math.sin((harp?3.01:3.98)*x)+.06*Math.sin(5.42*x))
 d[i]=v*env*(chime?.115:.165)
 }
 cache.set(id,b);return b
}
export function player(){
 const el=id=>document.getElementById(id)
 let ctx,master,volume=.46,wanted=true,muted=false,source
 const audioSet=new Set()
 try{wanted=localStorage.xmasMusicOff!=='yes';if(localStorage.xmasVolume)volume=Math.min(1,Math.max(0,Number(localStorage.xmasVolume)||0))}catch{}
 function draw(){
 const now=wanted&&!muted&&!audioSet.size&&!document.hidden&&ctx?.state==='running'
 el('music').textContent=now?'Ⅱ 音乐':'♫ 音乐'
 el('music').setAttribute('aria-pressed',String(!!now))
 el('music').title=song.name
 el('music').classList.toggle('playing',!!now)
 el('toggleMusic').textContent=now?'暂停播放':'开始播放'

 el('now').textContent=(now?'正在播放 · ':wanted?'轻触开启 · ':'已暂停 · ')+song.name
 }
 // Mix a whole cycle once, including wrapped note tails. The audio thread loops it.
 function schedule(){
 const {events,duration}=score(),rate=24000
 const b=ctx.createBuffer(1,Math.round(duration*rate),rate),pcm=b.getChannelData(0)
 for(const [offset,n,len,v,tone] of events){
 const d=sample(ctx,n,tone).getChannelData(0),at=Math.round(offset*rate)
 const release=Math.round(rate*len*(tone==='pad'?.85:.9))
 const decay=Math.exp(-1/(rate*(tone==='pad'?.27:.135)))
 let gain=v
 for(let j=0;j<d.length&&gain>.00015;j++){
 if(j>release)gain*=decay
 pcm[(at+j)%pcm.length]+=d[j]*gain
 }
 }
 cache.clear()
 const delay=ctx.createDelay(),echo=ctx.createGain()
 source=ctx.createBufferSource();source.buffer=b;source.loop=true
 source.connect(master);source.connect(delay);delay.delayTime.value=.162;echo.gain.value=.115;delay.connect(echo);echo.connect(master)
 source.start()
 }
 function sync(){
 if(!ctx)return
 const play=wanted&&!muted&&!audioSet.size&&!document.hidden
 if(play){
 ctx.resume().then(draw).catch(draw)
 }else ctx.suspend().then(draw).catch(()=>{})
 draw()
 }
 function start(){
 try{
 if(!ctx){
 const Context=window.AudioContext||window.webkitAudioContext
 ctx=new Context();master=ctx.createGain();master.gain.value=volume;master.connect(ctx.destination);ctx.onstatechange=draw
 }
 sync();if(!source)schedule()
 }catch{el('now').textContent='此浏览器无法播放，请换浏览器试试'}
 }
 function toggle(){
 wanted=!(wanted&&ctx?.state==='running')
 try{localStorage.xmasMusicOff=wanted?'no':'yes'}catch{}
 if(wanted)start();else sync()
 }
 function unlock(e){
 if(!wanted||muted||audioSet.size||document.hidden||ctx?.state==='running'||e.target.closest?.('#music,#toggleMusic'))return
 start()
 }
 for(const event of ['pointerdown','touchend','click','keydown','WeixinJSBridgeReady'])document.addEventListener(event,unlock,{capture:true,passive:true})
 if(wanted)start()
 el('music').onclick=toggle
 el('tunes').onclick=()=>{draw();el('jukebox').showModal()}
 el('exitTunes').onclick=()=>el('jukebox').close()
 el('toggleMusic').onclick=toggle
 el('volume').value=volume*100
 el('volume').oninput=e=>{
 volume=Number(e.target.value)/100
 if(master)master.gain.setTargetAtTime(volume,ctx.currentTime,.03)
 try{localStorage.xmasVolume=volume}catch{}
 }
 document.addEventListener('visibilitychange',sync)
 for(const name of ['play','pause','ended','error'])document.addEventListener(name,e=>{
 if(e.target.tagName!=='AUDIO')return
 if(name==='play')audioSet.add(e.target);else audioSet.delete(e.target)
 sync()
 },true)
 draw()
 return {record(on){muted=on;sync()},stopVoice(){for(const a of audioSet)a.pause();audioSet.clear();muted=false;sync()}}
}
