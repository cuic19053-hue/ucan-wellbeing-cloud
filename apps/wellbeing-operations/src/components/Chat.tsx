import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, AudioLines, Brain, Check, ChevronDown, CirclePlus, Ear, History, Leaf, LockKeyhole, Mic, PenLine, RefreshCw, Send, ShieldCheck, Square, Trash2, X } from 'lucide-react'
import { api, chooseTool, examples, mask, modes, moods, moodWords, newTalk, offline, tools, urgent, urgentReply, type Conversation, type Talk, type Tool } from '../data'
import { Avatar } from './Scene'
import { Art, Rail, delay, type Keepsake } from './Design'
import type { Pose } from '../character'

export function Modal({children,title,close,art='lock'}:{children:ReactNode,title:string,close:()=>void,art?:Keepsake}){
  const dialog=useRef<HTMLDialogElement>(null)
  useEffect(()=>{const el=dialog.current!;el.showModal();return ()=>el.close()},[])
  return <dialog ref={dialog} aria-label={title} onCancel={close} onClick={e=>{if(e.target===dialog.current)close()}}>
    <section className="modal"><div className="row"><h2><Art name={art}/>{title}</h2><button className="icon" aria-label="关闭" onClick={close}><X/></button></div>{children}</section>
  </dialog>
}
interface Props{online:boolean,act:(t:Tool)=>void,pose:(p:Pose)=>void,privacy:()=>void,notify:(text:string)=>void}
type Recognition={lang:string,processLocally:boolean,start:()=>void,abort:()=>void,onresult:(event:{results:{transcript:string}[][]})=>void,onerror:()=>void,onend:()=>void}
type Speech={new():Recognition,available?:(options:{langs:string[],processLocally:boolean})=>Promise<string>}
export function Chat({online,act,pose,privacy,notify}:Props){
  const [talks,setTalks]=useState<Conversation[]>([newTalk(1)])
  const [mode,setMode]=useState(0)
  const [input,setInput]=useState('')
  const [working,setWorking]=useState(false)
  const [topic,setTopic]=useState(false)
  const [popup,setPopup]=useState<'history'|'clear'|''>('')
  const [recording,setRecording]=useState(false)
  const recognition=useRef<Recognition|null>(null)
  const controller=useRef<AbortController|null>(null)
  const box=useRef<HTMLTextAreaElement>(null), log=useRef<HTMLDivElement>(null)
  const timer=useRef(0)
  const talk=talks[0]
  const {messages,engine}=talk
  const update=(changes:Partial<Conversation>)=>setTalks(all=>[{...all[0],...changes},...all.slice(1)])
  const stop=()=>{controller.current?.abort();controller.current=null;setWorking(false);pose('idle')}
  useEffect(()=>()=>{controller.current?.abort();recognition.current?.abort();clearTimeout(timer.current)},[])
  useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight},[messages,working])
  const reset=()=>{
    stop();clearTimeout(timer.current);setInput('');setTopic(false);setPopup('');setMode(0)
    recognition.current?.abort()
  }
  useEffect(()=>{if(online&&engine==='ask')update({engine:'deepseek'})},[online,engine])
  function newChat(){
    reset()
    setTalks([newTalk(Date.now()),...talks.filter(c=>c.messages.length)])
    box.current?.focus()
  }
  async function voice(){
    if(recording){recognition.current?.abort();return}
    const win=window as typeof window & {SpeechRecognition?:Speech,webkitSpeechRecognition?:Speech}
    const SR=win.SpeechRecognition||win.webkitSpeechRecognition
    const unavailable=()=>notify('浏览器暂不支持本机中文识别，请使用键盘或系统听写。')
    try{
      if(!SR?.available||await SR.available({langs:['zh-CN'],processLocally:true})!=='available')return unavailable()
      const mic=new SR()
      if(!('processLocally' in mic))return unavailable()
      mic.processLocally=true;mic.lang='zh-CN'
      mic.onresult=e=>{setInput(old=>(old+e.results[0][0].transcript).slice(0,600));box.current?.focus()}
      mic.onerror=unavailable;mic.onend=()=>setRecording(false)
      recognition.current=mic;mic.start();setRecording(true)
    }catch{unavailable()}
  }
  const choose=(value:string,reaction:Pose='listen')=>{
    setInput(value);box.current?.focus()
    clearTimeout(timer.current)
    pose(reaction)
    if(reaction!=='listen')timer.current=window.setTimeout(()=>pose(document.activeElement===box.current?'listen':'idle'),2600)
  }
  async function send(use=engine){
    const text=input.trim()
    if(!text||working)return
    const danger=urgent.test(text)
    const list:Talk[]=[...messages,{role:'user',content:text,urgent:danger}]
    const from=use===engine?talk.from:messages.length
    update({messages:list,engine:use,from})
    setInput('');setPopup('');setWorking(true);pose('listen');clearTimeout(timer.current)
    const handle=new AbortController()
    controller.current=handle
    let answer:Talk
    const intent=chooseTool(text,mode)
    const eligible=list.slice(from).filter(m=>!m.urgent&&(m.role==='user'||m.engine==='DeepSeek'))
    if(danger)answer=urgentReply
    else if(use==='deepseek'&&online){
      try{
        const recent=eligible.slice(-18).map(m=>({role:m.role,content:mask(m.content)}))
        const result=await api<{text:string,tool:Tool,model:string,urgent?:boolean}>('chat',{messages:recent,summary:talk.summary,mode,allow:true},handle.signal)
        answer=result.urgent?urgentReply:{role:'assistant',content:result.text,tool:intent==='none'?result.tool:intent,engine:'DeepSeek',model:result.model}
      }catch{answer=offline(list,mode,true)}
    }else{
      await new Promise(r=>setTimeout(r,420))
      answer=offline(list,mode)
    }
    if(handle.signal.aborted)return
    controller.current=null
        const summary=eligible.length>18&&!talk.summary?eligible.slice(0,-14).map(m=>m.role+'：'+mask(m.content)).join('\n').slice(0,1800):talk.summary
        update({messages:[...list,answer],summary})
    setWorking(false);pose(danger?'idle':'nod')
    timer.current=window.setTimeout(()=>pose('idle'),2000)
  }
  const close=()=>setPopup('')
  const selectEngine=()=>update({engine:engine==='deepseek'?'local':'deepseek',from:engine==='deepseek'?talk.from:messages.length})
  return <section className="chat">
    <header className="chat-head">
      <Avatar/>
      <div className="identity"><strong>联小暖</strong><span><i/>{working?'正在倾听':'在线陪伴'}</span></div>
      <div className="actions">
        <button title="本页会话" aria-label="本页会话" onClick={()=>setPopup('history')}><History/>会话记录</button>
        <button title="新对话" aria-label="新对话" onClick={newChat}><CirclePlus/>新对话</button>
      </div>
    </header>
    <div className={'stream '+(!messages.length?'intro':'')} ref={log}>
      {!messages.length?<div className="welcome">
        <h2>今天过得<span className="ink-line">怎么样</span>？<svg viewBox="0 0 60 54" fill="none" stroke="#ed9731" strokeWidth="3" strokeLinecap="round"><path d="M42 26c1 8-6 17-15 16C9 41 11 17 25 14c7-2 16 3 17 12Z" fill="#ffce63" stroke="none"/><path d="M27 3l1 6m17-1-5 6M53 24l-6 1M48 42l-6-4M30 47l1 5M13 45l4-5M3 32l6-2M9 12l6 5"/></svg></h2>
        <p>我是联小暖，今天也在这里陪你。<br/>工作里的小插曲，或是藏在心里的话，都可以慢慢说。</p>
        <div className="openers">
          <div className="row"><h3>{topic?'从今天的工作说起':'此刻的心情，更像哪一种？'}</h3><button className="muted" onClick={()=>setTopic(!topic)}><RefreshCw/>{topic?'换回心情':'换个话题'}</button></div>
          {topic?<div className="samples">{examples.map((e,i)=><button key={e} style={delay(i)} aria-pressed={e===input} onClick={()=>choose(e)}>{['客服投诉','装维受挫','业绩压力','项目丢单','抢修加班'][i]}<ArrowRight/></button>)}</div>:(
            <div className="moods" role="group" aria-label="选择此刻的心情">
              {moods.map((name,i)=>(
                <button
                  key={name}
                  style={delay(i)}
                  aria-pressed={input===moodWords[i]}
                  onClick={()=>choose(moodWords[i],(['joy','quiet','tired','upset','hurt'] as const)[i])}
                >
                  <span className="mood-paint" aria-hidden="true"><span className="knot-mood"/></span>
                  <span className="mood-label">{name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>:<div className="messages" role="log" aria-live="polite">
        {messages.map((m,i)=><div key={i} className={'message '+m.role+(m.urgent?' urgent':'')}>
          {m.role==='assistant'&&<Avatar/>}
          <div><div className="bubble">{m.content}</div>
          {m.tool&&m.tool!=='none'&&<button className="tool" onClick={()=>act(m.tool!)}><HandIcon type={m.tool}/>{tools[m.tool]}<ArrowRight/></button>}
          {m.engine&&<small title={m.model}>{m.engine}</small>}</div></div>)}
        {working&&<div className="message assistant"><Avatar/><div className="bubble thinking">在听你说<span aria-hidden="true"><i/><i/><i/></span></div></div>}
      </div>}
    </div>
    <div className="compose">
      <Rail kind="modes" active={mode} label="陪伴方式">{[Ear,Brain,Leaf].map((Icon,i)=><button key={i} className={mode===i?'selected':''} aria-pressed={mode===i} onClick={()=>{setMode(i);if(i===2&&!input&&!messages.length)choose('想放松一会儿，陪我慢慢呼吸吧。')}}><Icon/>{modes[i]}</button>)}</Rail>
      <div className="editor">
        <textarea ref={box} aria-label="和联小暖说说话" maxLength={1600} rows={2} value={input} placeholder={['在这里，想说什么都可以…','我们一起想想，有什么困扰着你？','说说你想怎么放松…'][mode]} onFocus={()=>{if(!working)pose('listen')}} onBlur={()=>{if(!working)pose('idle')}} onChange={e=>{setInput(e.target.value.slice(0,1600));pose('listen')}} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void send()}}}/>
        <div className="editor-tools"><button className="engine" disabled={working} onClick={selectEngine}><AudioLines/>{!online||engine==='local'?'本地引导':'DeepSeek'}<ChevronDown/></button>
          <button className={'icon '+(recording?'red':'')} disabled={working} title="本机语音输入" aria-label="本机语音输入" onClick={voice}><Mic/></button>
          <button aria-label={working?'停止生成':'发送'} className="send" disabled={!working&&!input.trim()} onClick={()=>working?stop():void send()}>{working?<Square/>:<Send/>}{working?'停止':'发送'}</button>
        </div>
      </div>
      <button className="footnote" onClick={privacy}><LockKeyhole/>对话不会进入关怀工作台<span/>隐私说明</button>
    </div>
    {popup==='history'&&<Modal title="本页会话" art="journal" close={close}>
      <p>刷新或关闭网页后，对话会从页面内存中清除。</p>
      {talks.filter(t=>t.messages.length).length===0?<div className="empty">还没有对话，随时可以开始。</div>:<>{talks.filter(t=>t.messages.length).map(t=><button key={t.id} className="history" onClick={()=>{reset();setTalks([t,...talks.filter(o=>o.id!==t.id&&o.messages.length)])}}><PenLine/>{t.messages[0].content.slice(0,22)}{talk.id===t.id&&<Check/>}</button>)}<button className="danger" onClick={()=>setPopup('clear')}><Trash2/>清空全部会话</button></>}
    </Modal>}
    {popup==='clear'&&<Modal title="清空全部会话？" close={close}><p>清空后无法恢复。个人心情记录和已提交的支持请求不受影响。</p><button className="primary" onClick={()=>{reset();setTalks([newTalk(Date.now())])}}>确认清空</button></Modal>}
  </section>
}
function HandIcon({type}:{type:Tool}){return type==='refer'?<ShieldCheck/>:<Leaf/>}
