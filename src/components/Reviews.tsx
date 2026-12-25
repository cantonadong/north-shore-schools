import { useEffect, useState } from 'react'
import { l, useI18n } from '../lib/i18n'
import { isSerious, tagLabel, type TagKey } from '../lib/metrics'
import type { Review, School, ThemeKey } from '../lib/types'

const SENTIMENT = { 1: l('好评', 'Positive'), 0: l('中评', 'Mixed'), [-1]: l('差评', 'Negative') }
const ROLE: Record<string, ReturnType<typeof l>> = {
  student: l('学生', 'Student'), parent: l('家长', 'Parent'), former: l('往届学生', 'Former student'),
  'former student': l('往届学生', 'Former student'), staff: l('教职工', 'Staff'), employee: l('教职工', 'Staff'),
}
const SITE: Record<string, ReturnType<typeof l>> = { 'xiaohongshu.com': l('小红书', 'Xiaohongshu'), 'reddit.com': l('Reddit', 'Reddit'), 'schoolparrot.co.nz': l('SchoolParrot', 'SchoolParrot'), 'skykiwi.com': l('天维网', 'Skykiwi') }
const LONG = 260
type Show = 'all' | 'good' | 'mixed' | 'bad' | 'serious'

const tagsIn = (r: Review) => (Object.entries(r.themes) as [ThemeKey, 1 | -1][]).map(([k, v]): TagKey => (v > 0 ? k : `-${k}`)).sort((a, b) => +isSerious(b) - +isSerious(a))
const MATCH: Record<Show, (r: Review) => boolean> = {
  all: () => true, good: (r) => r.sentiment > 0, mixed: (r) => r.sentiment === 0, bad: (r) => r.sentiment < 0, serious: (r) => tagsIn(r).some(isSerious),
}
const SHOW: Record<Show, ReturnType<typeof l>> = { all: l('全部', 'All'), good: SENTIMENT[1], mixed: SENTIMENT[0], bad: SENTIMENT[-1], serious: l('⚠\uFE0E 严重反映', '⚠\uFE0E Serious') }

/** 逐条评价：正文按需加载；显示当前语言，译文可展开看原文 */
export function Reviews({ school: s }: { school: School }) {
  const { t } = useI18n()
  const [list, setList] = useState<Review[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [show, setShow] = useState<Show>('all')
  useEffect(() => {
    let live = true
    setList(null)
    setShow('all')
    import('../data/reviews.json').then((m) => live && setList((m.default as unknown as Record<string, Review[]>)[s.id] ?? []), () => live && setFailed(true))
    return () => { live = false }
  }, [s])
  if (failed) return <p className="py-3 text-sm text-muted">{t(l('评价没有加载成功，请刷新页面。', 'Comments could not be loaded. Please refresh.'))}</p>
  if (!list) return <p className="py-3 text-sm text-muted">{t(l('正在加载评价…', 'Loading comments…'))}</p>
  const shown = list.filter(MATCH[show])
  // 公开网站不带正文，只列主题和原帖
  const texts = list.some((r) => r.zh || r.en)
  return (
    <div className="py-3">
      <p className="mb-2 text-xs text-muted">{t(texts ? l('从新到旧。人名已隐去，中英文互译由 AI 完成，内容未经核实。', 'Newest first. Names removed, translated by AI, unverified.') : l('从新到旧。这里只列主题和原帖链接，不转载正文。主题由 AI 标注，内容未经核实。有些原帖要登录才能看。', 'Newest first. This lists topics and links only, without the text. Topics are labelled by AI and unverified. Some posts need a login.'))}</p>
      <div role="group" aria-label={t(l('筛选评价', 'Filter comments'))} className="flex flex-wrap gap-2">
        {(Object.keys(SHOW) as Show[]).map((k) => ({ k, n: list.filter(MATCH[k]).length })).filter((x) => x.n || x.k === 'all').map(({ k, n }) => (
          <button key={k} aria-pressed={show === k} onClick={() => setShow(k)} className={'min-h-9 rounded-lg px-3 text-sm ' + (show === k ? 'bg-sea text-surface' : 'bg-sunken')}>
            {t(SHOW[k])} {n}
          </button>
        ))}
      </div>
      <ol className="mt-2">{shown.map((r) => <Item key={r.id} r={r} texts={texts} />)}</ol>
    </div>
  )
}

function Item({ r, texts }: { r: Review; texts: boolean }) {
  const { t, lang } = useI18n()
  const [open, setOpen] = useState(false)
  const [source, setSource] = useState(false)
  const body = r[source && r.lang === 'en' ? 'en' : source && r.lang === 'zh' ? 'zh' : lang]
  const foreign = r.lang !== lang && r.lang !== 'other'
  const long = body.length > LONG
  const link = 'text-sea underline underline-offset-2'
  return (
    <li className="border-t border-line py-3 first:border-0">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
        <strong className={r.sentiment > 0 ? 'text-sea' : 'text-ink'}>{t(SENTIMENT[r.sentiment])}</strong>
        <span>{r.date}</span><span>{t(SITE[r.site] ?? l(r.site, r.site))}</span>{ROLE[r.role] && <span>{t(ROLE[r.role])}</span>}
        {tagsIn(r).map((k) => <span key={k} className={'rounded px-1.5 py-0.5 ' + (isSerious(k) ? 'bg-alert-soft font-semibold text-alert' : k[0] === '-' ? 'text-ink ring-1 ring-line ring-inset' : 'bg-sea-soft text-sea')}>{isSerious(k) && <span aria-hidden>{'⚠\uFE0E '}</span>}{t(tagLabel(k))}</span>)}
      </p>
      {texts && <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]">
        {body ? (long && !open ? body.slice(0, LONG) + '…' : body) : t(l('这条评价还没有译文，请看原帖。', 'No text yet for this comment. See the original post.'))}
      </p>}
      <p className="mt-1 flex flex-wrap gap-4 text-xs">
        {long && <button className={'min-h-8 ' + link} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? t(l('收起', 'Show less')) : t(l('展开全文', 'Show all'))}</button>}
        {foreign && body && <button className={'min-h-8 ' + link} aria-pressed={source} onClick={() => setSource(!source)}>{source ? t(l('看译文', 'Show translation')) : t(l('看英文原文', 'Show Chinese original'))}</button>}
        <a className={'inline-flex min-h-8 items-center ' + link} href={r.url} target="_blank" rel="noreferrer">{t(l('原帖', 'Original post'))}</a>
      </p>
    </li>
  )
}
