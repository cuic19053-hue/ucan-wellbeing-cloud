export const roles=['员工','关怀专员','部门负责人'] as const
export type Role=typeof roles[number]
export type Tool='refer'|'garden'|'breath'|'forest'|'none'
export type Page='暖心陪伴'|'心情花园'|'放松空间'|'暖心驿站'
export type Talk={role:'assistant'|'user',content:string,tool?:Tool,engine?:string,urgent?:boolean,model?:string}
export type Conversation={id:number,messages:Talk[],engine:'ask'|'local'|'deepseek',from:number,summary:string}
export type Ticket={id:string,summary:string,when:string,at:number,handled?:number,revoked?:boolean}
export type EventItem={id:string,title:string,description:string,tool:Tool,team:string,opened:number,joined:number,attended:boolean}
export type Team={id:number,name:string,hidden?:boolean,n:number,counts:number[],title:string,description:string,tool:Tool,delta:number}
export type State={role:Role,online:boolean,requests:Ticket[],events:EventItem[],trend?:Team[],audit?:{role:string,action:string,at:number}[],average?:number|null,handled?:number}
export type Popup='privacy'|'switch'|'authorize'|'support'|'history'|'clear'|'voice'|'engine'|null
export const blank:State={role:'员工',online:false,requests:[],events:[]}
export const newTalk=(id:number):Conversation=>({id,messages:[],engine:'ask',from:0,summary:''})
export async function api<T=State>(route:string,body?:unknown,signal?:AbortSignal):Promise<T>{
  const result=await fetch('/api/'+route,body===undefined?{signal}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal})
  const data=await result.json()
  if(!result.ok)throw new Error(result.status+' · '+data.error)
  return data
}
export const modes=['听我说','帮我想想','陪我放松']
export const moods=['开心','平静','疲惫','烦躁','委屈']
export const moodWords=['有件开心的事，想和你分享。','今天心里挺平静的，想随便聊聊。','今天感觉好累，只想歇一会儿。','心里很烦，静不下来。','今天受了点委屈，想找人说说。']
export const signals=['今天信号满格','今天需要充电','今天想安静一下','今天希望有人听我说']
export const tools:Record<Tool,string>={breath:'一起呼吸 1 分钟',forest:'听一会儿林间风声',garden:'记下这一刻',refer:'了解人工支持',none:''}
export const examples=['10010 连着接了三个投诉，我现在听到铃声就紧张。','跑了好几趟装维还是没修好，被用户埋怨了。','营业厅这个月的业绩还差一大截，心里没底。','跟了两个月的政企项目丢单了，感觉白忙了。','昨晚网络抢修到凌晨，又错过了孩子的约定。']
export const urgent=/自杀|轻生|自残|自伤|不想活|想死|结束.{0,5}生命|伤害自己|活不下去|跳楼|割腕|寻死|不想醒来|杀了自己|活着.{0,4}没意思|suicid|kill myself|end my life|想伤人|伤害别人/i
export const urgentReply:Talk={role:'assistant',urgent:true,engine:'即时支持 · 本地提示',content:'谢谢你告诉我。你现在安全吗？如果可能马上伤害自己或他人，请立即联系当地紧急服务，或请身边可信任的人陪你去最近的急诊。先离开危险的地方，把可能伤到人的东西放远，尽量让一个人陪在身边。这里没有实时值守，请不要等待网页回复。'}
export const mask=(text:string)=>text.replace(/(?:\d[ -]?){7,}|[\w.+-]+@[\w.-]+|(?:密码|口令|密钥|身份证|工号|账号|住址|手机号码?)\s*[：:=]?\s*[^\s，。]+|sk-[A-Za-z0-9_-]+/gi,'[已隐藏]')
export function chooseTool(text:string,mode:number):Tool{
  if(/转介|人工|专员|咨询师|真人/.test(text))return 'refer'
  if(/花园|记下|日记|打卡/.test(text))return 'garden'
  if(/音乐|自然声|听雨|白噪音/.test(text))return 'forest'
  return mode===2||/呼吸|放松|紧张|平静下来/.test(text)?'breath':'none'
}
export function offline(messages:Talk[],mode:number,failed=false):Talk{
  const text=messages.at(-1)!.content
  const toolbox=chooseTool(text,mode)
  const scenarios:[RegExp,string,string][]=[
    [/投诉|电话|铃声|客服/,'一通接着一通，连缓口气的空当都没有。挂断以后，那股紧绷感还在吧。','如果方便，先摘一下耳机，喝口水。等准备好了再接下一通。'],
    [/装维|上门|埋怨/,'你已经跑了好几趟，还要接住对方的情绪，确实很委屈。','要不要先把卡住的环节写成一句话，找搭档一起看看？'],
    [/业绩|营业厅/,'离目标还有距离，每天看着数字，心里很难踏实。','先挑一件今天能完成的小事，其他的留到下一班再看。'],
    [/项目|丢单|政企/,'投入了那么多心力，没等到想要的结果，难免会失落。','等缓过来，可以先写下这次你做得最扎实的一件事。'],
    [/孩子|家人|抢修/,'一边是等着恢复的网络，一边是家人的期待，两边你都放不下。','给家人留一句具体的话，约一个你有把握留给他们的时间，好吗？'],
    [/开心|高兴|太好了/,'听见你这么说，我也跟着高兴。','想把这一刻收进心情花园吗？'],
    [/累|加班|休息/,'今天已经很耗力气了。这里可以慢一点。','如果愿意，给自己留一分钟，听听窗外的声音。'],
    [/委屈|难过|伤心/,'有些委屈说出来都很费劲。谢谢你愿意跟我讲。','先把最希望被理解的那句话写下来，不用急着发给任何人。'],
    [/烦|焦虑/,'心里有好多声音挤在一起，真的很难安静下来。','先挑出最让你挂心的一件事，其他事情先放一放。']
  ]
  const topic=scenarios.find(s=>s[0].test(text))
  let content=topic?.[1]||'我在听。你可以按自己的节奏慢慢说。'
  if(toolbox==='refer')content='可以先看看人工支持的说明。由你决定写什么、是否提交，聊天记录不会附上。'
  else if(toolbox==='garden')content='这一刻值得给自己留个记号。想写多少，由你决定。'
  else if(toolbox==='forest')content='给耳朵换个环境吧。可以听听风声，也可以随时停下。'
  else if(toolbox==='breath')content+=' 如果愿意，我们可以一起慢慢呼吸一分钟。'
  else if(mode===1)content+=topic?.[2]||'我们先从最想改变的一件事开始，好吗？'
  else content+=[' 你最想让我知道的是哪一部分？',' 当时，你希望身边的人怎么回应你？',' 还有什么想说的，我都在听。'][Math.floor(messages.length/2)%3]
  return {role:'assistant',content,tool:toolbox,engine:failed?'DeepSeek 未响应 · 本地引导':'本地引导'}
}
export const formatTime=(time:number)=>new Date(time).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false})
