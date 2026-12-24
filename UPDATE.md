# 更新手册（给 Claude / Codex）

用户只需说："按 UPDATE.md 更新数据"。按顺序执行，任何一步的警告都要处理或告诉用户，不要忽略。

## 1. 自动更新（约 1 分钟，随时可跑）
```
npm run data:update
```
依次抓取教育部学校目录（data.govt.nz，每晚更新）、全部学校的 ERO 页面与报告，再合并校验。
单校抓取失败会沿用旧数据并列出。筛出的学校少于 60 所会中止，说明上游字段变了。

## 2. 看 `git diff --stat data/`
学校增减、改名、EQI 或人数大幅变化时，先核实再继续。

## 3. 提取新报告的达标档位
第 1 步末尾若提示"报告已更新或未提取档位的学校"，按 `docs/codex/03-bands.md` 的规则，只为这些学校更新
`data/manual/ero-bands.json`。铁律：
- `quote` 必须是 `data/sources/ero-text/{id}.txt` 里的逐字原文，构建时会校验，对不上就失败。
- 报告没有用官方量词（如只说 "a majority"）时 `band` 填 `null`，不要猜。
- 只取全校、当前、达到课程标准的比例；不取子群体、进步幅度或目标。

## 4. 翻译新增的英文
```
node scripts/list-untranslated.mjs
```
有待译内容时，按 `docs/codex/04-translate.md` 补进 `data/manual/zh.json`。

## 5. 高中成绩（每年约 8–9 月，教育部公布上一年离校生数据后）
按 `docs/codex/01-attainment.md` 更新 `data/manual/attainment.json`。
Education Counts 会拒绝自动请求（403）：不要伪装浏览器绕过，用搜索摘录，或请用户在浏览器里打开后把数据存到 `data/inbox/`。

## 6. 校验并构建
```
npm run data:build
npm test
npm run build
```
排名快照变化是预期内的：先人工看一遍变化是否说得通，再运行 `npx vitest run -u`。

## 原则
- 没有数据就留空。不估算、不插值、不凭记忆填。
- 每个数字都要能追溯到来源链接。
- 口径只在 `scripts/config.mjs`（范围）和 `src/lib/metrics.ts`（指标、权重、文案）里改。
