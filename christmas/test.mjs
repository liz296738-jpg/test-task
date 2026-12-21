import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'
for(const open of [false,true]){
 const server=spawn(process.execPath,['server.mjs'],{stdio:'inherit',env:{...process.env,PORT:3898,LOCAL_TEST:'1',OPEN_AT:open?'2000-01-01':'2099-01-01'}})
 try{
 const url='http://127.0.0.1:3898'
 for(let n=0;n<60;n++){try{await fetch(url);break}catch{await new Promise(r=>setTimeout(r,200))}}
 const run=async(op,data={})=>(await fetch(url+'/api',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({op,...data})})).json()
 let qq='12345678',owner=await run('create',{qq,name:'小泽'}),guest={code:owner.code},letter={slot:2,body:{from:'',message:'平安夜快乐',photo:'',voice:''}}
 assert.ok(owner.secret);assert.ok((await run('login',{qq})).error)
 assert.equal((await run('login',{qq,secret:owner.secret})).owner,true)
 assert.deepEqual(await run('list'),[])
 assert.deepEqual(await run('send',{...guest,...letter}),{})
 assert.ok((await run('send',{...guest,...letter})).error)
 let v=await run('visit',guest);assert.deepEqual(v.slots,[2]);assert(!v.owner&&!v.secret&&!v.qq&&!JSON.stringify(v).includes('平安夜快乐'))
 assert.ok((await run('read',{...guest,slot:2})).error)
 let result=await run('read',{...owner,slot:2})
 assert.deepEqual(await run('hang',{...guest,slot:2,kind:3}),{})
 assert.ok((await run('hang',{...guest,slot:2,kind:0})).error)
 const [{id}]=(await run('visit',guest)).ornaments
 const jpg='data:image/jpeg;base64,/9j/AAAA'
 for(const op of ['prune','wall','theme','room','move','unhang'])assert.ok((await run(op,{...guest,id,slot:2,style:1,theme:1,allow:false,photo:jpg})).error)
 assert.deepEqual(await run('wall',{...owner,slot:0,photo:jpg}),{})
 assert.deepEqual(await run('theme',{...owner,theme:2}),{})
 assert.deepEqual(await run('room',owner),{photos:[{slot:0,photo:jpg}],theme:2})
 assert.deepEqual(await run('prune',{...owner,style:1,allow:false}),{})
 assert.ok((await run('hang',{...guest,slot:3,kind:0})).error)
 assert.deepEqual(await run('move',{...owner,id,slot:9}),{})
 assert.deepEqual(await run('unhang',{...owner,id,slot:9}),{})
 const clean=await run('visit',guest)
 assert(!JSON.stringify(clean).includes(jpg));assert.deepEqual(clean.slots,[2]);assert.deepEqual(clean.ornaments,[]);assert.equal(clean.style,1)
 if(open)assert.deepEqual(result,letter.body);else assert.match(result.error,/拆信/)
 await run('publish',{...owner,listed:true});let [t]=await run('list');assert(t.ticket&&!t.code)
 assert.equal((await run('visit',t)).name,'小泽')
 await run('publish',{...owner,listed:false});assert.ok((await run('visit',t)).error)
 await run('delete',owner);assert.ok((await run('visit',guest)).error)
 console.log('PASS',open?'after opening':'before opening')
 }finally{server.kill()}
}
