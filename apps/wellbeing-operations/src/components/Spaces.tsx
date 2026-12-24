import { useEffect, useState, useRef } from 'react'
import { ArrowRight, Check, ChevronLeft, ChevronRight, CircleCheck, Clock3, HeartHandshake, LockKeyhole, Pause, Play, RefreshCw, RotateCcw, Sprout, Trash2, Wind } from 'lucide-react'
import { Art, PageHeading, Levels, delay } from './Design'
import { formatTime, mask, signals, tools, type EventItem, type State, type Tool } from '../data'
import { Modal } from './Chat'

export type Run=(route:string,body?:unknown)=>Promise<boolean>
export type SpaceProps={state:State,run:Run,notify:(s:string)=>void}
const soundNames=['林间微风','窗外小雨','潮起潮落']
export function useSound(notify:(s:string)=>void):[string,(s:string)=>void]{
  const [sound,setTrack]=useState('')
  const ref=useRef<AudioContext|null>(null)
  const stop=()=>{void ref.current?.close();ref.current=null}
  useEffect(()=>stop,[])
  function play(name:string){
    stop()
    setTrack(name)
    if(!name)return
    try{
      const ctx=new AudioContext()
      ref.current=ctx
      void ctx.resume()
      const rain=name===soundNames[1],sea=name===soundNames[2]
      const buffer=ctx.createBuffer(2,ctx.sampleRate*8,ctx.sampleRate)
      for(let ch=0;ch<2;ch++){
        const array=buffer.getChannelData(ch)
        for(let i=0;i<array.length;i++)array[i]=(Math.random()*2-1)*(rain?(.65+Math.random()**32*4):.9)
      }
      const noise=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),lfo=ctx.createOscillator(),depth=ctx.createGain()
      noise.buffer=buffer;noise.loop=true
      filter.type='lowpass';filter.frequency.value=rain?3100:sea?730:460
      lfo.frequency.value=sea?.098:.18
      depth.gain.value=sea?.13:rain?.012:.047
      gain.gain.value=rain?.089:.165
      lfo.connect(depth).connect(gain.gain)
      noise.connect(filter).connect(gain).connect(ctx.destination)
      noise.start();lfo.start()
      if(!rain&&!sea){
        const song=()=>{
          if(ref.current!==ctx)return
          const at=ctx.currentTime
          for(let k=0;k<3;k++){
            const bird=ctx.createOscillator(),volume=ctx.createGain(),start=at+k*.16
            bird.frequency.setValueAtTime(1580+k*110,start)
            bird.frequency.exponentialRampToValueAtTime(2520-k*150,start+.09)
            volume.gain.setValueAtTime(0,start)
            volume.gain.linearRampToValueAtTime(.011,start+.025)
            volume.gain.exponentialRampToValueAtTime(.00001,start+.15)
            bird.connect(volume).connect(ctx.destination)
            bird.start(start);bird.stop(start+.16)
          }
          window.setTimeout(song,4500+Math.random()*5000)
        }
        window.setTimeout(song,800)
      }
    }catch{stop();setTrack('');notify('当前浏览器无法播放声音')}
  }
  return [sound,play]
}

