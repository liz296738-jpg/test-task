import http from 'node:http'
import {readFileSync} from 'node:fs'
import {randomBytes,randomInt,createHash} from 'node:crypto'
import pg from 'pg'
const db=process.env.LOCAL_TEST?new (await import('@electric-sql/pglite')).PGlite():new pg.Pool({connectionString:process.env.DATABASE_URL,max:5})
const query=async(sql,...args)=>(await db.query(sql,args)).rows
await query('create table if not exists trees(code text primary key, qq text unique, secret text, name text, listed boolean default false, ticket text unique)')
await query('create table if not exists letters(code text references trees on delete cascade, slot int, body jsonb, primary key(code,slot))')
const html=readFileSync('dist.html'), open=Date.parse(process.env.OPEN_AT||'2026-12-24T20:00:00+08:00')
if(!Number.isFinite(open))throw Error('Invalid OPEN_AT')
const hash=x=>createHash('sha256').update(String(x)).digest('hex'),key=()=>randomBytes(24).toString('hex')
const limits=new Map()
setInterval(()=>limits.clear(),60000)
function check(ok,msg='请检查填写内容'){if(!ok)throw new Error(msg,{cause:400})}
const str=(x,n)=>typeof x==='string'&&x.length<=n
async function api(p,ip){
 const {op,qq,secret,slot,body,ticket}=p
 const bucket=ip+':'+op,count=(limits.get(bucket)||0)+1
 check(['create','login','list','visit','send','read','publish','delete'].includes(op))
 limits.set(bucket,count)
 check(count<=({create:3,send:8,visit:25,login:10}[op]||120),'操作较多，请稍后再试')
 if(op==='list')return await query('select name,ticket from trees where listed order by random() limit 16')
 if(op==='create'||op==='login')check(/^[1-9]\d{4,11}$/.test(qq)&&typeof qq==='string','请填写有效的 QQ 号')
 if(op==='create'){
 check(str(p.name,20)&&p.name.trim())
 const secret=key()
 for(let i=0;i<5;i++){
 let code=String(randomInt(100000,1000000))
 if((await query('insert into trees values($1,$2,$3,$4,false,$5) on conflict(code) do nothing returning code',code,qq,hash(secret),p.name.trim(),key())).length)return {code,secret}
 }
 throw Error()
 }
 let [t]=op==='login'?await query('select * from trees where qq=$1',qq):ticket?await query('select * from trees where listed and ticket=$1',ticket):await query('select * from trees where code=$1',String(p.code))
 check(t,'未找到这棵树，请检查圣诞码或账号')
 let owner=hash(secret)===t.secret,code=t.code
 if(op==='send'){
 check(Number.isInteger(slot)&&slot>=0&&slot<120)
 check(body&&str(body.message,500)&&str(body.from,24)&&str(body.photo,520000)&&str(body.voice,1600000))
 check(body.message.trim()||body.photo||body.voice,'先写一点祝福吧')
 check(!body.photo||/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(body.photo))
 check(!body.voice||/^data:audio\/(webm|mp4|mpeg|ogg|wav);base64,[A-Za-z0-9+/=]+$/.test(body.voice))
 const {message,from,voice,photo}=body
 await query('insert into letters values($1,$2,$3)',code,slot,JSON.stringify({message,from,voice,photo}))
 return {}
 }
 if(op!=='visit')check(owner,'请核对树主钥匙')
 if(op==='delete'){await query('delete from trees where code=$1',code);return {}}
 if(op==='publish')await query('update trees set listed=$2 where code=$1',code,t.listed=p.listed===true)
 if(op==='read'){
 check(Date.now()>=open,'还没到拆信时间')
 const [letter]=await query('select body from letters where code=$1 and slot=$2',code,slot)
 check(letter,'没有找到这封信')
 return letter.body
 }
 return {name:t.name,listed:t.listed,owner,code:owner?code:undefined,slots:(await query('select slot from letters where code=$1 order by slot',code)).map(x=>x.slot),open,now:Date.now()}
}
http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; frame-ancestors 'none'")
 if(req.method==='GET'&&req.url.split('?')[0]==='/'){res.setHeader('Content-Type','text/html;charset=utf-8');return res.end(html)}
 res.setHeader('Content-Type','application/json')
 try{
 check(req.method==='POST'&&req.url==='/api'&&req.headers['content-type']==='application/json')
 let chunks=[],n=0
 for await(const b of req){check((n+=b.length)<2200000,'附件太大');chunks.push(b)}
 res.end(JSON.stringify(await api(JSON.parse(Buffer.concat(chunks)),String(req.headers['x-forwarded-for']||req.socket.remoteAddress).split(',').at(-1).trim())))
 }catch(e){res.statusCode=400;res.end(JSON.stringify({error:e.cause===400?e.message:e.code==='23505'?'QQ 号已注册或树枝已占用，请刷新重试':'请求未完成，请稍后重试'}))}
}).listen(process.env.PORT||3000)
