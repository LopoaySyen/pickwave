import { useState, type ReactNode } from "react"
import {
  ArrowDownWideNarrow,
  Bookmark,
  Check,
  ChevronDown,
  CircleHelp,
  Copy,
  Dice5,
  Eye,
  Globe2,
  Heart,
  LayoutGrid,
  List,
  ListVideo,
  Plus,
  Quote,
  Settings2,
  Ticket,
  Tv,
  UserPlus,
  UsersRound,
} from "lucide-react"
import { forClubs, joinStatus, KINDS, type Club, type Entry } from "@/lib/shows"
import { printDuration } from "@/lib/video"
import { Doodle, Empty, PopArt, Poster, FirstPick } from "./Artwork"
import { showInfo, useCinema } from "./store"
import { useDuration } from "./Duration"

function useListing(items: Entry[], people = 0) {
  const [kind, setKind] = useState("全部")
  const [order, setOrder] = useState("votes")
  const [layout, setLayout] = useState("grid")
  const filtered = items.filter(
    (p) =>
      (kind === "全部" || p.kind === kind) &&
      (order !== "consensus" || p.votes === people) &&
      (order !== "brief" || (!!p.duration && p.duration <= 15 * 60)),
  )
  if (order === "latest") filtered.sort((a, b) => b.recent - a.recent)
  else filtered.sort((a, b) => b.votes - a.votes || b.recent - a.recent)
  const controls = (
    <div className="filters">
      <div className="categories" role="group" aria-label="节目类型">
        {["全部", ...KINDS].map((k) => (
          <button
            key={k}
            className="chip"
            aria-pressed={kind === k}
            onClick={(e) => {
              setKind(k)
              e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" })
            }}
          >
            {k}
          </button>
        ))}
      </div>
      <div className="arrange">
        <label className="sort">
          <ArrowDownWideNarrow size={18} />
          <span>
            {order === "votes"
              ? "推荐最多"
              : order === "latest"
                ? "最新加入"
                : order === "brief"
                  ? "15 分钟内"
                  : "全员推荐"}
          </span>
          <ChevronDown size={16} />
          <select value={order} aria-label="排序与筛选" onChange={(e) => setOrder(e.target.value)}>
            <option value="votes">推荐最多</option>
            <option value="latest">最新加入</option>
            {(order === "brief" || items.some((p) => p.duration)) && (
              <option value="brief">15 分钟内</option>
            )}
            {people > 0 && <option value="consensus">全员推荐</option>}
          </select>
        </label>
        <div className="mode" role="group" aria-label="切换视图">
          <button
            aria-label="封面视图"
            title="封面视图"
            aria-pressed={layout === "grid"}
            onClick={() => setLayout("grid")}
          >
            <LayoutGrid size={19} strokeWidth={2.2} />
          </button>
          <button
            aria-label="列表视图"
            title="列表视图"
            aria-pressed={layout === "rows"}
            onClick={() => setLayout("rows")}
          >
            <List size={21} strokeWidth={2.2} />
          </button>
        </div>
      </div>
    </div>
  )
  const reset = () => {
    setOrder("votes")
    setKind("全部")
  }
  const list = (
    <Cards
      items={filtered}
      layout={layout}
      ranked={order === "votes" && kind === "全部"}
      fallback={
        <Empty
          title={
            order === "consensus"
              ? "大家还没选中同一个节目"
              : order === "brief"
                ? "这里还没有 15 分钟内的视频"
                : "这个分类暂时没有节目"
          }
          body={
            order === "consensus"
              ? "试试按推荐人数排序，看哪些节目离全票最近。"
              : order === "brief"
                ? "只有填过时长的视频会出现在这里。试试切换分类或查看全部。"
                : "试试其他类型，或推荐一个你喜欢的节目。"
          }
        >
          <button className="btn dark" onClick={reset}>
            查看全部
          </button>
        </Empty>
      }
    />
  )
  return { filtered, controls, list }
}

