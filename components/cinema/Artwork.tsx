import { useLocale } from "./locale"
import { X, Clapperboard, Film, Play, Undo2 } from "lucide-react"
import { useCinema } from "./store"
import type { Entry } from "@/lib/shows"

export function BackArrow() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="var(--gold)"
      stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round">
      <path d="M10.4 3.8 2 11.5l8.1 7.3.2-4.3c5.2-.6 8.3.6 11.4 5.1-.4-7.9-4.1-11.7-11.5-11.3Z" />
    </svg>
  )
}

export function Poster({ show, priority = false }: { show: Entry; priority?: boolean }) {
  const { t, label } = useLocale()
  if (show.poster)
    return (
      <img
        className="poster"
        src={show.poster}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        alt={show.title + t(" 封面", " cover")}
      />
    )
  const tone = Array.from(show.title).reduce((n, s) => n + s.charCodeAt(0), 0) % 6
  return (
    <div
      className={"poster handmade tone-" + tone + (show.kind === "自媒体" ? " handmade-video" : "")}
      aria-label={show.title + t(" 自动封面", " auto-generated cover")}
    >
      <div className="perfs" />
      {show.kind === "自媒体" ? <Play size={30} fill="currentColor" /> : <Film size={24} />}
      <b>{show.title}</b>
      <span>
        {label(show.platform || show.kind)} {show.year || ""}
      </span>
      <div className="perfs" />
    </div>
  )
}

export function PickHeart() {
  return (
    <svg width="14" height="15" viewBox="0 0 20 20" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
      <path
        d="M9.25 6.1C6.3 2.4 1.55 4.05 1.7 8.3C1.85 12.5 7.75 15.35 11.2 17.1Q11.85 17.45 12.35 16.9C15.2 13.8 19.9 8.35 17.6 4.7C15.55 1.4 11.15 2.1 9.25 6.1Z"
        fill="#ffad98" stroke="var(--ink)" strokeWidth="1.7"
      />
      <path d="M4.35 8.45Q4.25 7.05 5.65 6.75" fill="none" stroke="var(--paper)" strokeWidth="1.55" />
    </svg>
  )
}

export function PopArt() {
  return (
    <svg width="37" height="39" className="pop-art" viewBox="0 0 46 50" aria-hidden="true">
      <g
        stroke="#201f1a"
        strokeWidth="2.4"
        strokeLinejoin="round"
        strokeLinecap="round"
        transform="rotate(-12 21 24)"
      >
        <path fill="#fff9df" d="M8 24Q2 21 6 15Q3 10 11 9Q12 2 19 6Q24 0 29 7Q37 4 37 13Q44 14 39 23Z" />
        <path fill="#ffe06c" d="M8 21q-4-8 5-9Q17 7 23 13q6-5 11 2q6 0 5 6" />
        <path fill="#fffef7" d="M5 20h35l-5 25H10Z" />
        <path
          stroke="none"
          fill="#ff543d"
          d="m6.6 21.3 5.8.1 3.8 22.4h-5.1Zm13 .1h6l-.4 22.4H20Zm13 .1h6L34 43.8h-4.7Z"
        />
        <path d="M5 20h35l-5 25H10Z" fill="none" />
      </g>
      <path
        stroke="#23201d"
        fill="#ffdd59"
        strokeWidth="1.7"
        strokeLinejoin="round"
        d="m39 4 1.3 4.3L45 10l-4.4 1.4L39 16l-1.6-4.6L33 10l4.5-1.7Z"
      />
    </svg>
  )
}

export function Doodle() {
  return (
    <>
      <svg className="sun-lines" viewBox="0 0 40 42" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round">
          <path d="M32 19 25 3M20 24 6 12M17 35 3 33" />
        </g>
      </svg>
      <svg className="brush" viewBox="0 0 200 18" preserveAspectRatio="none" aria-hidden="true">
        <path d="M4 11C59 2 139 0 195 6Q205 10 191 11C125 8 67 10 10 17Q-5 18 4 11Z" fill="#fc543c" />
        <path
          d="M51 16Q135 6 184 12"
          stroke="#fc543c"
          strokeWidth="2.8"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    </>
  )
}

