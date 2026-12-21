// Traditional carols, arranged for soft music box, piano and strings.
// Each bar has a chord followed by notes. Lower case is the upper octave.
const chorus=[
 'C E E E2','C E E E2','C E G C D','C E4',
 'F F F F F','C F E E E.5 E.5','G E D D E','G D2 G2',
 'C E E E2','C E E E2','C E G C D','C E4',
 'F F F F F','C F E E E.5 E.5','G G G F D','C C4'
]
const verse=[
 'C g- E D C','C g-3 g-','C g- E D C','C a-4',
 'F a- F E D','G b-4','G G G F D','C E4',
 'C g- E D C','C g-3 g-','C g- E D C','C a-4',
 'F a- F E D','G G G G G','D A G F# D','G C2 G2'
]
const wish=[
 'C C C.5 D.5 C.5 b-.5','F a-2 a-','D D D.5 E.5 D.5 C.5','G b-2 g-',
 'E E E.5 F.5 E.5 D.5','Am C2 a-','F g-.5 g-.5 a- D','G b- C g-',
 'C C C C','G b-2 b-','Am C b- a-','G g-2 D',
 'C E D C','F G2 g-','G g-.5 g-.5 a- D','G b- C g-'
]

const silent=[
 'C G1.5 A.5 G','C E3','C G1.5 A.5 G','C E3',
 'G d2 d','G B3','C c2 c','C G3',
 'F A2 A','F c1.5 B.5 A','C G1.5 A.5 G','C E3',
 'F A2 A','F c1.5 B.5 A','C G1.5 A.5 G','C E3',
 'G d2 d','G f1.5 d.5 B','C c3','Am e3',
 'C c1.5 G.5 E','G G1.5 F.5 D','C C3','C -3'
]
const tracks=[
 {name:'铃儿响叮当',bpm:116,beats:4,bars:[...chorus,...verse,...chorus],lift:3},
 {name:'祝你圣诞快乐',bpm:116,beats:3,bars:['G -2 g-',...wish,...wish.slice(0,7),'G b- C2','C -3'],lift:7},
 {name:'平安夜',bpm:62,beats:3,bars:silent,lift:0}
]
const roots={C:48,D:50,E:52,F:41,G:43,Am:45}
function note(s){
 const [,n,sharp,low,len]=s.match(/^([A-Ga-g-])(#?)(-?)([.0-9]*)$/)
 return [n==='-'?null:60+({C:0,D:2,E:4,F:5,G:7,A:9,B:11})[n.toUpperCase()]+(sharp?1:0)+(low?-12:n===n.toLowerCase()?12:0),Number(len||1)]
}
function score(index){
 const song=tracks[index],beat=60/song.bpm,events=[]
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
 return {events,duration:song.bars.length*song.beats*beat+1.7}
}
// Reuse sampled notes. Scheduling ahead keeps the music independent of 3D frames.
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
 let ctx,master,track=0,volume=.46,wanted=false,muted=false,timer,run=0
 const audioSet=new Set()
 try{track=Math.max(0,Math.min(2,parseInt(localStorage.xmasTrack)||0));if(localStorage.xmasVolume)volume=Math.min(1,Math.max(0,Number(localStorage.xmasVolume)||0))}catch{}
 const names=tracks.map((s,i)=>{
 const b=document.createElement('button');b.textContent=s.name;b.onclick=()=>{track=i;try{localStorage.xmasTrack=i}catch{};start(true)}
 el('songs').append(b);return b
 })
 function draw(){
 const now=wanted&&!muted&&!audioSet.size&&!document.hidden&&ctx?.state==='running'
 el('music').textContent=now?'Ⅱ 音乐':'♫ 音乐'
 el('music').setAttribute('aria-pressed',String(!!now))
 el('music').title=tracks[track].name
 el('music').classList.toggle('playing',!!now)
 el('toggleMusic').textContent=wanted?'暂停播放':'开始播放'
 names.forEach((b,i)=>b.classList.toggle('chosen',i===track))
 el('now').textContent=(now?'正在播放 · ':wanted?'暂时静音 · ':'已暂停 · ')+tracks[track].name
 }
 function schedule(){
 const rev=++run
 clearTimeout(timer)
 const mix=ctx.createGain(),delay=ctx.createDelay(),echo=ctx.createGain()
 mix.connect(master);mix.connect(delay);delay.delayTime.value=.162;echo.gain.value=.115;delay.connect(echo);echo.connect(master)
 if(schedule.prev){const old=schedule.prev;old.gain.setTargetAtTime(0,ctx.currentTime,.025);setTimeout(()=>old.disconnect(),180)}
 schedule.prev=mix
 const {events,duration}=score(track)
 events.sort((a,b)=>a[0]-b[0])
 let cursor=0,origin=ctx.currentTime+.06
 function tick(){
 if(run!==rev)return
 const t=ctx.currentTime-origin
 if(t>=duration){track=(track+1)%tracks.length;draw();schedule();return}
 while(cursor<events.length&&events[cursor][0]<t+3){
 const [offset,n,len,v,tone]=events[cursor++],at=origin+offset
 if(at<ctx.currentTime-.1)continue
 const source=ctx.createBufferSource(),g=ctx.createGain()
 source.buffer=sample(ctx,n,tone)
 g.gain.value=v;g.gain.setTargetAtTime(0,at+len*(tone==='pad'?.85:.9),tone==='pad'?.27:.135)
 source.connect(g);g.connect(mix);source.start(at);source.stop(at+len+1.1)
 }
 timer=setTimeout(tick,350)
 }
 tick()
 }
 function sync(){
 if(!ctx)return
 const play=wanted&&!muted&&!audioSet.size&&!document.hidden
 if(play){
 ctx.resume().then(draw).catch(()=>{wanted=false;draw()})
 }else ctx.suspend().then(draw).catch(()=>{})
 draw()
 }
 function start(restart){
 try{
 if(!ctx){
 const Context=window.AudioContext||window.webkitAudioContext
 ctx=new Context();master=ctx.createGain();master.gain.value=volume;master.connect(ctx.destination);ctx.onstatechange=draw
 }
 wanted=true;sync();if(!run||restart)schedule()
 }catch{wanted=false;el('now').textContent='此浏览器无法播放，请换浏览器试试'}
 }
 function toggle(){if(wanted&&ctx?.state!=='interrupted'){wanted=false;sync()}else start(false)}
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
