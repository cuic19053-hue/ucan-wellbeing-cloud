from pathlib import Path
from html import escape
import re

work = Path(__file__).resolve().parent
source = Path('/Users/mac/Documents/Codex/2026-11-24/ba/outputs/崔灏_Agent应用工程实习生简历.html')
source_html = source.read_text()
phone = re.search(r'<strong>电话：</strong>(1[3-9]\d{9})</span>', source_html).group(1)
email = re.search(r'href="mailto:([^"]+)"', source_html).group(1)

links = {
    'profile': 'https://github.com/cuic19053-hue',
    'lab': 'https://github.com/shareAI-lab',
    'contrib': 'https://github.com/shareAI-lab/learn-claude-code/issues/423',
    'stardust': 'https://github.com/cuic19053-hue/stardust-agent',
    'live': 'https://agent.stardust.website',
    'demo': 'https://agent.stardust.website/student-intake',
    'douyin': 'https://www.douyin.com/video/7692700167341985051',
    'glama': 'https://glama.ai/mcp/servers/cuic19053-hue/stardust-agent',
    'meituan': 'https://github.com/cuic19053-hue/Awarded-Meituan-Nocode-Project',
    'fiveD': 'https://github.com/cuic19053-hue/AI-5D-Commercial-Street',
}
cover = Path('/Users/mac/github-open/awesome-student-ai-skills/assets/social-preview.png').as_uri()

def anchor(key, label):
    return f'<a href="{links[key]}">{escape(label)}</a>'

def document(title, css, body, dest):
    (work / dest).write_text(f'''<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>{title}</title>
<style>{css}</style></head><body>{body}</body></html>''', encoding='utf-8')

base = '''
@page { size: A4; margin: 0 }
* { box-sizing: border-box }
html, body { margin: 0 }
body { font-family: "PingFang SC", "Hiragino Sans GB", system-ui, sans-serif;
       color: #172736; -webkit-print-color-adjust: exact; print-color-adjust: exact }
h1, h2, h3, p { margin: 0 }
a { color: #0a5770; text-decoration: none }
'''

resume_css = base + '''
body { font-size: 10.45pt; line-height: 1.43 }
.sheet { width: 210mm; height: 296.5mm; padding: 10.5mm 13mm 8.5mm;
         display: flex; flex-direction: column }
header { padding-bottom: 3mm; border-bottom: 1.6px solid #203e52 }
.top { display: flex; gap: 12px; align-items: baseline; justify-content: space-between }
h1 { color: #122c3e; font-size: 27pt; letter-spacing: .07em; line-height: 1.12 }
.role { color: #0a5770; font-size: 11pt; font-weight: 650 }
.contacts { display: flex; align-items: center; gap: 6px 13px; flex-wrap: wrap;
            margin-top: 3px; color: #3c5361; font-size: 9pt }
.school { margin: 5px 0 3px; font-weight: 600 }
.summary { margin-top: 2.7mm; color: #314c5c }
section { margin-top: 3.4mm }
h2 { font-size: 12pt; font-weight: 700; color: #122c3e; padding-bottom: 3px;
     border-bottom: 1px solid #b9cbd0; margin-bottom: 6px }
.entry + .entry { margin-top: 5px }
.entry-head { display: flex; align-items: baseline; gap: 8px }
.entry-head h3 { font-size: 10.6pt; color: #143347 }
.entry-head .job { font-size: 9.2pt; font-weight: 650; color: #0a6170 }
.date { margin-left: auto; font-size: 8.9pt; font-weight: 550; color: #536d7b; white-space: nowrap }
ul { margin: 2px 0 0; padding-left: 15px }
li { padding-left: 1.5px }
li a { white-space: nowrap }
li::marker { color: #317986 }
.proof { color: #12475c; font-weight: 650; font-size: 9pt; margin-left: 3px; white-space: nowrap }
.tiny { font-size: 9.6pt }
.tiny p + p { margin-top: 3px }
.footer { margin-top: auto; border-top: 1px solid #c9d7db; padding-top: 6px; color: #547080;
          display: flex; justify-content: space-between; font-size: 8.4pt }
'''

