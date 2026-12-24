# AI 入企黑客松四赛题共用平台 Spec

版本 v0.1  
目标活动 郑州联通 × 中源黑客松  
建议仓库名 `unicom-ai-hackathon`

## 1. 项目定位

做一个可切换场景的 AI 入企工作台，共用一套数据接入、知识检索、Agent 编排、结果评估和审计能力，支持四个赛题的演示版本。

首要主线选择需求15，装维工单时限监控与自动预警督办。开放课题一作为第二场景，投标文件质检和员工心理关爱作为可切换演示模块。

这样安排可以让团队在两天内完成一个完整产品，同时保留多个赛题的适配能力。

## 2. 赛题优先级

| 优先级 | 赛题 | 适合原因 | 两天完成度 |
| --- | --- | --- | --- |
| P0 | 需求15 装维工单时限监控与自动预警督办 | 与工单协同 Agent 想法直接匹配，价值容易量化 | 高 |
| P1 | 开放课题一 一线营业员 AI 情景陪练与智能考评 | 交互效果直观，适合路演展示 | 高 |
| P2 | 投标文件 AI 全量质检 | 与 Stardust Agent 的文档、检索和事实核对能力匹配 | 中高 |
| P3 | AI 智能心理关爱 | 有价值，但安全边界和隐私设计要求更高 | 中 |

## 3. 推荐仓库结构

```text
unicom-ai-hackathon/
├── apps/
│   └── web/                         # React 或 Next.js 工作台
├── services/
│   ├── api/                         # FastAPI 接口
│   └── worker/                      # 异步解析与评估任务
├── packages/
│   ├── agent/                       # LangGraph 状态机与工具调用
│   ├── retrieval/                   # 文档解析、切分、向量检索
│   ├── evaluator/                   # 规则评分和模型评分
│   ├── policy/                      # 脱敏、权限、审计和安全策略
│   └── schemas/                     # Pydantic 数据结构
├── scenarios/
│   ├── work-order-sla/              # 需求15
│   ├── sales-roleplay/              # 开放课题一
│   ├── bid-review/                  # 投标文件质检
│   └── wellbeing/                   # AI 智能心理关爱
├── fixtures/
│   ├── work-orders.json
│   ├── roleplay-cases.json
│   ├── tender-requirements.pdf
│   ├── tender-response.pdf
│   └── wellbeing-checkins.json
├── docs/
│   ├── SPEC.md
│   ├── DEMO.md
│   ├── DATA-SAFETY.md
│   └── EVALUATION.md
├── docker-compose.yml
├── .env.example
└── README.md
```

## 4. 共用产品能力

### 4.1 工作台首页

- 选择赛题场景
- 查看脱敏演示数据
- 运行一次完整流程
- 展示结论、依据、建议动作和审计记录
- 使用固定 Demo 模式，保证现场没有外部网络时也能演示

### 4.2 共用 Agent 流程

```text
数据导入
  ↓
字段标准化与脱敏检查
  ↓
规则判断
  ↓
知识检索
  ↓
Agent 任务拆解
  ↓
工具调用或报告生成
  ↓
结果评分
  ↓
人工确认
  ↓
审计记录
```

所有自动生成的结论都要显示依据。所有高风险动作都只生成建议，不直接操作真实系统。

### 4.3 共用数据结构

```python
class Evidence(BaseModel):
    source_id: str
    source_type: str
    excerpt: str
    confidence: float

class AgentResult(BaseModel):
    status: str
    summary: str
    actions: list[str]
    evidence: list[Evidence]
    risks: list[str]
    requires_human_review: bool

class AuditEvent(BaseModel):
    request_id: str
    actor: str
    action: str
    input_hash: str
    output_hash: str
    created_at: datetime
```

## 5. 场景一 需求15 工单时限监控

### 5.1 MVP

