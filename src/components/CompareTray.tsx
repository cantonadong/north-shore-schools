import { X } from 'lucide-react'
import { schoolById } from '../lib/data'
import { l, useI18n } from '../lib/i18n'
import { MAX_COMPARE } from '../lib/query'
import { SERIES, type ViewProps } from './shared'

export function CompareTray({ state: { compare, view }, set, toggleCompare, full }: ViewProps & { full: boolean }) {
  const { t } = useI18n()
  if (!compare.length || view === 'compare') return null
  return <aside className="fixed inset-x-0 bottom-16 z-30 border-t border-line bg-surface p-2 md:bottom-0">
    {full && <p role="status" className="text-center">{t(l(`最多对比 ${MAX_COMPARE} 所，先移除一所`, `Remove a school first. You can compare up to ${MAX_COMPARE}.`))}</p>}
    <div className="mx-auto flex max-w-6xl items-center gap-2">
      <div className="grid min-w-0 flex-1 grid-cols-2 gap-1 md:grid-cols-4">
        {compare.map((id,i) => {
          const name = schoolById.get(id)!.name
          return <button key={id} onClick={() => toggleCompare(id)} aria-label={t(l(`移除 ${name}`, `Remove ${name}`))}
            className="flex h-10 items-center gap-2 rounded-lg px-2 text-sm hover:bg-sunken">
            <span className="size-2 shrink-0 rounded-full" style={{ background: SERIES[i] }} />
            <span className="truncate">{name}</span><X size={16} className="ml-auto shrink-0"/>
          </button>
        })}
      </div>
      <button disabled={compare.length < 2} onClick={() => set({view:'compare'})} className="rounded-lg bg-accent px-3 py-3 text-sm font-semibold text-on-accent disabled:bg-sunken disabled:text-muted">{t(l('开始对比','Compare'))}</button>
    </div>
  </aside>
}
