import { useEffect, useRef } from 'react'

type Tone = 'amber' | 'blue' | 'green'

type CloudGroup = {
  name: string
  area: string
  size: number
  status: string
}

type CloudSignal = {
  tone: Tone
  title: string
  value: string
  priority: string
}

type WellbeingCloudProps = {
  group: CloudGroup
  signal: CloudSignal
  handled: boolean
  resourceCount: number
}

const toneColors: Record<Tone, { main: string; soft: string; glow: string }> = {
  amber: { main: '#d88b52', soft: '#efc39c', glow: 'rgba(216, 139, 82, .42)' },
  blue: { main: '#62a4a1', soft: '#a8d0ca', glow: 'rgba(98, 164, 161, .42)' },
  green: { main: '#8ab58a', soft: '#c6dfbf', glow: 'rgba(138, 181, 138, .42)' },
}

function seeded(value: string) {
  let hash = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return () => {
    hash += 0x6d2b79f5
    let next = Math.imul(hash ^ hash >>> 15, 1 | hash)
    next ^= next + Math.imul(next ^ next >>> 7, 61 | next)
    return ((next ^ next >>> 14) >>> 0) / 4294967296
  }
}

function drawCloud(canvas: HTMLCanvasElement, group: CloudGroup, signal: CloudSignal, handled: boolean, time: number) {
  const context = canvas.getContext('2d')
  if (!context) return

  const bounds = canvas.getBoundingClientRect()
  const width = Math.max(1, bounds.width)
  const height = Math.max(1, bounds.height)
  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  const pixelWidth = Math.round(width * ratio)
  const pixelHeight = Math.round(height * ratio)
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth
    canvas.height = pixelHeight
  }
  context.setTransform(ratio, 0, 0, ratio, 0, 0)
  context.clearRect(0, 0, width, height)

  const palette = toneColors[handled ? 'green' : signal.tone]
  const random = seeded(`${group.name}-${group.size}`)
  const count = Math.max(54, Math.min(92, Math.round(group.size * 1.35)))
  const centerX = width * .49
  const centerY = height * .52
  const spreadX = Math.min(width * .35, 330)
  const spreadY = Math.min(height * .26, 94)

  const background = context.createLinearGradient(0, 0, width, height)
  background.addColorStop(0, '#153b3a')
  background.addColorStop(.52, '#1b4945')
  background.addColorStop(1, '#112f32')
  context.fillStyle = background
  context.fillRect(0, 0, width, height)

  const glow = context.createRadialGradient(centerX, centerY - 18, 4, centerX, centerY - 18, spreadX * .95)
  glow.addColorStop(0, palette.glow)
  glow.addColorStop(.44, 'rgba(71, 148, 137, .15)')
  glow.addColorStop(1, 'rgba(16, 43, 46, 0)')
  context.fillStyle = glow
  context.fillRect(0, 0, width, height)

  context.save()
  context.globalAlpha = .26
  context.strokeStyle = '#8db9ab'
  context.lineWidth = 1
  for (let index = 0; index < 7; index += 1) {
    const y = height * .66 + index * index * 7
    context.beginPath()
    context.moveTo(0, y)
    context.lineTo(width, y)
    context.stroke()
  }
  const vanishX = width * .5
  const vanishY = height * .47
  for (let index = -7; index <= 7; index += 1) {
    context.beginPath()
    context.moveTo(vanishX, vanishY)
    context.lineTo(vanishX + index * width * .26, height)
    context.stroke()
  }
  context.restore()

  const orbitCenterY = centerY + 16
  context.save()
  context.strokeStyle = 'rgba(154, 207, 188, .35)'
  context.lineWidth = 1
  context.setLineDash([4, 7])
  for (const scale of [1, .73, .46]) {
    context.beginPath()
    context.ellipse(centerX, orbitCenterY, spreadX * scale, spreadY * scale, 0, 0, Math.PI * 2)
    context.stroke()
  }
  context.restore()

  const particles = Array.from({ length: count }, (_, index) => {
    const angle = random() * Math.PI * 2
    const radius = Math.sqrt(random())
    const x = centerX + Math.cos(angle) * radius * spreadX * (.8 + random() * .24)
    const y = centerY + Math.sin(angle) * radius * spreadY * (.78 + random() * .3)
    return { x, y, phase: random() * Math.PI * 2, size: 1.5 + random() * 2.2, index }
  })

  context.save()
  context.globalAlpha = .17
  context.strokeStyle = palette.soft
  context.lineWidth = .7
  for (let first = 0; first < particles.length; first += 1) {
    for (let second = first + 1; second < particles.length; second += 1) {
      const a = particles[first]
      const b = particles[second]
      const distance = Math.hypot(a.x - b.x, a.y - b.y)
      if (distance < 42) {
        context.globalAlpha = .16 * (1 - distance / 42)
        context.beginPath()
        context.moveTo(a.x, a.y)
        context.lineTo(b.x, b.y)
        context.stroke()
      }
    }
  }
  context.restore()

  particles.forEach(particle => {
    const drift = Math.sin(time * .0008 + particle.phase) * 2.4
    const x = particle.x + drift
    const y = particle.y + Math.cos(time * .0007 + particle.phase) * 1.8
    const pulse = 1 + Math.sin(time * .0011 + particle.phase) * .14
    context.beginPath()
    context.fillStyle = particle.index % 7 === 0 ? palette.soft : palette.main
    context.globalAlpha = .58 + (particle.index % 5) * .055
    context.arc(x, y, particle.size * pulse, 0, Math.PI * 2)
    context.fill()
  })
  context.globalAlpha = 1

  const beaconPulse = 1 + Math.sin(time * .002) * .06
  context.save()
  context.translate(centerX, centerY)
  context.strokeStyle = palette.soft
  context.lineWidth = 1
  context.globalAlpha = .78
  context.beginPath()
  context.arc(0, 0, 27 * beaconPulse, 0, Math.PI * 2)
  context.stroke()
  context.globalAlpha = .26
  context.beginPath()
  context.arc(0, 0, 41 * beaconPulse, 0, Math.PI * 2)
  context.stroke()
  context.fillStyle = palette.main
  context.globalAlpha = .9
  context.beginPath()
  context.arc(0, 0, 5, 0, Math.PI * 2)
  context.fill()
  context.restore()

  context.fillStyle = 'rgba(216, 235, 226, .74)'
  context.font = '600 10px Inter, PingFang SC, sans-serif'
  context.textAlign = 'center'
  context.fillText('匿名群体基线', centerX, centerY + 58)
  context.fillStyle = 'rgba(180, 218, 205, .52)'
  context.font = '9px Inter, PingFang SC, sans-serif'
  context.fillText(`${group.size} 人 · 聚合窗口 7 日`, centerX, centerY + 74)

}

