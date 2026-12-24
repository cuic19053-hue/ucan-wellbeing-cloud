import { useEffect, useState } from 'react'
import { apiGet } from './api'
import WellbeingWorkspaceV2 from './WellbeingWorkspaceV2'

type WorkKey = 'time' | 'training' | 'document' | 'wellbeing'
type ProcessState = 'idle' | 'loading' | 'result' | 'evidence' | 'done'
type IconName = 'arrow' | 'clock' | 'activity' | 'shield' | 'file' | 'brain' | 'check' | 'chevron' | 'play' | 'message' | 'spark' | 'lock' | 'users' | 'target' | 'download' | 'close' | 'alert'
type PortalStep = { label: string; detail: string }

const works: Array<{ key: WorkKey; path: string; short: string; title: string; subtitle: string; caption: string; icon: IconName }> = [
  { key: 'wellbeing', path: '/wellbeing-cloud', short: '关怀值班', title: '员工状态与关怀系统', subtitle: '独立作品入口 · 可直接演示', caption: '关怀值班 / AI 业务应用', icon: 'clock' },
]

const portalSteps: Record<WorkKey, PortalStep[]> = {
  time: [{ label: '发现', detail: '识别临期工单' }, { label: '判断', detail: '读取时限与责任链' }, { label: '行动', detail: '确认督办动作' }, { label: '留痕', detail: '回写闭环轨迹' }],
  training: [{ label: '进入', detail: '读取客户画像' }, { label: '陪练', detail: '完成三轮对话' }, { label: '判读', detail: '抽取业务字段' }, { label: '复盘', detail: '生成训练记录' }],
  document: [{ label: '载入', detail: '锁定双份文件' }, { label: '比对', detail: '逐条建立证据' }, { label: '处理', detail: '保留人工判断' }, { label: '导出', detail: '生成质检报告' }],
  wellbeing: [{ label: '聚合', detail: '读取群体趋势' }, { label: '判断', detail: '确认匿名信号' }, { label: '支持', detail: '选择轻量触达' }, { label: '留痕', detail: '记录值班动作' }],
}

function Icon({ name, size = 18, strokeWidth = 1.7 }: { name: IconName; size?: number; strokeWidth?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }
  const paths: Record<IconName, React.ReactNode> = {
    arrow: <><path d="M5 12h13" /><path d="m13 6 6 6-6 6" /></>,
    clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.5 2" /></>,
    activity: <><path d="M3 12h4l2.3-6 4.1 12 2.4-6H21" /></>,
    shield: <><path d="M12 3.2 19 6v5.2c0 4.7-3 8.1-7 9.6-4-1.5-7-4.9-7-9.6V6l7-2.8Z" /><path d="m9 12 2 2 4-4" /></>,
    file: <><path d="M6 3.5h8l4 4V20.5H6z" /><path d="M14 3.5v4h4M9 12h6M9 16h6" /></>,
    brain: <><path d="M9.2 4.2A3.2 3.2 0 0 0 6 7.4v.4a3.2 3.2 0 0 0-1.5 5.8A3.2 3.2 0 0 0 8 18.7h.7" /><path d="M14.8 4.2A3.2 3.2 0 0 1 18 7.4v.4a3.2 3.2 0 0 1 1.5 5.8 3.2 3.2 0 0 1-3.5 5.1h-.7" /><path d="M12 4v16M8.5 9.3h3.5M12 14.2h3.5" /></>,
    check: <path d="m5 12.5 4.1 4L19 7" />,
    chevron: <path d="m8 10 4 4 4-4" />,
    play: <path d="m9 5 10 7-10 7V5Z" />,
    message: <><path d="M5 5.5h14v10H9l-4 3v-13Z" /><path d="M8 9h8M8 12h5" /></>,
    spark: <><path d="m12 3 1.4 5.6L19 10l-5.6 1.4L12 17l-1.4-5.6L5 10l5.6-1.4L12 3Z" /><path d="m19 16 .6 2.4L22 19l-2.4.6L19 22l-.6-2.4L16 19l2.4-.6L19 16Z" /></>,
    lock: <><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></>,
    users: <><circle cx="9" cy="9" r="3" /><circle cx="17" cy="10" r="2.5" /><path d="M3.5 19c.7-3 2.5-4.5 5.5-4.5s4.8 1.5 5.5 4.5M15 15c2.6 0 4.3 1.1 5 3.5" /></>,
    target: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" /></>,
    download: <><path d="M12 4v10M8 11l4 4 4-4M5 20h14" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    alert: <><path d="M12 4 21 20H3L12 4Z" /><path d="M12 9v5M12 17.5v.1" /></>,
  }
  return <svg {...common}>{paths[name]}</svg>
}