def entry(title, role, date, *bullets):
    points = ''.join(f'<li>{point}</li>' for point in bullets)
    return f'''<article class="entry"><div class="entry-head"><h3>{title}</h3><span class="job">{role}</span>
    <span class="date">{date}</span></div><ul>{points}</ul></article>'''

resume_exp = ''.join([
    entry('ShareAI Lab', '团队实习生 / 开源贡献者', '目前在岗',
          '在研发 Agent Harness 与运行时的团队实习。团队公开项目包括 Learn Claude Code、Kode CLI 与 Kode Agent SDK。',
          f'向 Learn Claude Code 提交上下文压缩、后台任务和协作逻辑的改进，并补充测试与文档。{anchor("contrib", "贡献记录")}'),
    entry('凯陌科技', 'AI 全栈与系统研发实习生', '2026.09 起',
          '在 LearnHouse 集成容器化代码评测，开发编程题解析与入库、自动组卷和机房代码回收工具。',
          '基于 DeepTutor 二次开发 AI 私教，参与知识点切分、掌握度评测和学情报告导出。'),
    entry('郑州云图数据科技', '全栈开发实习生', '2026.08–2026.09',
          '基于 FastAPI、FFmpeg 开发多语种字幕对齐、多轨混音及硬字幕压制，加入用量记账和预算熔断。',
          '用 GSAP、OGL 制作具身智能交互课件，将机器人感知与控制内容转为可操作的网页演示。'),
])
resume_projects = ''.join([
    entry('Stardust Agent', '发起人 / 核心架构师', '2026.07 至今',
          '面向高校申报设计任务路由、RAG、分章编辑和 Word 导出，覆盖 35 类场景，支持 MCP 工具调用。',
          '实现口述提取、原文关联与人工核对流程，编写自动化回归评测。累计服务 1400+ 用户，其中 200+ 为付费用户。',
          f'开源仓库和在线演示可供核查。抖音演示获 1 万+ 赞。{anchor("stardust", "代码仓库")} · {anchor("demo", "在线演示")} · {anchor("douyin", "抖音作品")}'),
    entry('光语助手 LuminaAssist', '队长 / AI 全栈负责人', '2026.07–2026.08',
          '带队实现视障及长者辅助应用，负责双层任务路由及端云联调，接入 Qwen-VL 视觉理解与语音交互。'),
    entry('AI 5D 商业街运营管理平台', '项目作者 / 开发', '2026.12',
          f'面向永联招商与财务协同，基于三维街区、时间轴和租务图层实现一铺一档、合同识别、收款计划与业财对账。获永联 AI 入企黑客松三等奖。{anchor("fiveD", "GitHub 项目")}'),
    entry('智能会议室管理系统', '产品设计 / AI 提示词工程', '2026.03',
          f'将企业会议室预约冲突拆成规则和流转节点，用无代码工具交付可演示原型。{anchor("meituan", "查看项目")}'),
])
resume_body = f'''
<main class="sheet">
  <header>
    <div class="top"><h1>崔灏</h1><span class="role">AI Agent 应用研发 · 全栈工程</span></div>
    <p class="school">河南工业大学 · 空间信息与数字技术 · 本科在读（2025.09–2029.06）</p>
    <div class="contacts"><span>河南郑州</span><a href="tel:{phone}">{phone}</a>
      <a href="mailto:{escape(email)}">{escape(email)}</a>
      {anchor("profile", "GitHub · cuic19053-hue")} {anchor("live", "在线工作台")}</div>
  </header>
  <p class="summary">从业务需求到工程交付，能梳理真实流程、开发接口与页面、接入模型，并用业务样例验证可用性。</p>
  <section><h2>实习经历</h2>{resume_exp}</section>
  <section><h2>代表项目</h2>{resume_projects}</section>
  <section class="tiny"><h2>技术能力</h2>
    <p><b>AI 应用</b>　Agent 工作流、MCP、RAG、信息抽取、模型工具调用与回归评测</p>
    <p><b>全栈工程</b>　Python / FastAPI、TypeScript / React / Next.js、Docker、PostgreSQL、FFmpeg</p>
  </section>
  <section class="tiny"><h2>荣誉与社区</h2>
    <p>永联 AI 入企黑客松三等奖 · 中国高校计算机大赛 C4.AI 鸿蒙赛道全国复赛三等奖（队长） · 美团 NoCode 创新挑战赛全国优秀奖</p>
    <p>“挑战杯”大学生创业计划竞赛晋级国赛（核心决策负责人） · TRAE 校园大使</p>
  </section>
  <footer class="footer"><span>崔灏 · 个人简历</span><span>2026.12</span></footer>
</main>'''
document('崔灏｜个人简历', resume_css, resume_body, 'resume-print.html')

