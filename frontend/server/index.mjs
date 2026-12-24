import http from 'node:http'
import { randomUUID } from 'node:crypto'
import { promises as fs } from 'node:fs'
import { resolve } from 'node:path'
import { URL, pathToFileURL } from 'node:url'

const port = Number(process.env.PORT || 4174)
const startedAt = new Date().toISOString()
const stateFile = process.env.RUNTIME_STATE_FILE
  ? pathToFileURL(resolve(process.env.RUNTIME_STATE_FILE))
  : new URL('./data/runtime-state.json', import.meta.url)
const stateTempFile = new URL('./runtime-state.json.tmp', stateFile)
const stateBackupFile = new URL('./runtime-state.json.bak', stateFile)

const workOrders = [
  { id: 'KDW-260121-018', type: '宽带装机', area: '郑东新区', branch: 'CBD营业部', team: '装维三组', assignee: '张师傅', initials: '张', risk: 'critical', riskLabel: '高风险', remaining: 38, deadline: '16:00', stage: '待装机', stageDuration: '2小时14分', lastAction: '13:08 分派至装维三组', reason: '距承诺时间 38 分钟，当前环节无新增动作', phone: '138****6214', createdAt: '12:08', address: '郑东新区商务外环 6 号院 2 号楼', customer: '李建国', service: '千兆宽带 + IPTV', appointment: '今日 15:00—16:00', steps: [{ label: '受理', time: '12:08', state: 'done' }, { label: '分派', time: '12:12', state: 'done' }, { label: '预约', time: '13:08', state: 'active' }, { label: '装机', time: '待完成', state: 'pending' }], evidence: [{ source: 'SLA.01', title: '承诺时限即将到达', detail: '承诺完成 16:00，系统时间 15:22，剩余 38 分钟。', tone: 'danger' }, { source: 'FLOW.07', title: '预约环节停留过久', detail: '13:08 进入“待装机”，已停留 2 小时 14 分钟。', tone: 'warning' }, { source: 'ACTION.03', title: '缺少上门确认动作', detail: '最近动作是班组分派，没有回填上门确认时间。', tone: 'warning' }, { source: 'RULE.12', title: '满足督办规则 R-12', detail: '剩余时限 < 60 分钟，且当前环节停留 > 120 分钟。', tone: 'neutral' }] },
  { id: 'KDF-260121-021', type: '故障报修', area: '金水区', branch: '经八路营业部', team: '装维七组', assignee: '李师傅', initials: '李', risk: 'warning', riskLabel: '临期', remaining: 76, deadline: '16:38', stage: '待上门', stageDuration: '1小时31分', lastAction: '13:47 已接单，未回填出发', reason: '上门前置动作停留，客户等待时间持续增长', phone: '139****0842', createdAt: '11:40', address: '金水区农业路 29 号 1 单元', customer: '周女士', service: '宽带故障报修', appointment: '今日 15:30—16:30', steps: [{ label: '受理', time: '11:40', state: 'done' }, { label: '分派', time: '11:48', state: 'done' }, { label: '接单', time: '13:47', state: 'active' }, { label: '上门', time: '待完成', state: 'pending' }], evidence: [{ source: 'SLA.04', title: '距离服务承诺不足 90 分钟', detail: '承诺完成 16:38，当前剩余 76 分钟。', tone: 'warning' }, { source: 'FLOW.02', title: '接单后没有出发记录', detail: '装维人员 13:47 接单，未记录“已出发”或“到达”。', tone: 'warning' }, { source: 'CUSTOMER.18', title: '客户二次来电', detail: '14:56 客户来电询问进度，服务体验风险上升。', tone: 'danger' }] },
  { id: 'KDY-260121-033', type: '宽带续费', area: '中原区', branch: '桐柏路营业部', team: '装维一组', assignee: '王师傅', initials: '王', risk: 'watch', riskLabel: '关注', remaining: 132, deadline: '17:34', stage: '已分派', stageDuration: '42分钟', lastAction: '14:20 已分派至装维一组', reason: '预约时间未回填，字段完整度不足', phone: '136****7745', createdAt: '13:52', address: '中原区桐柏路 188 号', customer: '赵先生', service: '宽带续费', appointment: '待确认', steps: [{ label: '受理', time: '13:52', state: 'done' }, { label: '分派', time: '14:20', state: 'active' }, { label: '预约', time: '待回填', state: 'pending' }, { label: '完成', time: '待完成', state: 'pending' }], evidence: [{ source: 'FIELD.05', title: '预约字段尚未补全', detail: '当前工单缺少可执行的上门时间段，无法形成完整排班。', tone: 'warning' }, { source: 'FLOW.01', title: '仍在可处置窗口内', detail: '承诺完成 17:34，当前剩余 132 分钟，建议主动补齐字段。', tone: 'neutral' }] },
  { id: 'KDY-260121-041', type: '移机服务', area: '管城区', branch: '航海路营业部', team: '装维五组', assignee: '陈师傅', initials: '陈', risk: 'normal', riskLabel: '正常', remaining: 188, deadline: '18:30', stage: '已预约', stageDuration: '16分钟', lastAction: '15:06 已确认上门时间', reason: '预约已确认，暂未发现异常', phone: '137****2190', createdAt: '14:42', address: '管城区紫荆山路 73 号', customer: '刘先生', service: '宽带移机', appointment: '今日 17:30—18:30', steps: [{ label: '受理', time: '14:42', state: 'done' }, { label: '分派', time: '14:48', state: 'done' }, { label: '预约', time: '15:06', state: 'done' }, { label: '上门', time: '17:30', state: 'active' }], evidence: [{ source: 'SLA.08', title: '当前时限安全', detail: '剩余 188 分钟，且预约时间已确认。', tone: 'neutral' }, { source: 'ACTION.09', title: '最近动作有效', detail: '15:06 已回填上门时段，责任人状态清晰。', tone: 'neutral' }] },
  { id: 'KDF-260121-063', type: '故障报修', area: '惠济区', branch: '北环营业部', team: '装维四组', assignee: '孙师傅', initials: '孙', risk: 'critical', riskLabel: '已超时', remaining: -18, deadline: '15:04', stage: '待复核', stageDuration: '3小时06分', lastAction: '12:16 故障定位，未闭环', reason: '已超过承诺时间 18 分钟，故障单仍未闭环', phone: '135****9038', createdAt: '10:42', address: '惠济区英才街 12 号', customer: '杨女士', service: '宽带故障报修', appointment: '今日 14:00—15:00', steps: [{ label: '受理', time: '10:42', state: 'done' }, { label: '分派', time: '10:51', state: 'done' }, { label: '定位', time: '12:16', state: 'done' }, { label: '复核', time: '已超时', state: 'active' }], evidence: [{ source: 'SLA.01', title: '工单已超过承诺时间', detail: '承诺完成 15:04，当前超时 18 分钟。', tone: 'danger' }, { source: 'FLOW.09', title: '故障定位后未提交复核', detail: '12:16 已完成故障定位，但未产生复核或恢复通知。', tone: 'danger' }, { source: 'CUSTOMER.22', title: '客户等待时间较长', detail: '客户已等待 4 小时 22 分钟，建议班组长直接介入。', tone: 'warning' }] },
]

