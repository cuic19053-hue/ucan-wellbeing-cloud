import { randomUUID } from 'node:crypto'

const teams = [
  ['客服坐席', 42, [9,12,13,12,15,18,21], '下班前的呼吸练习', '让连续接听电话的同事，留一分钟给自己。', 'breath'],
  ['装维外勤', 31, [10,9,11,13,13,12,14], '路上的片刻安静', '收工后找一个安全的地方，听一会儿林间的声音。', 'forest'],
  ['营业厅', 18, [5,6,4,7,5,6,6], '今天也有小确幸', '用一句话记下今天让你感到舒服的小事。', 'garden'],
  ['政企小组', 4, [], '', '', '']
]
const trend = teams.map(([name,n,counts,title,description,tool],id)=> n<5 ? {id,name,hidden:true} : {
  id,name,n,counts,title,description,tool, delta:Math.round((counts.at(-1)-counts[0])*100/n)
})
const roles = ['员工','关怀专员','部门负责人']
const validTool = ['breath','forest','garden','refer','none']
const risky = /自杀|轻生|自残|自伤|不想活|想死|结束.{0,5}生命|伤害自己|活不下去|跳楼|割腕|寻死|不想醒来|杀了自己|活着.{0,4}没意思|suicid|kill myself|end my life|想伤人|伤害别人/i
const privateInfo = /(?:\d[ -]?){7,}|[\w.+-]+@[\w.-]+|(?:密码|口令|密钥|身份证|工号|账号|住址|手机号码?)\s*[：:=]?\s*[^\s，。]+|sk-[A-Za-z0-9_-]+/gi
const clean = text=>text.replace(privateInfo,'[已隐藏]')
const fail = (code, message)=>{throw Object.assign(new Error(message),{status:code})}

async function answer(body,settings,signal) {
  if(body.allow!==true) fail(403,'请先确认本次对话授权')
  const {messages,mode,summary} = body
  if(!Array.isArray(messages)||messages.length<1||messages.length>18||!messages.every(m=>m && ['assistant','user'].includes(m.role)&&typeof m.content==='string'&&m.content.length<=1600)||messages.at(-1).role!=='user') fail(400,'对话格式不正确')
  if(summary!==undefined&&(typeof summary!=='string'||summary.length>1800)) fail(400,'对话摘要过长')
  if(messages.some(m=>risky.test(m.content))) return {urgent:true}
  if(!settings.DEEPSEEK_API_KEY) fail(503,'未配置 DeepSeek')
  const intents=['倾听，接住感受，问一个具体而轻的问题，不主动给方法','和对方一起拆解困扰，给一个可行的小步骤','简短安抚，邀请体验呼吸或自然声']
  const prompt = '你是联小暖，中国联通一线员工的 AI 陪伴助手。用中文口语，温和克制，少于110字。认真回应具体内容，不虚构细节，不说教、不套模板、不叫亲爱的。当前方式为'+ (intents[mode]||intents[0]) +'。不诊断、不提供治疗或药品建议、不索取隐私、不承诺绝对保密，不称已执行操作或联系了真人。人工支持为模拟流程，不会联络任何人，务必说明。不生成电话、链接或 Markdown。出现人身危险提示立即寻求身边真人和当地紧急服务帮助。'+(summary?'对话摘要（供延续上下文，不要复述）：'+clean(summary):'')+'只返回 JSON 对象，如 {"text":"我在听。","tool":"none"}。text 为回复，tool 从 none、breath（一分钟呼吸）、forest（自然声）、garden（心情记录）、refer（自愿申请人工支持）选一个，普通倾听用 none。'
  const history=messages.map(m=>({role:m.role,content:m.role==='assistant'?JSON.stringify({text:clean(m.content),tool:'none'}):clean(m.content)}))
  const timeout=AbortSignal.any([signal,AbortSignal.timeout(18000)])
  for(let attempt=0;attempt<2;attempt++){
    const upstream = await fetch('https://api.deepseek.com/chat/completions',{
      method:'POST',redirect:'error',signal:timeout,
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+settings.DEEPSEEK_API_KEY},
      body:JSON.stringify({model:settings.DEEPSEEK_MODEL||'deepseek-flash',thinking:{type:'disabled'},response_format:{type:'json_object'},max_tokens:360,
      messages:[{role:'system',content:prompt},...history]})
    })
    if(upstream.status>=500)continue
    if(!upstream.ok)fail(502,'DeepSeek 暂时不可用')
    const data=await upstream.json()
    const content=data.choices?.[0]?.message?.content?.trim()
    if(!content)continue
    let result
    try{result=JSON.parse(content)}catch{continue}
    if(typeof result?.text!=='string'||!result.text.trim())continue
    return {text:clean(result.text.slice(0,500)),tool:validTool.includes(result.tool)?result.tool:'none',model:data.model}
  }
  fail(502,'没有收到有效回复')
}

