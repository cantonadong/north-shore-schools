# Task A: shell, filters, ranking

First read docs/codex/02-common.md and obey it. Files you own:
index.html, src/main.tsx, src/App.tsx, src/components/FilterPanel.tsx, WeightPanel.tsx, RankView.tsx, CompareTray.tsx, AboutDialog.tsx

Task B (other Codex) exports, you import (lazy-load MapView and ScatterView and CompareView with React.lazy):
- `MapView`, `ScatterView`: default exports, props `ViewProps & { rows: Row[] }`
- `CompareView`: default export, props `ViewProps`
- `SchoolDrawer`: named export from ./components/SchoolDrawer, props `ViewProps & { school: School | null; onClose: () => void }`

## App
- State from fromQuery(location.search); every change writes toQuery via history.replaceState (pushState on view change and
  opening a school); handle popstate. Drop compare/open ids that are not in schoolById.
- `toggleCompare` caps at MAX_COMPARE; when full show a short inline message in the tray ("最多对比 4 所，先移除一所").
- Theme: follow OS, toggle button stores choice in localStorage; set data-theme before first paint (inline script in index.html).
- index.html: lang="zh-CN", title "北岸公立学校对比", inline SVG favicon as data URI, theme-color.
- Header: site name "北岸公立学校" , one line with counts and data date (dataset.updated.directory), view tabs
  (排名 / 地图 / 背景与成绩 / 对比 with count), buttons: 复制链接, 数据说明, theme. Tabs become a bottom bar below 768px.
- Layout: desktop >= 1024px left filter column 280px (sticky, own scroll) + main. Below that filters open in a sheet
  via a "筛选" button showing the number of active filters. The filter column is hidden in the compare view.

## FilterPanel
Search box; multi-select checkbox chips for 学段, 区域, 性质, 性别 (labels from metrics.ts, each with the count of schools it would
match given the other filters); 招生分区 (不限/有/无); 只看有 ERO 14 项评级; 不收捐款的学校; min sliders for l3, ue, l2, retention17, eroMean;
EQI range (max) and roll range (min/max). A slider at its floor removes the key from state. Note under the sliders:
"设了门槛后，没有该项数据的学校会被隐藏。" "清除全部" sets empty arrays/everything unrestricted; "恢复默认" restores defaults
(both keep view/compare/weights). Picking 学段 = 小学 or 初中 only should still give a useful page, see below.

## RankView (the hero screen, make it excellent) props: ViewProps & { rows: Row[] }
- Top: sort control (score + every metric + name) with direction button, result count, and for sort=score the WeightPanel.
- Rows, not cards: rank numeral (large, tabular), name + suburb·学段·性质·年级, a horizontal bar for the active sort value with
  the number, four small stats (UE, L3, ERO 平均, EQI) with labels in a sticky header that also sort on click, TideStrip,
  and an add-to-compare toggle (accent when selected). Row click opens the school (state.open). Animate reorder with motion layout.
- Bars: from 0 for percentages and score, 1-4 scale for eroMean; diverging around a zero line for vsExpected and l3Trend; neutral
  colour for eqi/roll/intlPct. Single hue (sea).
- Unranked schools go in a separate section titled "没有名次" with the reason per row (数据覆盖不足 xx% / 样本小 / 暂无该项数据).
- Primary/intermediate schools have no NCEA. If no row in the current filter can be ranked by score, show an explanatory line
  ("小学和初中没有 NCEA 成绩，无法计算综合分。可改按 ERO 评级、人数等排序。") with buttons that switch the sort, and list the
  schools by name; for such rows show ero.summary.teaching / learners text (English original, 1 line clamp) in place of the empty stats.
- Mobile: two-line rows, bar under the name, stats wrap; no horizontal scroll.
- Empty state: say which filters exclude everything, with a clear button.

## WeightPanel
Presets as segmented buttons (PRESETS with note), and an expandable set of sliders for WEIGHT_KEYS 0-100 showing the normalised
share in %. Hint line: "每项按全部学校的最低到最高换算成 0–100 再加权，0 分只代表本站最低，不代表零分。缺数据的项按其余权重折算，覆盖率低于 60% 不给分。"

## CompareTray
Fixed bottom bar (above mobile tab bar) when compare.length > 0 and view != compare: school names with SERIES dots, remove buttons,
"开始对比" primary button (enabled at >= 2). Must not cover the last list row (add bottom padding).

## AboutDialog (native <dialog>)
Sources and dates: 教育部学校目录 (data.govt.nz, 每晚更新), ERO 报告, 教育部 Education Counts 离校生数据 (搜索摘录并用人数反算核对), UE via Kiwiblog;
scope (State + State Integrated; not private/charter; 区域定义); every METRICS hint; limits: 没有每校出勤率; ERO 新版评级自 2026 年起四年内逐校覆盖,
没有评级不代表差; 只比较离校生口径; 招生分区以学校官网为准。