portfolio_css = base + '''
body { font-size: 11.1pt; line-height: 1.57 }
.sheet { width: 210mm; height: 296.5mm; padding: 11mm 13mm 10mm;
         display: flex; flex-direction: column; break-after: page }
.sheet:last-child { break-after: auto }
.mast { display: flex; justify-content: space-between; align-items: center; color: #345769;
        font-size: 9pt; font-weight: 650; border-bottom: 1px solid #b8d0d5; padding-bottom: 6px; margin-bottom: 13px }
.mast .right { color: #58737c; font-weight: 500 }
.hero { min-height: 235px; border-radius: 12px; background: #123747; color: #fff; padding: 19px 21px;
        display: grid; grid-template-columns: 1.06fr .94fr; align-items: center; gap: 14px }
.hero h1 { font-size: 29pt; line-height: 1.12; color: #fff; margin: 6px 0 7px }
.hero-sub { font-weight: 650; font-size: 13.2pt; line-height: 1.32 }
.hero-role { color: #b9e5e2; font-size: 9.2pt; margin-top: 12px }
.hero img { width: 100%; border: 3px solid #386574; border-radius: 9px; display: block }
.kicker { color: #08756f; font-size: 8.9pt; font-weight: 750; letter-spacing: .13em }
.hero .kicker { color: #9ae1d5 }
.logline { color: #284655; font-size: 11pt; margin: 12px 0 9px }
.metrics { display: grid; grid-template-columns: repeat(4, 1fr); border: 1px solid #cfe1df;
           border-radius: 10px; background: #f4faf9; padding: 10px 0; margin: 12px 0 15px }
.metric { padding: 4px 12px; min-width: 0 }
.metric + .metric { border-left: 1px solid #cfe1df }
.metric b { display: block; color: #0c5e59; font-size: 19pt; font-weight: 740; line-height: 1.18 }
.metric span { font-size: 9pt; color: #36596a }
h2 { font-size: 15.2pt; color: #143748; line-height: 1.27; margin: 0 0 8px }
h3 { font-size: 10.8pt; color: #143748; margin-bottom: 3px }
.page-title { font-weight: 730; font-size: 24pt; line-height: 1.22; color: #143748; margin-bottom: 5px }
.subtitle { color: #426877; font-size: 11pt; margin-bottom: 14px }
.block { margin: 16px 0; break-inside: avoid }
.flow { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 8px; }
.step { border: 1px solid #c4dddb; background: #f7fbfb; padding: 11px 8px; border-radius: 7px; min-width: 0 }
.step b { display: block; color: #105755; font-size: 9.8pt; margin-bottom: 2px }
.step span { display: block; font-size: 9.35pt; color: #3d5967; line-height: 1.38 }
.cards { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px }
.card { border: 1px solid #cbdadc; background: #fff; border-radius: 8px; padding: 13px 12px }
.card p { color: #344d5a; font-size: 10.2pt }
.link-row { display: flex; flex-wrap: wrap; gap: 6px 15px; margin-top: 10px;
            color: #225467; font-size: 10pt; font-weight: 650 }
.link-row a { text-decoration: underline; text-underline-offset: 2px }
.case { margin: 12px 0 12px; border: 1px solid #cbdcdc; border-radius: 10px; padding: 15px 15px; break-inside: avoid }
.case .tag { display: inline-block; font-size: 8.5pt; color: #0b5f5b; background: #e6f4f0;
             border-radius: 4px; padding: 2px 6px; font-weight: 700; margin-bottom: 6px }
.case h2 { margin-bottom: 3px }
.case .meta { color: #426575; font-size: 9.7pt; margin-bottom: 7px }
.case .flow { margin: 10px 0 }
.case .details p { margin-top: 7px }
.concept { background: #eff8f7; border-left: 4px solid #20847d; padding: 12px 13px; border-radius: 0 8px 8px 0; margin-top: 12px }
.concept h2 { margin: 3px 0 6px }
.concept p + p { margin-top: 6px }
.proof { color: #4c6978; font-size: 9pt; line-height: 1.43; margin-top: 7px }
footer { border-top: 1px solid #b8d0d5; padding-top: 6px; margin-top: auto;
         display: flex; justify-content: space-between; color: #4b6876; font-size: 9pt }
'''