export function createApi(settings={}) {
  const sessions=new Map(), queue=[], events=[], audit=[]
  const log=(role,action)=>{audit.unshift({role,action,at:Date.now()});audit.length=Math.min(100,audit.length)}
  const publicEvent=({id,title,description,tool,team,opened,joined},owner)=>({id,title,description,tool,team,opened:opened.size,joined:joined.size,attended:joined.has(owner)})
  const ticket=({id,summary,when,at,handled,revoked})=>({id,summary,when,at,handled,revoked})
  return async(req,res)=>{
    const reply=(status,data)=>{
      res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'})
      res.end(JSON.stringify(data))
    }
    try {
      if(!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host||''))fail(403,'仅限本机演示')
      if(req.headers.origin && req.headers.origin!=='http://'+req.headers.host)fail(403,'需要同源请求')
      const path=req.url.split('?')[0]
      const method=req.method
      const key=method+' '+path
      const sid=req.headers.cookie?.match(/(?:^|; )warm_session=([\da-f-]+)/)?.[1]
      if(!sessions.has(sid)){
        if(key!=='GET /state')fail(401,'会话已过期，请刷新')
        const id=randomUUID()
        res.setHeader('Set-Cookie','warm_session='+id+'; Path=/api; HttpOnly; SameSite=Strict')
        sessions.set(id,{role:roles[0],owner:randomUUID()})
        req.session=sessions.get(id)
      }else req.session=sessions.get(sid)
      let body={}
      if(method==='POST'){
        if(req.headers['content-type']!=='application/json')fail(415,'需要 JSON')
        let input=''
        req.setEncoding('utf8')
        for await(const chunk of req){input+=chunk;if(input.length>12000)fail(413,'内容过长')}
        try{body=JSON.parse(input)}catch{fail(400,'格式错误')}
        if(!body||typeof body!=='object')fail(400,'格式错误')
      }
      const {owner}=req.session
      const permit=(...allowed)=>{
        if(!allowed.includes(req.session.role)){
          log(req.session.role,path==='/queue'?'拒绝访问授权转介队列':'拒绝越权操作')
          fail(403,'此角色无权查看或操作该内容')
        }
      }
      if(key==='POST /role'){
        if(!roles.includes(body.role))fail(400,'未知演示角色')
        req.session.role=body.role
        log(body.role,'切换演示角色')
      }else if(key==='POST /chat'){
        permit(roles[0])
        const controller=new AbortController()
        res.once('close',()=>controller.abort())
        return reply(200,await answer(body,settings,controller.signal))
      }else if(key==='GET /queue'){
        permit(roles[1])
        log(roles[1],'查询已授权的转介')
        return reply(200,queue.filter(q=>!q.revoked).map(ticket))
      }else if(key==='POST /request'){
        permit(roles[0])
        if(body.consent!==true || !['上午','下午','晚间'].includes(body.when)||typeof body.summary!=='string'||!body.summary.trim()||body.summary.length>180||clean(body.summary)!==body.summary)fail(400,'请确认授权，移除联系方式、账号等信息')
        queue.unshift({id:randomUUID(),owner,summary:body.summary.trim(),when:body.when,at:Date.now()})
        log(roles[0],'授权提交一条支持请求')
      }else if(key==='POST /withdraw'){
        permit(roles[0])
        const item=queue.find(q=>q.owner===owner&&q.id===body.id&&!q.revoked)
        if(!item)fail(404,'未找到请求')
        item.revoked=true
        item.summary=''
        log(roles[0],'撤回授权并移除摘要')
      }else if(key==='POST /handle'){
        permit(roles[1])
        const item=queue.find(q=>q.id===body.id&&!q.revoked&&!q.handled)
        if(!item)fail(409,'请求已更新，请刷新')
        item.handled=Date.now()
        log(roles[1],'人工确认受理')
      }else if(key==='POST /publish'){
        permit(roles[1])
        const team=trend.find(g=>g.id===body.team&&!g.hidden)
        if(!team||body.approved!==true)fail(400,'样本不足或未审核')
        if(events.some(e=>e.team===team.name))fail(409,'此活动已发布')
        events.unshift({id:randomUUID(),team:team.name,title:team.title,description:team.description,tool:team.tool,opened:new Set(),joined:new Set()})
        log(roles[1],'审核并发布活动')
      }else if(key==='POST /engage'){
        permit(roles[0])
        const item=events.find(e=>e.id===body.id)
        if(!item)fail(404,'活动不存在')
        item.opened.add(owner)
        if(body.join===true)item.joined.add(owner)
      }else if(key!=='GET /state')fail(404,'未找到接口')
      const {role}=req.session
      const employee=role===roles[0]
      const durations=queue.filter(q=>q.handled&&!q.revoked).map(q=>q.handled-q.at)
      reply(200,{role,online:Boolean(settings.DEEPSEEK_API_KEY),events:events.map(e=>publicEvent(e,owner)),
        requests:employee?queue.filter(q=>q.owner===owner).map(ticket):[],
        ...(employee?{}:{trend, audit:role===roles[1]?audit:audit.filter(a=>a.role===role),handled:durations.length,
        average:durations.length?Math.round(durations.reduce((a,b)=>a+b,0)/durations.length/1000):null})})
    } catch(error){if(!res.destroyed)reply(error.status||502,{error:error.status?error.message:'服务暂时不可用'})}
  }
}