const supervisionRecords = new Map()
const auditEvents = []
const reportRecords = new Map()

const trainingScenarios = {
  'sc-01': {
    id: 'sc-01', title: '宽带续约', subtitle: '价格异议', customer: { name: '李女士', profile: '三人家庭 / 续约客户' },
    goals: ['需求识别', '字段采集', '异议承接'],
    rounds: [
      { customer: '最近想换个便宜点的套餐，你们现在有什么方案？', state: '价格防御', intent: '希望降低月费', cue: '先问使用场景', replies: [{ text: '请问主要是几个人使用？', tag: '先问场景', feedback: '先确认使用人数，避免一上来就报价。需求识别被记录为有效。', delta: [10, 7, 2, 0, 4] }, { text: '我可以先为您对比一下最近的续约方案。', tag: '给出方案', feedback: '回应比较稳妥，但还没有拿到设备数量，字段采集仍有缺口。', delta: [3, 2, 6, 2, 7] }, { text: '如果价格是重点，我可以帮您看看保留哪些服务最划算。', tag: '承接价格', feedback: '承接了价格情绪，但需要继续追问使用场景，避免过早进入让价。', delta: [5, 1, 4, 7, 3] }] },
      { customer: '家里三个人用，晚上看视频的时候有点卡。', state: '需求松动', intent: '晚间多设备卡顿', cue: '补充关键字段', replies: [{ text: '您平时主要使用哪些功能？', tag: '补充需求', feedback: '继续围绕使用场景提问，客户开始说出晚间视频卡顿的问题。', delta: [7, 8, 3, 2, 4] }, { text: '目前家庭有几台设备会同时使用呢？', tag: '采集字段', feedback: '抓住了多设备这个关键字段，后续可以把方案和实际体验连起来。', delta: [5, 12, 2, 1, 5] }, { text: '我先确认一下您的带宽和合约期限。', tag: '确认条件', feedback: '信息采集准确，但对客户的价格情绪承接还不够。', delta: [4, 8, 6, 1, 2] }] },
      { customer: '如果不能便宜，我就不续了。', state: '异议升级', intent: '需要价格与体验的平衡', cue: '承接异议', replies: [{ text: '我理解您对价格比较敏感，我们先把实际使用需求算清楚。', tag: '承接异议', feedback: '先接住情绪，再把讨论带回使用价值，异议处理得分明显上升。', delta: [6, 3, 5, 13, 5] }, { text: '如果只看价格，我可以直接推荐最低档套餐。', tag: '直接报价', feedback: '给出了明确方案，但跳过了价值解释，容易让客户继续压价。', delta: [1, 2, 2, 3, 8] }, { text: '您可以先考虑一下，我把方案发给您。', tag: '结束对话', feedback: '给客户留出了空间，但没有建立下一步确认时间，转化风险较高。', delta: [1, 1, 3, 2, 1] }] },
    ],
  },
}
const trainingSessions = new Map()