export default function WellbeingCloud({ group, signal, handled, resourceCount }: WellbeingCloudProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const frameRef = useRef<number | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const render = (time: number) => {
      drawCloud(canvas, group, signal, handled, time)
      frameRef.current = window.requestAnimationFrame(render)
    }
    frameRef.current = window.requestAnimationFrame(render)
    return () => {
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current)
    }
  }, [group, signal, handled, resourceCount])

  const palette = toneColors[handled ? 'green' : signal.tone]

  return <section className="ww-cloud-card" aria-label="匿名群体粒子云">
    <div className="ww-cloud-head">
      <div><span className="ww-card-label">群体现场 / 匿名粒子云</span><h2>把变化放进一张现场图</h2><p>{group.area} · 只看群体趋势，不进入个人档案</p></div>
      <div className="ww-cloud-safe"><span>个人节点</span><strong>0</strong><small>已按边界过滤</small></div>
    </div>
    <div className="ww-cloud-layout">
      <div className="ww-cloud-scene">
        <canvas ref={canvasRef} aria-label={`${group.name}匿名群体粒子云，仅展示聚合趋势，不展示个人节点`} />
        <div className="ww-cloud-scene-label"><span>LIVE / GROUP FIELD</span><strong>{group.name}</strong><small>{group.status} · {group.size} 人匿名聚合</small></div>
        <div className="ww-cloud-scene-note"><span style={{ background: palette.main }} />{handled ? '支持动作已留痕，群体保持受控观察' : `${signal.priority} · ${signal.title}`}</div>
      </div>
      <aside className="ww-cloud-readout">
        <div className="ww-cloud-readout-kicker">现场读数 / 只读聚合</div>
        <div className="ww-cloud-readout-value"><strong>{group.size}</strong><span>人</span><small>当前匿名群体规模</small></div>
        <div className="ww-cloud-readout-row"><span>当前信号</span><b style={{ color: palette.main }}>{signal.value}</b></div>
        <div className="ww-cloud-readout-row"><span>观察状态</span><b>{handled ? '已留痕' : group.status}</b></div>
        <div className="ww-cloud-readout-row"><span>资源触达</span><b>{resourceCount} 项</b></div>
        <div className="ww-cloud-divider" />
        <p><span className="ww-cloud-lock">●</span>粒子只表达群体密度与趋势，系统不生成个人节点、个人排名或原始表达。</p>
      </aside>
    </div>
    <div className="ww-cloud-foot"><span><b>匿名阈值 ≥ 30 人</b> · 当前群体满足展示条件</span><span>粒子密度随聚合趋势变化</span></div>
  </section>
}