type Entry={signal:number,note:string}
const storageKey='wellbeing.garden.v2'
const dateKey=(d:Date)=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
function loadEntries():Record<string,Entry>{
  try{return JSON.parse(localStorage.getItem(storageKey)||'{}')||{}}catch{return {}}
}
const flowers=['flower','sprout','moon','heart'] as const
function bloom(i:number){ return <Art name={flowers[i]}/> }
export function Garden({notify}:{notify:(text:string)=>void}){
  const today=new Date()
  const [date,setDate]=useState(today)
  const [entries,setEntries]=useState(loadEntries)
  const key=dateKey(date)
  const [draft,setDraft]=useState<Entry>(entries[key]||{signal:-1,note:''})
  const [remove,setRemove]=useState(false)
  const [stamp,setStamp]=useState(0)
  const [flip,setFlip]=useState(1)
  const recorded=Object.keys(entries).sort()
  const saved=entries[key]?.signal===draft.signal&&entries[key]?.note===draft.note
  const month=date.getMonth(),year=date.getFullYear()
  const first=(new Date(year,month,1).getDay()+6)%7
  const last=new Date(year,month+1,0).getDate()
  const select=(day:Date)=>{setFlip(day<date?-1:1);setStamp(0);setDate(day);setDraft(entries[dateKey(day)]||{signal:-1,note:''})}
  const save=(deleting=false)=>{
    const next={...entries}
    if(deleting)delete next[key]
    else next[key]=draft
    try{localStorage.setItem(storageKey,JSON.stringify(next));setEntries(next)}
    catch{notify('浏览器未允许保存，请检查本地存储设置');return}
    if(deleting){setRemove(false);setDraft({signal:-1,note:''})}
    if(deleting)notify('已删除这一天的记录')
    else setStamp(v=>v+1)
  }
  return <section className="space garden">
    <PageHeading title="心情花园" icon="flower" extra={<small><LockKeyhole/>仅本机可见</small>}>每一种心情，都值得在这里有个位置。</PageHeading>
    <div className="calendar">
      <div className="row calendar-head">
        <div>
          <button className="icon" aria-label="上个月" onClick={()=>select(new Date(year,month-1,1))}><ChevronLeft/></button>
          <strong aria-live="polite">{year} 年 {month+1} 月</strong>
          <button className="icon" aria-label="下个月" disabled={month===today.getMonth()&&year===today.getFullYear()} onClick={()=>select(new Date(year,month+1,1))}><ChevronRight/></button>
        </div>
        <button className="back-today" onClick={()=>select(today)}>回到今天</button>
      </div>
      <div className={'days '+(flip<0?'previous':'')} key={year+'-'+month}>{Array.from('一二三四五六日').map(w=><span key={w}>{w}</span>)}
        {Array.from({length:first},(_,i)=><span key={i}/>)}
        {Array.from({length:last},(_,i)=>{
          const d=new Date(year,month,i+1),item=entries[dateKey(d)],selected=dateKey(d)===key
          return <button key={'day'+i} className={selected?'chosen':''} aria-pressed={selected} aria-current={dateKey(d)===dateKey(today)?'date':undefined} aria-label={dateKey(d)+(item?signals[item.signal]:'')} disabled={d>today} onClick={()=>select(d)}>
            {item?<span key={selected?stamp:0} className={selected&&stamp?'stamp':''}>{bloom(item.signal)}<sup>{i+1}</sup></span>:i+1}
          </button>
        })}
      </div>
      <div className="row growth"><span><Sprout/>已记录 {recorded.length} 天</span>
        <div>{recorded.length?recorded.slice(-8).map(k=><span key={k}>{bloom(entries[k].signal)}</span>):'记下一天，种下一颗心情种子'}</div>
      </div>
    </div>
    <div className="row"><h3>{dateKey(today)===key?'今天':(month+1)+' 月 '+date.getDate()+' 日'}的心情信号</h3>{entries[key]&&<button className="danger" onClick={()=>setRemove(true)}><Trash2/>删除记录</button>}</div>
    <div className="signals">{signals.map((s,i)=><button key={s} style={delay(i)} aria-pressed={i===draft.signal} className={i===draft.signal?'picked':''} onClick={()=>setDraft({...draft,signal:i})}>
      {bloom(i)}{s}<span className="pick-check">{i===draft.signal&&<Check/>}</span>
    </button>)}</div>
    <div className="note"><textarea aria-label="心情短笺" value={draft.note} onChange={e=>setDraft({...draft,note:e.target.value})} maxLength={180} placeholder="留一句话给自己（选填）" rows={2}/><small>{draft.note.length} / 180</small></div>
    <div className="row save-row"><small>共用电脑请及时删除私人记录</small><button className="primary" disabled={draft.signal<0||saved} onClick={()=>save()}><Check/><span role="status">{saved?'已保存':entries[key]?'保存修改':'保存心情'}</span></button></div>
    {remove&&<Modal title="删除这一天的记录？" close={()=>setRemove(false)}><p>这一天的信号和短笺会从本机移除。</p><button className="primary" onClick={()=>save(true)}>确认删除</button></Modal>}
  </section>
}

