import { useEffect, useMemo, useRef, useState } from 'react'
import { apiGet, apiPost } from './api'
import { reportPortalProgress } from './portal'
import WellbeingCloud from './WellbeingCloud'
import './wellbeing-workspace.css'

type MetricKey = 'rhythm' | 'recovery' | 'resource'
type QueueFilter = 'all' | 'attention' | 'following' | 'logged'
type SignalTone = 'amber' | 'blue' | 'green'
type DutyView = 'overview' | 'queue' | 'audit'

type Group = {
  id: string
  name: string
  area: string
  size: number
  updated: string
  status: '稳定' | '需留意' | '已跟进'
}

type Signal = {
  id: string
  groupId: string
  title: string
  category: string
  tone: SignalTone
  priority: '优先' | '关注' | '观察'
  value: string
  comparison: string
  summary: string
  trigger: string
  nextStep: string
  recommendation: string
  owner: string
  due: string
  evidence: string[]
}

type ApiGroup = Partial<Group> & { id: string }
type ApiSignal = Partial<Signal> & { id: string; groupId: string; handled?: boolean; resourceTouched?: string[] }
type ResourceTouchMap = Record<string, string[]>
type AuditItem = { id: string; time: string; text: string }
type WellbeingActionPayload = { signal?: ApiSignal; audit?: AuditItem[]; resourceTouched?: string[] }

function normalizeGroup(item: ApiGroup): Group {
  return {
    id: item.id,
    name: item.name ?? '未命名群组',
    area: item.area ?? '未标注区域',
    size: item.size ?? 0,
    updated: item.updated ?? '刚刚',
    status: item.status ?? '稳定',
  }
}

function normalizeSignal(item: ApiSignal): Signal {
  return {
    id: item.id,
    groupId: item.groupId,
    title: item.title ?? '待确认群体信号',
    category: item.category ?? '群体趋势',
    tone: item.tone ?? 'blue',
    priority: item.priority ?? '观察',
    value: item.value ?? '--',
    comparison: item.comparison ?? '暂无对比数据',
    summary: item.summary ?? '接口未返回系统摘要，请人工复核。',
    trigger: item.trigger ?? '待补充识别条件',
    nextStep: item.nextStep ?? '请值班人员确认下一步动作。',
    recommendation: item.recommendation ?? '系统暂未返回建议动作。',
    owner: item.owner ?? '员工关怀值班席',
    due: item.due ?? '待确认',
    evidence: item.evidence ?? [],
  }
}

const groups: Group[] = [
  { id: 'delivery-east', name: '客户交付一部', area: '郑州 · 交付中心', size: 42, updated: '刚刚', status: '需留意' },
  { id: 'enterprise-support', name: '政企支撑二组', area: '郑州 · 政企线', size: 36, updated: '6 分钟前', status: '稳定' },
  { id: 'service-center', name: '营业服务中心', area: '洛阳 · 营业线', size: 58, updated: '12 分钟前', status: '已跟进' },
]

const signals: Signal[] = [
  {
    id: 'signal-021', groupId: 'delivery-east', title: '晚间工作节奏连续抬高', category: '工作节奏', tone: 'amber', priority: '优先', value: '42%', comparison: '+11% 对比上周',
    summary: '最近三天，群体在 19:00 后提交交付反馈的占比持续上升。', trigger: '连续 3 天超过群体基线', nextStep: '请值班人员确认是否存在集中交付或排班变化。',
    recommendation: '班前沟通中提醒负责人重新检查晚间任务分布，向团队推送节奏调整建议。', owner: '员工关怀值班席', due: '今天 17:30 前',
    evidence: ['晚间提交占比 42%，群体基线为 31%', '同一群组连续 3 天出现上升', '当前群体规模 42 人，满足匿名展示阈值'],
  },
  {
    id: 'signal-018', groupId: 'delivery-east', title: '恢复感受进入观察区间', category: '恢复感受', tone: 'blue', priority: '关注', value: '58.4', comparison: '-6.2 对比上周',
    summary: '群体自评中的恢复感受下降，变化集中在周四至周五。', trigger: '连续 2 个采样窗口低于基线', nextStep: '先提供恢复类资源，不直接下结论。',
    recommendation: '在团队频道发布短时休息、工作节奏调整和咨询预约入口，保留自愿选择。', owner: '员工关怀值班席', due: '明天 10:00 前',
    evidence: ['本周聚合值 58.4，群体基线为 64.6', '变化来自 2 个连续采样窗口', '系统未保留个人分数或原始表达'],
  },
  {
    id: 'signal-032', groupId: 'enterprise-support', title: '支持资源触达率回落', category: '资源触达', tone: 'blue', priority: '关注', value: '48%', comparison: '-9% 对比上周',
    summary: '本周资源打开率低于前一周期，建议检查入口是否仍然容易找到。', trigger: '触达率低于群体基线 8 个百分点', nextStep: '调整资源入口位置，并在例会上说明可用支持。',
    recommendation: '将“工作节奏调整建议”置顶 48 小时，班组长在例会上口头补充一次。', owner: '政企支撑值班席', due: '周一 09:30 前',
    evidence: ['资源触达率 48%，上周为 57%', '主要下降出现在移动端入口', '显示范围为群体聚合，不追踪个人点击轨迹'],
  },
  {
    id: 'signal-044', groupId: 'service-center', title: '团队状态回到稳定区间', category: '群体趋势', tone: 'green', priority: '观察', value: '64.8', comparison: '+4.1 对比上周',
    summary: '营业服务中心的群体趋势已经回稳，当前更适合维持轻量支持。', trigger: '连续 2 天回到群体基线附近', nextStep: '保留资源入口，暂不增加人工打扰。',
    recommendation: '继续保留匿名反馈入口，下一值班周期复查趋势即可。', owner: '员工关怀值班席', due: '下个值班周期',
    evidence: ['当前聚合值 64.8，回到基线 ±5 区间', '近两日趋势平稳', '仅保留群体变化，不对个人做推断'],
  },
]