function Cards({
  items,
  layout = "grid",
  ranked = false,
  fallback,
  source = false,
  only,
}: {
  items: (Entry & { groupCount?: number })[]
  layout?: string
  ranked?: boolean
  fallback?: ReactNode
  source?: boolean
  only?: string
}) {
  const { open, library, mark, club, data, busy, view } = useCinema()
  if (!items.length) return fallback
  const lastVideo = items.findLastIndex((p) => p.kind === "自媒体")
  // Keep a long section of film posters upright when it follows a block of videos.
  if (layout === "grid" && lastVideo >= 3 && (lastVideo + 1) % 4 === 0 && items.length - lastVideo > 6)
    return (
      <div className="program-blocks">
        <Cards
          items={items.slice(0, lastVideo + 1)}
          layout={layout}
          ranked={ranked}
          source={source}
          only={only}
        />
        <Cards items={items.slice(lastVideo + 1)} layout={layout} source={source} only={only} />
      </div>
    )
  const videoGrid = lastVideo >= 0
  const compact = layout === "grid" && (videoGrid ? items.length === 1 : items.length < 4)
  return (
    <div
      className={
        "cards " +
        layout +
        (videoGrid ? " video-grid" : "") +
        (compact ? " compact count-" + items.length : "")
      }
    >
      {items.map((show, i) => {
        const saved = !!library.get(show.id)?.saved,
          watched = !!library.get(show.id)?.watched
        const video = show.kind === "自媒体"
        const hasRank = ranked && i < 3 && items.length > 1
        const group = club?.id || only
        const shares = source || group
          ? data.shares.filter((s) => s.id === show.id && (!group || s.club === group))
          : []
        const authors = [...new Set(shares.map((s) => s.name))]
        const names = authors.join("、")
        const publicNote = view.tab === "square" ? show.publicNotes?.[0] : undefined
        const quote = shares.find((s) => s.note)
        const excerpt = quote && authors.length > 1
          ? quote.name + " · " + quote.note
          : quote?.note
        const preview = source ? excerpt : publicNote
        const detail = preview ? "" : excerpt || show.description || ""
        return (
          <article
            key={show.id}
            className={"show-card" + (video ? " video-card" : "")}
          >
            <button
              className="card-main"
              onClick={() => open({ type: "detail", show, group })}
              aria-label={"查看《" + show.title + "》" + (names ? "，推荐人 " + names : "")}
              aria-description={publicNote ? "匿名推荐语 " + publicNote : undefined}
            >
              <div className="art-frame">
                {!video && videoGrid && layout === "grid" && show.poster && (
                  <img className="halo" alt="" src={show.poster} loading="lazy" />
                )}
                <Poster show={show} priority={i < 6} />
                {!!show.duration && <span className="duration">{printDuration(show.duration)}</span>}
                {hasRank && <span className={"rank rank-" + (i + 1)}>TOP {i + 1}</span>}
                {watched && (
                  <span className="watched">
                    <Eye size={13} />
                    已看
                  </span>
                )}
              </div>
              <div className="card-copy">
                <h3 title={show.title}>{show.title}</h3>
                <div className={"meta-line" + (video ? " video-meta" : "")}>
                  {video && (
                    <span
                      className="creator-line"
                      title={[show.platform, show.creator].filter(Boolean).join(" · ")}
                    >
                      <span className={"source-name" + (show.platform === "B站" ? " bili" : "")}>
                        {show.platform === "B站" && <Tv size={15} strokeWidth={2.4} />}
                        {show.platform || "自媒体"}
                      </span>
                      {show.creator && <span>{show.creator}</span>}
                    </span>
                  )}
                  {show.votes > 0 && (
                    <span className="votes">
                      <Heart size={15} fill="currentColor" />
                      {show.votes}
                      <span>人推荐</span>
                    </span>
                  )}
                  {video ? null : !!show.groupCount && source ? (
                    <span>{show.groupCount} 个群组</span>
                  ) : (
                    <span className={compact ? "compact-kind" : ""}>
                      {show.kind}
                      {!show.votes && !!show.year && " · " + show.year}
                    </span>
                  )}
                </div>
                {names && (
                  <div className="recommenders" title={names}>
                    <UsersRound size={15} aria-hidden="true" />
                    推荐人 <span>{names}</span>
                  </div>
                )}
                {video && source && !!show.groupCount && (
                  <small className="video-groups">{show.groupCount} 个群组推荐</small>
                )}
                {compact ? (
                  <>
                    <div className="compact-year">
                      {video ? "" : showInfo(show)}
                    </div>
                    {detail && <div className="compact-desc">{detail}</div>}
                  </>
                ) : (
                  <div className="row-extra">
                    {[show.year, detail].filter(Boolean).join(" · ")}
                  </div>
                )}
                {preview && (
                  <div className="note-preview">
                    <Quote size={15} aria-hidden="true" />
                    <span>{preview}</span>
                  </div>
                )}
              </div>
            </button>
            <button
              className="save-flag"
              aria-pressed={saved}
              title={saved ? "取消想看" : "加入想看"}
              disabled={busy}
              aria-label={(saved ? "取消想看" : "想看") + "《" + show.title + "》"}
              onClick={() => mark(show, "saved")}
            >
              <Bookmark size={18} strokeWidth={2.25} fill={saved ? "currentColor" : "none"} />
            </button>
          </article>
        )
      })}
    </div>
  )
}