export function Relax({autoplay,pulse,sound,setSound}:{autoplay:boolean,pulse:(v:number)=>void,sound:string,setSound:(s:string)=>void}){
  const [playing,setPlaying]=useState(autoplay)
  const [time,setTime]=useState(0)
  const elapsed=useRef(0)
  const cycle=time%10
  const scale=cycle<4?cycle/4:1-(cycle-4)/6
  const done=time>=60
  const instruction=done?'练习完成':!playing?(time>0?'已暂停':'准备好了吗'):cycle<4?'慢慢吸气':'轻轻呼气'
  useEffect(()=>{
    if(!playing){pulse(-1);return}
    const start=performance.now()-elapsed.current*1000
    const id=window.setInterval(()=>{
      const now=Math.min(60,(performance.now()-start)/1000)
      elapsed.current=now;setTime(now)
      const c=now%10
      pulse(c<4?c/4:1-(c-4)/6)
      if(now>=60)setPlaying(false)
    },80)
    return ()=>{clearInterval(id);pulse(-1)}
  },[playing,pulse])
  const restart=()=>{elapsed.current=0;setTime(0);setPlaying(false)}
  return <section className="space relax">
    <PageHeading title="放松空间" icon="pinwheel" extra={<small><Wind/>一分钟呼吸</small>}>跟着光圈慢慢呼吸，按舒服的节奏来，随时可以停下。</PageHeading>
    <div className={'breathing'+(playing?' active':'')}>
      {[0,1,2].map(i=><div aria-hidden="true" className={'vista'+(Math.max(0,soundNames.indexOf(sound))===i?' visible':'')} key={i} style={{backgroundPosition:'center '+[0,50,100][i]+'%'}}/>)}
      <div className="orb">
        <div className="halos" style={{transform:'scale('+(1+scale*.26)+')'}}><i/><i/><i/></div>
        <div className="timer">
          <svg className="dial" viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="48" fill="none" stroke="#ffffffca" strokeWidth="1.3"/>
            <circle cx="50" cy="50" r="48" pathLength="60" strokeDasharray="60" strokeDashoffset={60-time} strokeLinecap="round" fill="none" stroke="#ed6862" strokeWidth="1.5"/>
          </svg>
          <strong>{instruction}</strong><span>{time<1?'01:00':'00:'+String(Math.ceil(60-time)).padStart(2,'0')}</span>
        </div>
      </div>
      <div className="player"><button className="primary" onClick={()=>{if(done)restart();setPlaying(!playing)}}>{playing?<Pause/>:<Play/>}{playing?'暂停':done?'再来一次':time?'继续':'开始练习'}</button><button className="icon" aria-label="重新计时" onClick={restart}><RotateCcw/></button></div>
    </div>
    <div className="row"><h3>让喜欢的声音陪着你</h3>{sound&&<button className="muted" onClick={()=>setSound('')}>关闭声音</button>}</div>
    <div className="tracks">{(['trees','rain','wave'] as const).map((name,i)=><button key={i} style={delay(i)} aria-pressed={sound===soundNames[i]} onClick={()=>setSound(sound===soundNames[i]?'':soundNames[i])}><Art name={name}/>{soundNames[i]}{sound===soundNames[i]?<Levels/>:<Play/>}</button>)}</div>
    <small>环境声可在其他页面继续播放。点击同一声音即可关闭。</small>
  </section>
}

export function Support({run,done,close}:{run:Run,done:()=>void,close:()=>void}){
  const [summary,setSummary]=useState('最近工作压力有些大，希望有专员听我聊聊。')
  const [when,setWhen]=useState('下午')
  const [agreed,setAgreed]=useState(false)
  const [preview,setPreview]=useState(false)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  async function submit(){
    setBusy(true)
    if(await run('request',{summary,when,consent:agreed})){close();done()}
    else setError('未能提交，请检查信息后再试。')
    setBusy(false)
  }
  return <Modal art="letter" title={preview?'确认分享内容':'申请人工支持'} close={close}>
    <div className={'progress-steps'+(preview?' preview':'')} aria-label={preview?'第二步，确认授权':'第一步，填写摘要'}><i/><i/></div>
    <div className="hint"><HeartHandshake/>仅供流程演示，不会联系真实专员。请勿填写姓名、工号、联系方式或客户信息。</div>
    {preview?<><h3>关怀专员会看到</h3><blockquote>{summary}<br/>希望联系时段 · {when}</blockquote><label className="agree"><input type="checkbox" checked={agreed} onChange={e=>setAgreed(e.target.checked)}/>我同意分享上述内容和提交时间，不附带聊天记录。</label>
      {error&&<p>{error}</p>}<div className="modal-buttons"><button className="secondary" disabled={busy} onClick={()=>{setPreview(false);setAgreed(false)}}>返回编辑</button><button disabled={!agreed||busy} className="primary" onClick={submit}>{busy?'正在提交…':'确认并提交'}</button></div></>:<>
      <h3>想让专员知道什么？</h3><textarea aria-label="支持摘要" maxLength={180} rows={4} value={summary} onChange={e=>setSummary(e.target.value)}/>
      {summary!==mask(summary)&&<p className="red">请先移除可能识别身份的信息。</p>}
      <h3>希望联系的时段</h3><div className="times">{['上午','下午','晚间'].map(t=><button aria-pressed={when===t} className={when===t?'picked':''} key={t} onClick={()=>setWhen(t)}>{t}</button>)}</div>
      <button className="primary" disabled={!summary.trim()||summary!==mask(summary)} onClick={()=>setPreview(true)}>预览分享内容<ArrowRight/></button>
    </>}
  </Modal>
}

