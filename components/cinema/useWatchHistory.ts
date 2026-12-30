import { useState, useSyncExternalStore } from "react"
import { countOf, useLocale } from "./locale"
import { errorText, type CinemaStore } from "./store"

type Preferences = { auto: boolean; opened: string[] }

function subscribe(notify: () => void) {
  window.addEventListener("storage", notify)
  window.addEventListener("pickwave:watch", notify)
  return () => {
    window.removeEventListener("storage", notify)
    window.removeEventListener("pickwave:watch", notify)
  }
}

function readPreferences(raw: string | null): Preferences {
  try {
    const saved = JSON.parse(raw || "{}")
    return { auto: saved.auto !== false, opened: Array.isArray(saved.opened) ? saved.opened : [] }
  } catch {
    return { auto: true, opened: [] }
  }
}

type WatchContext = Pick<CinemaStore, "data" | "all" | "library" | "message" | "update">

export function useWatchHistory({ data, all, library, message, update }: WatchContext) {
  const { t, feedback } = useLocale()
  const owner = data.user?.name
  const key = "pickwave.watch." + (owner ?? "")
  const [fallback, setFallback] = useState<(Preferences & { key: string }) | null>(null)
  const raw = useSyncExternalStore(subscribe, () => {
    try { return localStorage.getItem(key) } catch { return null }
  }, () => null)
  const prefs = fallback?.key === key ? fallback : readPreferences(raw)

  function save(next: Preferences) {
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setFallback(null)
      // Native storage events only fire in other tabs.
      window.dispatchEvent(new Event("pickwave:watch"))
    } catch {
      setFallback({ key, ...next })
    }
  }

  const recent = prefs.opened.filter(id => all.has(id) && !library.get(id)?.watched)
  const setWatched: CinemaStore["setWatched"] = async (ids, value, undo = false) => {
    try {
      const { changed = [], data: updated } = await update("watched", { ids, value })
      if (undo) {
        message(t("已撤销", "Undone"))
      } else if (changed.length && updated.user) {
        const text = value
          ? changed.length === 1
            ? t("已标记看过", "Marked as watched")
            : t("已将 " + changed.length + " 条内容标记为看过", "Marked " + countOf(changed.length, "pick") + " as watched")
          : changed.length === 1
            ? t("已取消看过", "Marked as unwatched")
            : t("已撤销 " + changed.length + " 条观看记录", "Marked " + countOf(changed.length, "pick") + " as unwatched")
        message(text, { ids: changed, value: !value, owner: updated.user.name })
      } else {
        message(t("观看记录已同步", "Watch history synced"))
      }
      return true
    } catch (error) {
      message(feedback(errorText(error)))
      return false
    }
  }

  const watchOpened: CinemaStore["watchOpened"] = show => {
    if (!owner || library.get(show.id)?.watched) return
    const remember = () => save({ auto: prefs.auto, opened: [show.id, ...recent.filter(id => id !== show.id)] })
    if (!prefs.auto) {
      remember()
      message(t("已加入「待确认」，可在节目管理中批量标记", "Ready to confirm in My library"))
    } else {
      void setWatched([show.id], true).then(ok => { if (!ok) remember() })
    }
  }

  return {
    autoWatch: prefs.auto,
    setAutoWatch: (auto: boolean) => save({ auto, opened: recent }),
    recent, watchOpened, setWatched,
  }
}