const documentIssues = [
  { id: 'R-014', number: '01', title: 'SLA 响应时限缺少量化承诺', kind: '关键条款缺失', severity: '高风险', tenderPage: 'p.14', responsePage: 'p.31', tenderQuote: '故障报修后 30 分钟内响应，4 小时内完成远程初判，重大故障 24 小时内恢复服务。', responseQuote: '我方提供 7×24 小时技术支持服务，及时响应客户故障报修需求。', finding: '响应文件保留了服务时间范围，却没有逐项承诺 30 分钟、4 小时和 24 小时三个可验收指标。', suggestion: '在服务承诺表中补充“30 分钟响应、4 小时远程初判、重大故障 24 小时恢复”并增加违约处理口径。', clause: '3.2.4 / 服务响应时限', confidence: 98 },
  { id: 'R-021', number: '02', title: '项目团队配置与招标要求不一致', kind: '人员配置偏差', severity: '高风险', tenderPage: 'p.22', responsePage: 'p.48', tenderQuote: '项目组至少配置项目经理 1 名、网络工程师 2 名、安全工程师 1 名，均须提供有效资质。', responseQuote: '项目团队由项目经理 1 名、网络工程师 1 名及现场支持人员 2 名组成。', finding: '响应文件中网络工程师数量少 1 名，且未呈现安全工程师角色与资质证明。', suggestion: '补充 1 名网络工程师和 1 名安全工程师的履历页、证书编号及项目投入时间。', clause: '4.1.2 / 项目组织与人员', confidence: 96 },
  { id: 'R-009', number: '03', title: '数据安全培训记录未形成闭环', kind: '证明材料不足', severity: '中风险', tenderPage: 'p.36', responsePage: 'p.67', tenderQuote: '中标方须在项目启动后 10 个工作日内完成全员数据安全培训并留存签到、考试及复训记录。', responseQuote: '项目启动阶段将组织数据安全宣贯，相关材料按项目管理要求归档。', finding: '当前响应描述了培训动作，但没有覆盖签到、考试、复训三个留痕项。', suggestion: '增加培训计划、签到模板、考试合格线和复训触发条件，明确材料归档责任人。', clause: '5.3.1 / 数据安全管理', confidence: 91 },
  { id: 'R-026', number: '04', title: '验收交付物目录缺少版本管理说明', kind: '交付边界模糊', severity: '中风险', tenderPage: 'p.41', responsePage: 'p.79', tenderQuote: '项目验收应提交配置清单、测试报告、运维手册和培训记录，所有交付物须标明版本号。', responseQuote: '项目结束后提交测试报告、运维手册等验收资料。', finding: '交付目录未覆盖配置清单和培训记录，也没有版本号与变更记录要求。', suggestion: '按招标文件建立交付物清单，增加版本号、提交时间、责任人和变更记录字段。', clause: '6.2 / 项目验收', confidence: 89 },
  { id: 'R-032', number: '05', title: '驻场服务地点表述不完整', kind: '响应范围待确认', severity: '低风险', tenderPage: 'p.18', responsePage: 'p.38', tenderQuote: '服务范围覆盖郑州主城区 12 个营业网点，必要时支持省内临时调度。', responseQuote: '我方可提供省内现场支持服务，具体安排由双方协商确定。', finding: '响应方承诺了省内支持，但未明确 12 个网点覆盖范围和临时调度机制。', suggestion: '补充网点清单、驻场排班和临时调度联系人，避免服务边界在执行阶段产生歧义。', clause: '2.4 / 服务范围', confidence: 84 },
]
const documentState = { handledIds: ['R-032'], resolutionLog: { 'R-032': '已完成上一轮服务范围复核，补充网点覆盖边界。' }, scanProgress: 100 }

