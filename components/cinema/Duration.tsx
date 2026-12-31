import { useLocale, countOf } from "./locale"
import { useState } from "react"
import { Clock3 } from "lucide-react"
import { FilterMenu } from "./FilterMenu"
import type { Entry } from "@/lib/shows"
import { matchesRuntime, printDuration, type Runtime } from "@/lib/video"

function RuntimeDial({ minutes }: { minutes: Runtime }) {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
      <path d="M10 1.8h4m-2 0v2.6m7 2 1.5-1.6" />
      <circle cx="12" cy="13.5" r="9" fill={minutes && minutes !== "60+" ? "var(--paper)" : "var(--gold)"} />
      {minutes === "60+" ? <path d="M8 13.5h8m-4-4v8" strokeWidth="2.4" /> : minutes ? (
        <>
          <circle cx="12" cy="13.5" r="3.8" stroke="var(--gold)" strokeWidth="7.6"
            strokeLinecap="butt" pathLength="60" strokeDasharray={minutes + " 60"} transform="rotate(-90 12 13.5)" />
          <path d="M12 13.5V8" transform={"rotate(" + minutes * 6 + " 12 13.5)"} />
          <circle cx="12" cy="13.5" r=".65" />
        </>
      ) : <path d="M12 13.5c-7-9-7 9 0 0s7 9 0 0Z" />}
    </svg>
  )
}

function runtimeChoice(minutes: Runtime, t: ReturnType<typeof useLocale>["t"]) {
  return {
    value: String(minutes),
    icon: <RuntimeDial minutes={minutes} />,
    label: minutes === "60+" ? t("60 分钟以上", "60+ min")
      : minutes ? minutes + t(" 分钟内", " min or less") : t("不限时长", "Any length"),
  }
}

const runtimes: Runtime[] = [0, 5, 15, 30, 60, "60+"]

export function RuntimeSummary({ items }: { items: Entry[] }) {
  const { t, en } = useLocale()
  const timed = items.filter(s => s.duration)
  if (!timed.length) return null
  const seconds = timed.reduce((sum, s) => sum + (s.duration || 0), 0)
  return (
    <span className="runtime-summary">
      <Clock3 size={16} />
      <span>
        {en ? countOf(timed.length, "video") + " · " : timed.length + " 个视频共 "}{printDuration(seconds)}
        {timed.length < items.length && <> <span className="runtime-note">{t("（仅计已知时长）", "(known runtimes only)")}</span></>}
      </span>
    </span>
  )
}

export function useDuration<T extends Entry>(shelf: T[]) {
  const { t } = useLocale()
  const [minutes, setMinutes] = useState<Runtime>(0)
  const canLimit = (shelf.length > 1 && shelf.some((s) => s.duration)) || (!!minutes && shelf.length > 0)
  const active = minutes ? shelf.filter(s => matchesRuntime(s.duration, minutes)) : shelf
  const menu = (
    <FilterMenu
      label={t("节目时长", "Runtime")}
      value={String(minutes)}
      choices={runtimes.map(m => runtimeChoice(m, t))}
      onChange={value => setMinutes(runtimes.find(m => String(m) === value) ?? 0)}
    />
  )
  const duration = canLimit && (
    <div className="shelf-duration"><RuntimeSummary items={active} />{menu}</div>
  )

  return { active, duration, menu, minutes, limited: !!minutes, resetTime: () => setMinutes(0) }
}