export function FirstPick({ group = false, children }: { group?: boolean; children?: React.ReactNode }) {
  const { t } = useLocale()
  return (
    <div className="first-pick">
      <svg className="ticket-mascot" viewBox="0 0 224 142" width="200" height="127" aria-hidden="true">
        <ellipse fill="#f0e6ca" cx="111" cy="130" rx="72" ry="6" />
        <g stroke="#231f1a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path
            fill="none"
            d="M24 79c-19 2-24 15-12 19 9 4 18-4 12-9-7-7-18 22 28 20"
            strokeWidth="2"
            strokeDasharray="4 5"
          />
          <path
            fill="#ffdb65"
            d="m38 25 3.7 10.4L52 39l-10.4 3.7L38 53l-3.7-10.3L24 39l10.3-3.6Z"
            transform="rotate(10 38 39)"
            strokeWidth="2.4"
          />
          <path fill="#ffdb65" d="m192 54 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" strokeWidth="2.4" />
          <g className="ticket-cat">
            <image href="/favicon.svg" x="68" y="5" width="89" height="83" transform="rotate(-7 113 46)" />
            <path fill="none" d="M156 18l5-10m5 19 12-7m-9 18 10 1" strokeWidth="3.6" />
          </g>
          <g transform="rotate(-4 111 99)">
            <path fill="#ffcf46" d="M48 67h132v51a8 8 0 0 1-8 8H55a7 7 0 0 1-7-7Z" />
            <path
              fill="#fffefa"
              d="M50 64h119q8 0 8 8v13c-12 1-12 16 0 17v12q0 8-8 8H50q-8 0-8-8v-12c12-1 12-16 0-17V72q0-8 8-8Z"
            />
            <path fill="#ffda64" d="M151 66h18q6 0 6 6v11c-12 2-12 19 0 21v10q0 6-6 6h-18Z" stroke="none" />
            <path d="M150 65v56" strokeDasharray="4 5" strokeWidth="2.5" />
            <path
              fill="#ff5a43"
              d="M98 111C89 104 78 98 78 89c-1-10 12-15 20-5 7-10 21-6 20 5 0 9-12 17-20 22Z"
              strokeWidth="2.8"
            />
            <path d="m66 92-5-2m68 2 6-2m-69 10-4 2m67-2 5 2" fill="none" strokeWidth="2.3" />
            <g fill="#231f1a">
              <path d="M60 67c0-15 22-18 24-1 2 14-22 16-24 1Z" />
              <path d="M130 66c0-15 22-18 24-1 2 14-22 16-24 1Z" />
            </g>
            <path d="m67 74-1-4m8 4-1-4m65 3-1-4m8 4-1-4" stroke="#fffbec" strokeWidth="2.1" />
          </g>
          <path fill="none" d="m198 98 7-3m-6 12 9 4" strokeWidth="3.1" />
        </g>
      </svg>
      {children ?? (
        <>
          <h3>{group ? t("群里还没有推荐", "No picks in this group yet") : t("还没人分享内容", "Be the first to share a pick")}</h3>
          <p>{group ? t("群友分享的节目和推荐语会出现在这里。", "Your group’s recommendations and notes will appear here.") : t("分享最近刷到的有趣内容，看看有多少人和你同频。", "Share something that caught your eye and see who else is into it.")}</p>
        </>
      )}
    </div>
  )
}

export function Empty({
  title,
  body,
  children,
}: {
  title: string
  body: string
  children?: React.ReactNode
}) {
  return (
    <div className="empty">
      <div>
        <Clapperboard size={36} strokeWidth={2.2} />
      </div>
      <h3>{title}</h3>
      <p>{body}</p>
      {children && <div className="empty-actions">{children}</div>}
    </div>
  )
}

export function Toast() {
  const { t } = useLocale()
  const { status: { text, undo }, message, data, busy, setWatched } = useCinema()
  return text && (!undo || undo.owner === data.user?.name) ? (
    <div className="toast" role="status">
      {text}
      {undo && (
        <button className="undo-watch" disabled={busy} onClick={() => setWatched(undo.ids, undo.value, true)}>
          <Undo2 size={16} />{t("撤销", "Undo")}
        </button>
      )}
      <button aria-label={t("关闭提示", "Dismiss")} onClick={() => message("")}>
        <X size={14} />
      </button>
    </div>
  ) : null
}
