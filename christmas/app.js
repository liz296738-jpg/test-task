import {world} from './scene'
const $=id=>document.getElementById(id),demo=location.protocol==='file:',modal=$('modal'),panel=$('panel')
let auth={},tree,scene,timer,rec,stream
const get=k=>JSON.parse(localStorage.getItem('xmas26'+k)||'null'),put=(k,v)=>localStorage.setItem('xmas26'+k,JSON.stringify(v))
function offline(p){
 let all=get('demo')||{},t=all[p.code||p.ticket],op=p.op
 if(op==='list')return Object.entries(all).filter(([c,t])=>t.listed).map(([ticket,t])=>({ticket,name:t.name}))
 if(op==='create'){
 if(Object.values(all).some(x=>x.qq===p.qq))throw Error('这个 QQ 号已创建过树')
 let code=String(Math.floor(100000+Math.random()*900000)),secret=crypto.randomUUID()
 all[code]={...p,secret,code,letters:{}};put('demo',all);return {code,secret}
 }
 if(op==='login')t=Object.values(all).find(x=>x.qq===p.qq&&x.secret===p.secret)
 if(!t)throw Error('本机找不到这棵树')
 if(op==='publish')t.listed=p.listed
 if(op==='delete')delete all[p.code]
 if(op==='send')t.letters[p.slot]=p.body
 if(op==='read')return t.letters[p.slot]
 put('demo',all)
 return {...t,owner:p.secret===t.secret,slots:Object.keys(t.letters).map(Number),now:Date.now(),open:0}
}
async function api(op,data={}){
 let p={...auth,...data,op}
 if(demo)return offline(p)
 let r=await (await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)})).json()
 if(r.error)throw Error(r.error);return r
}
function toast(s){clearTimeout(timer);(modal.open?modal:document.body).append($('toast'));$('toast').textContent=s;timer=setTimeout(()=>$('toast').textContent='',3300)}
function bind(id,fn){$(id).onclick=async e=>{let b=e.currentTarget;b.disabled=true;try{await fn()}catch(e){toast(e.message)}finally{b.disabled=false}}}
function stop(){stream?.getTracks().forEach(t=>t.stop());stream=null;rec=null}
function show(title,html=''){stop();panel.innerHTML='<h2></h2>'+html;panel.firstChild.textContent=title;if(!modal.open)modal.showModal()}
function close(){modal.close();stop()}
modal.onclose=stop;bind('close',close)
function btn(id,s,m=false){return '<button id="'+id+'" class="'+(m?'main':'')+'">'+s+'</button>'}
function home(){
 close();auth={};tree=null;scene?.letters([1,6,27,31,58,62,84,102,112])
 $('title').textContent='圣诞来信';$('desc').textContent='把你的挂念，挂在我的圣诞树上'
 $('foot').innerHTML=btn('create','✦　种下我的圣诞树',true)+'<div>'+btn('visit','输入圣诞码')+btn('mine','我的树')+'</div>'
 $('back').textContent='✧ 圣诞广场';bind('back',square);bind('create',create);bind('mine',mine);bind('visit',visit)
}
const qq='<input id="qq" inputmode="numeric" maxlength="12" placeholder="QQ 号（仅作账号）">'
function create(){
 show('种下圣诞树',qq+'<input id="name" maxlength="20" placeholder="给树取个名字，如小泽的圣诞树"><p class="note">默认凭码拜访。QQ 号仅作账号标识，不会展示，也不验证 QQ 身份。请保存创建后生成的私密钥匙，丢失后无法找回。每个 QQ 号限一棵。</p>'+btn('ok','种下这棵树',true))
 bind('ok',async()=>{
 let name=$('name').value.trim(),qq=$('qq').value.trim()
 if(!name||!/^\d{5,12}$/.test(qq))return toast('请填写 QQ 号和树名')
 let a=await api('create',{name,qq});auth=a;put('auth',a);await refresh();manage()
 })
}
function mine(){
 let a=get('auth')
 show('我的圣诞树',(a?btn('saved','进入上次的树',true):'')+'<p>换设备或切换账号</p>'+qq+'<input id="secret" type="password" placeholder="私密树主钥匙">'+btn('login','找回我的树'))
 if(a)bind('saved',async()=>{auth=a;await refresh();close()})
 bind('login',async()=>{let secret=$('secret').value.trim(),t=await api('login',{qq:$('qq').value.trim(),secret});auth={secret,code:t.code};put('auth',auth);await refresh();close()})
}
function visit(){
 show('拜访一棵树','<input id="code" inputmode="numeric" maxlength="6" placeholder="六位圣诞码">'+btn('go','进入圣诞世界',true))
 bind('go',async()=>{let code=$('code').value.trim();if(!/^\d{6}$/.test(code))return toast('请输入六位数字');auth={code};await refresh();close()})
}
async function square(){
 const list=await api('list')
 show('圣诞广场',(list.length?btn('random','✦ 随机拜访',true):'<p>还没有公开的树。树主可以在管理页加入广场。</p>')+'<p class="note">仅显示主动公开的树。来信仍只对树主开放。</p>')
 async function go(t){auth={ticket:t.ticket};await refresh();close()}
 if(list.length)bind('random',()=>go(list[Math.floor(Math.random()*list.length)]))
 list.forEach((t,i)=>{panel.insertAdjacentHTML('beforeend',btn('tree'+i,''));$('tree'+i).textContent='🎄 '+t.name;bind('tree'+i,()=>go(t))})
}
function clock(){
 if(!tree)return
 const left=Math.ceil((tree.open-Date.now()+tree.offset)/1000)
 $('desc').textContent=tree.slots.length+' 封来信 · '+(left>0?'距拆信 '+Math.floor(left/86400)+'天 '+[left/3600,left/60%60,left%60].map(x=>String(Math.floor(x)).padStart(2,'0')).join(':'):'已到拆信时间')
}
setInterval(clock,1000)
async function refresh(){
 tree=await api('visit');tree.offset=Date.now()-tree.now
 $('title').textContent=tree.name;$('title').style.fontSize=tree.name.length>8?'22px':''
 clock();scene?.letters(tree.slots);$('back').textContent='‹ 首页';bind('back',()=>{$('title').style.fontSize='';home()})
 $('foot').innerHTML='<span>左右滑动旋转 · 点树枝挂信</span>'+btn('write','✉　写一封圣诞来信',true)+'<div>'+btn('plaza','圣诞广场')+(tree.owner?btn('box','拆信')+btn('manage','管理 / 分享'):btn('new','我也要种树'))+'</div>'
 bind('plaza',square);bind('write',()=>{let i=Array.from({length:120},(_,i)=>i).find(i=>!tree.slots.includes(i));if(i===undefined)return toast('这棵树挂满啦');scene?.face(i);write(i)})
 if(tree.owner){bind('box',async()=>{await refresh();inbox()});bind('manage',manage)}else bind('new',create)
}
function manage(){
 show('树主手册','<p>圣诞码　<b>'+tree.code+'</b></p>'+btn('share','复制拜访邀请',true)+'<p>树主钥匙 · 请单独保存，切勿分享</p><input readonly id="key"><p class="note">'+(demo?'单机试玩，无法跨设备分享。':'北京时间 '+new Date(tree.open+28800000).toISOString().slice(0,16).replace('T',' ')+' 开始拆信。')+' 加入广场后，陌生人可以看到树名并写信。</p>'+btn('pub',tree.listed?'退出广场':'加入广场')+btn('logout','退出本机')+btn('del','删除树'))
 $('key').value=auth.secret
 bind('share',async()=>{let s='来我的圣诞树挂一封信吧！圣诞码 '+tree.code+(demo?'（仅本机试玩）':' '+location.origin);try{await navigator.clipboard.writeText(s);toast('邀请已复制')}catch{prompt('复制邀请',s)}})
 bind('logout',()=>{put('auth',null);home()})
 bind('pub',async()=>{await api('publish',{listed:!tree.listed});await refresh();manage()})
 bind('del',async()=>{if(prompt('删除后所有信件无法恢复。输入圣诞码确认')===tree.code){await api('delete');put('auth',null);home()}})
}
function inbox(){
 show('圣诞信箱',tree.slots.length?'':'<p>第一封信还在路上。</p>')
 tree.slots.forEach((i,n)=>{panel.insertAdjacentHTML('beforeend',btn('s'+i,'✉ 第 '+(n+1)+' 封'));bind('s'+i,()=>read(i))})
}
async function read(i){
 if(!tree.owner)return toast('这封信只有树主可以打开')
 const b=await api('read',{slot:i})
 scene?.face(i);show('来自 '+(b.from||'匿名朋友'),'<p id="msg"></p>'+(b.photo?'<img id="pic">':'')+(b.voice?'<audio controls id="play"></audio>':'')+btn('again','返回信箱'))
 $('msg').textContent=b.message;if(b.photo)$('pic').src=b.photo;if(b.voice)$('play').src=b.voice;bind('again',inbox)
}
function data(file){return new Promise((resolve,reject)=>{let r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)})}
async function picture(f){
 if(!f)return ''
 let img=new Image();img.src=URL.createObjectURL(f);await img.decode();URL.revokeObjectURL(img.src)
 const c=document.createElement('canvas'),s=Math.min(1,960/Math.max(img.width,img.height));c.width=img.width*s;c.height=img.height*s;c.getContext('2d').drawImage(img,0,0,c.width,c.height)
 let jpg=c.toDataURL('image/jpeg',.67);if(jpg.length>520000)throw Error('照片太大，请换一张');return jpg
}
function write(slot){
 show('写给 '+tree.name,'<textarea id="msg" rows="4" maxlength="500" placeholder="这个冬天，我想对你说……"></textarea><input id="from" maxlength="24" placeholder="署名（留空即匿名）"><label>照片 · 选填一张<input type="file" accept="image/*" id="photo"></label>'+btn('record','录一段语音 · 60 秒')+'<audio hidden controls id="listen"></audio><label>或选择音频 · 最大 1.1 MB<input type="file" accept="audio/*" id="voice"></label><p class="note">信件仅供树主拆阅。匿名时，照片和声音仍可能透露身份。请勿上传敏感资料。</p>'+btn('send','封好信，挂上树',true))
 let audio=null
 bind('record',async()=>{
 if(rec){rec.stop();return}
 if(!window.MediaRecorder||!navigator.mediaDevices)return toast('当前浏览器请改用音频文件')
 stream=await navigator.mediaDevices.getUserMedia({audio:true})
 if(!modal.open||!$('record'))return stop()
 let parts=[],r=rec=new MediaRecorder(stream,{audioBitsPerSecond:48000})
 r.ondataavailable=e=>parts.push(e.data)
 r.onstop=()=>{if(rec!==r)return;audio=new Blob(parts,{type:r.mimeType.split(';')[0]});stop();$('listen').hidden=false;$('listen').src=URL.createObjectURL(audio);$('record').textContent='重新录制';$('voice').value=''}
 r.start();$('record').textContent='停止录音';setTimeout(()=>{if(r.state==='recording')r.stop()},60000)
 })
 bind('send',async()=>{
 if(rec)return toast('请先停止录音')
 const f=$('voice').files[0]||audio
 if(f&&(f.size>1150000||!/^audio\/(mp4|mpeg|webm|ogg|wav)$/.test(f.type)))return toast('请选择 1.1 MB 以内的 MP3、MP4、WAV、OGG 或 WebM 音频')
 let body={message:$('msg').value.trim(),from:$('from').value.trim(),voice:f?await data(f):'',photo:await picture($('photo').files[0])}
 if(!body.message&&!body.voice&&!body.photo)return toast('先留一句祝福吧')
 await api('send',{slot,body});close();scene?.face(slot);await refresh();toast('✦ 你的祝福已挂上树梢')
 })
}
if(demo)$('preview').textContent='本机试玩 · 即时拆信'
try{scene=world(i=>{if(!tree)return visit();if(tree.slots.includes(i))read(i).catch(e=>toast(e.message));else write(i)})}catch(e){console.error(e);$('preview').textContent='简洁模式 · 3D 不可用'}
bind('switch',()=>{$('switch').textContent=scene?.toggle()?'❄ 去户外':'⌂ 进小屋'})
home()
