# Task A: shell, filters, ranking

First read docs/codex/02-common.md and obey it. Files you own:
index.html, src/main.tsx, src/App.tsx, src/components/FilterPanel.tsx, WeightPanel.tsx, RankView.tsx, CompareTray.tsx, AboutDialog.tsx

Task B (other Codex) exports, you import (lazy-load MapView, ScatterView, CompareView with React.lazy):
- `MapView`, `ScatterView`: default exports, props `ViewProps & { rows: Row[] }`
- `CompareView`: default export, props `ViewProps`
- `SchoolDrawer`: named export from ./components/SchoolDrawer, props `ViewProps & { school: School | null; onClose: () => void }`

## App
- main.tsx wraps App in I18nProvider and imports index.css.
- State from fromQuery(location.search); every change writes toQuery via history.replaceState (pushState on view/level change and
  opening a school); handle popstate. When lang is en keep lang=en in the URL. Drop compare/open ids that are not in schoolById.
- `toggleCompare` caps at MAX_COMPARE; when full show a short inline message in the tray ("最多对比 4 所，先移除一所").
- Theme: follow OS, toggle button stores choice in localStorage; set data-theme before first paint (inline script in index.html).
- index.html: lang="zh-CN", title "北岸公立学校对比", inline SVG favicon as data URI, theme-color.
- Header: site name "北岸公立学校" / "North Shore public schools", one line with counts and data date (dataset.updated.directory);
  a language switch "中 / EN" (visible at every width, aria-pressed), theme, 复制链接, 数据说明.
- Under it the LEVEL switch, prominent: 小学 初中 高中 特教 with counts (levelOf). Then view tabs 排名 / 地图 / 背景与成绩 / 对比 (count).
  View tabs become a bottom bar below 768px.
- Layout: desktop >= 1024px left filter column 280px (sticky, own scroll) + main. Below that, filters open in a sheet
  via a "筛选" button showing the number of active filters. The filter column is hidden in the compare view.

## FilterPanel (all applied on top of state.level)
Search box; 年级范围 for primary only (不限 / 读到 6 年级 / 读到 8 年级 = upTo); multi-select checkbox chips for 区域, 性质, and 性别 (secondary only), each
with the count it would match given the other filters; 招生分区 (不限/有/无); 只看有 ERO 14 项评级; 不收捐款的学校.
Thresholds: primary/intermediate = "至少" select or segmented control per band metric (reading, writing, maths, attendance; options 不限,
略过半数, 大部分, 绝大多数, 几乎全部 = 3,4,5,6) + eroMean slider; secondary = sliders for l3, ue, l2, retention17, eroMean.
Every level: EQI max slider, roll min/max. A control at its floor removes the key from state. Note: "设了门槛后，没有该项数据的学校会被隐藏。"
"清除全部" = everything unrestricted incl. areas []; "恢复默认" = defaults for this level. Both keep view/compare/weights/level.

## RankView (the hero screen, make it excellent) props: ViewProps & { rows: Row[] }
- Top: sort control (score + metricsFor(level) + name) with direction button, result count, and for sort=score the WeightPanel.
- Rows, not cards. Primary/intermediate row: rank numeral (large, tabular; ties share a rank, show "并列" when tied), name + suburb·年级·性质, a horizontal bar
  for the active sort value with the number, then four band cells 阅读 写作 数学 出勤, each a 6-step meter (filled steps, single hue sea) with the
  BAND_LABEL under it, TideStrip when ratings exist else blank, EQI, ERO report date, and an add-to-compare toggle (accent when selected).
  Secondary row: same frame with UE, L3, ERO 平均, EQI instead of band cells. Sticky header labels sort on click.
  Row click opens the school (state.open). Animate reorder with motion layout.
- Bars: from Metric.scale when set (score 0-100); diverging around a zero line for vsExpected and l3Trend; neutral colour for better===0.
- Bands are coarse, so many ties are expected: one short line above the list says so ("ERO 只公布档位，不公布百分比，所以并列很常见。").
- Unranked schools go in a separate section "没有名次" with the reason per row (数据覆盖不足 xx% / 样本小 / 暂无该项数据 / 最近报告早于 ERO 公布达标结论 + date),
  sorted by name, still showing everything known (EQI, roll, date) and clickable. This section matters: about 28 primary schools are in it.
- specialist: name list with facts, no ranking claims.
- Mobile: name and rank line, bar, then band cells in a 4-column grid; no horizontal scroll.
- Empty state: say which filters exclude everything, with a clear button.

## WeightPanel
Presets as segmented buttons (with note), and an expandable set of sliders for weightKeysFor(level) 0-100 showing the normalised
share in %. Hint line: "档位和评级按满量程、百分比按全部学校的最低到最高，换算成 0–100 再加权。缺数据的项按其余权重折算，覆盖率低于 60% 不给分。" Score is this site's own
calculation, not an official grade: say so.

## CompareTray
Fixed bottom bar (above mobile tab bar) when compare.length > 0 and view != compare: school names with SERIES dots, remove buttons,
"开始对比" primary button (enabled at >= 2). Must not cover the last list row (add bottom padding).

## AboutDialog (native <dialog>)
Sources and dates: 教育部学校目录 (data.govt.nz, 每晚更新), ERO 学校报告 (达标档位附逐字原文), 教育部 Education Counts 离校生数据 (搜索摘录并用人数反算核对), UE via Kiwiblog;
scope (State + State Integrated; not private/charter; 区域定义); every METRICS hint; band ranges; limits: 新西兰没有官方公布每所小学的考试成绩, ERO 档位是
唯一官方的每校依据; 报告日期不同(2024–2026)，对比时要看日期; 没有新报告不代表差; 中文译文由 AI 翻译，以英文原文为准; 招生分区以学校官网为准.