def flow(*items):
    return '<div class="flow">' + ''.join(f'<div class="step"><b>{label}</b><span>{detail}</span></div>' for label, detail in items) + '</div>'

def page(num, content):
    return f'''<section class="sheet">
      <div class="mast"><span>崔灏 · 个人作品集</span><span class="right">AI 入企黑客松 · 永联实业专场</span></div>
      {content}
      <footer><span>{anchor("profile","GitHub · cuic19053-hue")}　·　2026.12</span><span>{num} / 3</span></footer>
    </section>'''

p1 = f'''
<div class="hero">
  <div><p class="kicker">开源 AI 应用</p><h1>Stardust Agent</h1>
    <p class="hero-sub">大学生竞赛与立项申报工作台</p>
    <p class="hero-role">发起人 / 核心架构师 · 2026.07 至今</p>
  </div>
  <img src="{cover}" alt="Stardust Agent 项目宣传图">
</div>
<p class="logline">学生准备竞赛、科研立项和奖学金申报时，资料散落在口述、聊天和附件中，学校规范也不统一。工作台把资料整理、事实核对、分章起草和 Word 导出放进同一个流程。</p>
<div class="metrics">
  <div class="metric"><b>35</b><span>类申报场景指南</span></div>
  <div class="metric"><b>1400+</b><span>累计用户</span></div>
  <div class="metric"><b>200+</b><span>付费用户</span></div>
  <div class="metric"><b>1 万+</b><span>抖音演示获赞</span></div>
</div>
<div class="block">
  <h2>从资料到可编辑文稿</h2>
  {flow(('整理资料','导入学校通知与项目材料，接收学生口述'),('提取并关联原文','把候选信息对应到来源，标注计划、成果或待核对状态'),('人工核对','确认后入档，可修改条目或补充缺失材料'),('分章编辑与导出','检索已确认信息起草，逐章修改后导出 Word'))}
</div>
<div class="block">
  <h2>我负责的工作</h2>
  <div class="cards"><article class="card"><h3>架构与工程实现</h3><p>用 Python、FastAPI 设计任务路由和检索工具，串联确认入档、章节编辑与导出，并通过 MCP 接入开发工具。</p></article>
  <article class="card"><h3>评测与实际使用</h3><p>构建可复现的口述提取演示，用合成样例检查字段覆盖、来源对应和整例通过。轻量模型可在浏览器端完成推理。</p></article></div>
</div>
<div class="block">
  <h2>演示与开源记录</h2>
  <div class="link-row">{anchor("stardust","项目仓库")}{anchor("live","在线工作台")}{anchor("demo","口述提取演示")}{anchor("douyin","抖音作品 · 1 万+ 赞")}{anchor("glama","Glama MCP 目录")}</div>
  <p class="proof">用户与付费数据按项目当前口径填写，GitHub 与演示链接可供核查。</p>
</div>'''