const wellbeingGroups = [
  { id: 'delivery-east', name: '客户交付一部', area: '郑州 · 交付中心', size: 42, updated: '刚刚', status: '需留意' },
  { id: 'enterprise-support', name: '政企支撑二组', area: '郑州 · 政企线', size: 36, updated: '6 分钟前', status: '稳定' },
  { id: 'service-center', name: '营业服务中心', area: '洛阳 · 营业线', size: 58, updated: '12 分钟前', status: '已跟进' },
]
const wellbeingSignals = [
  { id: 'signal-021', groupId: 'delivery-east', title: '晚间工作节奏连续抬高', category: '工作节奏', tone: 'amber', priority: '优先', value: '42%', comparison: '+11% 对比上周', summary: '最近三天，群体在 19:00 后提交交付反馈的占比持续上升。', trigger: '连续 3 天超过群体基线', nextStep: '请值班人员确认是否存在集中交付或排班变化。', recommendation: '班前沟通中提醒负责人重新检查晚间任务分布，向团队推送节奏调整建议。', owner: '员工关怀值班席', due: '今天 17:30 前', evidence: ['晚间提交占比 42%，群体基线为 31%', '同一群组连续 3 天出现上升', '当前群体规模 42 人，满足匿名展示阈值'] },
  { id: 'signal-018', groupId: 'delivery-east', title: '恢复感受进入观察区间', category: '恢复感受', tone: 'blue', priority: '关注', value: '58.4', comparison: '-6.2 对比上周', summary: '群体自评中的恢复感受下降，变化集中在周四至周五。', trigger: '连续 2 个采样窗口低于基线', nextStep: '先提供恢复类资源，不直接下结论。', recommendation: '在团队频道发布短时休息、工作节奏调整和咨询预约入口，保留自愿选择。', owner: '员工关怀值班席', due: '明天 10:00 前', evidence: ['本周聚合值 58.4，群体基线为 64.6', '变化来自 2 个连续采样窗口', '系统未保留个人分数或原始表达'] },
  { id: 'signal-032', groupId: 'enterprise-support', title: '支持资源触达率回落', category: '资源触达', tone: 'blue', priority: '关注', value: '48%', comparison: '-9% 对比上周', summary: '本周资源打开率低于前一周期，建议检查入口是否仍然容易找到。', trigger: '触达率低于群体基线 8 个百分点', nextStep: '调整资源入口位置，并在例会上说明可用支持。', recommendation: '将“工作节奏调整建议”置顶 48 小时，班组长在例会上口头补充一次。', owner: '政企支撑值班席', due: '周一 09:30 前', evidence: ['资源触达率 48%，上周为 57%', '主要下降出现在移动端入口', '显示范围为群体聚合，不追踪个人点击轨迹'] },
  { id: 'signal-044', groupId: 'service-center', title: '团队状态回到稳定区间', category: '群体趋势', tone: 'green', priority: '观察', value: '64.8', comparison: '+4.1 对比上周', summary: '营业服务中心的群体趋势已经回稳，当前更适合维持轻量支持。', trigger: '连续 2 天回到群体基线附近', nextStep: '保留资源入口，暂不增加人工打扰。', recommendation: '继续保留匿名反馈入口，下一值班周期复查趋势即可。', owner: '员工关怀值班席', due: '下个值班周期', evidence: ['当前聚合值 64.8，回到基线 ±5 区间', '近两日趋势平稳', '仅保留群体变化，不对个人做推断'] },
]
const wellbeingTrends = {
  'delivery-east': { rhythm: [34, 35, 38, 41, 43, 42, 42], recovery: [68, 66, 64, 61, 59, 57, 58], resource: [54, 55, 56, 55, 53, 51, 52] },
  'enterprise-support': { rhythm: [31, 30, 32, 31, 33, 32, 31], recovery: [63, 64, 64, 63, 65, 64, 65], resource: [56, 55, 54, 52, 50, 49, 48] },
  'service-center': { rhythm: [39, 41, 40, 38, 37, 36, 36], recovery: [59, 58, 59, 61, 62, 64, 65], resource: [58, 59, 60, 61, 62, 63, 64] },
}
const wellbeingState = { handled: new Set(), resourceTouched: new Set(), audit: [] }

function applySavedState(saved) {
    Object.entries(saved.supervisions || {}).forEach(([id, record]) => supervisionRecords.set(id, record))
    auditEvents.push(...(saved.auditEvents || []))
    Object.entries(saved.trainingSessions || {}).forEach(([id, session]) => trainingSessions.set(id, session))
    Object.entries(saved.reports || {}).forEach(([id, report]) => reportRecords.set(id, report))
    if (saved.documentState) {
      documentState.handledIds = Array.isArray(saved.documentState.handledIds) ? saved.documentState.handledIds : documentState.handledIds
      documentState.resolutionLog = saved.documentState.resolutionLog || documentState.resolutionLog
      documentState.scanProgress = saved.documentState.scanProgress ?? documentState.scanProgress
    }
    ;(saved.wellbeingState?.handled || []).forEach(id => wellbeingState.handled.add(id))
    ;(saved.wellbeingState?.resourceTouched || []).forEach(value => wellbeingState.resourceTouched.add(value))
    wellbeingState.audit.push(...(saved.wellbeingState?.audit || []))
}

async function readStateFile(file) {
  return JSON.parse(await fs.readFile(file, 'utf8'))
}

async function restoreState() {
  try {
    applySavedState(await readStateFile(stateFile))
    return
  } catch (error) {
    if (error.code !== 'ENOENT') console.warn('[hackathon-runtime] primary state restore failed, trying backup', error.message)
  }
  try {
    applySavedState(await readStateFile(stateBackupFile))
    console.warn('[hackathon-runtime] restored state from backup file')
  } catch (error) {
    if (error.code !== 'ENOENT') console.warn('[hackathon-runtime] backup state restore skipped', error.message)
  }
}