function Button({ children, onClick, variant = 'primary', disabled = false, icon, className = '' }: { children: React.ReactNode; onClick?: () => void; variant?: 'primary' | 'ghost' | 'quiet' | 'danger' | 'dark' | 'light' | 'soft'; disabled?: boolean; icon?: IconName; className?: string }) {
  return <button className={`button button-${variant} ${className}`} onClick={onClick} disabled={disabled}>{children}{icon && <Icon name={icon} size={15} />}</button>
}
function Badge({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'neutral' | 'danger' | 'warning' | 'success' | 'blue' }) { return <span className={`badge badge-${tone}`}><span className="badge-dot" />{children}</span> }
function ProgressBar({ value, color = 'var(--accent)' }: { value: number; color?: string }) { return <div className="progress-track"><span style={{ width: `${value}%`, background: color }} /></div> }

function RuntimeStatus() {
  const [status, setStatus] = useState<'checking' | 'ready' | 'offline'>('checking')
  useEffect(() => {
    let active = true
    const check = () => apiGet<{ status: string }>('/api/health')
      .then(result => { if (active) setStatus(result.status === 'READY' ? 'ready' : 'offline') })
      .catch(() => { if (active) setStatus('offline') })
    void check()
    const retryTimer = window.setInterval(check, 5000)
    return () => { active = false; window.clearInterval(retryTimer) }
  }, [])
  const label = status === 'ready' ? 'API 已连接' : status === 'checking' ? '连接中' : '前端降级'
  return <span className={`demo-status runtime-${status}`} role="status" aria-live="polite" title={status === 'offline' ? '本地 API 未启动，页面将使用演示数据' : '本地业务运行时已接入'}><i />{label}</span>
}

const guideCopy: Record<WorkKey, { title: string; text: string; action: string }> = {
  time: { title: '现场引导', text: '优先处理 60 分钟内的工单，督办动作会留下责任和时间记录。', action: '看风险工单' },
  training: { title: '营业引导', text: '先问使用场景，再给套餐建议。客户代理会把关键字段带出来。', action: '开始陪练' },
  document: { title: '核验引导', text: '每个风险都要回到页码、条款和响应证据，结论才可复核。', action: '看高风险项' },
  wellbeing: { title: '关怀引导', text: '先看群体趋势，再决定值班动作。个人边界会一直留在系统里。', action: '看群体趋势' },
}

