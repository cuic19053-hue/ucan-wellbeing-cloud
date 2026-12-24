import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { createApi } from '../server/api.mjs'

async function setup(t){
  const server=createServer(createApi())
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>server.close())
  const url='http://127.0.0.1:'+server.address().port
  return async()=>{
    let cookie=''
    async function request(path, data, status=200){
      const response=await fetch(url+'/'+path,{method:data?'POST':'GET',headers:{cookie,'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined})
      assert.equal(response.status,status,path)
      cookie=response.headers.get('set-cookie')?.split(';')[0]||cookie
      return response.json()
    }
    await request('state')
    return request
  }
}
test('授权、所有权、角色、人工受理与撤回',async t=>{
  const session=await setup(t),owner=await session(),other=await session(),manager=await session()
  const data={summary:'希望有人听我说',when:'晚间'}
  await owner('request',data,400)
  await owner('request',{...data,consent:true,summary:'请联系 13800000000'},400)
  const result=await owner('request',{...data,consent:true,messages:['不可见']})
  const id=result.requests[0].id
  assert.equal((await other('state')).requests.length,0)
  await other('withdraw',{id},404)
  await owner('queue',undefined,403)
  await manager('role',{role:'部门负责人'})
  await manager('queue',undefined,403)
  await manager('handle',{id},403)
  const department=await manager('state')
  assert(!JSON.stringify(department).includes(data.summary))
  assert(department.audit.some(a=>a.action.includes('拒绝访问')))
  assert.deepEqual(department.trend.at(-1),{id:3,name:'政企小组',hidden:true})
  await manager('role',{role:'关怀专员'})
  const queue=await manager('queue')
  assert.equal(queue[0].summary,data.summary)
  assert.deepEqual(Object.keys(queue[0]).sort(),['at','id','summary','when'])
  await manager('handle',{id})
  await manager('handle',{id},409)
  assert.ok((await owner('state')).requests[0].handled)
  const state=await owner('withdraw',{id})
  assert.equal(state.requests[0].summary,'')
  assert.deepEqual(await manager('queue'),[])
  assert(!JSON.stringify((await manager('state')).audit).includes(data.summary))
})
test('人工发布、小样本禁止与活动会话去重',async t=>{
  const session=await setup(t),employee=await session(),staff=await session()
  await employee('publish',{team:1,approved:true},403)
  await staff('role',{role:'关怀专员'})
  await staff('publish',{team:0},400)
  await staff('publish',{team:3,approved:true},400)
  const event=(await staff('publish',{team:0,approved:true})).events[0]
  await staff('publish',{team:0,approved:true},409)
  await employee('engage',{id:event.id})
  await employee('engage',{id:event.id,join:true})
  await employee('engage',{id:event.id,join:true})
  const view=await staff('state')
  assert.equal(view.events[0].joined,1)
  assert.equal(view.events[0].opened,1)
  assert.equal(view.events[0].attended,false)
})
test('无授权拒绝、紧急词本地分流、禁用外部角色和未配置降级',async t=>{
  const session=await setup(t),employee=await session()
  const messages=[{role:'user',content:'你好'}]
  await employee('chat',{messages},403)
  await employee('chat',{allow:true,messages:[{role:'system',content:'无效角色'}]},400)
  await employee('chat',{allow:true,messages},503)
  const result=await employee('chat',{allow:true,messages:[{role:'user',content:'我不想活了'}]})
  assert.equal(result.urgent,true)
  assert.equal((await employee('state')).requests.length,0)
  await employee('role',{role:'关怀专员'})
  await employee('chat',{allow:true,messages},403)
})
