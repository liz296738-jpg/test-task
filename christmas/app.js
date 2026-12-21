import {player} from './music'
const music=player()
import {world} from './scene'
const $=id=>document.getElementById(id),demo=location.protocol==='file:',modal=$('modal'),panel=$('panel')
let auth={},tree,scene,timer,rec,stream
const get=k=>JSON.parse(localStorage.getItem('xmas26'+k)||'null'),put=(k,v)=>localStorage.setItem('xmas26'+k,JSON.stringify(v))
function offline(p){
 let all=get('demo')||{},t=all[p.code],op=p.op
 if(op==='create'){
 if(Object.values(all).some(x=>x.qq===p.qq))throw Error('这个 QQ 号已创建过树')
 let code=String(Math.floor(100000+Math.random()*900000)),secret=crypto.randomUUID()
 all[code]={...p,secret,code,letters:{}};put('demo',all);return {code,secret}
 }
 if(op==='login')t=Object.values(all).find(x=>x.qq===p.qq&&x.secret===p.secret)
 if(!t)throw Error('本机找不到这棵树')
 t.ornaments??=[];t.allow??=true;t.style??=0
 if(op==='hang')t.ornaments.push({slot:p.slot,kind:p.kind,id:Date.now()})
 if(op==='move')t.ornaments.find(o=>o.id===p.id).slot=p.slot
 if(op==='unhang')t.ornaments=t.ornaments.filter(o=>o.id!==p.id)
 if(op==='prune'){t.style=p.style;t.allow=p.allow}
 if(op==='delete')delete all[p.code]
 if(op==='send')t.letters[p.slot]=p.body
 if(op==='read')return t.letters[p.slot]
 put('demo',all)
 return {...t,owner:p.secret===t.secret,slots:Object.keys(t.letters).map(Number),now:Date.now(),open:0}
}
async function api(op,data={},fresh=false){
 let p={...(fresh?{}:auth),...data,op}
 if(demo)return offline(p)
 let r=await (await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)})).json()
 if(r.error)throw Error(r.error);return r
}
function toast(s){clearTimeout(timer);(modal.open?modal:document.body).append($('toast'));$('toast').textContent=s;timer=setTimeout(()=>$('toast').textContent='',3300)}
function bind(id,fn){$(id).onclick=async e=>{let b=e.currentTarget;b.disabled=true;try{await fn()}catch(e){toast(e.message)}finally{b.disabled=false}}}
function stop(){music.stopVoice();stream?.getTracks().forEach(t=>t.stop());stream=null;rec=null}
function show(title,html=''){stop();panel.innerHTML='<h2></h2>'+html;panel.firstChild.textContent=title;if(!modal.open)modal.showModal()}
function close(){modal.close();stop()}
modal.onclose=stop;bind('close',close)
function btn(id,s,m=false){return '<button id="'+id+'" class="'+(m?'main':'')+'">'+s+'</button>'}
function home(){
 leave();close();auth={};tree=null;scene?.dress();scene?.letters([1,6,27,31,58,62,84,102,112])
 $('title').textContent='圣诞来信';$('desc').textContent='把你的挂念，挂在我的圣诞树上'
 $('foot').innerHTML=btn('create','✦　种下我的圣诞树',true)+'<div>'+btn('visit','输入圣诞码')+btn('mine','我的树')+'</div>'
 $('back').hidden=true;bind('create',create);bind('mine',mine);bind('visit',visit)
}
const qq='<input id="qq" inputmode="numeric" maxlength="12" placeholder="QQ 号（仅作账号）">'
function create(){
 show('种下圣诞树',qq+'<input id="name" maxlength="20" placeholder="给树取个名字，如小泽的圣诞树"><p class="note">默认凭码拜访。QQ 号仅作账号标识，不会展示，也不验证 QQ 身份。本机只需输入 QQ 号。换设备需提前保存树主钥匙。每个 QQ 号限一棵。</p>'+btn('ok','种下这棵树',true))
 bind('ok',async()=>{
 let name=$('name').value.trim(),qq=$('qq').value.trim()
 if(!name||!/^\d{5,12}$/.test(qq))return toast('请填写 QQ 号和树名')
 let a=await api('create',{name,qq});remember(qq,a);await enter(a);manage()
 })
}
function remember(qq,a){
 put('auth',a)
 put('owner:'+qq,a)
}
function forget(){
 const saved=get('auth')
 for(const k of Object.keys(localStorage)){
 if(k.startsWith('xmas26owner:')&&get(k.slice(6))?.code===auth.code)localStorage.removeItem(k)
 }
 if(saved?.code===auth.code)put('auth',null)
}
function mine(){
 const a=get('auth')
 show('我的圣诞树',qq+btn('login','登录我的树',true)+(a?btn('saved','进入上次的树'):'')+btn('firstTree','新建圣诞树')+'<div id="recover"></div>')
 bind('firstTree',create)
 if(a)bind('saved',()=>enter(a))
 $('qq').onkeydown=e=>{if(e.key==='Enter')$('login').click()}
 bind('login',async()=>{
 const id=$('qq').value.trim()
 if(!/^[1-9]\d{4,11}$/.test(id))return toast('请填写有效的 QQ 号')
 const token=get('owner:'+id)||a
 if(token){
 try{
 const t=await api('login',{qq:id,secret:token.secret},true)
 const saved={code:t.code,secret:token.secret}
 remember(id,saved);await enter(saved);return
 }catch(e){if(!e.message.includes('钥匙'))throw e}
 }
 recover(id)
 })
}
function recover(id){
 show('在此设备登录','<p>这台设备还没保存过这个账号。输入一次原来的树主钥匙，以后只需填 QQ 号。</p><input id="keyInput" autocomplete="off" placeholder="粘贴树主钥匙">'+btn('unlock','验证并进入',true)+btn('againLogin','返回登录'))
 bind('againLogin',mine)
 bind('unlock',async()=>{
 const secret=$('keyInput').value.trim()
 const t=await api('login',{qq:id,secret},true)
 const saved={code:t.code,secret};remember(id,saved);await enter(saved)
 })
}
function visit(){
 show('拜访一棵树','<input id="code" inputmode="numeric" maxlength="6" placeholder="六位圣诞码">'+btn('go','进入圣诞世界',true))
 bind('go',async()=>{let code=$('code').value.trim();if(!/^\d{6}$/.test(code))return toast('请输入六位数字');await enter({code})})
}
let placing=null,busy=false,locationId=0
const kinds=['❤️ 红心','🔵 蓝晶球','🔔 金铃','🎄 花环','⭐ 粉星','❄️ 雪花']
function leave(){
 panel.replaceChildren()
 locationId++;placing=null
 scene?.guide(false);scene?.reset()
 $('title').style.fontSize=''
}
async function enter(next){
 const id=++locationId
 const t=await api('visit',next,true)
 if(id!==locationId)return
 leave();auth=next;tree=t;tree.offset=Date.now()-tree.now
 close();paint()
}
function clock(){
 if(!tree)return
 const left=Math.ceil((tree.open-Date.now()+tree.offset)/1000)
 $('desc').textContent=tree.slots.length+' 封信 · '+tree.ornaments.length+' 件装饰 · '+(left>0?Math.floor(left/86400)+'天 '+[left/3600,left/60,left].map((x,i)=>String(Math.floor(x)%(i?60:24)).padStart(2,'0')).join(':'):'可拆信')
}
setInterval(clock,1000)
setInterval(async()=>{
 const active=tree
 if(demo||!active||document.hidden||modal.open||placing||busy)return
 try{
 const t=await api('visit')
 if(active!==tree||modal.open||placing||busy)return
 if(JSON.stringify([active.ornaments,active.slots,active.style,active.allow])!==JSON.stringify([t.ornaments,t.slots,t.style,t.allow])){
 tree=t;tree.offset=Date.now()-t.now;paint()
 }
 }catch{}
},30000)
async function refresh(){
 const id=locationId,t=await api('visit')
 if(id!==locationId)return
 tree=t;tree.offset=Date.now()-tree.now;paint()
}
function paint(){
 $('title').textContent=tree.name;$('title').style.fontSize=tree.name.length>8?'22px':''
 clock();scene?.letters(tree.slots);scene?.dress(tree.ornaments,tree.style)
 $('back').hidden=false;$('back').textContent='‹ 首页';bind('back',home)
 if(placing){
 $('foot').innerHTML='<strong>转动树，点亮圈选择位置</strong><div>'+btn('autoPin','自动选位')+btn('cancelPin','取消')+'</div>'
 bind('cancelPin',cancelPlace);bind('autoPin',()=>action('place',hooksFree()[0]));return
 }
 const own=tree.owner
 $('foot').innerHTML='<span>左右拖动旋转 · 双指或滚轮缩放</span><div>'+btn('write','✉ 写一封信',true)+btn('decorate','✦ 装饰树')+'</div><div>'+(own?btn('box','拆信')+btn('manage','管理分享'):btn('new','我也要种树'))+'</div>'
 bind('decorate',decorate)
 bind('write',()=>{let i=Array.from({length:120},(_,i)=>i).find(i=>!tree.slots.includes(i));if(i===undefined)return toast('这棵树挂满啦');scene?.face(i);write(i)})
 if(own){bind('box',async()=>{await refresh();inbox()});bind('manage',manage)}else bind('new',create)
}
function hooksFree(){return Array.from({length:40},(_,i)=>i).filter(i=>!tree.ornaments.some(o=>o.slot===i))}
function cancelPlace(){placing=null;scene?.guide(false);paint()}
function place(p){
 if(!hooksFree().length)return toast('挂件位置已满')
 placing=p;close();scene?.guide(true);paint()
}
function decorate(){
 const can=tree.owner||tree.allow
 show('一起装饰圣诞树','<p class="note">'+(can?'选一件挂饰，再点树上的亮圈。挂件对到访的人可见。':'树主暂时关闭了访客装饰。')+'</p><div class="grid" id="options"></div>'+(tree.owner?'<hr>'+btn('prune','修剪树形与访客权限'):'')+'<p>树上挂件 · '+tree.ornaments.length+' / 40</p><div id="stock"></div>')
 if(can)kinds.forEach((k,i)=>{$('options').insertAdjacentHTML('beforeend',btn('k'+i,k));bind('k'+i,()=>place({kind:i}))})
 if(tree.owner)bind('prune',prune)
 tree.ornaments.forEach(o=>{$('stock').insertAdjacentHTML('beforeend',btn('d'+o.slot,kinds[o.kind]+' '+(o.slot+1)));bind('d'+o.slot,()=>inspect(o))})
}
function inspect(o){
 scene?.face(o.slot,true)
 show(kinds[o.kind],'<p>第 '+(o.slot+1)+' 个挂位</p>'+btn('look','在树上查看',true)+(tree.owner?btn('move','换个位置')+btn('remove','摘下挂件'):'')+btn('againDec','装饰清单'))
 bind('look',close);bind('againDec',decorate)
 if(tree.owner){
 bind('move',()=>place(o))
 bind('remove',async()=>{if(!confirm('摘下这件装饰？不会删除来信。'))return;await api('unhang',o);await refresh();decorate()})
 }
}
function prune(){
 show('修剪树形','<p class="note">随时可恢复。来信和挂件会随树形一起调整。</p><div id="cuts"></div><p><label><input type="checkbox" id="allow">允许访客挂装饰</label></p>'+btn('saveCut','保存设置',true))
 $('allow').checked=tree.allow
 let style=tree.style
 ;['自然','修窄','蓬松'].forEach((s,i)=>{
 $('cuts').insertAdjacentHTML('beforeend',btn('style'+i,s))
 bind('style'+i,()=>{style=i;mark()})
 })
 function mark(){for(let i=0;i<3;i++)$('style'+i).classList.toggle('chosen',style===i)}
 mark()
 bind('saveCut',async()=>{await api('prune',{style,allow:$('allow').checked});await refresh();close();toast('树形和权限已保存')})
}
async function action(op,index){
 try{
 if(busy||!tree)return
 if(op==='inspect')return inspect(tree.ornaments.find(o=>o.slot===index))
 if(!placing||index===undefined)return
 busy=true
 const p=placing,id=locationId
 await api(p.id?'move':'hang',{...p,slot:index})
 if(id!==locationId)return
 scene?.face(index,true);cancelPlace();await refresh();toast('✦ 挂好了')
 }catch(e){toast(e.message);if(placing)await refresh().catch(()=>{})}finally{busy=false}
}
function manage(){
 show('树主手册','<p>圣诞码　<b>'+tree.code+'</b></p>'+btn('share','复制拜访邀请',true)+'<details><summary>换设备登录</summary><p>换设备或清理缓存前，请保存树主钥匙，切勿分享。</p><input readonly id="key"></details><p class="note">'+(demo?'单机试玩，无法跨设备分享。':'北京时间 '+new Date(tree.open+28800000).toISOString().slice(0,16).replace('T',' ')+' 开始拆信。')+' 朋友凭圣诞码进入。</p>'+btn('logout','退出本机')+btn('del','删除树'))
 $('key').value=auth.secret
 bind('share',async()=>{let s='来我的圣诞树挂一封信吧！圣诞码 '+tree.code+(demo?'（仅本机试玩）':' '+location.origin);try{await navigator.clipboard.writeText(s);toast('邀请已复制')}catch{prompt('复制邀请',s)}})
 bind('logout',()=>{forget();home()})
 bind('del',async()=>{if(prompt('删除后所有信件无法恢复。输入圣诞码确认')===tree.code){await api('delete');forget();home()}})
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
 music.record(true)
 try{stream=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){music.record(false);throw e}
 if(!modal.open||!$('record'))return stop()
 let parts=[],r
 try{r=rec=new MediaRecorder(stream,{audioBitsPerSecond:48000})}catch(e){stop();throw e}
 r.onerror=()=>stop()
 r.ondataavailable=e=>parts.push(e.data)
 r.onstop=()=>{if(rec!==r)return;audio=new Blob(parts,{type:r.mimeType.split(';')[0]});stop();$('listen').hidden=false;$('listen').src=URL.createObjectURL(audio);$('record').textContent='重新录制';$('voice').value=''}
 try{r.start()}catch(e){stop();throw e};$('record').textContent='停止录音';setTimeout(()=>{if(r.state==='recording')r.stop()},60000)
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
try{scene=world(i=>{if(!tree)return visit();if(tree.slots.includes(i))read(i).catch(e=>toast(e.message));else write(i)},action)}catch(e){console.error(e);$('preview').textContent='简洁模式 · 3D 不可用'}
bind('plus',()=>scene?.zoom(1.3));bind('minus',()=>scene?.zoom(1/1.3));bind('reset',()=>scene?.reset())
home()