function ServiceMascot({ work, compact = false }: { work: WorkKey; compact?: boolean }) {
  const accent = work === 'wellbeing' ? '#2bb39d' : work === 'training' ? '#6e63db' : work === 'document' ? '#1477d4' : '#e60012'
  return <svg className={`service-mascot ${compact ? 'is-compact' : ''}`} viewBox="0 0 180 190" role="img" aria-label="小通智能引导员">
    <defs><linearGradient id={`mascot-suit-${work}`} x1="0" x2="1" y1="0" y2="1"><stop stopColor="#e60012" /><stop offset=".52" stopColor="#ef2841" /><stop offset="1" stopColor="#1477d4" /></linearGradient><linearGradient id={`mascot-glass-${work}`} x1="0" x2="1"><stop stopColor="#e6fbff" /><stop offset="1" stopColor="#a9e8f0" /></linearGradient></defs>
    <ellipse className="mascot-shadow" cx="89" cy="177" rx="50" ry="8" />
    <path className="mascot-signal" d="M143 35c11-8 19-8 27-1M145 45c7-5 13-5 19-1" />
    <path className="mascot-antenna" d="M90 22V10M84 10h12" />
    <path className="mascot-suit" fill={`url(#mascot-suit-${work})`} d="M43 118c3-20 17-31 46-31s43 11 48 31l10 48H31l12-48Z" />
    <path className="mascot-suit-line" d="M89 92v70M52 131h75" />
    <path className="mascot-arm mascot-arm-left" fill={`url(#mascot-suit-${work})`} d="M42 121c-16 6-26 20-29 38l13 4c5-13 13-21 25-27Z" />
    <path className="mascot-arm mascot-arm-right" fill={`url(#mascot-suit-${work})`} d="M136 118c15 7 22 17 26 30l-12 5c-6-10-13-16-23-19Z" />
    <circle className="mascot-hand" cx="13" cy="163" r="7" /><circle className="mascot-hand" cx="157" cy="153" r="7" />
    <path className="mascot-head" d="M48 45c0-24 18-37 41-37s42 13 42 37v28c0 23-18 36-42 36S48 96 48 73V45Z" />
    <path className="mascot-glass" fill={`url(#mascot-glass-${work})`} d="M52 54c8-17 20-24 37-24s31 8 38 24c-17-7-52-8-75 0Z" />
    <circle className="mascot-eye" cx="72" cy="65" r="4" /><circle className="mascot-eye" cx="108" cy="65" r="4" />
    <path className="mascot-smile" d="M76 79c7 7 17 7 24 0" />
    <path className="mascot-cheek" d="M59 75h8M113 75h8" />
    <circle className="mascot-badge" cx="89" cy="122" r="11" /><path className="mascot-badge-mark" d="m84 122 4 4 7-8" />
    <path className="mascot-wave" stroke={accent} d="M161 130c7-5 11-12 10-19" />
  </svg>
}

function dispatchPortalAction(work: WorkKey) {
  window.dispatchEvent(new CustomEvent('portal-assistant-action', { detail: { work } }))
}

function dispatchPortalStep(work: WorkKey, step: number) {
  window.dispatchEvent(new CustomEvent('portal-workflow-step', { detail: { work, step } }))
}

function PortalAssistant({ work, activeStep, onAction }: { work: typeof works[number]; activeStep: number; onAction: () => void }) {
  const [open, setOpen] = useState(false)
  const copy = guideCopy[work.key]
  return <div className={`portal-assistant portal-assistant-${work.key} ${open ? 'is-open' : ''}`} data-step={activeStep}>
    <button className="portal-assistant-face" type="button" onClick={() => setOpen(value => !value)} aria-label={open ? '收起小通引导员' : '展开小通引导员'} aria-expanded={open}><ServiceMascot work={work.key} compact /></button>
    {open && <div className="portal-assistant-card">
      <div className="portal-assistant-card-head"><span>小通在线 / {copy.title}</span><button type="button" onClick={() => setOpen(false)} aria-label="收起提示">×</button></div>
      <strong>{copy.text}</strong>
      <button className="portal-assistant-action" type="button" onClick={() => { onAction(); dispatchPortalAction(work.key) }}>{copy.action}<span>↗</span></button>
    </div>}
  </div>
}

