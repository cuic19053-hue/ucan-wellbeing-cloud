import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowLeft, ChevronRight, Flower2, Headphones, HeartHandshake, LayoutGrid, LockKeyhole, MessageCircleHeart, ShieldCheck } from 'lucide-react'
import { Art, Rail } from './components/Design'
import { Chat, Modal } from './components/Chat'
import { Scene } from './components/Scene'
import { api, blank, roles, type Page, type Popup, type Role, type Tool } from './data'
import type { Pose } from './character'
import { Garden, Relax, Station, Support, useSound } from './components/Spaces'
import { Workbench } from './components/Workbench'

const tabs=[['暖心陪伴',MessageCircleHeart],['心情花园',Flower2],['放松空间',Headphones],['暖心驿站',HeartHandshake]] as const
export default function App(){
  const [page,setPage]=useState<Page>('暖心陪伴')
  const [popup,setPopup]=useState<Popup>(null)
  const [state,setState]=useState(blank)
  const [pose,setPose]=useState<Pose>('idle')
  const [toast,setToast]=useState('')
  const timer=useRef(0)
  const notify=(message:string)=>{setToast(message);clearTimeout(timer.current);timer.current=window.setTimeout(()=>setToast(''),3200)}
  const [sound,setSound]=useSound(notify)
  const [breath,setBreath]=useState(-1)
  const [autoplay,setAutoplay]=useState(false)
  const [direction,setDirection]=useState(1)
  const current=tabs.findIndex(([name])=>name===page)
  const staff=state.role!==roles[0]
  const close=()=>setPopup(null)
  const go=(next:Page)=>{
    if(next!==page)setDirection(tabs.findIndex(([name])=>name===next)>current?1:-1)
    setPage(next);setPose('idle');setAutoplay(false);setBreath(-1)
    if(next==='暖心驿站')void run('state')
  }
  const run=async(route:string,body?:unknown)=>{
    try{const result=await api(route,body);setState(result);return true}
    catch(e){notify(e instanceof Error?e.message:'请求失败，请重试');return false}
  }
  useEffect(()=>{void run('state');return ()=>clearTimeout(timer.current)},[])
  const switchTo=async(role:Role)=>{
    if(await run('role',{role})){
      close();setSound('');go('暖心陪伴')
    }
  }
  const act=(tool:Tool)=>{
    if(tool==='refer')setPopup('support')
    if(tool==='garden')go('心情花园')
    if(tool==='breath'||tool==='forest'){
      go('放松空间')
      if(tool==='breath')setAutoplay(true)
      else setSound('林间微风')
    }
  }
  return <div className="app" style={{'--direction':direction} as CSSProperties}>
    <header className="mast">
      <button className="brand" onClick={()=>staff?void switchTo('员工'):go('暖心陪伴')}><img src="/unicom.png" alt=""/><div className="unicom">中国联通<small>China Unicom</small></div><i/>心安护航</button>
      {!staff&&<Rail active={current} kind="nav" label="员工关爱">{tabs.map(([name,Icon])=><button key={name} aria-current={page===name?'page':undefined} onClick={()=>{if(page!==name)go(name)}}><Icon/>{name}{name==='暖心驿站'&&state.events.some(e=>!e.attended)&&<b/>}</button>)}</Rail>}
      <div className="access">{staff?<><button onClick={()=>setPopup('switch')}><LayoutGrid/>{state.role}</button><button onClick={()=>switchTo('员工')}><ArrowLeft/>返回员工端</button></>:<button onClick={()=>setPopup('switch')}><LayoutGrid/>关怀工作台<ChevronRight/></button>}</div>
    </header>
    {staff?<Workbench state={state} run={run} notify={notify}/>:<main className={'workspace '+(page!=='暖心陪伴'?'other':'')}>
      <Scene pose={breath>=0?'breathe':page==='暖心陪伴'?pose:'idle'} breath={Math.max(0,breath)} sound={sound} setSound={setSound} page={current} notify={notify}/>
      <div className="right">
        <svg className="window-light" viewBox="0 0 400 300" aria-hidden="true">
          <g fill="currentColor">
            <path d="M411 5Q347 54 169 163Q330 60 411 10ZM344 51Q290 67 227 47Q297 62 344 46ZM302 83Q269 146 260 195Q280 131 310 77Z"/>
            <path d="M273 59Q246 22 178 22Q209 68 273 59ZM298 60Q228 54 205 99Q271 91 298 60ZM362 37Q351 108 315 124Q308 68 362 37ZM291 101Q252 133 253 193Q289 165 291 101ZM231 123Q159 118 126 172Q187 168 231 123ZM206 144Q198 198 142 216Q150 171 206 144ZM380 23Q333 22 307-6Q360-14 380 23ZM268 180Q270 240 219 271Q217 224 268 180Z"/>
          </g>
        </svg>
        <div hidden={page!=='暖心陪伴'} className="chat-slot"><Chat online={state.online} pose={setPose} act={act} notify={notify} privacy={()=>setPopup('privacy')}/></div>
        {page==='心情花园'&&<Garden notify={notify}/>}
        {page==='放松空间'&&<Relax autoplay={autoplay} pulse={setBreath} sound={sound} setSound={setSound}/>}
        {page==='暖心驿站'&&<Station state={state} run={run} act={act} notify={notify}/>}
      </div>
    </main>}
    {popup==='switch'&&<Modal title="关怀工作台" art="heart" close={close}>
      <p>选择演示角色。切换到工作台将清空当前页面的私人对话，心情花园仍保留在这台设备上。</p>
      {roles.slice(1).map((r,i)=><button className="role" key={r} onClick={()=>switchTo(r)}><Art name={i?'journal':'letter'}/><span><b>{r}</b><small>{i?'查看匿名趋势与活动统计':'受理授权请求，审核和发布关怀活动'}</small></span><ChevronRight/></button>)}
      <small>本机演练环境，角色切换用于展示权限边界。</small>
    </Modal>}
    {popup==='privacy'&&<Modal title="你说的话，谁能看到？" close={close}>
      <h3><LockKeyhole/>陪伴对话</h3><p>本页只在内存中保存聊天。使用 DeepSeek 时，当前对话会经本机服务发送至 DeepSeek，供其生成回复。选择本地引导时仅匹配浏览器里的情境脚本。回复仅作陪伴参考。</p>
      <h3><Flower2/>私人花园</h3><p>只在本浏览器存储你主动保存的记录，共用设备请及时删除。它们不会进入团队统计。</p>
      <h3><ShieldCheck/>人工支持</h3><p>关怀专员仅看到你确认提交的摘要、时段和处理状态。工作台演示数据为虚构样例，不接入真实员工系统。</p><button className="primary" onClick={close}>知道了</button>
    </Modal>}
    {popup==='support'&&<Support close={close} run={run} done={()=>{go('暖心驿站');notify('已提交演示请求，可随时撤回授权')}}/>}
    {toast&&<div className="toast" key={toast} role="status"><span className="toast-mark"/>{toast}</div>}
  </div>
}