const trendData: Record<string, Record<MetricKey, number[]>> = {
  'delivery-east': { rhythm: [34, 35, 38, 41, 43, 42, 42], recovery: [68, 66, 64, 61, 59, 57, 58], resource: [54, 55, 56, 55, 53, 51, 52] },
  'enterprise-support': { rhythm: [31, 30, 32, 31, 33, 32, 31], recovery: [63, 64, 64, 63, 65, 64, 65], resource: [56, 55, 54, 52, 50, 49, 48] },
  'service-center': { rhythm: [39, 41, 40, 38, 37, 36, 36], recovery: [59, 58, 59, 61, 62, 64, 65], resource: [58, 59, 60, 61, 62, 63, 64] },
}

const metricLabels: Record<MetricKey, { label: string; unit: string; description: string; color: string }> = {
  rhythm: { label: '工作节奏', unit: '%', description: '晚间提交与加班时段反馈占比', color: '#c97943' },
  recovery: { label: '恢复感受', unit: '', description: '群体自评的恢复状态聚合值', color: '#3b7c82' },
  resource: { label: '资源触达', unit: '%', description: '支持资源被打开或预约的占比', color: '#6c8d6a' },
}

function MiniIcon({ name, size = 18 }: { name: 'lock' | 'users' | 'arrow' | 'chevron' | 'check' | 'clock' | 'flag' | 'refresh' | 'close' | 'note' | 'shield' | 'filter' | 'dots'; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }
  const paths = {
    lock: <><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></>,
    users: <><circle cx="9" cy="9" r="3" /><circle cx="17" cy="10" r="2.5" /><path d="M3.5 19c.7-3 2.5-4.5 5.5-4.5s4.8 1.5 5.5 4.5M15 15c2.6 0 4.3 1.1 5 3.5" /></>,
    arrow: <><path d="M5 12h13" /><path d="m13 6 6 6-6 6" /></>,
    chevron: <path d="m8 10 4 4 4-4" />,
    check: <path d="m5 12.5 4.1 4L19 7" />,
    clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.5 2" /></>,
    flag: <><path d="M6 20V4" /><path d="M6 5c3-2 6 2 12 0v9c-6 2-9-2-12 0" /></>,
    refresh: <><path d="M20 11a8 8 0 0 0-14.8-3L3 11" /><path d="M3 5v6h6" /><path d="M4 13a8 8 0 0 0 14.8 3L21 13" /><path d="M21 19v-6h-6" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    note: <><path d="M5 4h14v16H5z" /><path d="M8 8h8M8 12h8M8 16h5" /></>,
    shield: <><path d="M12 3.2 19 6v5.2c0 4.7-3 8.1-7 9.6-4-1.5-7-4.9-7-9.6V6z" /><path d="m9 12 2 2 4-4" /></>,
    filter: <><path d="M4 6h16M7 12h10M10 18h4" /></>,
    dots: <><circle cx="6" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="18" cy="12" r="1" fill="currentColor" stroke="none" /></>,
  }
  return <svg {...common}>{paths[name]}</svg>
}