function PortalJourney({ work }: { work: typeof works[number] }) {
  const steps = portalSteps[work.key]
  const [activeStep, setActiveStep] = useState(0)
  useEffect(() => {
    const handleProgress = (event: Event) => {
      const detail = (event as CustomEvent<{ work?: string; step?: number }>).detail
      if (detail?.work === work.key && typeof detail.step === 'number') setActiveStep(Math.max(0, Math.min(detail.step, steps.length - 1)))
    }
    window.addEventListener('portal-workflow-progress', handleProgress)
    return () => window.removeEventListener('portal-workflow-progress', handleProgress)
  }, [steps.length, work.key])
  return <section className={`portal-journey portal-journey-${work.key}`} aria-label={`${work.short}业务流程`}>
    <div className="portal-journey-intro"><span>联通智能作业链</span><strong>{work.short}</strong><small>每一步都能回到业务依据</small></div>
    <div className="portal-journey-steps">{steps.map((step, index) => <button key={step.label} className={`${activeStep === index ? 'is-active' : ''} ${index < activeStep ? 'is-complete' : ''}`.trim()} type="button" aria-current={activeStep === index ? 'step' : undefined} onClick={() => { setActiveStep(index); dispatchPortalStep(work.key, index) }}><b>0{index + 1}</b><span>{step.label}</span><small>{step.detail}</small></button>)}</div>
    <PortalAssistant work={work} activeStep={activeStep} onAction={() => setActiveStep(Math.min(activeStep + 1, steps.length - 1))} />
  </section>
}

function BrandGuide({ work }: { work: typeof works[number] }) {
  const [open, setOpen] = useState(false)
  const copy = guideCopy[work.key]
  return <div className="brand-guide">
    <button className={`brand-guide-toggle ${open ? 'is-open' : ''}`} type="button" onClick={() => setOpen(value => !value)} aria-expanded={open} aria-label="打开智能引导员">
      <span className="brand-guide-character" aria-hidden="true">
        <svg viewBox="0 0 58 58" focusable="false"><path className="guide-antenna" d="M29 10V6M25.5 6h7" /><path className="guide-head" d="M15 21.5C15 14.6 20.8 10 29 10s14 4.6 14 11.5v8c0 6.8-5.8 11.5-14 11.5s-14-4.7-14-11.5v-8Z" /><circle className="guide-eye" cx="23" cy="26" r="2" /><circle className="guide-eye" cx="35" cy="26" r="2" /><path className="guide-smile" d="M24 32c2.5 2.2 7.5 2.2 10 0" /><path className="guide-body" d="M18 42h22l4 8H14l4-8Z" /><path className="guide-signal" d="m45 19 4-3M45 24h5" /></svg>
      </span>
      <span className="brand-guide-label"><small>智能引导员</small><strong>小通在线</strong></span>
      <span className="brand-guide-pulse" />
    </button>
    {open && <div className="brand-guide-popover" role="dialog" aria-label={`${copy.title}提示`}>
      <span className="brand-guide-popover-kicker">{copy.title} / {work.short}</span>
      <strong>{copy.text}</strong>
      <span className="brand-guide-popover-foot"><i />{copy.action}<b>↗</b></span>
    </div>}
  </div>
}

