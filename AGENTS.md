# 北岸公立学校对比

纯静态站（Vite + React + TypeScript + Tailwind），中英双语，默认中文，小学优先。更新数据看 `UPDATE.md`。

```
scripts/       抓取、解析、合并校验（config.mjs 定义收录范围）
data/sources/  机器抓取，不要手改
data/manual/   人工/AI 整理：ERO 档位、高中成绩、中文译文；每条都带来源或原文
data/inbox/    用户手动下载的官方文件
src/data/      由 npm run data:build（学区 zones.json 由 data:zones）生成，不要手改
src/lib/       指标、评分、筛选、双语；所有口径在这里，UI 不自行计算
src/components 界面
```

- 开发：`npm run dev`（端口 5199）；测试：`npm test`；构建：`npm run build`；生成根目录可双击打开的 `学校对比.html`：`npm run html`（改动数据或界面后重跑；含评价正文，不进仓库、不公开发布）
- 界面文字一律写成 `t(l('中文', 'English'))`；ERO 英文原文用 `<Quote>` 显示
- 颜色只用 `src/index.css` 里的令牌
- 初中栏 = 所有开设 7–8 年级的学校，不只是独立初中；一所学校可以出现在多栏（`inLevel`）
- “不推荐”规则只在 `concerns()`：只用官方数据，缺数据不算理由，不采用网友反馈
- 网友反馈（`data/manual/feedback.json`）只存主题、正负面和链接；逐条正文（隐去人名的双语文本）只放 `data/private/`，不进仓库，不公开发布；只用于标签和综合分里可调的“口碑”
- 学校官网信息（`data/manual/profiles.json`）每条都带逐字原文和网址，由 `scripts/profile-pack.mjs merge` 核对；不参与评分
- 综合分用固定标尺（`pointsOf`），规则文案只写在 `SCORE_RULES`
- 首屏只带 `schools.json`；官网原文、来源和校服商品名在 `details.json`，用 `useDetails()` 按需加载
- 推送到 `main` 会由 GitHub Actions 测试并发布到 https://cantonadong.github.io/north-shore-schools/ ，公开网站不带评价正文
- 数据缺失显示"–"，绝不显示 0，也绝不编造