function TrendChart({ values, metric, selectedDay, onSelectDay }: { values: number[]; metric: MetricKey; selectedDay: number; onSelectDay: (day: number) => void }) {
  const chart = metricLabels[metric]
  const points = values.map((value, index) => ({ x: 22 + index * 96, y: 184 - value * 1.42, value }))
  const line = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ')
  const area = `${line} L 598 184 L 22 184 Z`
  return <div className="ww-trend-plot">
    <div className="ww-y-axis"><span>80</span><span>60</span><span>40</span><span>20</span><span>0</span></div>
    <svg className="ww-chart" viewBox="0 0 620 214" preserveAspectRatio="none" role="img" aria-label={`${chart.label}七日趋势`}>
      <defs><linearGradient id={`ww-fill-${metric}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={chart.color} stopOpacity=".24" /><stop offset="1" stopColor={chart.color} stopOpacity="0" /></linearGradient></defs>
      {[34, 71, 108, 145, 184].map(y => <line key={y} x1="22" x2="598" y1={y} y2={y} className="ww-grid-line" />)}
      <path d={area} fill={`url(#ww-fill-${metric})`} />
      <path d={line} fill="none" stroke={chart.color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {points.map((point, index) => <g key={index} className="ww-chart-point" role="button" tabIndex={0} aria-label={`查看周${index + 1}趋势，${point.value}${chart.unit}`} onClick={() => onSelectDay(index)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelectDay(index) } }}>
        <circle cx={point.x} cy={point.y} r={index === selectedDay ? 7 : 4} fill={index === selectedDay ? '#fbfaf6' : chart.color} stroke={chart.color} strokeWidth={index === selectedDay ? 3 : 0} />
        <title>{`周${index + 1} ${point.value}${chart.unit}`}</title>
      </g>)}
    </svg>
    <div className="ww-x-axis">{['周一', '周二', '周三', '周四', '周五', '周六', '今天'].map((day, index) => <button className={index === selectedDay ? 'active' : ''} key={day} onClick={() => onSelectDay(index)}>{day}</button>)}</div>
  </div>
}

export default function WellbeingWorkspaceV2() {
  const [groupData, setGroupData] = useState<Group[]>(groups)
  const [signalData, setSignalData] = useState<Signal[]>(signals)
  const [trendDataState, setTrendDataState] = useState(trendData)
  const [activeGroupId, setActiveGroupId] = useState(groups[0].id)
  const [selectedSignalId, setSelectedSignalId] = useState(signals[0].id)
  const [metric, setMetric] = useState<MetricKey>('rhythm')
  const [selectedDay, setSelectedDay] = useState(6)
  const [queueFilter, setQueueFilter] = useState<QueueFilter>('all')
  const [activeView, setActiveView] = useState<DutyView>('overview')
  const [handled, setHandled] = useState<Record<string, boolean>>({})
  const [resourceTouched, setResourceTouched] = useState<ResourceTouchMap>({})
  const [actionOpen, setActionOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [reading, setReading] = useState(false)
  const [groupLoading, setGroupLoading] = useState(false)
  const [resourceSaving, setResourceSaving] = useState<string | null>(null)
  const [lastRead, setLastRead] = useState('刚刚')
  const [audit, setAudit] = useState<AuditItem[]>([])
  const [feedback, setFeedback] = useState('')
  const [apiLoading, setApiLoading] = useState(true)
  const [apiError, setApiError] = useState('')
  const requestSequence = useRef(0)
  const feedbackTimer = useRef<number | null>(null)

  useEffect(() => {
    if (!actionOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !confirming) setActionOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [actionOpen, confirming])

  const notify = (message: string) => {
    if (feedbackTimer.current !== null) window.clearTimeout(feedbackTimer.current)
    setFeedback(message)
    feedbackTimer.current = window.setTimeout(() => {
      setFeedback('')
      feedbackTimer.current = null
    }, 2600)
  }

  useEffect(() => () => {
    if (feedbackTimer.current !== null) window.clearTimeout(feedbackTimer.current)
  }, [])

  const applySignalPayload = (payload: ApiSignal[], groupId: string) => {
    const nextSignals = payload.map(normalizeSignal)
    setSignalData(current => [...current.filter(signal => signal.groupId !== groupId), ...nextSignals])
    setHandled(current => {
      const next = { ...current }
      payload.forEach(signal => {
        if (typeof signal.handled === 'boolean') next[signal.id] = signal.handled
      })
      return next
    })
    setResourceTouched(current => {
      const next = { ...current }
      payload.forEach(signal => {
        if (signal.resourceTouched) next[signal.id] = [...new Set(signal.resourceTouched)]
      })
      return next
    })
    const firstSignal = nextSignals[0]
    if (firstSignal) setSelectedSignalId(firstSignal.id)
  }

  const loadSignalsForGroup = async (groupId: string, notifyOnError = true) => {
    const requestId = ++requestSequence.current
    setGroupLoading(true)
    try {
      const payload = await apiGet<ApiSignal[]>(`/api/wellbeing/signals?groupId=${encodeURIComponent(groupId)}`)
      if (requestId !== requestSequence.current) return
      applySignalPayload(payload, groupId)
      setApiError('')
      return true
    } catch (error) {
      if (requestId !== requestSequence.current) return false
      const fallback = signals.filter(signal => signal.groupId === groupId)
      setSignalData(current => [...current.filter(signal => signal.groupId !== groupId), ...fallback])
      if (fallback[0]) setSelectedSignalId(fallback[0].id)
      setApiError(error instanceof Error ? error.message : '关怀信号 API 暂不可用')
      if (notifyOnError) notify('关怀信号 API 暂不可用，已切换到本地固定数据。')
      return false
    } finally {
      if (requestId === requestSequence.current) setGroupLoading(false)
    }
  }

  const loadTrendForGroup = async (groupId: string) => {
    try {
      const payload = await apiGet<Partial<Record<MetricKey, number[]>>>(`/api/wellbeing/trends?groupId=${encodeURIComponent(groupId)}`)
      setTrendDataState(current => ({ ...current, [groupId]: { ...current[groupId], ...payload } }))
      return true
    } catch {
      return false
    }
  }

  const loadAudit = async () => {
    try {
      const payload = await apiGet<AuditItem[]>('/api/wellbeing/audit')
      setAudit(payload.slice(0, 4))
    } catch {
      // Keep the local placeholder when the audit endpoint is unavailable.
    }
  }

  useEffect(() => {
    let active = true

    const loadInitialSnapshot = async () => {
      setApiLoading(true)
      let nextGroups = groups
      try {
        const payload = await apiGet<ApiGroup[]>('/api/wellbeing/groups')
        nextGroups = payload.map(normalizeGroup)
        if (active) {
          setGroupData(nextGroups)
          setApiError('')
        }
      } catch (error) {
        if (active) {
          setApiError(error instanceof Error ? error.message : '关怀群组 API 暂不可用')
          notify('关怀群组 API 暂不可用，已切换到本地固定数据。')
        }
      }

      const targetGroupId = nextGroups.find(group => group.id === activeGroupId)?.id ?? nextGroups[0]?.id ?? groups[0].id
      if (active) setActiveGroupId(targetGroupId)
      await loadSignalsForGroup(targetGroupId, true)
      await loadTrendForGroup(targetGroupId)
      await loadAudit()
      if (active) setApiLoading(false)
    }

    void loadInitialSnapshot()
    return () => { active = false }
  }, [])

  const activeGroup = groupData.find(group => group.id === activeGroupId) ?? groupData[0] ?? groups[0]
  const groupSignals = signalData.filter(signal => signal.groupId === activeGroup.id)
  const visibleSignals = useMemo(() => groupSignals.filter(signal => {
    if (queueFilter === 'attention') return signal.priority === '优先'
    if (queueFilter === 'following') return handled[signal.id]
    if (queueFilter === 'logged') return handled[signal.id]
    return true
  }), [groupSignals, queueFilter, handled])
  const activeSignal = visibleSignals.find(signal => signal.id === selectedSignalId) ?? visibleSignals[0] ?? groupSignals[0] ?? signals.find(signal => signal.groupId === activeGroup.id) ?? signals[0]
  const hasVisibleSignal = visibleSignals.length > 0
  useEffect(() => {
    if (!hasVisibleSignal) {
      setActionOpen(false)
      return
    }
    if (!visibleSignals.some(signal => signal.id === selectedSignalId)) setSelectedSignalId(visibleSignals[0].id)
  }, [hasVisibleSignal, selectedSignalId, visibleSignals])

  const switchGroup = (groupId: string) => {
    const group = groupData.find(item => item.id === groupId) ?? groups.find(item => item.id === groupId) ?? groups[0]
    setActiveGroupId(group.id)
    const firstSignal = signalData.find(signal => signal.groupId === group.id) ?? signals.find(signal => signal.groupId === group.id)
    if (firstSignal) setSelectedSignalId(firstSignal.id)
    setQueueFilter('all')
    setSelectedDay(6)
    reportPortalProgress('wellbeing', 0)
    notify(`已切换至 ${group.name}，趋势与值班队列已同步。`)
    void loadSignalsForGroup(group.id)
    void loadTrendForGroup(group.id)
  }

  const focusDutyView = (view: DutyView) => {
    setActiveView(view)
    if (view !== 'overview') setQueueFilter('all')
    reportPortalProgress('wellbeing', view === 'overview' ? 0 : view === 'queue' ? 1 : 3)
    const target = view === 'overview' ? '.ww-trend-card' : view === 'queue' ? '.ww-queue-card' : '.ww-audit-card'
    const message = view === 'overview' ? '已定位群体趋势。' : view === 'queue' ? '已定位待确认的群体信号。' : '已定位本次值班留痕。'
    window.setTimeout(() => document.querySelector(target)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 40)
    notify(message)
  }

  const refreshSnapshot = async () => {
    if (reading) return
    setReading(true)
    notify('正在重建近 7 日群体快照…')
    let nextGroupId = activeGroup.id
    try {
      const payload = await apiGet<ApiGroup[]>('/api/wellbeing/groups')
      const nextGroups = payload.map(normalizeGroup)
      setGroupData(nextGroups)
      nextGroupId = nextGroups.find(group => group.id === activeGroup.id)?.id ?? nextGroups[0]?.id ?? activeGroup.id
      setActiveGroupId(nextGroupId)
      const signalsLoaded = await loadSignalsForGroup(nextGroupId, false)
      if (!signalsLoaded) throw new Error('关怀信号 API 暂不可用')
      await loadTrendForGroup(nextGroupId)
      await loadAudit()
      setApiError('')
      setLastRead('刚刚')
      notify('群体快照已从 API 更新，匿名边界仍然生效。')
    } catch (error) {
      setApiError(error instanceof Error ? error.message : '关怀快照 API 暂不可用')
      setLastRead('刚刚')
      notify('快照 API 暂不可用，已保留本地固定数据。')
    } finally {
      setReading(false)
    }
  }

  useEffect(() => {
    const handlePortalAction = (event: Event) => {
      const detail = (event as CustomEvent<{ work?: string }>).detail
      if (detail?.work !== 'wellbeing') return
      setQueueFilter('all')
      setMetric('rhythm')
      setActiveView('overview')
      reportPortalProgress('wellbeing', 0)
      window.setTimeout(() => document.querySelector('.ww-trend-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 40)
      notify('小通已定位匿名群体趋势，个人边界仍保持开启。')
    }
    window.addEventListener('portal-assistant-action', handlePortalAction)
    return () => window.removeEventListener('portal-assistant-action', handlePortalAction)
  }, [])

  useEffect(() => {
    const handlePortalStep = (event: Event) => {
      const detail = (event as CustomEvent<{ work?: string; step?: number }>).detail
      if (detail?.work !== 'wellbeing' || typeof detail.step !== 'number') return
      const scrollTo = (selector: string) => window.setTimeout(() => document.querySelector(selector)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 40)
      if (detail.step === 0) {
        setMetric('rhythm')
        setActiveView('overview')
        reportPortalProgress('wellbeing', 0)
        scrollTo('.ww-trend-card')
        notify('已进入聚合阶段，当前只展示匿名群体趋势。')
      }
      if (detail.step === 1) {
        setQueueFilter('attention')
        setActiveView('queue')
        reportPortalProgress('wellbeing', 1)
        scrollTo('.ww-queue-card')
        notify('已进入判断阶段，优先信号已筛出。')
      }
      if (detail.step === 2) {
        setActiveView('queue')
        if (hasVisibleSignal) setActionOpen(true)
        reportPortalProgress('wellbeing', 2)
        scrollTo('.ww-detail-card')
        notify(hasVisibleSignal ? '已进入支持阶段，请确认一次群体支持动作。' : '当前没有可确认的群体信号。')
      }
      if (detail.step === 3) {
        setActiveView('audit')
        reportPortalProgress('wellbeing', 3)
        scrollTo('.ww-audit-card')
        notify('已进入留痕阶段，值班动作会写入本次会话。')
      }
    }
    window.addEventListener('portal-workflow-step', handlePortalStep)
    return () => window.removeEventListener('portal-workflow-step', handlePortalStep)
  }, [hasVisibleSignal])

  const confirmAction = async () => {
    if (confirming || Boolean(handled[activeSignal.id])) return
    setConfirming(true)
    reportPortalProgress('wellbeing', 2)
    try {
      const payload = await apiPost<WellbeingActionPayload>(`/api/wellbeing/signals/${encodeURIComponent(activeSignal.id)}/actions`, { type: 'confirm' })
      setApiError('')
      setHandled(current => ({ ...current, [activeSignal.id]: true }))
      setSignalData(current => current.map(signal => signal.id === activeSignal.id ? signal : signal))
      if (payload.audit) setAudit(payload.audit.slice(0, 4))
      setConfirming(false)
      setActionOpen(false)
      reportPortalProgress('wellbeing', 3)
      notify('支持动作已同步到 API，值班留痕已写入。')
    } catch (error) {
      const now = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
      setApiError(error instanceof Error ? error.message : '关怀动作 API 暂不可用')
      setHandled(current => ({ ...current, [activeSignal.id]: true }))
      setAudit(current => [{ id: `${activeSignal.id}-${now}`, time: now, text: `已确认「${activeSignal.nextStep}」` }, ...current].slice(0, 4))
      setConfirming(false)
      setActionOpen(false)
      reportPortalProgress('wellbeing', 3)
      notify('API 写入失败，支持动作已保存在本地演示会话。')
    }
  }

  const activeResourceTouched = resourceTouched[activeSignal.id] ?? []

  const toggleResource = async (resource: string) => {
    if (activeResourceTouched.includes(resource) || resourceSaving) return
    setResourceSaving(resource)
    reportPortalProgress('wellbeing', 2)
    try {
      const payload = await apiPost<WellbeingActionPayload>(`/api/wellbeing/signals/${encodeURIComponent(activeSignal.id)}/actions`, { type: 'resource', resource })
      setApiError('')
      const returned = payload.resourceTouched?.filter(item => item.startsWith(`${activeSignal.id}:`)).map(item => item.slice(activeSignal.id.length + 1)) ?? []
      setResourceTouched(current => ({ ...current, [activeSignal.id]: [...new Set([...(current[activeSignal.id] ?? []), resource, ...returned])] }))
      reportPortalProgress('wellbeing', 3)
      notify(`资源触达已同步到 API：${resource}`)
    } catch (error) {
      setApiError(error instanceof Error ? error.message : '关怀资源 API 暂不可用')
      setResourceTouched(current => ({ ...current, [activeSignal.id]: [...new Set([...(current[activeSignal.id] ?? []), resource])] }))
      reportPortalProgress('wellbeing', 3)
      notify(`API 写入失败，已在本地记录资源触达：${resource}`)
    } finally {
      setResourceSaving(null)
    }
  }

  const metricValue = trendDataState[activeGroup.id]?.[metric]?.[selectedDay] ?? trendDataState[groups[0].id][metric][selectedDay]
  const currentHandled = Boolean(handled[activeSignal.id])
  const queueCount = signalData.filter(signal => signal.priority === '优先' && !handled[signal.id]).length

  const selectMetric = (nextMetric: MetricKey) => {
    setMetric(nextMetric)
    reportPortalProgress('wellbeing', 0)
  }

  const selectQueueFilter = (nextFilter: QueueFilter) => {
    setQueueFilter(nextFilter)
    setActiveView('queue')
    reportPortalProgress('wellbeing', 1)
  }

  const selectSignal = (signalId: string) => {
    setSelectedSignalId(signalId)
    setActiveView('queue')
    reportPortalProgress('wellbeing', 1)
  }

  const selectDay = (day: number) => {
    setSelectedDay(day)
    reportPortalProgress('wellbeing', 0)
  }

  const openAction = () => {
    setActionOpen(true)
    reportPortalProgress('wellbeing', 2)
  }

  return <div className="wellbeing-workspace">
    <div className="ww-frame">
      <aside className="ww-sidebar">
        <div className="ww-side-label">值班视角</div>
        <div className="ww-side-views">
          <button type="button" className={`ww-rail-item ${activeView === 'overview' ? 'active' : ''}`} aria-pressed={activeView === 'overview'} onClick={() => focusDutyView('overview')}><span><MiniIcon name="users" size={17} /></span><div><strong>群体总览</strong><small>{groupData.length} 个匿名群组</small></div></button>
          <button type="button" className={`ww-rail-item ${activeView === 'queue' ? 'active' : ''}`} aria-pressed={activeView === 'queue'} onClick={() => focusDutyView('queue')}><span><MiniIcon name="flag" size={17} /></span><div><strong>关怀队列</strong><small>{queueCount} 条待确认</small></div><b>{queueCount}</b></button>
          <button type="button" className={`ww-rail-item ${activeView === 'audit' ? 'active' : ''}`} aria-pressed={activeView === 'audit'} onClick={() => focusDutyView('audit')}><span><MiniIcon name="note" size={17} /></span><div><strong>值班留痕</strong><small>{audit.length || 12} 条记录</small></div></button>
        </div>
        <div className="ww-side-rule" />
        <div className="ww-side-label">匿名群组 <span>≥ 30 人</span></div>
        <div className="ww-group-list">{groupData.map(group => <button key={group.id} className={`ww-group-item ${activeGroup.id === group.id ? 'active' : ''}`} onClick={() => switchGroup(group.id)}><span className={`ww-group-dot ${group.status === '需留意' ? 'attention' : group.status === '已跟进' ? 'followed' : ''}`} /><div><strong>{group.name}</strong><small>{group.area} · {group.size} 人</small></div><em>{group.status === '需留意' ? '!' : '·'}</em></button>)}</div>
        <div className="ww-boundary-card"><div className="ww-boundary-head"><MiniIcon name="shield" size={16} /><strong>边界守则</strong></div><p>只呈现群体变化，不展示个人身份、原始表达和个人排名。</p><div className="ww-boundary-rule"><span>最小群体</span><b>30 人</b></div><div className="ww-boundary-rule"><span>留痕对象</span><b>值班动作</b></div></div>
      </aside>

      <main className="ww-main">
        <div className="ww-page-head"><div className="ww-page-copy"><span className="ww-kicker">员工关怀 / 匿名群体值班</span><h1>先看变化，<em>再决定怎么关怀。</em></h1><p>值班席只接收群体信号，支持动作需要人工确认后才会产生记录。</p><div className="ww-context-line"><span>值班日期 <b>2026.12.21 · 周一</b></span><span>数据窗口 <b>近 7 日</b></span><span className={`ww-live ${apiError ? 'is-error' : ''}`}><i />{apiLoading || groupLoading || reading ? 'API 同步中' : apiError ? 'API 失败 · 本地会话' : 'API 已连接'}</span><span className="ww-privacy"><MiniIcon name="lock" size={14} />匿名边界已开启</span></div></div><div className="ww-head-actions"><span className="ww-read-time">上次读取 <b>{lastRead}</b></span><button className="ww-primary-button" onClick={refreshSnapshot} disabled={reading}><MiniIcon name="refresh" size={15} />{reading ? '正在聚合…' : '刷新群体快照'}</button></div></div>

        <WellbeingCloud group={activeGroup} signal={activeSignal} handled={currentHandled} resourceCount={activeResourceTouched.length} />

        <section className="ww-overview-strip" aria-label="群体概览">
          <div className="ww-overview-intro"><span>今日值班</span><strong>聚合概览</strong><small>不进入个人档案</small></div>
          <div className="ww-overview-stat"><span>监测群组</span><strong>03</strong><small>均满足匿名阈值</small></div>
          <div className="ww-overview-stat warn"><span>待值班确认</span><strong>{String(queueCount).padStart(2, '0')}</strong><small>需要人工判断</small></div>
          <div className="ww-overview-stat good"><span>本周资源触达</span><strong>64<span>%</span></strong><small>较上周 +6%</small></div>
          <div className="ww-overview-stat safe"><span>个人数据展示</span><strong>0</strong><small>已按边界过滤</small></div>
        </section>

        <div className="ww-grid">
          <div className="ww-primary-column">
            <section className="ww-card ww-trend-card">
              <div className="ww-card-head"><div><span className="ww-card-label">群体趋势 / {activeGroup.name}</span><h2>这一周，团队发生了什么变化？</h2><p>{activeGroup.area} · {activeGroup.size} 人匿名聚合 · 更新于 {activeGroup.updated}</p></div><div className="ww-metric-switcher">{(Object.keys(metricLabels) as MetricKey[]).map(key => <button key={key} className={metric === key ? 'active' : ''} onClick={() => selectMetric(key)}>{metricLabels[key].label}</button>)}</div></div>
              <div className="ww-trend-summary"><div className="ww-trend-number"><span>{metricLabels[metric].label}</span><strong>{metricValue}{metricLabels[metric].unit}</strong><small><i className={metric === 'recovery' ? 'down' : 'up'} />{metric === 'recovery' ? '较上周需要关注' : '在可观察范围内'}</small></div><div className="ww-trend-description"><span className="ww-color-key" style={{ background: metricLabels[metric].color }} />{metricLabels[metric].description}<b>{['12.15', '12.16', '12.17', '12.18', '12.19', '12.20', '12.21'][selectedDay]}</b></div></div>
              <TrendChart values={trendDataState[activeGroup.id]?.[metric] ?? trendDataState[groups[0].id][metric]} metric={metric} selectedDay={selectedDay} onSelectDay={selectDay} />
              <div className="ww-chart-note"><MiniIcon name="shield" size={15} /><span>趋势为匿名聚合结果，人数不足阈值时自动隐藏。点击日期可查看当天摘要。</span><button onClick={() => selectMetric('resource')}>查看资源触达 <MiniIcon name="arrow" size={14} /></button></div>
            </section>

            <section className="ww-card ww-queue-card">
              <div className="ww-card-head ww-queue-head"><div><span className="ww-card-label">值班队列 / 需要人判断</span><h2>群体信号</h2></div><div className="ww-queue-controls"><div className="ww-filter-group"><MiniIcon name="filter" size={14} />{([{ key: 'all', label: '全部' }, { key: 'attention', label: '优先' }, { key: 'following', label: '已跟进' }] as Array<{ key: QueueFilter; label: string }>).map(item => <button key={item.key} className={queueFilter === item.key ? 'active' : ''} onClick={() => selectQueueFilter(item.key)}>{item.label}</button>)}</div></div></div>
              <div className="ww-queue-list">{visibleSignals.map(signal => { const done = Boolean(handled[signal.id]); return <button key={signal.id} className={`ww-signal-row ${selectedSignalId === signal.id ? 'selected' : ''} ${done ? 'done' : ''}`} onClick={() => selectSignal(signal.id)}><span className={`ww-signal-mark ${signal.tone}`}><MiniIcon name={done ? 'check' : signal.priority === '优先' ? 'flag' : 'clock'} size={16} /></span><span className="ww-signal-main"><span><b>{signal.category}</b><i />{groupData.find(group => group.id === signal.groupId)?.name}</span><strong>{signal.title}</strong><small>{signal.summary}</small></span><span className="ww-signal-reading"><strong>{signal.value}</strong><small>{signal.comparison}</small></span><span className={`ww-priority ${done ? 'done' : signal.tone}`}>{done ? '已留痕' : signal.priority}</span><MiniIcon name="chevron" size={16} /></button> })}</div>
              {visibleSignals.length === 0 && <div className="ww-empty-queue"><MiniIcon name="check" size={18} /><strong>当前筛选下没有队列项</strong><span>切换筛选条件查看其他群体信号。</span></div>}
              <div className="ww-queue-foot"><span><i />每条信号都经过匿名阈值过滤</span><span>共 {visibleSignals.length} 条</span></div>
            </section>
          </div>

          <aside className="ww-inspector">
            {!hasVisibleSignal ? <section className="ww-card ww-empty-inspector"><MiniIcon name="shield" size={22} /><strong>当前筛选没有可查看信号</strong><span>{queueFilter === 'following' ? '已跟进队列暂时没有新的可查看信号。' : '切换筛选条件后，详情和支持动作会重新开放。'}</span><button onClick={() => setQueueFilter('all')}>返回全部信号</button></section> : <>
            <section className="ww-card ww-detail-card">
              <div className="ww-detail-head"><div><span className="ww-card-label">信号详情 / {activeSignal.id.replace('signal-', 'CARE-')}</span><h2>{activeSignal.title}</h2></div><span className={`ww-detail-status ${currentHandled ? 'logged' : activeSignal.tone}`}><i />{currentHandled ? '已留痕' : '待确认'}</span></div>
              <div className="ww-detail-context"><span className="ww-context-avatar"><MiniIcon name="users" size={19} /></span><div><strong>{activeGroup.name}</strong><small>匿名群体 · {activeGroup.size} 人 · {activeGroup.area}</small></div><button aria-label="回到当前群组队列" onClick={() => { setQueueFilter('all'); notify('已回到当前群组的全部信号。') }}><MiniIcon name="chevron" size={16} /></button></div>
              <div className="ww-reading-block"><div><span>当前信号</span><strong>{activeSignal.value}</strong><small>{activeSignal.comparison}</small></div><div><span>识别条件</span><strong>{activeSignal.trigger}</strong><small>规则已满足</small></div></div>
              <div className="ww-detail-summary"><span className="ww-summary-label">系统摘要</span><p>{activeSignal.summary}</p></div>
              <div className="ww-evidence"><div className="ww-subhead"><span>可核对依据</span><small>{activeSignal.evidence.length} 项</small></div>{activeSignal.evidence.map((item, index) => <div className="ww-evidence-row" key={item}><b>{String(index + 1).padStart(2, '0')}</b><span>{item}</span><MiniIcon name="check" size={14} /></div>)}</div>
              <div className="ww-next-step"><span className="ww-summary-label">建议先做</span><strong>{activeSignal.nextStep}</strong><small>系统只提供建议，是否触达由值班人员决定。</small></div>
              {!currentHandled ? <button className="ww-confirm-button" onClick={openAction}>确认支持动作 <MiniIcon name="arrow" size={16} /></button> : <div className="ww-confirmed"><span><MiniIcon name="check" size={15} /></span><div><strong>值班动作已留痕</strong><small>已确认 · {audit.find(item => item.id.startsWith(activeSignal.id))?.time ?? '刚刚'}</small></div><button onClick={openAction}>查看动作</button></div>}
            </section>

            <section className="ww-card ww-support-card"><div className="ww-card-head"><div><span className="ww-card-label">支持资源 / 轻量触达</span><h2>给团队的选择</h2></div><MiniIcon name="arrow" size={16} /></div><p>将资源放到团队容易看到的位置，让员工自行选择是否使用。</p><div className="ww-resource-list">{['工作节奏调整建议', '恢复与休息小贴士', '企业咨询预约入口'].map((resource, index) => { const touched = activeResourceTouched.includes(resource); return <button key={resource} className={touched ? 'touched' : ''} onClick={() => { void toggleResource(resource) }} disabled={resourceSaving === resource}><span>{String(index + 1).padStart(2, '0')}</span><strong>{resourceSaving === resource ? '正在记录…' : touched ? `已记录 · ${resource}` : resource}</strong><MiniIcon name={touched ? 'check' : 'arrow'} size={14} /></button> })}</div><div className="ww-resource-foot"><MiniIcon name={activeResourceTouched.length ? 'check' : 'lock'} size={14} />{activeResourceTouched.length ? `已记录 ${activeResourceTouched.length} 项资源触达` : '点击资源后，记录一次群体触达'}</div></section>

            <section className="ww-card ww-audit-card"><div className="ww-card-head"><div><span className="ww-card-label">值班留痕 / 本次会话</span><h2>最近动作</h2></div><span className="ww-audit-count">{audit.length || 12} 条</span></div>{audit.length === 0 ? <div className="ww-audit-placeholder"><span>02:14</span><p>上一班已确认 1 条工作节奏建议</p><small>只记录值班动作，不记录员工身份</small></div> : <div className="ww-audit-list">{audit.map(item => <div key={item.id}><span>{item.time}</span><p>{item.text}</p><MiniIcon name="check" size={14} /></div>)}</div>}</section>
            </>}
          </aside>
        </div>
      </main>
    </div>

    {actionOpen && <div className="ww-modal-backdrop" role="presentation" onClick={() => { if (!confirming) setActionOpen(false) }}><section className="ww-action-modal" role="dialog" aria-modal="true" aria-labelledby="ww-action-title" onClick={event => event.stopPropagation()}><div className="ww-modal-head"><div><span className="ww-card-label">人工确认 / {activeSignal.id.replace('signal-', 'CARE-')}</span><h2 id="ww-action-title">{currentHandled ? '查看已留痕动作' : '确认一次群体支持动作'}</h2></div><button className="ww-modal-close" onClick={() => { if (!confirming) setActionOpen(false) }} aria-label="关闭"><MiniIcon name="close" size={18} /></button></div><div className="ww-modal-signal"><span className={`ww-signal-mark ${activeSignal.tone}`}><MiniIcon name={currentHandled ? 'check' : 'flag'} size={16} /></span><div><strong>{activeSignal.title}</strong><p>{activeSignal.recommendation}</p></div></div><div className={`ww-modal-choice ${currentHandled ? 'logged' : ''}`}><span className="ww-summary-label">{currentHandled ? '当前留痕结果' : '确认后将记录'}</span><strong>{currentHandled ? `已确认「${activeSignal.nextStep}」` : activeSignal.nextStep}</strong><small>记录对象为值班动作和群体信号编号，不包含个人信息。</small></div><div className="ww-modal-actions">{currentHandled ? <button className="ww-secondary-button" onClick={() => setActionOpen(false)}>关闭</button> : <><button className="ww-secondary-button" onClick={() => setActionOpen(false)} disabled={confirming}>暂不处理</button><button className="ww-confirm-button" onClick={confirmAction} disabled={confirming}>{confirming ? '正在写入留痕…' : '确认并留下记录'} {!confirming && <MiniIcon name="check" size={16} />}</button></>}</div></section></div>}
    {feedback && <div className="ww-feedback" role="status" aria-live="polite"><MiniIcon name="check" size={14} />{feedback}</div>}
  </div>
}
