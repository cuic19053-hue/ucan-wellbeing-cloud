# 四个独立作品前端

这是黑客松展示用的四个独立前端作品，使用 React + Vite 构建。当前版本采用工业现场系统视觉，每个作品有自己的业务材料、警示色和核心交互。

## 启动

```bash
cd frontend
npm install
npm run api
npm run dev -- --port 4173
```

也可以同时启动前端和本地业务运行时。

```bash
npm run dev:full
```

打开 `http://localhost:4173/` 进入作品展厅。

## 作品入口

- `http://localhost:4173/time-orchestration` 装维中枢
- `http://localhost:4173/simulated-training` 营业实训
- `http://localhost:4173/document-evidence` 标书核验
- `http://localhost:4173/wellbeing-cloud` 关怀值班

## 构建检查

```bash
npm run build
npm run test:smoke
```

当前版本包含本地 API 运行时和四类业务 Agent 的会话逻辑。演示数据来自本地 fixtures，业务动作通过带临时文件和备份恢复的本地 JSON 状态文件保存，API 重启后可以恢复演示进度。文证引擎报告接口会生成可下载的真实 PDF 文件。`test:smoke` 会在临时端口和临时状态文件中验证四类核心数据流、状态回写和 PDF 下载，不会污染当前演示状态。

运行时状态保存在 `server/data/runtime-state.json`，旁路备份为 `runtime-state.json.bak`，临时写入文件为 `runtime-state.json.tmp`，这些文件已加入忽略规则。当前实现用于黑客松演示，尚未接入生产系统、真实账号体系、权限控制和生产数据库。生产接入时应将状态层替换为带事务、权限和审计策略的数据库服务。
