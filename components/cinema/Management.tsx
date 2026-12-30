import { useState } from "react"
import { Bookmark, Copy, Dice5, Eye, EyeOff, Pencil, Plus, Send, X } from "lucide-react"
import type { Entry, Pick } from "@/lib/shows"
import { Empty, Poster } from "./Artwork"
import { useDuration } from "./Duration"
import { EditGroupButton } from "./Sharing"
import { showInfo, useCinema } from "./store"

const shelves = [
  { name: "我推荐的", icon: Send, title: "还没有推荐节目", body: "在这里可以编辑推荐语、调整分享群组或撤回推荐。" },
  { name: "想看", icon: Bookmark, title: "还没有想看的节目", body: "点一下封面上的书签，就能把节目收进来。" },
  { name: "看过", icon: Eye, title: "还没有观看记录", body: "标记看过后，放映厅的私域节目单会自动跳过它。" },
]

function RecordRow({ show, pick, savedList }: { show: Entry; pick?: Pick; savedList: boolean }) {
  const { library, busy, mark, open, recommend } = useCinema()
  const watched = !!library.get(show.id)?.watched
  const watchedLabel = watched ? "取消看过" : "标记看过"
  return (
    <article className="record-row">
      <button className="record-preview" onClick={() => open({ type: "detail", show })} aria-label={"查看《" + show.title + "》"}>
        <div className="record-cover"><Poster show={show} /></div>
        <div className="record-copy">
          <h3>{show.title}</h3>
          <p>{showInfo(show)}</p>
          {pick?.note && <p className="record-note">{pick.note}</p>}
        </div>
      </button>
      <div className="record-actions">
        {pick && (
          <>
            <EditGroupButton show={show} pick={pick} />
            <button className="btn vanilla" onClick={() => recommend(show)}>
              <Pencil size={15} />编辑推荐
            </button>
          </>
        )}
        {savedList && (
          <button className="btn vanilla" onClick={() => mark(show, "saved")} disabled={busy}>
            <X size={15} />移出想看
          </button>
        )}
        <button className="btn soft" onClick={() => mark(show, "watched")} disabled={busy}>
          {watched ? <EyeOff size={16} /> : <Eye size={16} />}{watchedLabel}
        </button>
      </div>
    </article>
  )
}

export function Management() {
  const { data, all, open, go, recommend, lottery } = useCinema()
  const [tab, setTab] = useState(0)
  const picks = new Map(data.picks.map((p) => [p.id, p]))
  const lists = [
    data.picks.map((p) => all.get(p.id)!),
    data.library.filter((s) => s.saved).map((s) => all.get(s.id)!),
    data.library.filter((s) => s.watched).map((s) => all.get(s.id)!),
  ]
  const { active, duration, limited, resetTime } = useDuration(lists[tab])
  const current = shelves[tab]
  return (
    <>
      <div className="private-header">
        <div>
          <h1>节目管理</h1>
          <p>编辑你的推荐，整理想看和看过的节目。</p>
        </div>
        {data.user && (
          <div className="actions">
            {!!active.length && (
              <button
                className="btn vanilla"
                onClick={() => open({ type: "export", title: current.name, items: active })}
              ><Copy size={17} />复制清单</button>
            )}
            {tab === 1 && !!active.length && (
              <button className="btn vanilla" onClick={() => lottery(active)}><Dice5 size={18} />随机抽一个</button>
            )}
            <button className="btn dark" onClick={() => recommend()}><Plus size={19} />推荐节目</button>
          </div>
        )}
      </div>
      {!data.user ? (
        <Empty title="登录后管理你的节目" body="你的推荐和观看记录会保存在这里。">
          <button className="btn dark" onClick={() => open({ type: "auth" })}>登录 / 注册</button>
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
          {duration}
          {active.length ? (
            <div className="records">
              {active.map((show) => (
                <RecordRow key={show.id} show={show} pick={tab === 0 ? picks.get(show.id) : undefined} savedList={tab === 1} />
              ))}
            </div>
          ) : limited && lists[tab].length ? (
            <Empty title="换个时长试试" body="时长筛选只保留填过时长的视频。">
              <button className="btn dark" onClick={resetTime}>查看全部</button>
            </Empty>
          ) : (
            <Empty title={current.title} body={current.body}>
              <button className="btn vanilla" onClick={() => go("home")}>去放映厅</button>
            </Empty>
          )}
        </>
      )}
    </>
  )
}
