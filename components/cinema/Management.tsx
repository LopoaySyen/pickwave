import { useLocale } from "./locale"
import { useState } from "react"
import { Bookmark, Copy, Dice5, Eye, EyeOff, History, Pencil, Plus, Send, X } from "lucide-react"
import type { Entry, Pick } from "@/lib/shows"
import { Empty, Poster } from "./Artwork"
import { useDuration } from "./Duration"
import { EditGroupButton } from "./Sharing"
import { AutoWatchSwitch, SelectionTick, useWatchSelection, type WatchSelection } from "./WatchHistory"
import { useCinema } from "./store"



function RecordRow({ show, pick, savedList, selection }: { show: Entry; pick?: Pick; savedList: boolean; selection?: WatchSelection }) {
  const { t, showInfo } = useLocale()
  const { library, busy, mark, open, recommend } = useCinema()
  const watched = !!library.get(show.id)?.watched
  const watchedLabel = watched ? t("取消看过", "Mark unwatched") : t("标记看过", "Mark watched")
  return (
    <article className="record-row">
      <button className="record-preview" role={selection ? "checkbox" : undefined}
        aria-checked={selection?.ids.has(show.id)} disabled={!!selection && (busy || !selection.eligible.has(show.id))}
        onClick={() => selection ? selection.toggle(show.id) : open({ type: "detail", show })}
        aria-label={(selection ? t("选择《", "Select “") : t("查看《", "View “")) + show.title + t("》", "”")}>
        {selection && (selection.eligible.has(show.id) ? <SelectionTick checked={selection.ids.has(show.id)} /> : <Eye size={22} />)}
        <div className="record-cover"><Poster show={show} /></div>
        <div className="record-copy">
          <h3>{show.title}</h3>
          <p>{showInfo(show)}</p>
          {pick?.note && <p className="record-note">{pick.note}</p>}
        </div>
      </button>
      {!selection && <div className="record-actions">
        {pick && (
          <>
            <EditGroupButton show={show} pick={pick} />
            <button className="btn vanilla" onClick={() => recommend(show)}>
              <Pencil size={15} />{t("编辑推荐", "Edit pick")}
            </button>
          </>
        )}
        {savedList && (
          <button className="btn vanilla" onClick={() => mark(show, "saved")} disabled={busy}>
            <X size={15} />{t("移出想看", "Remove")}
          </button>
        )}
        <button className="btn soft" onClick={() => mark(show, "watched")} disabled={busy}>
          {watched ? <EyeOff size={16} /> : <Eye size={16} />}{watchedLabel}
        </button>
      </div>}
    </article>
  )
}

export function Management() {
  const { t } = useLocale()
  const { data, all, open, go, recommend, lottery, recent } = useCinema()
  const [tab, setTab] = useState(0)
  const shelves = [
    { name: t("我推荐的", "My picks"), icon: Send, title: t("还没分享过内容", "You haven’t shared a pick yet"), body: t("在这里可以编辑推荐语、调整分享群组或撤回推荐。", "Edit your notes, change which groups see a pick or remove a recommendation here.") },
    { name: t("想看", "Watchlist"), icon: Bookmark, title: t("还没有想看的节目", "Your watchlist is empty"), body: t("点一下封面上的书签，就能把节目收进来。", "Tap the bookmark on a cover to save it here.") },
    { name: t("看过", "Watched"), icon: Eye, title: t("还没有观看记录", "No watch history yet"), body: t("标记看过的节目会出现在这里。私域默认隐藏这些节目。", "Watched picks appear here. Private hides them by default.") },
  ]
  if (recent.length || tab === 3) shelves.push({
    name: t("待确认", "Opened"), icon: History,
    title: t("已全部确认", "All caught up"),
    body: t("关闭自动标记后，打开过的观看链接会出现在这里。", "With auto-mark off, picks you open will appear here."),
  })
  const picks = new Map(data.picks.map((p) => [p.id, p]))
  const lists = [
    data.picks.map((p) => all.get(p.id)!),
    data.library.filter((s) => s.saved).map((s) => all.get(s.id)!),
    data.library.filter((s) => s.watched).map((s) => all.get(s.id)!),
    recent.map(id => all.get(id)!),
  ]
  const { active, duration, minutes, limited, resetTime } = useDuration(lists[tab])
  const batch = useWatchSelection(active, tab + "/" + minutes, tab === 2)
  const current = shelves[tab]
  return (
    <>
      <div className="private-header">
        <div>
          <h1>{t("节目管理", "My library")}</h1>
          <p>{t("编辑你的推荐，整理想看和看过的节目。", "Edit your picks and keep track of what you want to watch and what you’ve seen.")}</p>
        </div>
        {data.user && (
          <div className="actions">
            {!!active.length && (
              <button
                className="btn vanilla"
                onClick={() => open({ type: "export", title: current.name, items: active })}
              ><Copy size={17} />{t("复制清单", "Copy list")}</button>
            )}
            {tab === 1 && !!active.length && (
              <button className="btn vanilla" onClick={() => lottery(active)}><Dice5 size={18} />{t("随机抽一个", "Surprise me")}</button>
            )}
            <button className="btn dark" onClick={() => recommend()}><Plus size={19} />{t("推荐内容", "Recommend")}</button>
          </div>
        )}
      </div>
      {!data.user ? (
        <Empty title={t("登录后管理你的节目", "Sign in to manage your library")} body={t("你的推荐和观看记录会保存在这里。", "Your picks, watchlist and watch history live here.")}>
          <button className="btn dark" onClick={() => open({ type: "auth" })}>{t("登录 / 注册", "Sign in / Join")}</button>
        </Empty>
      ) : (
        <>
          <div className="shelf-tabs">
            {shelves.map(({ name, icon: Icon }, i) => (
              <button key={name} onClick={() => { setTab(i); resetTime() }} aria-pressed={tab === i}>
                <Icon size={18} />{name}<span>{lists[i].length}</span>
              </button>
            ))}
          </div>
          <div className="watch-tools">
            <AutoWatchSwitch />
            {batch.launch}
          </div>
          {duration}
          {batch.bar}
          {active.length ? (
            <div className="records">
              {active.map((show) => (
                <RecordRow key={show.id} show={show} pick={tab === 0 ? picks.get(show.id) : undefined}
                  savedList={tab === 1} selection={batch.selection} />
              ))}
            </div>
          ) : limited && lists[tab].length ? (
            <Empty title={t("换个时长试试", "Try a different length")} body={t("时长筛选只保留填过时长的视频。", "Only videos with a known runtime match this filter.")}>
              <button className="btn dark" onClick={resetTime}>{t("查看全部", "Show all")}</button>
            </Empty>
          ) : (
            <Empty title={current.title} body={current.body}>
              <button className="btn vanilla" onClick={() => go("home")}>{t("去放映厅", "Back to home")}</button>
            </Empty>
          )}
        </>
      )}
    </>
  )
}
