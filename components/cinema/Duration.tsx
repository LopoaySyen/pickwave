import { useState } from "react"
import { ChevronDown, Clock3 } from "lucide-react"
import type { Entry } from "@/lib/shows"
import { printDuration } from "@/lib/video"

export function useDuration<T extends Entry>(shelf: T[]) {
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
          ? timed.length +
            " 个视频共 " +
            printDuration(seconds) +
            (timed.length < active.length ? "（仅计已知时长）" : "")
          : "没有符合时长的视频"}
      </span>
      <label className="sort">
        <span>{minutes ? minutes + " 分钟内" : "不限时长"}</span>
        <ChevronDown size={15} />
        <select
          aria-label="按视频时长筛选"
          value={minutes}
          onChange={(e) => setMinutes(Number(e.target.value))}
        >
          <option value={0}>不限时长</option>
          {[5, 15, 30, 60].map((m) => (
            <option key={m} value={m}>
              {m} 分钟内
            </option>
          ))}
        </select>
      </label>
    </div>
  )

  return { active, duration, limited: !!minutes, resetTime: () => setMinutes(0) }
}