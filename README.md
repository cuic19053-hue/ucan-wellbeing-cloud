# 关怀值班 · 员工状态与关怀系统

这是 UCAN AI 入企黑客松四个作品中的独立作品仓库，只保留「关怀值班」这一条作品入口，可单独安装、启动和演示。

## 启动

```bash
cd frontend
npm install
npm run api
npm run dev -- --port 4173
```

打开 http://localhost:4173/ ，点击首页作品卡片进入 `/wellbeing-cloud`。

## 检查

```bash
npm run build
npm run test:smoke
```

仓库内保留本地 API 运行时、演示数据和该作品的完整前端源码。运行时状态只写入本地演示文件，不会污染其他作品。

总仓库：https://github.com/cuic19053-hue/ucan-ai-hackathon-2026