export function Station({state,run,act,notify}:SpaceProps&{act:(tool:Tool)=>void}){
  const [withdraw,setWithdraw]=useState('')
  const [detail,setDetail]=useState<EventItem|null>(null)
  return <section className="space station">
    <PageHeading title="暖心驿站" icon="heart" extra={<button className="muted" onClick={async()=>{if(await run('state'))notify('已更新请求和活动')}}><RefreshCw/>刷新</button>}>有些事，可以找人一起面对。</PageHeading>
    <div className="support"><div><h3>想找个人聊一聊？</h3><p>只分享你愿意说的部分，聊天记录留在这里。</p>
      <button className="primary" onClick={()=>act('refer')}>申请人工支持<ArrowRight/></button></div><Art name="letter"/></div>
    <small>当前为模拟转介，无实时值守。如遇紧急情况，请立即寻求当地紧急服务。</small>
    {state.requests.length>0&&<><h3>我的请求</h3>{state.requests.map(q=><div className="request" key={q.id}>
      <div className="row"><strong key={String(q.revoked||q.handled)} className={q.revoked?'revoked':q.handled?'handled':'waiting'}>{q.revoked?'已撤回':q.handled?'专员已受理':'等待专员受理'}</strong>{!q.revoked&&<button className="muted" onClick={()=>setWithdraw(q.id)}>撤回授权</button>}</div>
      {!q.revoked&&<p>{q.summary}</p>}<small>{formatTime(q.at)} · {q.when}</small>
    </div>)}</>}
    <h3>关怀活动</h3>
    {state.events.map(event=><button className="resource" key={event.id} onClick={async()=>{if(await run('engage',{id:event.id}))setDetail(event)}}><Art name="calendar"/><span>{event.title}<small>{event.attended?'已参与':'查看活动'} · 面向全员</small></span><ChevronRight/></button>)}
    {state.events.length===0&&<div className="empty"><Art name="calendar"/>目前没有新活动。可以先试试下面的小练习。</div>}
    <h3>随时可用的小练习</h3>
    {([['breath','下班前，给自己一分钟','pinwheel'],['forest','听听风吹过树梢','trees'],['garden','写下一件今天的小事','journal']] as const).map(([tool,label,art],i)=><button key={tool} style={delay(i)} className="resource" onClick={()=>act(tool)}><Art name={art}/><span>{label}</span><ChevronRight/></button>)}
    {withdraw&&<Modal title="撤回这条授权？" close={()=>setWithdraw('')}><p>撤回后，专员再次查询时将看不到摘要。撤回无法消除对方已经读过的内容。</p><button className="primary" onClick={async()=>{if(await run('withdraw',{id:withdraw})){notify('已撤回授权');setWithdraw('')}}}>确认撤回</button></Modal>}
    {detail&&<Modal art="calendar" title={detail.title} close={()=>setDetail(null)}><p>{detail.description}</p><div className="hint"><Clock3/>打开和参与各计一次。活动统计不包含私人记录。</div><button className="primary" onClick={async()=>{if(await run('engage',{id:detail.id,join:true}))act(detail.tool)}}><CircleCheck/>{tools[detail.tool]}</button></Modal>}
  </section>
}
