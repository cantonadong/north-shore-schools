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

同时更新 `src/lib/metrics.ts` 里的 `NATIONAL`（全国 2 级、3 级达成率，“不推荐”的判定线）。2025 年数值来源：
https://www.odt.co.nz/news/national/rise-in-school-leavers-with-no-qualifications-gurbtnkl

## 6. 校验并构建
```
npm run data:build
npm test
npm run build
```
排名快照变化是预期内的：先人工看一遍变化是否说得通，再运行 `npx vitest run -u`。

## 7. 独立核验（数据有较大更新时必做）
- `npm run data:audit`：重新抓官网，核对收录范围、目录字段、ERO 报告日期，并检索无档位学校的报告里是否其实写了达标结论。
  校名去掉"(Auckland)"等后缀属正常差异；2019–2020 年旧报告里的结论不使用。
- 达标档位盲测：把 `data/sources/ero-text` 复制到仓库外的空目录，按 `docs/codex/07-bands-blind-check.md` 让另一个模型重新提取，
  再与 `ero-bands.json` 比对。不一致的逐条看原文；报告自相矛盾时取较低档，并写 `note`（中英）。
- 高中成绩盲测：按 `docs/codex/06-secondary-crosscheck.md`。原表里的 "x" 是官方因人数太少而隐去，留空。

## 8. 学区边界（每学期末，教育部更新文件后）
该站拒绝程序访问。用 CentBrowser 打开下面的链接，浏览器会直接下载（用户的下载目录是 `D:\Download`），再复制到 `data/inbox/`：
https://www.educationcounts.govt.nz/__data/assets/file/0003/108606/Enrolmentschememaster.zip
```
npm run data:zones
```
收录学校增减后也要重跑。注意 zip 内 Readme.txt 列出的本期改动，以及尚未生效的新边界（地图会标出生效日期）。
不要改用 Eagle Technology 的 ArcGIS 图层：它更旧、经过简化，条款还要求配合 ArcGIS 软件使用。

## 9. 历年人数（每年约 9–10 月，教育部公布 7 月人数后）
同样用 CentBrowser 打开链接下载，再复制为 `data/inbox/student-rolls-by-school.xlsx`：
https://www.educationcounts.govt.nz/statistics/school-rolls/downloads/student-rolls-by-school.xlsx
```
npm run data:rolls
npm run data:build
```
脚本会与目录人数比较。目录日期更晚，小学略少、中学略多属正常；差距超过两成要核实（Vanguard Military School 年中离校多，2026 年差 23%，属已知情况）。

## 10. 网友反馈（每年一次即可）
仅供用户个人非商业使用。原文只留在 `data/cache/feedback/`（不进仓库），`data/manual/feedback.json` 只存主题、正负面和链接。
只收 2024 年起发布的评价（`config.mjs` 的 `FEEDBACK_FROM`）。口碑分和关键词正负按年份加权：最新一年 1，每早一年减 0.15，最低 0.25（`metrics.ts` 的 `recency`）。
霸凌、歧视、安全问题（`SERIOUS`）有一条就醒目标出，不管能否核实；归类后要专门再通读一遍找漏，补标写进 `feedback-review.json` 的 `themes`。
1. 请用户把 CentBrowser 以 `--remote-debugging-port=9222 --restore-last-session` 重开，并登录小红书和 Reddit。
2. `node scripts/collect-feedback.mjs reddit` 和 `... xhs`：小红书走无头浏览器（只借用登录状态，单页，不要并行），Reddit 在窗口里读；可断点续跑；要重新收集先移走旧的缓存文件。出现验证就停下，请用户处理，不要绕过。
3. SchoolParrot：依次运行 `scripts/feedback/parrot.mjs`、`parrot-items.mjs`（参数都是 `data/cache/feedback`）。正负面用评论者打的星，AI 只标主题。
4. `split.mjs` 分任务 → Codex 按 `docs/codex/11-feedback-tag.md` 归类 → `check.mjs` 抽查 → `review-prep.mjs` 盲审 → `review-merge.mjs` → `merge.mjs` 写入。
   之后每次只处理新帖：`split-new.mjs` → 两个模型互不看答案各归类一遍 → `compare.mjs`（只收一致的，其余看原文裁定）→ `merge.mjs`。SchoolParrot 的主题用 `parrot-agree.mjs` 核对两份。Facebook 公共主页用 `facebook.mjs`，天维网指定帖用 `skykiwi.mjs`。
   合并后再审一遍全部新记录（打卡、广告、玩笑、转述），裁定写进 `data/manual/feedback-review.json`，合并时自动套用。
5. “网友怎么说”：`merge.mjs` 会在工作目录写出 `gist-in.json`（含原文，不进仓库）。让 Claude 为满 4 条的学校各写两三句中英文概括，存进 `data/manual/feedback-gist.json`，`n` 填当时的评论条数；条数变了页面会自动隐藏旧概括，`data:build` 会列出要重写的学校。不引原话，不涉及个人，说法与人数相符。
6. 逐条评价：新记录要有双语正文，存进 `data/private/review-text.json`（`{ "<记录 id>": { lang, zh, en } }`，id 见 `gist-in.json`）。忠实翻译，人名一律隐去，性侵和自伤不写细节。这个文件和 `src/data/reviews.json` 不进仓库；`dist` 会带上正文，所以构建结果只供自己使用，不要公开发布。公开网站由 GitHub Actions 用仓库里的文件构建，不含正文。
7. 其他需要并行读网页的场合用 `tools/reader`（无头，可复用登录）。Reddit 拒绝无头访问，不要伪装。