async function persistState() {
  const snapshot = {
    supervisions: Object.fromEntries(supervisionRecords),
    auditEvents,
    trainingSessions: Object.fromEntries(trainingSessions),
    reports: Object.fromEntries(reportRecords),
    documentState,
    wellbeingState: { handled: [...wellbeingState.handled], resourceTouched: [...wellbeingState.resourceTouched], audit: wellbeingState.audit },
  }
  await fs.mkdir(new URL('./', stateFile), { recursive: true })
  await fs.writeFile(stateTempFile, JSON.stringify(snapshot, null, 2), 'utf8')
  try {
    await fs.rename(stateFile, stateBackupFile)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  await fs.rename(stateTempFile, stateFile)
}

function saveState() {
  persistQueue = persistQueue
    .catch(() => undefined)
    .then(() => persistState())
    .catch(error => {
      const persistenceError = new Error(`状态持久化失败：${error.message}`)
      persistenceError.statusCode = 503
      console.warn('[hackathon-runtime] state persist failed', error.message)
      throw persistenceError
    })
  return persistQueue
}

let persistQueue = Promise.resolve()

function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify({ data: payload, requestId: randomUUID() }))
}

function sendError(res, status, message) { sendJson(res, status, { error: message }) }

function sendBinary(res, status, body, contentType, disposition) {
  res.writeHead(status, { 'Content-Type': contentType, 'Content-Disposition': disposition, 'Content-Length': body.length, 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' })
  res.end(body)
}

function pdfEscape(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
}

function buildReportPdf(report) {
  const evidenceLines = (report.issues || []).map((issue, index) => `${String(index + 1).padStart(2, '0')} ${issue.id} Tender ${issue.tenderPage} Response ${issue.responsePage} Status ${issue.handled ? 'Handled' : 'Open'}`)
  const lines = [
    'UNICOM AI HACKATHON / DOCUMENT QA REPORT',
    'Run: DOC-QA-04',
    'Project: Provincial Telecom Network Technical Service',
    `Generated: ${report.generatedAt}`,
    '',
    `Clause coverage: ${report.summary.total} items`,
    `Risk samples: ${report.summary.riskSamples} items`,
    `Open issues: ${report.summary.open}`,
    `Handled issues: ${report.summary.handled}`,
    `High-risk issues: ${report.summary.highRisk}`,
    '',
    'Evaluation alignment',
    'Business completion and usability: 30%',
    'Business value: 25%',
    'Innovation: 20%',
    'Data compliance: 15%',
    'Presentation: 10%',
    '',
    'Evidence index',
    ...evidenceLines,
    `Resolution log entries: ${Object.keys(report.resolutionLog || {}).length}`,
    '',
    'This report is generated by the local demonstration runtime.',
    'Final review remains with the project owner.',
  ]
  const commands = ['BT', '/F1 11 Tf', '50 750 Td']
  lines.forEach((line, index) => {
    if (index > 0) commands.push('0 -22 Td')
    commands.push(`(${pdfEscape(line)}) Tj`)
  })
  commands.push('ET')
  const stream = commands.join('\n')
  const objectBodies = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(stream, 'binary')} >>\nstream\n${stream}\nendstream`,
  ]
  const chunks = [Buffer.from('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n', 'binary')]
  const offsets = [0]
  let offset = chunks[0].length
  objectBodies.forEach((body, index) => {
    offsets.push(offset)
    const chunk = Buffer.from(`${index + 1} 0 obj\n${body}\nendobj\n`, 'binary')
    chunks.push(chunk)
    offset += chunk.length
  })
  const xrefOffset = offset
  let xref = `xref\n0 ${objectBodies.length + 1}\n0000000000 65535 f \n`
  offsets.slice(1).forEach(item => { xref += `${String(item).padStart(10, '0')} 00000 n \n` })
  xref += `trailer\n<< /Size ${objectBodies.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  chunks.push(Buffer.from(xref, 'binary'))
  return Buffer.concat(chunks)
}

async function readBody(req) {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  if (!chunks.length) return {}
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('请求体必须是 JSON 对象')
    return value
  } catch (error) {
    const invalidRequest = new Error(error.message === '请求体必须是 JSON 对象' ? error.message : '请求体必须是合法 JSON')
    invalidRequest.statusCode = 400
    throw invalidRequest
  }
}

function workOrderSummary() {
  return { total: 128, highRisk: workOrders.filter(item => item.risk === 'critical').length, nearDue: workOrders.filter(item => item.risk === 'warning').length, overdue: workOrders.filter(item => item.remaining < 0).length, closedToday: 42 }
}

function clone(value) { return JSON.parse(JSON.stringify(value)) }

async function handle(req, res) {
  if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' }); return res.end() }
  const url = new URL(req.url, `http://${req.headers.host}`)
  const path = url.pathname
  if (path === '/api/health' && req.method === 'GET') return sendJson(res, 200, { status: 'READY', service: 'unicom-hackathon-runtime', startedAt, uptime: Math.round(process.uptime()), persistence: 'local-json', modules: ['training-agent', 'sla-orchestrator', 'document-evidence', 'care-duty'] })

  if (path === '/api/work-orders' && req.method === 'GET') {
    const search = (url.searchParams.get('search') || '').toLowerCase()
    const risk = url.searchParams.get('risk') || 'all'
    const branch = url.searchParams.get('branch') || 'all'
    const onlySupervised = url.searchParams.get('supervised') === 'true'
    const sort = url.searchParams.get('sort') || 'risk'
    const priority = { critical: 0, warning: 1, watch: 2, normal: 3 }
    const items = workOrders.filter(order => (!search || [order.id, order.type, order.area, order.assignee, order.team].some(value => value.toLowerCase().includes(search))) && (risk === 'all' || order.risk === risk) && (branch === 'all' || order.branch === branch) && (!onlySupervised || supervisionRecords.has(order.id))).sort((a, b) => sort === 'deadline' ? a.remaining - b.remaining : sort === 'latest' ? b.createdAt.localeCompare(a.createdAt) : priority[a.risk] - priority[b.risk] || a.remaining - b.remaining)
    return sendJson(res, 200, { items: clone(items), summary: workOrderSummary(), supervisions: Object.fromEntries(supervisionRecords) })
  }
  const orderMatch = path.match(/^\/api\/work-orders\/([^/]+)(?:\/(supervisions|close))?$/)
  if (orderMatch && req.method === 'GET') {
    const order = workOrders.find(item => item.id === orderMatch[1])
    if (!order) return sendError(res, 404, '工单不存在')
    return sendJson(res, 200, { ...clone(order), supervision: supervisionRecords.get(order.id) || null, audit: auditEvents.filter(item => item.orderId === order.id) })
  }
  if (orderMatch && orderMatch[2] === 'supervisions' && req.method === 'POST') {
    const order = workOrders.find(item => item.id === orderMatch[1])
    if (!order) return sendError(res, 404, '工单不存在')
    const body = await readBody(req)
    const channel = body.channel || 'team'
    if (!['team', 'engineer'].includes(channel)) return sendError(res, 422, '通知对象不合法')
    const note = String(body.note || '请责任班组回填下一步时间。').trim()
    if (!note) return sendError(res, 422, '督办内容不能为空')
    const existing = supervisionRecords.get(order.id)
    if (existing) return sendJson(res, 200, { ...clone(order), supervision: existing, audit: auditEvents.filter(item => item.orderId === order.id), idempotent: true })
    const record = { status: 'active', channel, note, confirmedAt: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) }
    supervisionRecords.set(order.id, record)
    auditEvents.unshift({ orderId: order.id, type: 'supervision', time: record.confirmedAt, text: `已通知${record.channel === 'engineer' ? '现场责任人' : '责任班组'}：${record.note}` })
    await saveState()
    return sendJson(res, 201, { ...clone(order), supervision: record, audit: auditEvents.filter(item => item.orderId === order.id) })
  }
  if (orderMatch && orderMatch[2] === 'close' && req.method === 'POST') {
    const order = workOrders.find(item => item.id === orderMatch[1])
    const record = supervisionRecords.get(orderMatch[1])
    if (!order || !record) return sendError(res, 404, '没有可闭环的督办记录')
    if (record.status === 'completed') return sendError(res, 409, '督办记录已经闭环')
    const closed = { ...record, status: 'completed', completedAt: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) }
    supervisionRecords.set(order.id, closed)
    auditEvents.unshift({ orderId: order.id, type: 'close', time: closed.completedAt, text: '人工确认完成督办闭环' })
    await saveState()
    return sendJson(res, 200, { ...clone(order), supervision: closed, audit: auditEvents.filter(item => item.orderId === order.id) })
  }

  const scenarioMatch = path.match(/^\/api\/training\/scenarios\/([^/]+)$/)
  if (scenarioMatch && req.method === 'GET') return trainingScenarios[scenarioMatch[1]] ? sendJson(res, 200, clone(trainingScenarios[scenarioMatch[1]])) : sendError(res, 404, '训练场景不存在')
  if (path === '/api/training/sessions' && req.method === 'POST') {
    const body = await readBody(req)
    const scenario = trainingScenarios[body.scenarioId || 'sc-01']
    if (!scenario) return sendError(res, 404, '训练场景不存在')
    const session = { id: randomUUID(), scenarioId: scenario.id, turn: 0, history: [], scores: [62, 46, 52, 38, 44], fields: { mood: '价格防御', family: '三人家庭', peak: '待确认', devices: '待采集', nextAction: '先问使用场景' }, status: 'active', createdAt: new Date().toISOString() }
    trainingSessions.set(session.id, session)
    await saveState()
    return sendJson(res, 201, clone(session))
  }
  const trainingReplyMatch = path.match(/^\/api\/training\/sessions\/([^/]+)\/replies$/)
  if (trainingReplyMatch && req.method === 'POST') {
    const session = trainingSessions.get(trainingReplyMatch[1])
    if (!session) return sendError(res, 404, '训练会话不存在')
    const body = await readBody(req)
    const scenario = trainingScenarios[session.scenarioId]
    const round = scenario.rounds[session.turn]
    if (!round || session.status === 'completed') return sendError(res, 409, '训练会话已完成')
    const freeText = String(body.reply || '').trim()
    const choice = body.replyIndex === undefined
      ? (() => {
          const discoveryHit = /(几个人|几台|设备|使用|晚上|高峰|看视频|卡顿)/.test(freeText)
          const objectionHit = /(理解|价格|方案|体验|算清楚|先)/.test(freeText)
          const strongMove = (session.turn < 2 && discoveryHit) || (session.turn === 2 && objectionHit)
          return strongMove
            ? { text: freeText, tag: '自由回应', feedback: '陪练引擎识别到你围绕真实使用场景推进，业务证据已经写入本轮记录。', delta: session.turn === 2 ? [5, 3, 4, 10, 7] : [8, 8, 3, 2, 5] }
            : { text: freeText, tag: '自由回应', feedback: '回应接住了客户，但关键字段或下一步动作还不完整。', delta: [3, 2, 4, 3, 3] }
        })()
      : Number.isInteger(Number(body.replyIndex)) && Number(body.replyIndex) >= 0 && Number(body.replyIndex) < round.replies.length
        ? round.replies[Number(body.replyIndex)]
        : null
    if (!choice || !choice.text) return sendError(res, 400, '回复内容不能为空')
    const historyItem = { round: session.turn, customer: round.customer, reply: choice.text, tag: choice.tag, feedback: choice.feedback, delta: choice.delta }
    session.history.push(historyItem)
    session.scores = session.scores.map((value, index) => Math.min(99, value + choice.delta[index]))
    session.fields = { ...session.fields, mood: session.turn === 0 ? '价格敏感 · 已识别' : session.turn === 2 ? '异议升级 · 已承接' : '需求松动 · 已识别', family: session.turn >= 1 ? '三人家庭 · 已确认' : session.fields.family, peak: session.turn >= 1 ? '晚间 · 已确认' : session.fields.peak, devices: session.turn >= 2 ? '3 台 · 待复述确认' : session.fields.devices, nextAction: session.turn === 0 ? '补充使用场景' : session.turn === 1 ? '确认设备数量' : '确认方案与下一步' }
    session.turn += 1
    if (session.turn >= scenario.rounds.length) session.status = 'completed'
    await saveState()
    return sendJson(res, 200, { session: clone(session), feedback: choice.feedback, completed: session.status === 'completed' })
  }
  const sessionMatch = path.match(/^\/api\/training\/sessions\/([^/]+)$/)
  if (sessionMatch && req.method === 'GET') return trainingSessions.has(sessionMatch[1]) ? sendJson(res, 200, clone(trainingSessions.get(sessionMatch[1]))) : sendError(res, 404, '训练会话不存在')

  if (path === '/api/document-qa/runs/run-04' && req.method === 'GET') return sendJson(res, 200, { id: 'run-04', status: documentState.scanProgress === 100 ? 'reviewing' : 'scanning', progress: documentState.scanProgress, issues: clone(documentIssues).map(issue => ({ ...issue, handled: documentState.handledIds.includes(issue.id), resolution: documentState.resolutionLog[issue.id] || '' })), handledIds: documentState.handledIds, resolutionLog: documentState.resolutionLog })
  if (path === '/api/document-qa/runs/run-04/scan' && req.method === 'POST') {
    documentState.scanProgress = 100
    await saveState()
    const scannedIssues = clone(documentIssues).map(issue => ({ ...issue, handled: documentState.handledIds.includes(issue.id), resolution: documentState.resolutionLog[issue.id] || '' }))
    return sendJson(res, 200, { status: 'reviewing', progress: 100, issues: scannedIssues, handledIds: documentState.handledIds, resolutionLog: documentState.resolutionLog })
  }
  if (path === '/api/document-qa/runs/run-04/report' && req.method === 'POST') {
    const report = {
      id: `report-${randomUUID().slice(0, 8)}`,
      runId: 'run-04',
      status: 'ready',
      generatedAt: new Date().toISOString(),
      summary: { total: 24, riskSamples: documentIssues.length, open: documentIssues.length - documentState.handledIds.length, handled: documentState.handledIds.length, highRisk: documentIssues.filter(issue => issue.severity === '高风险').length },
      issues: clone(documentIssues).map(issue => ({ ...issue, handled: documentState.handledIds.includes(issue.id) })),
      resolutionLog: clone(documentState.resolutionLog),
      fileName: 'DOC-QA-04-质检报告.pdf',
      downloadUrl: '',
    }
    report.downloadUrl = `/api/document-qa/reports/${report.id}/download`
    reportRecords.set(report.id, report)
    await saveState()
    return sendJson(res, 201, report)
  }
  const reportDownloadMatch = path.match(/^\/api\/document-qa\/reports\/([^/]+)\/download$/)
  if (reportDownloadMatch && req.method === 'GET') {
    const report = reportRecords.get(reportDownloadMatch[1])
    if (!report) return sendError(res, 404, '质检报告不存在或已过期')
    return sendBinary(res, 200, buildReportPdf(report), 'application/pdf', `attachment; filename="DOC-QA-04-report.pdf"`)
  }
  const resolutionMatch = path.match(/^\/api\/document-qa\/issues\/([^/]+)\/resolution$/)
  if (resolutionMatch && req.method === 'POST') {
    const issue = documentIssues.find(item => item.id === resolutionMatch[1])
    if (!issue) return sendError(res, 404, '风险条款不存在')
    const body = await readBody(req)
    const note = String(body.note || '已完成差异复核，修订后重新提交质检。')
    if (!documentState.handledIds.includes(issue.id)) documentState.handledIds.push(issue.id)
    documentState.resolutionLog[issue.id] = note
    await saveState()
    return sendJson(res, 200, { issue: { ...clone(issue), handled: true, resolution: note }, handledIds: documentState.handledIds, openCount: documentIssues.length - documentState.handledIds.length })
  }
  const documentStatusMatch = path.match(/^\/api\/document-qa\/issues\/([^/]+)\/status$/)
  if (documentStatusMatch && req.method === 'POST') {
    const issue = documentIssues.find(item => item.id === documentStatusMatch[1])
    if (!issue) return sendError(res, 404, '风险条款不存在')
    const body = await readBody(req)
    if (typeof body.handled !== 'boolean') return sendError(res, 422, '处理状态不合法')
    if (body.handled && !documentState.handledIds.includes(issue.id)) documentState.handledIds.push(issue.id)
    if (!body.handled) documentState.handledIds = documentState.handledIds.filter(id => id !== issue.id)
    await saveState()
    return sendJson(res, 200, { issue: { ...clone(issue), handled: body.handled, resolution: documentState.resolutionLog[issue.id] || '' }, handledIds: documentState.handledIds, openCount: documentIssues.length - documentState.handledIds.length })
  }

  if (path === '/api/wellbeing/groups' && req.method === 'GET') return sendJson(res, 200, clone(wellbeingGroups))
  if (path === '/api/wellbeing/audit' && req.method === 'GET') return sendJson(res, 200, clone(wellbeingState.audit.slice(0, 12)))
  if (path === '/api/wellbeing/trends' && req.method === 'GET') {
    const groupId = url.searchParams.get('groupId') || wellbeingGroups[0].id
    if (!wellbeingTrends[groupId]) return sendError(res, 404, '群组趋势不存在')
    return sendJson(res, 200, clone(wellbeingTrends[groupId]))
  }
  if (path === '/api/wellbeing/signals' && req.method === 'GET') { const groupId = url.searchParams.get('groupId'); return sendJson(res, 200, clone(wellbeingSignals.filter(item => !groupId || item.groupId === groupId).map(item => ({ ...item, handled: wellbeingState.handled.has(item.id), resourceTouched: [...wellbeingState.resourceTouched].filter(key => key.startsWith(`${item.id}:`)).map(key => key.split(':')[1]) })))) }
  const actionMatch = path.match(/^\/api\/wellbeing\/signals\/([^/]+)\/actions$/)
  if (actionMatch && req.method === 'POST') {
    const signal = wellbeingSignals.find(item => item.id === actionMatch[1])
    if (!signal) return sendError(res, 404, '群体信号不存在')
    const body = await readBody(req)
    if (!['resource', 'confirm'].includes(body.type)) return sendError(res, 422, '关怀动作类型不合法')
    if (body.type === 'resource' && !String(body.resource || '').trim()) return sendError(res, 422, '支持资源不能为空')
    const now = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
    if (body.type === 'confirm' && wellbeingState.handled.has(signal.id)) return sendJson(res, 200, { signal: { ...clone(signal), handled: true }, audit: clone(wellbeingState.audit), resourceTouched: [...wellbeingState.resourceTouched], idempotent: true })
    if (body.type === 'resource') wellbeingState.resourceTouched.add(`${signal.id}:${body.resource || '工作节奏调整建议'}`)
    if (body.type === 'confirm') { wellbeingState.handled.add(signal.id); wellbeingState.audit.unshift({ id: `${signal.id}-${now}`, time: now, text: `已确认「${signal.nextStep}」` }) }
    await saveState()
    return sendJson(res, 201, { signal: { ...clone(signal), handled: wellbeingState.handled.has(signal.id) }, audit: clone(wellbeingState.audit), resourceTouched: [...wellbeingState.resourceTouched] })
  }
  return sendError(res, 404, '接口不存在')
}

const server = http.createServer((req, res) => { handle(req, res).catch(error => { console.error(error); sendError(res, error.statusCode || 500, error.statusCode ? error.message : '服务端处理失败') }) })
await restoreState()
server.listen(port, '0.0.0.0', () => console.log(`[hackathon-runtime] API listening on http://0.0.0.0:${port}`))

let shuttingDown = false
async function shutdown() {
  if (shuttingDown) return
  shuttingDown = true
  try {
    await persistQueue
  } catch (error) {
    console.warn('[hackathon-runtime] final state persist failed', error.message)
  }
  server.close(() => process.exit(0))
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
