import { useLocale, countOf } from "./locale"
import { useState } from "react"
import { Clock3 } from "lucide-react"
import { FilterMenu } from "./FilterMenu"
import type { Entry } from "@/lib/shows"
import { printDuration } from "@/lib/video"

export function useDuration<T extends Entry>(shelf: T[]) {
  const { t, en } = useLocale()
  const [minutes, setMinutes] = useState(0)
  const canLimit = (shelf.length > 1 && shelf.some((s) => s.duration)) || (minutes > 0 && shelf.length > 0)
  const active = canLimit && minutes ? shelf.filter((s) => s.duration && s.duration <= 60 * minutes) : shelf
  const timed = active.filter((s) => s.duration)
  const seconds = timed.reduce((sum, s) => sum + (s.duration || 0), 0)
  const duration = canLimit && (
    <div className="shelf-duration">
      <span>
        <Clock3 size={16} />
        {timed.length
          ? (en ? countOf(timed.length, "video") + " · " : timed.length + " 个视频共 ") +
            printDuration(seconds) +
            (timed.length < active.length ? t("（仅计已知时长）", " (known runtimes only)") : "")
          : t("没有符合时长的视频", "No videos match this runtime")}
      </span>
      <FilterMenu
        label={t("按视频时长筛选", "Filter by runtime")}
        value={String(minutes)}
        choices={[0, 5, 15, 30, 60].map(m => ({
          value: String(m),
          label: m ? m + t(" 分钟内", " min or less") : t("不限时长", "Any length"),
        }))}
        onChange={value => setMinutes(Number(value))}
      />
    </div>
  )

  return { active, duration, limited: !!minutes, resetTime: () => setMinutes(0) }
}
