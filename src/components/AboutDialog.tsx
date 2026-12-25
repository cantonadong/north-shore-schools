import type { Ref } from 'react'
import { dataset } from '../lib/data'
import { l, useI18n } from '../lib/i18n'
import { BAND_LABEL, BAND_RANGE, METRICS, NATIONAL, PRESETS, SCORE_RULES } from '../lib/metrics'

export function AboutDialog({ref}:{ref:Ref<HTMLDialogElement>}) {
  const {t} = useI18n()
  const {directory,ero,attainment,feedback,nzqa,nzqaUrls} = dataset.updated
  return <dialog ref={ref} aria-labelledby="about-title" className="m-auto max-h-[88dvh] w-2xl max-w-[94vw] rounded-xl bg-surface px-5 pb-6 text-sm leading-relaxed text-ink">
    <form method="dialog" className="sticky top-0 flex items-center justify-between border-b border-line bg-surface py-3">
      <h2 id="about-title" className="text-xl font-semibold">{t(l('数据说明','About the data'))}</h2>
      <button className="min-h-10 rounded-lg bg-sunken px-4">{t(l('关闭','Close'))}</button>
    </form>
    <div className="space-y-3 py-4">
      <p>{t(l('收录公立与特色公立学校，不含私立和特许学校。区域包括传统北岸、Hibiscus Coast（Hibiscus and Bays 南纬 36.67° 以北）、上港桥西侧（Hobsonville、Whenuapai、West Harbour）和 Rodney 邻近的六所学校（Ahutoetoe、Coatesville、Dairy Flat、Riverhead、Wainui、Hare Krishna）。小区按教育部登记的街区归并，可能和当地习惯叫法或学区不同，例如 Westlake 两校登记在 Takapuna。','Includes state and state integrated schools, excluding private and charter schools. Areas cover the traditional North Shore, the Hibiscus Coast (Hibiscus and Bays north of 36.67° S), western Upper Harbour (Hobsonville, Whenuapai and West Harbour) and six nearby Rodney schools (Ahutoetoe, Coatesville, Dairy Flat, Riverhead, Wainui and Hare Krishna). Suburb groups follow the Ministry’s registered suburb, which can differ from local usage or school zones: both Westlake schools, for example, are registered in Takapuna.'))}</p>
      <h3 className="font-semibold">{t(l('综合分怎么算','How the score works'))}</h3>
      <p>{t(l('每项先换算成 0–100 分，再按权重平均。标尺固定，不受其他学校影响。这是本站的算法，不是官方评分；默认名次按单项官方数据排，不用综合分。','Each measure becomes 0–100 points, then we take the weighted average. The scale is fixed and does not depend on other schools. This is our method, not an official grade. Default ranks use a single official measure instead of this score.'))}</p>
      <ul className="list-disc space-y-1 pl-5">
        <li>{t(l('小学、初中：','Primary and intermediate: '))}{t(PRESETS.primary[0].note)}</li>
        <li>{t(l('高中：','Secondary: '))}{t(PRESETS.secondary[0].note)}</li>
        {SCORE_RULES.map(x=><li key={x.en}>{t(x)}</li>)}
      </ul>
      <h3 className="font-semibold">{t(l('“不推荐”是怎么定的','How “not recommended” is decided'))}</h3>
      <p>{t(l(`这是本站的判断，不是官方结论。满足任意一条就会标记，并默认隐藏：读写数三科平均低于 4/6；NCEA 2 级低于全国的 ${NATIONAL.l2}% 或 3 级低于 ${NATIONAL.l3}%（离校生不足 20 人的不判断）；ERO 在学业、进步、读写、数学、教学或领导力上评为“需改进”。缺少数据不会被标记。网友评论无法核实，不参与这项判断。`,`This is our judgement, not an official finding. A school is marked and hidden by default if any of these apply: reading, writing and maths average below 4/6; NCEA Level 2 below the national ${NATIONAL.l2}% or Level 3 below ${NATIONAL.l3}% (not judged with fewer than 20 leavers); or ERO rates achievement, progress, literacy, numeracy, teaching or leadership “Improvement required”. Missing data never counts against a school. Online comments cannot be verified, so they play no part in this.`))}</p>
      <h3 className="font-semibold">{t(l('ERO 新版和旧版报告','ERO’s new and older reports'))}</h3>
      <p>{t(l('ERO 从 2026 年第 2 学期起改用新版报告，直接给出 14 个领域的四级评级。之前的报告只有文字结论。ERO 说明四级标尺没有改变，旧版（2025 年至 2026 年 5 月）的每个问题也只用几种固定句式，所以本站能换算级别，例如课程一项：limited 1 级、some 2 级、sufficient 3 级、rich 4 级。换算由本站完成，不是 ERO 公布的评级。教学一项的“good”和“high quality”介于 2 级与 4 级之间，都算 3 级；从全国抽样看，“good”的学校可能因此略微偏高。合并排名只比较两版都有的五个领域。ERO 自己不给总评，也不做排名。','From Term 2 2026 ERO reports state one of four levels in each of 14 areas. Earlier reports gave written findings only. ERO says the four-point scale itself has not changed, and reports from 2025 to May 2026 answer each question with a few standard sentences, so this site can convert them. For curriculum: limited is 1, some 2, sufficient 3 and rich 4. The conversion is ours, not a rating published by ERO. For teaching, “good” and “high quality” both fall between levels 2 and 4 and count as 3; a national sample suggests this may slightly favour “good” schools. Combined ranks compare only the five areas found in both formats. ERO gives no overall grade and does not rank schools.'))} <a className="text-sea underline underline-offset-2" href="https://www.ero.govt.nz/for-schools-and-kura/learn-about-school-and-kura-reports/about-english-medium-school-reports" target="_blank" rel="noreferrer">{t(l('ERO 的说明','ERO’s explanation'))}</a></p>
      <h3 className="font-semibold">{t(l('网友反馈怎么用','How online feedback is used'))}</h3>
      <p>{t(l(`采集于 ${feedback}，来源包括 SchoolParrot、Reddit、小红书和天维网，供个人参考。只收 2024 年起发布的评价，越新权重越高。霸凌、歧视和安全问题只要有一条反映就醒目标出，这类内容通常无法核实。小红书按校名逐所搜索，每所只读最相关的几帖，特殊学校除外。学校详情里逐条列出主题和原帖链接。SchoolParrot 的正负面取自评论者打的星，其余由 AI 判断。它在“均衡”综合分里占一成，可在“调整权重”里改为 0；默认名次只看官方数据。`,`Collected ${feedback} from SchoolParrot, Reddit, Xiaohongshu and Skykiwi, for personal reference. Only comments posted since 2024 are used, and newer ones weigh more. Any report of bullying, discrimination or a safety problem is highlighted, even a single one; these can rarely be verified. Xiaohongshu was searched by name for every school except specialist schools, reading only the few most relevant posts for each. School details list the topics of each comment with a link to the post. SchoolParrot sentiment comes from the reviewer’s stars; the rest is judged by AI. It makes up 10% of the “Balanced” score and can be set to 0 under “Adjust weights”. Default ranks use official data only.`))}</p>
      <h3 className="font-semibold">{t(l('来源与采集日期','Sources and collection dates'))}</h3>
      <ul className="list-disc space-y-2 pl-5">
        <li>{t(l(`${directory} · 教育部学校目录（data.govt.nz），源数据每晚更新。`,`${directory} · Ministry school directory on data.govt.nz, refreshed nightly at source.`))}</li>
        <li>{t(l(`${dataset.updated.rolls} 年 7 月 · 教育部“每校在校人数”文件（2010 年起），用于历年人数和各年级人数。在校总人数取自学校目录，日期更新，所以两者略有不同。`,`July ${dataset.updated.rolls} · Ministry Student Rolls by School file (from 2010), used for roll history and year levels. The headline roll comes from the more recent school directory, so the two differ slightly.`))}</li>
        <li>{t(l('学区边界 · 教育部 Enrolment Scheme Master 文件（CC BY 3.0 NZ），已转换格式并略作简化（容差约 2 米），版本日期见地图。以学校公布为准。','Zone boundaries · Ministry Enrolment Scheme Master file (CC BY 3.0 NZ), converted and simplified to a tolerance of about 2 metres. The map shows the file version. The school has the final say.'))}</li>
        <li>{t(l(`${ero} · 教育评估署（ERO）学校报告。达标档位附逐字原文。中文由 AI 翻译，以英文原文为准。`,`${ero} · Education Review Office (ERO) school reports. Achievement bands include verbatim quotes. English originals take precedence over AI translations into Chinese.`))}</li>
        <li>{t(l(`${attainment} · 教育部 Education Counts 离校生数据取自搜索摘录，用人数反算核对。离校生 UE 数据由 Kiwiblog 转载。`,`${attainment} · Ministry school leaver data from Education Counts search excerpts, checked against student counts. University Entrance data comes via Kiwiblog.`))}</li>
        <li>{t(l(`${nzqa} · NZQA 信息公开文件：13 年级 UE、3 级优异率和奖学金（2021–2024 年），读写算统考（2024–2025 年）。NZQA 提醒，各校生源不同，不赞成拿这些数字排名次。`,`${nzqa} · NZQA information releases: Year 13 University Entrance, Level 3 Excellence and Scholarship (2021–2024), and literacy and numeracy tests (2024–2025). NZQA notes that school contexts differ and does not support league tables.`))} <a className="text-sea underline underline-offset-2" href={nzqaUrls.senior} target="_blank" rel="noreferrer">Excel 1</a> · <a className="text-sea underline underline-offset-2" href={nzqaUrls.litnum} target="_blank" rel="noreferrer">Excel 2</a></li>
        <li>{t(l('费用、校服、午餐、托管、设施、社团和营地 · 各校官网。由 AI 摘录，每条的原文和金额都经程序核对，没查到的显示“–”；不参与评分。','Costs, uniform, lunch, care, facilities, clubs and camps · each school’s website. Extracted by AI, with every quote and amount checked by a program against the page. Shown as “–” if not found. Not used in scores.'))}</li>
        <li>{t(l('校服标价 · NZ Uniforms、Argyle Schoolwear、The School Uniform Co. 和 My School Uniform 的公开网店，由程序读取；不参与评分。','Uniform prices · public online shops of NZ Uniforms, Argyle Schoolwear, The School Uniform Co. and My School Uniform, read by a program. Not used in scores.'))}</li>
        <li>{t(l(`${dataset.updated.teachers} 年 · 教育部“每校教师人数”文件（2009 年起），含兼职，不含临时代课。教师族裔没有每校的公开数据。`,`${dataset.updated.teachers} · Ministry Teacher Numbers by School file (from 2009), including part-time and excluding day relief teachers. Teacher ethnicity is not published by school.`))}</li>
        <li>{t(l('泳池 · Sport NZ 奥克兰水上设施名单。免费午餐 · 教育部 2026 年 6 月名单。新建教室 · 教育部 2025 年预算项目名单。','Pools · Sport NZ list of Auckland aquatic facilities. Free lunches · Ministry list, June 2026. New classrooms · Ministry list of projects funded by Budget 2025.'))}</li>
        <li>{t(l('校园面积 · © OpenStreetMap 贡献者（ODbL）。','Campus area · © OpenStreetMap contributors (ODbL).'))}</li>
      </ul>
      <p>{t(l('发现数据有错或过时？','Found something wrong or out of date? '))}<a className="text-sea underline underline-offset-2" href="https://github.com/cantonadong/north-shore-schools/issues" target="_blank" rel="noreferrer">{t(l('在 GitHub 上告诉我们','Tell us on GitHub'))}</a></p>
      <h3 className="font-semibold">{t(l('如何理解档位','Reading the bands'))}</h3>
      <p>{t(l('新西兰没有官方公布每所小学的考试成绩。本站用于逐校比较小学达标情况的唯一官方依据是 ERO 档位。报告日期不同（2024–2026 年），请对照年月。没有新报告不代表学校表现差。以下区间仅适用于明确定义区间的报告。','New Zealand does not publish official test results for each primary school. ERO bands are the only official evidence used here to compare primary achievement by school. Check report dates across 2024–2026. An older report does not imply poor performance. These ranges apply only where the report defines them.'))}</p>
      <ul className="grid gap-2 sm:grid-cols-2">{([1,2,3,4,5,6] as const).map(k=><li key={k}>{t(BAND_LABEL[k])} · {BAND_RANGE[k]}</li>)}</ul>
    </div>
    <h3 className="text-lg font-semibold">{t(l('指标释义','Measures'))}</h3>
    <dl>{METRICS.map(m=><div className="mt-3" key={m.key}><dt className="font-semibold">{t(m.label)}</dt><dd className="text-muted">{t(m.hint)}</dd></div>)}</dl>
  </dialog>
}