function FeedSwitch() {
  const { view, go } = useCinema()
  const plaza = view.tab === "square"
  return (
    <div className="feed-switch" data-plaza={plaza}>
      <span><UsersRound size={17} />私域</span>
      <span><Globe2 size={17} />广场</span>
      <input
        type="range"
        aria-label="节目单来源"
        aria-valuetext={plaza ? "广场" : "私域"}
        min={0}
        max={1}
        step={1}
        value={Number(plaza)}
        onChange={(e) => go(e.target.value === "1" ? "square" : "home")}
      />
    </div>
  )
}

function PrivateWelcome() {
  const { data, open } = useCinema()
  return (
    <FirstPick>
      <h3>{data.user ? "和朋友一起攒节目单" : "群友推荐，登录就能看"}</h3>
      <p>{data.user
        ? "加入群组后，这里会自动合并群友的推荐，跳过你看过的节目。"
        : "私域汇总你加入的群组的推荐内容，并会自动去重、跳过已看的内容。也可以切到广场，看看大家都在推荐什么。"}</p>
      <div className="actions">
        {data.user ? (
          <>
            <button className="btn dark" onClick={() => open({ type: "join" })}>
              <Ticket size={18} />邀请码加入
            </button>
            <button className="btn vanilla" onClick={() => open({ type: "create" })}>
              <Plus size={18} />创建群组
            </button>
          </>
        ) : (
          <button className="btn dark" onClick={() => open({ type: "auth" })}>
            <UsersRound size={18} />登录 / 注册
          </button>
        )}
      </div>
    </FirstPick>
  )
}