function StudioHeader({ work, onHome }: { work: typeof works[number]; onHome: () => void }) {
  return <header className="studio-header"><a className="wordmark" href="/" onClick={event => { event.preventDefault(); onHome() }}><span className="wordmark-mark">联</span><span>联通<span className="wordmark-muted"> / 现场系统</span></span></a><nav className="brand-nav" aria-label="工作台导航"><a href="/" onClick={event => { event.preventDefault(); onHome() }}>服务大厅</a><span className="is-active">智能作业台</span><span>业务智能</span></nav><div className="header-divider" /><div className="header-current"><span className="header-kicker">{work.caption}</span><strong>{work.short}</strong><span className="header-slash">/</span><span>{work.title}</span></div><div className="header-actions"><RuntimeStatus /><span className="header-aide"><i />小通 AI</span><a className="header-icon" title="切换作品" aria-label="切换作品" href="/" onClick={event => { event.preventDefault(); onHome() }}><Icon name="chevron" size={16} /></a></div></header>
}
function Gallery({ navigate }: { navigate: (path: string) => void }) {
  const [activeKey, setActiveKey] = useState<WorkKey>('time')
  const activeWork = works.find(work => work.key === activeKey) ?? works[0]
  return <main className="gallery-page portal-home"><header className="home-top"><span className="home-announce"><i />中国联通 / AI 入企创新现场</span><nav><span>产品与服务</span><span>智能作业台</span><span>能力开放</span><span>关于本次黑客松</span></nav><span className="home-top-right">2026 · 郑州</span></header><section className="home-hero"><div className="home-hero-copy"><span className="home-overline">UNICOM AI FIELD / 01 SCENARIO</span><h1>让每一次服务，<em>都有智能回应。</em></h1><p>面向装维、营业、投标和员工关怀，把复杂业务变成可理解、可协作、可留痕的现场动作。</p><div className="home-hero-actions"><button className="home-primary" type="button" onClick={() => navigate(activeWork.path)}>进入{activeWork.short}<Icon name="arrow" size={16} /></button><button className="home-secondary" type="button" onClick={() => setActiveKey('training')}>看一段陪练演示 <Icon name="play" size={14} /></button></div><div className="home-proof"><span><b>01</b>独立业务场景</span><span><b>128</b>条现场样本</span><span><b>100%</b>人工确认保留</span></div></div><div className="home-hero-visual"><div className="home-orbit orbit-one" /><div className="home-orbit orbit-two" /><div className="home-float-card home-float-card-top"><span>小通在线</span><strong>我来帮你把下一步说清楚。</strong></div><div className="home-mascot-shell"><ServiceMascot work={activeKey} /></div><div className="home-float-card home-float-card-bottom"><span>当前推荐</span><strong>{activeWork.short}</strong><small>{activeWork.subtitle}</small></div></div></section><section className="home-services"><div className="home-section-head"><div><span>智能服务场景 / 01—04</span><h2>一个入口，一种业务现场。</h2></div><p>进入场景，小通会跟着业务一起行动。</p></div><div className="home-service-grid">{works.map((work, index) => <button key={work.key} type="button" className={`home-service-card home-service-${work.key} ${activeKey === work.key ? 'is-active' : ''}`} onMouseEnter={() => setActiveKey(work.key)} onFocus={() => setActiveKey(work.key)} onClick={() => { setActiveKey(work.key); navigate(work.path) }}><span className="home-service-index">0{index + 1}</span><span className="home-service-icon"><Icon name={work.icon} size={22} /></span><span className="home-service-text"><strong>{work.short}</strong><small>{work.title}</small><em>{work.subtitle}</em></span><span className="home-service-arrow">↗</span></button>)}</div></section><section className="home-bottom"><div><span>联通 AI 入企黑客松 · 单作品仓库</span><strong>系统给建议，人保留决定。</strong></div><span>现场可演示 · 数据可回溯 · 单作品独立运行</span></section></main>
}

function App() {
  const [path, setPath] = useState(window.location.pathname)
  useEffect(() => {
    const syncPath = () => setPath(window.location.pathname)
    window.addEventListener('popstate', syncPath)
    return () => window.removeEventListener('popstate', syncPath)
  }, [])
  const navigate = (nextPath: string) => { window.history.pushState({}, '', nextPath); setPath(nextPath) }
  const work = works.find(item => item.path === path)
  if (!work) return <Gallery navigate={navigate} />
  return <div className={`app-shell theme-${work.key}`}><a className="skip-link" href="#main-content">跳到主要内容</a><StudioHeader work={work} onHome={() => navigate('/')} /><PortalJourney key={work.key} work={work} /><main id="main-content" className="work-page">{work.key === 'wellbeing' && <WellbeingWorkspaceV2 />}</main><footer className="demo-footer"><span><i />本地 API 驱动 · 演示数据 · 动作会写入本次会话</span><a href="/" onClick={event => { event.preventDefault(); navigate('/') }}><Icon name="arrow" size={14} />返回作品展厅</a></footer></div>
}

export default App