## 原则
- 没有数据就留空。不估算、不插值、不凭记忆填。
- 每个数字都要能追溯到来源链接。
- 口径只在 `scripts/config.mjs`（范围）和 `src/lib/metrics.ts`（指标、权重、文案）里改。

## 12. NZQA 每校数据（每年约 2–4 月，NZQA 公布信息公开答复后）
在 https://www2.nzqa.govt.nz/about-us/official-information/oia/information-releases/ 找带每校 UE、优异率、奖学金、读写算统考（CAA）的 Excel，改 `scripts/build-nzqa.mjs` 里的网址，再运行 `npm run data:nzqa`、`npm run data:build`。
口径：优异率的分母是拿到 3 级的人数；奖学金 = Outstanding + Scholarship 两列之和（与 NZQA 2024 年分科 PDF 核对一致），除以当年 7 月 13 年级人数（来自历年人数文件，所以先跑第 9 步）。

## 13. 校园面积（学校搬迁或新建时）
`npm run data:campus`，边界取自 OpenStreetMap（ODbL，需署名）。对不上的学校在脚本里列出，留空，不要手填。

## 14. 学校官网信息：费用、校服、午餐、设施、社团、营地（每年 2 月开学后）
1. 移走 `data/cache/sites/`，运行 `npm run data:sites`；再加 `-- --render` 补抓靠脚本显示内容的网站。遵守 robots.txt，被拒绝就留空。
2. `node scripts/profile-pack.mjs pack <工作目录>` 打包，让 Claude 子代理按 `docs/codex/12-profile.md` 逐校提取。
3. `node scripts/profile-pack.mjs merge <工作目录>` 逐条核对原文和金额，对不上的剔除并列出；人工通读全部捐款和校产费后再 `npm run data:build`。
4. 只想补新页面时：`npm run data:sites -- --more [学校 ID…]`，保留原有页面，再重新打包提取。

以下没有公开的每校统一数据（2026-12-25 查过），不要用别的数字代替：升奥克兰大学、AUT 或海外大学的比例，教师族裔，校舍新旧和质量评级，班级人数。

## 15. 教师人数（每年约 5–6 月，教育部公布上一年数据后）

用户把 “Teacher numbers by school” Excel（https://www.educationcounts.govt.nz/statistics/teacher-numbers ，该站拒绝程序访问）放到 `data/inbox/Teacher-Numbers-By-School.xlsx`，再运行 `npm run data:teachers && npm run data:build`。RTLB 牵头学校（`metrics.ts` 的 `RTLB_LEAD`）不算师生比，更新时到教育部 Find an RTLB service 页核对名单。现用文件来自该文件 2026-11-05 的公开存档。师生比 = 同一年 7 月人数 ÷ FTTE，所以历年人数（第 9 步）也要更新到同一年。

## 16. 官方名单：泳池、免费午餐、获批新教室（每年一次）

`data/manual/official-lists.json`，每条带原文和网址，构建时补进设施和午餐。免费午餐名单每年会换，到 education.govt.nz 搜 “List of schools in the Healthy School Lunches programme”；新教室搜 “School property growth projects”；泳池是 Sport NZ 的 Auckland aquatics 表。按校名逐所核对，注意外地有同名学校。

没有公开的每校数据（2026-12-25 查过）：正常出勤率（教育部拒绝披露）、毕业生去各大学的人数、班级人数、教师流动率。

## 17. 校服网店标价（每年 1 月开学前）

`npm run data:uniforms && npm run data:build`，约 2 分钟。学校与网店的对应表在 `scripts/fetch-uniforms.mjs`，换供应商时改这里；NZ Uniforms 的学校名录在它的 Find Your School 页，注意外地有同名学校。School Uniform Co. 限制访问频率，脚本会排队慢读。Kindo（要登录）和 The Warehouse（人机验证）不读；OfficeMax MySchool 的文具清单要先填学生资料，也不读。
“基本三件”的口径在 `metrics.ts` 的 `uniformSet`，商品归类在 `build-data.mjs` 的 `UNIFORM_KINDS`；更新后抽查归类。学校自己写的整套约价放在 `official-lists.json` 的 `schoolStated`。

## 11. ERO 新版与旧版评级
- 新版（2026 年第 2 学期起）直接给 14 项级别，`npm run data:ero` 会自动解析，不用手工处理。学校换了新版报告后，会自动从旧版榜移到新版榜。
- 旧版（2025 年至 2026 年 5 月的 School Report）用固定句式，由 `src/lib/metrics.ts` 的 `OLD_WORDING` 换算成 1–4 级。更早的 Evaluation Report 没有统一句式，不换算。
- 依据：ERO 说明四级标尺没有改变（ERO School Reports: Explainer for schools and boards）；级别措辞见 School Improvement Framework Guide；
  2026-12-25 抽查全国 720 个学校页，其中 118 份旧版报告：学业、课程、持续改进、参与归属各只有四种句式，与四级一一对应。
  “教学”有五种，good 和 high quality 都算 3 级，这是本站的判断。用 143 份报告检验：high 的学校在学业、持续改进上平均 3.0 级（excellent 为 3.7），
  good 平均 2.4 级，所以 good 可能略偏高。
- 遇到认不出的句式，测试会失败。请查官方措辞后再补，不要猜。