export function Home() {
  const { data, all, library, recommend, lottery, open, view, go } = useCinema()
  const plaza = view.tab === "square"
  const entries = data.shows.filter((p) => p.votes > 0).map((p) => all.get(p.id)!)
  const square = useListing(entries, data.people)
  const [selected, setSelected] = useState("")
  const only = data.clubs.find((c) => c.id === selected)?.id
  const chosen = new Set(only ? [only] : data.clubs.map((c) => c.id))
  const union = forClubs(data.shares, all, chosen).sort(
    (a, b) => b.groupCount - a.groupCount || b.votes - a.votes || b.recent - a.recent,
  )
  const unseen = union.filter((s) => !library.get(s.id)?.watched)
  const { active, duration, limited, resetTime } = useDuration(unseen)
  const pool = plaza ? square.filtered : active
  const skipped = union.length - unseen.length
  const changeGroup = (id: string) => {
    setSelected(id)
    resetTime()
  }
  return (
    <>
      <section className={entries.length && data.user ? "hero now-showing" : "hero"}>
        <img
          className="friends"
          src="/cinema.webp"
          alt="戴着 3D 眼镜的小黑猫和小狗、小兔一起抱着爆米花看电影"
        />
        <div className="hero-text">
          <h1>
            <Doodle />
            今晚看点啥<span>？</span>
          </h1>
          <p>{plaza ? "从 B 站视频到电影，发现大家的共同喜好。" : "从 B 站视频到电影，和朋友一起攒节目单。"}</p>
          <div className="hero-actions">
            <button className="btn dark" onClick={() => recommend()}>
              <Plus size={20} strokeWidth={2.7} />
              推荐节目
            </button>
            {!pool.length ? (
              <button className="btn vanilla" onClick={() => open({ type: "search" })}>
                <ListVideo size={19} strokeWidth={2.4} />
                浏览节目库
              </button>
            ) : (
              <button className="btn vanilla" onClick={() => lottery(pool, undefined, plaza ? undefined : only)}>
                <Dice5 className="dice" size={19} strokeWidth={2.4} />
                随机抽一个
              </button>
            )}
          </div>
        </div>
        <svg className="flight" viewBox="0 0 100 72" aria-hidden="true">
          <path
            d="M2 55C31 74 66 52 56 31S23 41 49 46Q75 50 85 10"
            stroke="currentColor"
            strokeWidth="2"
            strokeDasharray="5 6"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M80 2Q87 9 98 6Q88 12 91 23Q86 14 75 17Q84 11 80 2Z"
            stroke="currentColor"
            strokeWidth="2.3"
            fill="#fff8e4"
          />
        </svg>
      </section>
      <section className="billboard home-feed">
        <div className="section-top feed-heading">
          <div className="feed-title">
            <h2><PopArt />{plaza ? "公约数节目单" : "群友推荐"}</h2>
            <button
              className="rules"
              onClick={() => open({ type: "rules" })}
              aria-label="查看节目单规则"
              title="节目单是怎么生成的？"
            >
              <CircleHelp size={18} />
            </button>
            {plaza ? (
              <span className="stats live">{data.people} 人参与<span> · {entries.length} 个节目</span></span>
            ) : !!data.clubs.length && (
              <span className="stats live">{unseen.length} 个待看<span> · {chosen.size} 个群组</span></span>
            )}
          </div>
          <FeedSwitch />
        </div>
        {plaza ? (
          entries.length ? (
            <>
              {square.controls}
              {square.list}
            </>
          ) : <FirstPick />
        ) : !data.clubs.length ? (
          <PrivateWelcome />
        ) : (
          <>
            <div className="union-line">
              <div className="categories" role="group" aria-label="筛选群组">
                <button className="chip" aria-pressed={!only} onClick={() => changeGroup("")}>全部群组</button>
                {data.clubs.map((c) => (
                  <button key={c.id} className="chip" aria-pressed={only === c.id} onClick={() => changeGroup(c.id)}>
                    {c.name}
                  </button>
                ))}
              </div>
              <div className="feed-tools">
                {!!skipped && <span><Check size={16} />已跳过 {skipped} 个看过的节目</span>}
                {!!active.length && (
                  <button className="text-button" onClick={() => open({ type: "export", title: "群友推荐", items: active })}>
                    <Copy size={16} />复制清单
                  </button>
                )}
              </div>
            </div>
            {duration}
            <Cards
              items={active}
              source
              only={only}
              fallback={
                limited && unseen.length ? (
                  <Empty title="换个时长试试" body="时长筛选只保留填过时长的视频。">
                    <button className="btn dark" onClick={resetTime}>不限时长</button>
                  </Empty>
                ) : (
                  <FirstPick>
                    <h3>{union.length ? "这份节目单你都看过啦" : "还没有群友推荐节目"}</h3>
                    <p>{union.length ? "有新的群友推荐时，节目会自动出现在这里。" : "看到有趣的视频，记得分享给群友。"}</p>
                    <div className="actions">
                      {only && data.clubs.length > 1 ? (
                        <button className="btn vanilla" onClick={() => changeGroup("")}>查看全部群组</button>
                      ) : (
                        <button className="btn vanilla" onClick={() => go("square")}><Globe2 size={17} />去广场逛逛</button>
                      )}
                    </div>
                  </FirstPick>
                )
              }
            />
          </>
        )}
      </section>
    </>
  )
}

function clubSize(c: Club) {
  return c.members.length + (c.memberLimit ? " / " + c.memberLimit : "") + " 位成员"
}

