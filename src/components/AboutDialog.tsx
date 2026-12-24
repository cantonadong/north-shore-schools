import type { Ref } from 'react'
import { dataset } from '../lib/data'
import { l, useI18n } from '../lib/i18n'
import { BAND_LABEL, BAND_RANGE, METRICS } from '../lib/metrics'

export function AboutDialog({ref}:{ref:Ref<HTMLDialogElement>}) {
  const {t} = useI18n()
  const {directory,ero,attainment} = dataset.updated
  return <dialog ref={ref} aria-labelledby="about-title" className="m-auto max-h-[88dvh] w-2xl max-w-[94vw] rounded-xl bg-surface px-5 pb-6 text-sm leading-relaxed text-ink">
    <form method="dialog" className="sticky top-0 flex items-center justify-between border-b border-line bg-surface py-3">
      <h2 id="about-title" className="text-xl font-semibold">{t(l('数据说明','About the data'))}</h2>
      <button className="min-h-10 rounded-lg bg-sunken px-4">{t(l('关闭','Close'))}</button>
    </form>
    <div className="space-y-3 py-4">
      <p>{t(l('收录公立与特色公立学校，不含私立和特许学校。默认显示传统北岸。可另选 Hibiscus Coast（Hibiscus and Bays 南纬 36.67° 以北）、上港桥西侧（Hobsonville、Whenuapai、West Harbour）和 Rodney 邻近的四所小学（Ahutoetoe、Coatesville、Dairy Flat、Wainui）。','Includes state and state integrated schools, excluding private and charter schools. The default area is the traditional North Shore. Optional areas cover the Hibiscus Coast (Hibiscus and Bays north of 36.67° S), western Upper Harbour (Hobsonville, Whenuapai and West Harbour) and four nearby Rodney primary schools (Ahutoetoe, Coatesville, Dairy Flat and Wainui).'))}</p>
      <h3 className="font-semibold">{t(l('来源与采集日期','Sources and collection dates'))}</h3>
      <ul className="list-disc space-y-2 pl-5">
        <li>{t(l(`${directory} · 教育部学校目录（data.govt.nz），源数据每晚更新。`,`${directory} · Ministry school directory on data.govt.nz, refreshed nightly at source.`))}</li>
        <li>{t(l('学区边界 · 教育部 Enrolment Scheme Master 文件（CC BY 3.0 NZ），已转换格式并略作简化（容差约 2 米），版本日期见地图。以学校公布为准。','Zone boundaries · Ministry Enrolment Scheme Master file (CC BY 3.0 NZ), converted and simplified to a tolerance of about 2 metres. The map shows the file version. The school has the final say.'))}</li>
        <li>{t(l(`${ero} · 教育评估署（ERO）学校报告。达标档位附逐字原文。中文由 AI 翻译，以英文原文为准。`,`${ero} · Education Review Office (ERO) school reports. Achievement bands include verbatim quotes. English originals take precedence over AI translations into Chinese.`))}</li>
        <li>{t(l(`${attainment} · 教育部 Education Counts 离校生数据取自搜索摘录，用人数反算核对。大学入学资格（UE）数据由 Kiwiblog 转载。`,`${attainment} · Ministry school leaver data from Education Counts search excerpts, checked against student counts. University Entrance data comes via Kiwiblog.`))}</li>
      </ul>
      <h3 className="font-semibold">{t(l('如何理解档位','Reading the bands'))}</h3>
      <p>{t(l('新西兰没有官方公布每所小学的考试成绩。本站用于逐校比较小学达标情况的唯一官方依据是 ERO 档位。报告日期不同（2024–2026 年），请对照年月。没有新报告不代表学校表现差。以下区间仅适用于明确定义区间的报告。','New Zealand does not publish official test results for each primary school. ERO bands are the only official evidence used here to compare primary achievement by school. Check report dates across 2024–2026. An older report does not imply poor performance. These ranges apply only where the report defines them.'))}</p>
      <ul className="grid gap-2 sm:grid-cols-2">{([1,2,3,4,5,6] as const).map(k=><li key={k}>{t(BAND_LABEL[k])} · {BAND_RANGE[k]}</li>)}</ul>
    </div>
    <h3 className="text-lg font-semibold">{t(l('指标释义','Measures'))}</h3>
    <dl>{METRICS.map(m=><div className="mt-3" key={m.key}><dt className="font-semibold">{t(m.label)}</dt><dd className="text-muted">{t(m.hint)}</dd></div>)}</dl>
  </dialog>
}
