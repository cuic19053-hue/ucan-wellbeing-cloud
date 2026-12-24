import { useEffect, useState } from 'react'
import { Activity, ArrowRight, ChartNoAxesCombined, Check, ClipboardList, LockKeyhole, RefreshCw, ShieldCheck } from 'lucide-react'
import { api, formatTime, type Team, type Ticket } from '../data'
import { Art, Rail, delay } from './Design'
import { Modal } from './Chat'
import type { SpaceProps } from './Spaces'

function Chart({team}:{team:Team}){
  const rates=team.counts.map(n=>Math.round(n/team.n*100))
  const [active,setActive]=useState(6)
  return <>
    <div className="readout" aria-live="polite">
      <strong key={team.id+'-'+active}>{rates[active]}<em>%</em></strong>
      <span>12 月 {active+17} 日<small>有效样本 {team.n} 人中有 {team.counts[active]} 人需要充电</small></span>
    </div>
    <div className="chart" role="group" aria-label="近七天需要充电的信号占比">
      {rates.map((rate,i)=><button key={i} aria-label={'12 月 '+(17+i)+' 日，'+rate+'%'} aria-pressed={active===i}
        onFocus={()=>setActive(i)} onClick={()=>setActive(i)} onPointerEnter={()=>setActive(i)}>
        <small>{rate}%</small><i style={{height:rate+'%',...delay(i)}}/><span>12.{17+i}</span>
      </button>)}
    </div>
  </>
}
export function Workbench({state,run,notify}:SpaceProps){
  const [tab,setTab]=useState(0)
  const [refreshing,setRefreshing]=useState(false)
  const [group,setGroup]=useState(0)
  const [draft,setDraft]=useState(false)
  const [approve,setApprove]=useState(false)
  const [queue,setQueue]=useState<Ticket[]>([])
  const [denied,setDenied]=useState('')
  const [handle,setHandle]=useState<Ticket|null>(null)
  const team=state.trend![group]
  const staff=state.role==='关怀专员'
  const fetchQueue=async()=>{
    try{setQueue(await api<Ticket[]>('queue'));setDenied('')}
    catch(e){setQueue([]);setDenied(e instanceof Error?e.message:'请求失败')}
    await run('state')
  }
  useEffect(()=>{setTab(0);setQueue([]);setDraft(false);setDenied('');setHandle(null)},[state.role])
  const refresh=async()=>{
    setRefreshing(true)
    if(tab===1&&staff)await fetchQueue()
    else if(await run('state'))notify('数据已刷新')
    setRefreshing(false)
  }
  const published=state.events.some(e=>e.team===team.name)
  return <main className="work">
    <div className="work-width">
      <header className="work-heading">
        <div><h2>关怀工作台</h2><p>本机演示 · 趋势为虚构样例，活动与转介来自本次运行</p></div>
        <button className="secondary" disabled={refreshing} onClick={refresh}><RefreshCw/>刷新数据</button>
      </header>
      <Rail kind="worktabs" active={tab} label="关怀管理">{[ChartNoAxesCombined,ClipboardList,Activity,ShieldCheck].map((Icon,i)=><button aria-current={tab===i?'page':undefined} className={tab===i?'active':''} key={i} onClick={()=>{setTab(i);if(i===1&&staff)void fetchQueue();else void run('state')}}><Icon/>{['团队趋势','授权转介','活动复盘','操作审计'][i]}</button>)}</Rail>
      <div className="work-content" key={tab}>
      {tab===0&&<div className="workgrid">
        <article><div className="row"><h3>需要充电的信号占比</h3><small>12 月 17 – 23 日</small></div>
          <div className="teams">{state.trend!.map((g,i)=><button aria-pressed={i===group} className={i===group?'picked':''} key={g.id} onClick={()=>{setGroup(i);setDraft(false)}}>{g.name}</button>)}</div>
          {team.hidden?<div className="empty"><Art name="lock"/> 样本少于 5 人，已隐藏整组趋势。</div>:<><Chart key={team.id} team={team}/><small>各日选择「需要充电」的人数 ÷ 当日有效样本 {team.n} 人。各日占比按整数展示。</small></>}
        </article>
        <article key={team.id} className="advice"><div className="row"><h3>关怀建议</h3><Art name="letter"/></div>{team.hidden?<p>样本不足，暂停生成建议。</p>:<>
          <p>{team.name}组最近一天有 {team.counts.at(-1)} 人选择「需要充电」，与首日相比{team.delta===0?'持平':(team.delta>0?'上升 ':'下降 ')+Math.abs(team.delta)+' 个百分点'}。</p>
          <details><summary>查看计算与匹配依据</summary><p>首尾计数之差除以 {team.n}，换算为百分点后取整。按岗位匹配{['短间隙呼吸','下班后的自然声','每日记录'][team.id]}。趋势不能说明原因，请人工核实安排。</p></details>
          {draft||published?<div className="draft" key={String(published)}><small>{published?'已发布至暖心驿站':'活动草案 · 面向全员'}</small><h3>{team.title}</h3><p>{team.description}</p></div>:null}
          {staff?(published?<button className="secondary" onClick={()=>setTab(2)}>查看复盘<ArrowRight/></button>:<button className="primary" onClick={()=>draft?setApprove(true):setDraft(true)}>{draft?'审核活动':'生成活动草案'}<ArrowRight/></button>):<small>部门负责人拥有只读权限。</small>}
        </>}</article>
      </div>}
      {tab===1&&<article><h3>授权转介</h3>
        {staff?<><p>仅显示员工主动确认的内容。受理为演示状态变更，不会联系真人。</p>
          {queue.length===0&&!denied&&<div className="empty"><Art name="letter"/>暂无已授权的请求。</div>}
          {queue.map(item=><section className="request" key={item.id}><div className="row"><strong>{item.when} · {formatTime(item.at)}</strong>
            {item.handled?<small><Check/> 已受理</small>:<button className="secondary" onClick={()=>setHandle(item)}>受理请求</button>}</div>
            <p>{item.summary}</p></section>)}</>:<><p>部门负责人无权阅读个人请求。可以发起一次服务端权限验证。</p><button className="primary" onClick={fetchQueue}><LockKeyhole/>验证访问权限</button></>}
          {denied&&<div className="hint" role="status">{denied}，请查看操作审计。</div>}
      </article>}
      {tab===2&&<article><h3>活动与响应</h3><p>本次演示已受理 {state.handled} 条有效请求，{state.average==null?'暂无首次受理耗时。':'平均首次受理耗时 '+state.average+' 秒。'}</p>
        {state.events.length===0?<div className="empty"><Art name="calendar"/>活动发布后，将在这里显示实际打开与参与次数。</div>:state.events.map(e=><div className="review" key={e.id}><b>{e.title}</b><span>打开 {e.opened} 次</span><span>参与 {e.joined} 次</span><span>参与率 {e.opened?Math.round(e.joined/e.opened*100)+'%':'—'}</span></div>)}
        <small>按浏览器会话对单个活动去重。参与指点击进入活动工具，参与率按参与数除以打开数计算。耗时按提交到受理计算，排除撤回项。</small>
      </article>}
      {tab===3&&<article><h3>操作审计</h3><p>{staff?'最近 100 次角色操作':'仅展示部门负责人相关操作'}，不含聊天原文、短笺或转介正文。</p>
        {state.audit?.map((entry,i)=><div className="review" key={i} style={delay(i)}><small>{formatTime(entry.at)}</small><span>{entry.role}</span><b>{entry.action}</b></div>)}</article>}
      </div>
    </div>
    {approve&&<Modal art="calendar" title="确认发布至暖心驿站？" close={()=>setApprove(false)}><p>所有演示员工均可看到活动「{team.title}」。不向外部系统发送消息。</p><button className="primary" onClick={async()=>{if(await run('publish',{team:team.id,approved:true})){setApprove(false);setDraft(false);notify('已发布至暖心驿站')}}}>确认发布</button></Modal>}
    {handle&&<Modal art="letter" title="确认受理这一条请求？" close={()=>setHandle(null)}><p>员工将在暖心驿站看到受理状态。</p><button className="primary" onClick={async()=>{if(await run('handle',{id:handle.id}))notify('已受理，员工可以在驿站查看进度');setHandle(null);await fetchQueue()}}>确认受理</button></Modal>}
  </main>
}