function ClubCard({ club: c, index }: { club: Club; index: number }) {
  const { data, go, open } = useCinema()
  const total = new Set(data.shares.filter((s) => s.club === c.id).map((s) => s.id)).size
  return (
    <article className="club-card">
      <button
        className={"club-main tone-" + (index % 6)}
        onClick={() => go("groups", c.id)}
        aria-label={"进入" + c.name}
      >
        <span className="club-count">
          <UsersRound size={18} />
          {clubSize(c)}{c.owner ? " · 群主" : c.admin ? " · 管理员" : ""}
        </span>
        <h3>{c.name}</h3>
        <span>{total} 个节目</span>
        <Ticket size={120} strokeWidth={1.6} />
      </button>
      <div className="club-bottom">
        <div className="faces">
          {c.members.slice(0, 4).map(({ name }, i) => (
            <span key={name} className={"avatar tone-" + ((i + 2) % 6)} title={name}>
              {Array.from(name)[0]}
            </span>
          ))}
        </div>
        <button className="text-button" onClick={() => open({ type: joinStatus(c) ? "manage" : "invite", group: c.id })}>
          {joinStatus(c) || <><UserPlus size={17} />邀请群友</>}
        </button>
      </div>
    </article>
  )
}

function ClubPage({ club: c }: { club: Club }) {
  const { data, all, open, recommend, lottery } = useCinema()
  const entries = forClubs(data.shares, all, new Set([c.id]))
  const voters = new Set(data.shares.filter((x) => x.club === c.id).map((x) => x.name)).size
  const { controls, list, filtered } = useListing(entries, voters)
  return (
    <>
      <section className="group-header">
        <div>
          <h1>{c.name}</h1>
          <p>
            {clubSize(c)} · {entries.length} 个节目{c.owner ? " · 群主" : c.admin ? " · 管理员" : ""}
          </p>
        </div>
        <div className="actions">
          <button className="btn vanilla" onClick={() => open({ type: joinStatus(c) ? "manage" : "invite", group: c.id })}>
            {joinStatus(c) || <><UserPlus size={18} />邀请群友</>}
          </button>
          <button className="btn dark" onClick={() => recommend()}>
            <Plus size={19} />
            推荐节目
          </button>
          <button
            className="circle"
            title="群组设置"
            aria-label="群组设置"
            onClick={() => open({ type: "manage", group: c.id })}
          >
            <Settings2 size={20} />
          </button>
        </div>
      </section>
      <div className="section-top">
        <h2>
          <PopArt />
          群组节目单
        </h2>
        {!!entries.length && (
          <div className="group-tools push">
            <button
              className="text-button"
              aria-label="复制群组节目单"
              disabled={!filtered.length}
              onClick={() => open({ type: "export", title: c.name + " · 群组节目单", items: filtered })}
            >
              <Copy size={17} />
              <span>复制清单</span>
            </button>
            <button className="text-button" onClick={() => lottery(filtered)}>
              <Dice5 size={18} />
              随机抽一个
            </button>
          </div>
        )}
      </div>
      {entries.length ? (
        <>
          {controls}
          {list}
        </>
      ) : (
        <FirstPick group />
      )}
    </>
  )
}

export function Groups() {
  const { data, club, open, guard } = useCinema()
  if (club) return <ClubPage club={club} />
  const actions = (
    <div className="actions">
      <button
        className="btn vanilla"
        onClick={() => guard(() => open({ type: "join" }), "登录后可以用邀请码加入群组。")}
      >
        <Ticket size={19} />
        邀请码加入
      </button>
      <button
        className="btn dark"
        onClick={() => guard(() => open({ type: "create" }), "登录后就能创建自己的放映小组。")}
      >
        <Plus size={20} />
        创建群组
      </button>
    </div>
  )
  return (
    <>
      <div className="private-header">
        <div>
          <h1>我的群组</h1>
          <p>一个群组，一份大家一起攒的节目单。</p>
        </div>
        {!!data.clubs.length && actions}
      </div>
      {data.clubs.length ? (
        <div className="club-list">
          {data.clubs.map((c, i) => (
            <ClubCard key={c.id} club={c} index={i} />
          ))}
        </div>
      ) : (
        <Empty
          title="约上朋友一起看"
          body="朋友发来了邀请码？输入 8 位邀请码就能加入。你也可以自己建群，邀请大家来推荐。"
        >
          {actions}
        </Empty>
      )}
    </>
  )
}