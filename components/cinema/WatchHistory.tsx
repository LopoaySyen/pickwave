import { useEffect, useState } from "react"
import { Check, Eye, EyeOff, ListChecks, X } from "lucide-react"
import type { Entry } from "@/lib/shows"
import { useLocale } from "./locale"
import { useCinema } from "./store"

export function AutoWatchSwitch() {
  const { t } = useLocale()
  const { autoWatch, setAutoWatch } = useCinema()
  return (
    <button type="button" className="hide-watched auto-watch" role="switch" aria-checked={autoWatch}
      onClick={() => setAutoWatch(!autoWatch)}>
      <span aria-hidden="true" />
      {t("打开观看链接后自动标记看过", "Mark as watched when I open a watch link")}
    </button>
  )
}

export type WatchSelection = {
  ids: Set<string>
  eligible: Set<string>
  toggle: (id: string) => void
}

export function SelectionTick({ checked }: { checked: boolean }) {
  return <span className="selection-tick" aria-hidden="true">{checked && <Check size={17} strokeWidth={3} />}</span>
}

// A selection belongs to the current list and filters. Layout changes keep it intact.
export function useWatchSelection(items: Entry[], scope: string, undoWatched = false) {
  const { t } = useLocale()
  const { data, library, busy, modal, setWatched, message, view } = useCinema()
  const key = JSON.stringify([data.user?.name, view.tab, view.group, scope])
  const [batch, setBatch] = useState<{ key: string; ids: Set<string> } | null>(null)
  const eligible = new Set(items.filter(item => !!library.get(item.id)?.watched === undoWatched).map(item => item.id))
  const available = !!data.user && !!eligible.size
  if (batch && (batch.key !== key || !available)) setBatch(null)
  const selecting = !!batch && batch.key === key && available

  useEffect(() => {
    if (!selecting || modal || busy) return
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) setBatch(null)
    }
    document.addEventListener("keydown", escape)
    return () => document.removeEventListener("keydown", escape)
  }, [selecting, modal, busy])

  const title = undoWatched ? t("批量撤销看过", "Mark as unwatched") : t("批量标记看过", "Mark as watched")
  const cancel = t("取消", "Cancel")
  const launch = (available || (data.user && view.tab === "square")) && (
    <button type="button" className="selection-launch" aria-pressed={selecting} disabled={busy || !available}
      title={selecting ? cancel : title} aria-label={selecting ? cancel : title}
      onClick={() => {
        message("")
        setBatch(selecting ? null : { key, ids: new Set() })
      }}>
      {selecting ? <X size={17} /> : <ListChecks size={18} />}
      <span>{selecting ? cancel : view.tab === "mine" ? title : t("多选", "Select")}</span>
    </button>
  )
  if (!selecting) return { launch, selection: undefined, bar: null }

  const chosen = Array.from(batch.ids).filter(id => eligible.has(id))
  const all = chosen.length === eligible.size
  const selection: WatchSelection = {
    ids: new Set(chosen),
    eligible,
    toggle(id) {
      const ids = new Set(batch.ids)
      if (ids.has(id)) ids.delete(id)
      else ids.add(id)
      setBatch({ key, ids })
    },
  }
  const bar = (
    <div className="selection-bar" role="group" aria-label={title}>
      <button type="button" className="select-all" aria-pressed={all} disabled={busy}
        onClick={() => setBatch({ key, ids: all ? new Set() : eligible })}>
        <SelectionTick checked={all} />{all ? t("取消全选", "Clear all") : t("全选", "Select all")}
      </button>
      <span role="status">{t("已选 " + chosen.length + " 项", chosen.length + " selected")}</span>
      <button type="button" className="btn dark" disabled={!chosen.length || busy}
        onClick={async () => {
          if (await setWatched(chosen, !undoWatched)) setBatch(null)
        }}>
        {undoWatched ? <EyeOff size={17} /> : <Eye size={17} />}
        {undoWatched ? t("撤销看过", "Mark unwatched") : t("标记看过", "Mark watched")}
      </button>
      <button type="button" className="exit-selection" aria-label={t("退出多选", "Exit selection")}
        disabled={busy} onClick={() => setBatch(null)}><X size={19} /></button>
    </div>
  )
  return { launch, selection, bar }
}