- 导入一批脱敏工单
- 自动识别工单类型、区域、责任人、当前环节和截止时间
- 判断正常、临期、超期和高风险状态
- 生成催办建议和升级路径
- 生成区域、责任人和工单类型维度的统计摘要

### 5.2 演示流程

1. 导入 30 至 50 条模拟工单
2. 系统自动找出临期和超期工单
3. 点击一条工单，展示判断依据
4. 生成一条符合业务语气的催办话术
5. 点击模拟升级，生成升级记录
6. 输出当天督办摘要

### 5.3 数据字段

```text
工单编号
工单类型
用户区域
受理时间
承诺完成时间
当前状态
责任班组
责任人
最近处理记录
是否重复派单
```

### 5.4 评估指标

- 临期工单识别准确率
- 超期工单识别准确率
- 催办建议是否引用具体字段
- 一次处理耗时与人工逐条检查的对比
- 是否保留人工确认和操作记录

## 6. 场景二 开放课题一 营业员情景陪练

### 6.1 MVP

- AI 扮演客户
- 营业员选择宽带办理、套餐咨询、投诉处理等场景
- AI 根据场景脚本推进对话
- 对话结束后按规则评分
- 输出遗漏信息、表达问题、合规风险和改进话术

### 6.2 推荐实现

先做文字对话，语音作为加分项。这样可以先保证流程稳定，再接入浏览器录音或语音服务。

评分维度建议包括需求理解、信息完整、方案匹配、表达清晰、服务规范和风险控制。

### 6.3 演示流程

1. 选择“宽带续约”场景
2. AI 客户提出模糊需求
3. 营业员连续追问并给出方案
4. 系统实时显示已收集字段
5. 对话结束后输出评分卡和改进建议

## 7. 场景三 投标文件 AI 全量质检

### 7.1 MVP

- 上传招标要求和投标响应文件
- 抽取条款、参数、时间、金额和服务承诺
- 生成逐条响应矩阵
- 检查漏答、错答和前后不一致
- 给出原文依据和修改建议
- 导出质检报告

### 7.2 重点规则

- 招标要求是否有对应响应
- 技术参数是否前后一致
- 服务期限、数量、金额是否一致
- 是否出现无法证明的绝对承诺
- 是否缺少资质、交付、售后等章节

### 7.3 演示数据

准备一组脱敏 PDF，故意植入 5 个可发现问题。演示时让系统逐条找出问题，并显示对应页码和文本依据。

## 8. 场景四 AI 智能心理关爱

### 8.1 MVP

- 员工匿名填写简短状态
- 系统识别压力、疲劳、孤独和工作负荷等信号
- 推荐企业内部支持资源
- 对高风险表达触发人工介入提示
- 管理端只展示脱敏趋势，不展示个人原文

### 8.2 安全边界

- 不做心理疾病诊断
- 不给出替代专业人员的结论
- 不保存可识别个人身份的原文
- 高风险情况只提示人工介入和既有支持渠道
- 作品演示使用虚构数据

这个场景适合做成第二阶段模块。现场主路演建议优先展示需求15或开放课题一。

## 9. 推荐开源项目

### 9.1 可直接作为技术底座