p2 = f'''
<h1 class="page-title">多模态辅助与业务流程原型</h1>
<p class="subtitle">从用户的实际操作出发，验证模型与规则如何分工。</p>
<article class="case">
  <span class="tag">端云协同 · 多模态</span><h2>光语助手 LuminaAssist</h2>
  <p class="meta">队长 / AI 全栈负责人 · 2026.07–2026.08</p>
  <p>面向视障用户和长者，将看药品说明、辨认物品、理解常见设备面板等任务转成语音对话。用户通过语音发起任务，可听到识别结果或失败提示。</p>
  {flow(('语音触发','在鸿蒙端发起请求，采集需要的图像'),('分配任务','按高频规则或模型意图解析，交给端侧调度'),('端云协同','按任务调用端侧能力、FastAPI 代理或 <nobr>Qwen-VL</nobr>'),('语音反馈','播报结果，必要时使用离线反馈兜底'))}
  <div class="details">
    <p><b>我的工作</b>　带队推进原型，负责双层任务路由、端云联调和视觉与语音交互的整合。</p>
    <p><b>竞赛结果</b>　中国高校计算机大赛 C4.AI 鸿蒙赛道全国复赛三等奖。</p>
  </div>
</article>
<article class="case">
  <span class="tag">企业办公 · 无代码</span><h2>智能会议室管理系统</h2>
  <p class="meta">产品设计 / AI 提示词工程 · 2026.03</p>
  <p>面对企业会议室预约繁琐、时间冲突和流转不清的问题，将预约规则和操作节点整理为可试用的原型。</p>
  {flow(('梳理需求','拆分预约、冲突和状态变化'),('搭建原型','用无代码工具组织预约和流转'),('演示验证','用常见预约场景检查操作路径'))}
  <div class="details"><p><b>竞赛结果</b>　美团 NoCode 创新挑战赛全国优秀奖。</p></div>
  <div class="link-row">{anchor("meituan","查看项目仓库")}</div>
</article>
<div class="block">
  <h2>能迁移到永联的做法</h2>
  <p>先用样例走通业务，再把规则明确的步骤做成稳定流程，把需要判断的结果留给一线人员复核。</p>
</div>'''

p3 = f'''
<h1 class="page-title">企业工程实践</h1>
<p class="subtitle">对接已有流程，交付可操作、可复核的工具。</p>
<article class="case">
  <span class="tag">教育科技</span><h2>凯陌科技 · 信奥教学平台与 AI 私教</h2>
  <p class="meta">AI 全栈与系统研发实习生 · 2026.09 起</p>
  <p>在 LearnHouse 集成容器化题目评测，开发编程题批量解析、测试点入库、自动组卷与机房代码回收工具。基于 DeepTutor 二次开发自适应私教，参与知识点切分、掌握度评测和学情报告导出。</p>
  <p class="proof">相关技术：Python、Next.js、Docker、go-judge、DeepTutor</p>
</article>
<article class="case">
  <span class="tag">出海内容生产</span><h2>郑州云图数据科技 · 音视频自动化</h2>
  <p class="meta">全栈开发实习生 · 2026.08–2026.09</p>
  <p>搭建多语种视频生成接口，实现字幕切分与时间轴对齐、音频混音和硬字幕压制。增加用量记账及预算熔断，并用 GSAP、OGL 制作具身智能交互课件。</p>
  <p class="proof">相关技术：FastAPI、FFmpeg、GSAP、OGL</p>
</article>
<article class="case">
  <span class="tag">当前实习 · 开源协作</span><h2>ShareAI Lab · Agent Harness 与运行时</h2>
  <p>目前在 ShareAI Lab 团队实习。为团队开源项目 Learn Claude Code 提交过上下文压缩、后台任务与协作逻辑改进，也补充了测试和文档。</p>
  <div class="link-row">{anchor("lab","团队主页")}{anchor("contrib","我的公开贡献记录")}</div>
</article>
<div class="concept">
  <p class="kicker">永联 AI 入企黑客松 · 三等奖</p><h2>AI 5D 商业街运营管理平台</h2>
  <p>面向招商与财务协同，把三维街区、时间轴和租务数据放进同一份铺位档案，支持一铺一档、合同历史、欠缴与续租联合跟进，以及业财对账。</p>
  <p><b>我的工作</b>　完成合同文字 PDF、扫描版 PDF 和图片导入，提取租期、租金、付款周期与免租条款，按人工复核结果生成收款计划，并用合成账套与自动化测试验证等额错账定位。</p>
  <div class="link-row">{anchor("fiveD","GitHub 项目")}</div>
</div>'''
document('崔灏｜个人作品集', portfolio_css, page(1, p1) + page(2, p2) + page(3, p3), 'portfolio-print.html')