- [LangGraph](https://github.com/langchain-ai/langgraph) 适合编排有状态 Agent、人工确认、分支流程和工具调用。仓库采用 MIT 许可证。
- [Docling](https://github.com/docling-project/docling) 适合 PDF、表格和文档结构化，主要用于投标文件质检。仓库采用 MIT 许可证。
- [Qdrant](https://github.com/qdrant/qdrant) 适合知识库向量检索和证据召回。仓库采用 Apache-2.0 许可证。
- [Rasa BOS Hackathon 2026](https://github.com/RasaHQ/rasa-bos-hackathon-2026) 可以参考黑客松项目的启动方式、语音、跨会话记忆、ReAct 和 MCP 组合。仓库采用 MIT 许可证。
- [Elnora AI Agent Hackathon Starter Kit](https://github.com/Elnora-AI/elnora-ai-agent-hackathon-starter-kit) 可以参考黑客松脚手架、启动说明和 Agent 项目组织方式。仓库采用 Apache-2.0 许可证。

### 9.2 适合参考产品形态

- [Dify](https://github.com/langgenius/dify) 适合参考 Agent 工作流、RAG 应用和可视化编排。
- [n8n](https://github.com/n8n-io/n8n) 适合参考工单触发、通知、审批和外部系统连接。
- [Open WebUI](https://github.com/open-webui/open-webui) 适合参考本地模型对话界面和多模型入口。
- [Langfuse](https://github.com/langfuse/langfuse) 适合参考 Agent 调用链、Prompt 版本和评测记录。

Dify、n8n、Open WebUI 和 Langfuse 的仓库许可及二次分发条件需要在真正复制代码或打包发布前逐项核对。当前 Spec 只建议参考产品设计和接口思路。

### 9.3 数据和小型示例

- [Bitext Customer Support LLM Chatbot Training Dataset](https://github.com/bitext/customer-support-llm-chatbot-training-dataset) 可用于客服对话的字段设计和测试样例参考。仓库未明确展示标准开源许可证，正式项目不直接打包数据，先核对数据授权。
- [AI Sales Roleplay Evaluation System](https://github.com/Marshalherald/ai-sales-roleplay-evaluation-system) 可参考陪练、销售对话评分、教练建议和报告生成的产品流程。它更适合作为实现思路参考，不直接复制代码。

## 10. 技术选型

| 层级 | 推荐方案 | 目的 |
| --- | --- | --- |
| 前端 | Next.js 或 React | 快速搭建工作台和演示页面 |
| API | FastAPI | 提供场景接口、文件接口和评估接口 |
| Agent | LangGraph | 有状态流程、人工确认和工具调用 |
| 文档 | Docling | PDF 和表格解析 |
| 检索 | Qdrant | 证据召回和知识库检索 |
| 数据库 | SQLite 或 PostgreSQL | 工单、评分和审计记录 |
| 本地模型 | Ollama 或已有模型网关 | 断网演示和开发调试 |
| 评测 | Python 规则 + LLM Judge | 可解释评分和回归测试 |
| 部署 | Docker Compose | 一条命令启动现场 Demo |

## 11. 两天开发计划

### 第一天上午

- 确定主赛题为需求15
- 准备工单、规则和演示数据
- 搭好 FastAPI、前端和数据库
- 完成导入、列表和状态统计

### 第一天下午

- 接入 Agent 状态机
- 完成临期识别、催办建议和升级模拟
- 加入证据面板和审计记录
- 完成第一轮可演示闭环

### 第一天晚上

- 加入开放课题一的场景切换
- 准备三套陪练脚本和评分规则
- 录制一段备用演示视频

### 第二天上午

- 增加投标文件质检或心理关爱模块
- 补齐异常状态和空数据状态
- 做数据安全检查和离线演示检查

### 第二天下午

- 固定演示数据和演示路径
- 做三次完整路演排练
- 准备作品说明、架构图和指标对比

## 12. 路演主线

推荐用一个故事串起来。

> 一线工作每天面对大量工单、客户沟通和业务材料。这个工作台把业务数据变成可追踪的任务，把规则变成可解释的判断，把 AI 结论变成人工可确认的下一步动作。

主路演展示需求15，第二段展示开放课题一，最后用投标质检或安全审计模块说明平台的可扩展性。

## 13. 完成标准

- 一条命令可以启动前端、API、数据库和向量服务
- 需求15可以在 3 分钟内完成完整演示
- 所有结论都能看到依据
- 高风险动作需要人工确认
- 演示数据全部为脱敏或虚构数据
- 页面能显示模型调用失败时的降级提示
- README 包含启动方式、演示账号和数据安全说明
- 路演可以在没有外部网络的情况下完成
