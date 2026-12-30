import { useLocale, countOf } from "./locale"
import { useEffect, useState, type ReactNode } from "react"
import {
  ArrowDownWideNarrow,
  Bookmark,
  Check,
  Clock3,
  CircleHelp,
  Copy,
  Dice5,
  Eye,
  Globe2,
  Heart,
  History,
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
import { useCinema } from "./store"
import { useDuration } from "./Duration"
import { FilterMenu } from "./FilterMenu"

function useListing(items: Entry[], people = 0) {
  const { t, label } = useLocale()
  const { view, library, data, guard } = useCinema()
  const plaza = view.tab === "square"
  const [skipWatched, setSkipWatched] = useState(false)
  const hideWatched = plaza && !!data.user && skipWatched
  useEffect(() => {
    if (plaza) {
      try { setSkipWatched(localStorage.getItem("pickwave.hideWatched") === "1") } catch { /* Storage disabled */ }
    }
  }, [plaza])
  function toggleWatched() {
    guard(() => {
      setSkipWatched(!hideWatched)
      try { localStorage.setItem("pickwave.hideWatched", hideWatched ? "0" : "1") } catch { /* Use in-memory state */ }
    }, t("登录后可以隐藏你看过的内容。", "Sign in to hide what you’ve already watched."))
  }
  const [kind, setKind] = useState("全部")
  const [order, setOrder] = useState("votes")
  const [layout, setLayout] = useState("grid")
  const choices = [
    { value: "votes", label: t("推荐最多", "Top picks"), icon: ArrowDownWideNarrow },
    { value: "latest", label: t("最新加入", "Newest"), icon: History },
  ]
  if (order === "brief" || items.some(p => p.duration))
    choices.push({ value: "brief", label: t("15 分钟内", "Up to 15 min"), icon: Clock3 })
  if (people > 0)
    choices.push({ value: "consensus", label: t("全员推荐", "Unanimous"), icon: UsersRound })
  const matches = items.filter(
    (p) =>
      (kind === "全部" || p.kind === kind) &&
      (order !== "consensus" || p.votes === people) &&
      (order !== "brief" || (!!p.duration && p.duration <= 15 * 60)),
  )
  if (order === "latest") matches.sort((a, b) => b.recent - a.recent)
  else matches.sort((a, b) => b.votes - a.votes || b.recent - a.recent)
  const filtered = hideWatched ? matches.filter(p => !library.get(p.id)?.watched) : matches
  const allWatched = !filtered.length && matches.length > 0
  const controls = (
    <div className="filters">
      <div className="categories" role="group" aria-label={t("节目类型", "Category")}>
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
            {label(k)}
          </button>
        ))}
      </div>
      <div className="arrange">
        {plaza && (
          <button type="button" role="switch" aria-checked={hideWatched} className="hide-watched" onClick={toggleWatched}>
            <span aria-hidden="true" />
            {t("隐藏已看", "Hide watched")}
          </button>
        )}
        <FilterMenu label={t("排序与筛选", "Sort and filter")} choices={choices} value={order} onChange={setOrder} />
        <div className="mode" role="group" aria-label={t("切换视图", "Change view")}>
          <button
            aria-label={t("封面视图", "Grid view")}
            title={t("封面视图", "Grid view")}
            aria-pressed={layout === "grid"}
            onClick={() => setLayout("grid")}
          >
            <LayoutGrid size={19} strokeWidth={2.2} />
          </button>
          <button
            aria-label={t("列表视图", "List view")}
            title={t("列表视图", "List view")}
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
      top={order === "votes" && kind === "全部" && matches.length > 1 ? matches.slice(0, 3) : undefined}
      fallback={allWatched ? (
        <Empty
          title={t("这些你都看过啦", "You’re all caught up!")}
          body={t("符合当前筛选条件的内容都已标记为看过。", "You’ve watched everything that matches your filters.")}
        >
          <button className="btn dark" onClick={toggleWatched}>
            <Eye size={17} />{t("显示已看", "Show watched")}
          </button>
        </Empty>
      ) : (
        <Empty
          title={
            order === "consensus"
              ? t("大家还没选中同一个节目", "No unanimous picks yet")
              : order === "brief"
                ? t("这里还没有 15 分钟内的视频", "No videos under 15 minutes here")
                : t("这个分类暂时没有节目", "No picks in this category")
          }
          body={
            order === "consensus"
              ? t("试试按推荐人数排序，看哪些节目离全票最近。", "Sort by Top picks to see what comes closest.")
              : order === "brief"
                ? t("只有填过时长的视频会出现在这里。试试切换分类或查看全部。", "Only videos with known runtimes count. Try another category or show all.")
                : t("试试其他类型，或推荐一个你喜欢的节目。", "Try a different category or share something you love.")
          }
        >
          <button className="btn dark" onClick={reset}>
            {t("查看全部", "Show all")}
          </button>
        </Empty>
      )}
    />
  )
  return { filtered, controls, list }
}

function Cards({
  items,
  layout = "grid",
  top,
  fallback,
  source = false,
  only,
}: {
  items: (Entry & { groupCount?: number })[]
  layout?: string
  top?: Entry[]
  fallback?: ReactNode
  source?: boolean
  only?: string
}) {
  const { t, en, label, showInfo } = useLocale()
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
          top={top}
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
        const rank = top ? top.indexOf(show) + 1 : 0
        const group = club?.id || only
        const shares = source || group
          ? data.shares.filter((s) => s.id === show.id && (!group || s.club === group))
          : []
        const authors = [...new Set(shares.map((s) => s.name))]
        const names = authors.join(t("、", ", "))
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
              aria-label={t("查看《", "View “") + show.title + t("》", "”") + (names ? t("，推荐人 ", ", recommended by ") + names : "")}
              aria-description={publicNote ? t("匿名推荐语 ", "Anonymous note: ") + publicNote : undefined}
            >
              <div className="art-frame">
                {((!video && videoGrid && layout === "grid") || show.poster?.startsWith("/api/cover/")) && show.poster && (
                  <img className="halo" alt="" src={show.poster} loading="lazy" />
                )}
                <Poster show={show} priority={i < 6} />
                {!!show.duration && <span className="duration">{printDuration(show.duration)}</span>}
                {rank > 0 && <span className={"rank rank-" + rank}>TOP {rank}</span>}
                {watched && (
                  <span className="watched">
                    <Eye size={13} />
                    {t("已看", "Watched")}
                  </span>
                )}
              </div>
              <div className="card-copy">
                <h3 title={show.title}>{show.title}</h3>
                <div className={"meta-line" + (video ? " video-meta" : "")}>
                  {video && (
                    <span
                      className="creator-line"
                      title={[label(show.platform || ""), show.creator].filter(Boolean).join(" · ")}
                    >
                      <span className={"source-name" + (show.platform === "B站" ? " bili" : "")}>
                        {show.platform === "B站" && <Tv size={15} strokeWidth={2.4} />}
                        {label(show.platform || "自媒体")}
                      </span>
                      {show.creator && <span>{show.creator}</span>}
                    </span>
                  )}
                  {show.votes > 0 && (
                    <span className="votes">
                      <Heart size={15} fill="currentColor" />
                      {show.votes}
                      <span>{en ? (show.votes === 1 ? "vote" : "votes") : "人推荐"}</span>
                    </span>
                  )}
                  {video ? null : !!show.groupCount && source ? (
                    <span>{en ? countOf(show.groupCount, "group") : show.groupCount + " 个群组"}</span>
                  ) : (
                    <span className={compact ? "compact-kind" : ""}>
                      {label(show.kind)}
                      {!show.votes && !!show.year && " · " + show.year}
                    </span>
                  )}
                </div>
                {names && (
                  <div className="recommenders" title={names}>
                    <UsersRound size={15} aria-hidden="true" />
                    {t("推荐人", "From")} <span>{names}</span>
                  </div>
                )}
                {video && source && !!show.groupCount && (
                  <small className="video-groups">{en ? "From " + countOf(show.groupCount, "group") : show.groupCount + " 个群组推荐"}</small>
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
              title={saved ? t("取消想看", "Unsave") : t("加入想看", "Save to watchlist")}
              disabled={busy}
              aria-label={(saved ? t("取消想看", "Unsave") : t("想看", "Watchlist")) + t("《", " “") + show.title + t("》", "”")}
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
  const { t } = useLocale()
  const { view, go } = useCinema()
  const plaza = view.tab === "square"
  return (
    <div className="feed-switch" data-plaza={plaza}>
      <span><UsersRound size={17} />{t("私域", "Private")}</span>
      <span><Globe2 size={17} />{t("广场", "Public")}</span>
      <input
        type="range"
        aria-label={t("节目单来源", "Feed source")}
        aria-valuetext={plaza ? t("广场", "Public") : t("私域", "Private")}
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
  const { t } = useLocale()
  const { data, open } = useCinema()
  return (
    <FirstPick>
      <h3>{data.user ? t("和朋友一起攒节目单", "Build a watchlist with friends") : t("群友推荐，登录就能看", "Sign in for your friends’ picks")}</h3>
      <p>{data.user
        ? t("加入群组后，这里会自动合并群友的推荐，跳过你看过的节目。", "Join a group to see everyone’s picks here. We’ll skip what you’ve watched.")
        : t("私域汇总你加入的群组的推荐内容，并会自动去重、跳过已看的内容。也可以切到广场，看看大家都在推荐什么。", "Private brings your groups’ picks together, removes duplicates and skips titles you’ve watched. Switch to Public to see what everyone recommends.")}</p>
      <div className="actions">
        {data.user ? (
          <>
            <button className="btn dark" onClick={() => open({ type: "join" })}>
              <Ticket size={18} />{t("邀请码加入", "Join with code")}
            </button>
            <button className="btn vanilla" onClick={() => open({ type: "create" })}>
              <Plus size={18} />{t("创建群组", "Create group")}
            </button>
          </>
        ) : (
          <button className="btn dark" onClick={() => open({ type: "auth" })}>
            <UsersRound size={18} />{t("登录 / 注册", "Sign in / Join")}
          </button>
        )}
      </div>
    </FirstPick>
  )
}

export function Home() {
  const { t, en } = useLocale()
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
          alt={t("戴着 3D 眼镜的小黑猫和小狗、小兔一起抱着爆米花看电影", "A cat in 3D glasses sharing popcorn with a puppy and a rabbit")}
        />
        <div className="hero-text">
          <h1>
            <Doodle />
            {t("今晚看点啥", "What’s on tonight")}<span>{t("？", "?")}</span>
          </h1>
          <p>{plaza ? t("从短视频到电影，发现大家的共同喜好。", "From quick clips to films, see what everyone loves.") : t("从短视频到电影，和朋友一起攒节目单。", "From quick clips to films, share finds with friends.")}</p>
          <div className="hero-actions">
            <button className="btn dark" onClick={() => recommend()}>
              <Plus size={20} strokeWidth={2.7} />
              {t("推荐内容", "Recommend")}
            </button>
            {!pool.length ? (
              <button className="btn vanilla" onClick={() => open({ type: "search" })}>
                <ListVideo size={19} strokeWidth={2.4} />
                {t("浏览节目库", "Browse")}
              </button>
            ) : (
              <button className="btn vanilla" onClick={() => lottery(pool, undefined, plaza ? undefined : only)}>
                <Dice5 className="dice" size={19} strokeWidth={2.4} />
                {t("随机抽一个", "Surprise me")}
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
            <h2><PopArt />{plaza ? t("公约数节目单", "Community picks") : t("群友推荐", "Friends’ picks")}</h2>
            <button
              className="rules"
              onClick={() => open({ type: "rules" })}
              aria-label={t("查看节目单规则", "How recommendations work")}
              title={t("节目单是怎么生成的？", "How do lists work?")}
            >
              <CircleHelp size={18} />
            </button>
            {plaza ? (
              <span className="stats live">{en ? countOf(data.people, "contributor") : data.people + " 人参与"}<span> · {en ? countOf(entries.length, "pick") : entries.length + " 个节目"}</span></span>
            ) : !!data.clubs.length && (
              <span className="stats live">{en ? unseen.length + " to watch" : unseen.length + " 个待看"}<span> · {en ? countOf(chosen.size, "group") : chosen.size + " 个群组"}</span></span>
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
              <div className="categories" role="group" aria-label={t("筛选群组", "Filter by group")}>
                <button className="chip" aria-pressed={!only} onClick={() => changeGroup("")}>{t("全部群组", "All groups")}</button>
                {data.clubs.map((c) => (
                  <button key={c.id} className="chip" aria-pressed={only === c.id} onClick={() => changeGroup(c.id)}>
                    {c.name}
                  </button>
                ))}
              </div>
              <div className="feed-tools">
                {!!skipped && <span><Check size={16} />{en ? "Skipped " + countOf(skipped, "watched pick") : "已跳过 " + skipped + " 个看过的节目"}</span>}
                {!!active.length && (
                  <button className="text-button" onClick={() => open({ type: "export", title: t("群友推荐", "Friends’ picks"), items: active })}>
                    <Copy size={16} />{t("复制清单", "Copy list")}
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
                  <Empty title={t("换个时长试试", "Try a different length")} body={t("时长筛选只保留填过时长的视频。", "Only videos with a known runtime match this filter.")}>
                    <button className="btn dark" onClick={resetTime}>{t("不限时长", "Any length")}</button>
                  </Empty>
                ) : (
                  <FirstPick>
                    <h3>{union.length ? t("这份节目单你都看过啦", "You’re all caught up!") : t("群友还没分享内容", "No picks from your groups yet")}</h3>
                    <p>{union.length ? t("有新的群友推荐时，节目会自动出现在这里。", "New recommendations will show up here.") : t("看到有趣的视频，记得分享给群友。", "Found something fun? Share it with your groups.")}</p>
                    <div className="actions">
                      {only && data.clubs.length > 1 ? (
                        <button className="btn vanilla" onClick={() => changeGroup("")}>{t("查看全部群组", "See all groups")}</button>
                      ) : (
                        <button className="btn vanilla" onClick={() => go("square")}><Globe2 size={17} />{t("去广场逛逛", "Explore Public")}</button>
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

function clubSize(c: Club, en: boolean) {
  if (en) return c.memberLimit ? c.members.length + " / " + c.memberLimit + " members" : countOf(c.members.length, "member")
  return c.members.length + (c.memberLimit ? " / " + c.memberLimit : "") + " 位成员"
}

function ClubCard({ club: c, index }: { club: Club; index: number }) {
  const { t, en, label } = useLocale()
  const { data, go, open } = useCinema()
  const total = new Set(data.shares.filter((s) => s.club === c.id).map((s) => s.id)).size
  return (
    <article className="club-card">
      <button
        className={"club-main tone-" + (index % 6)}
        onClick={() => go("groups", c.id)}
        aria-label={t("进入", "Open ") + c.name}
      >
        <span className="club-count">
          <UsersRound size={18} />
          {clubSize(c, en)}{c.owner ? t(" · 群主", " · Owner") : c.admin ? t(" · 管理员", " · Admin") : ""}
        </span>
        <h3>{c.name}</h3>
        <span>{en ? countOf(total, "pick") : total + " 个节目"}</span>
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
          {label(joinStatus(c)) || <><UserPlus size={17} />{t("邀请群友", "Invite")}</>}
        </button>
      </div>
    </article>
  )
}

function ClubPage({ club: c }: { club: Club }) {
  const { t, en, label } = useLocale()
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
            {clubSize(c, en)} · {en ? countOf(entries.length, "pick") : entries.length + " 个节目"}{c.owner ? t(" · 群主", " · Owner") : c.admin ? t(" · 管理员", " · Admin") : ""}
          </p>
        </div>
        <div className="actions">
          <button className="btn vanilla" onClick={() => open({ type: joinStatus(c) ? "manage" : "invite", group: c.id })}>
            {label(joinStatus(c)) || <><UserPlus size={18} />{t("邀请群友", "Invite")}</>}
          </button>
          <button className="btn dark" onClick={() => recommend()}>
            <Plus size={19} />
            {t("推荐内容", "Recommend")}
          </button>
          <button
            className="circle"
            title={t("群组设置", "Group settings")}
            aria-label={t("群组设置", "Group settings")}
            onClick={() => open({ type: "manage", group: c.id })}
          >
            <Settings2 size={20} />
          </button>
        </div>
      </section>
      <div className="section-top">
        <h2>
          <PopArt />
          {t("群组节目单", "Group picks")}
        </h2>
        {!!entries.length && (
          <div className="group-tools push">
            <button
              className="text-button"
              aria-label={t("复制群组节目单", "Copy group list")}
              disabled={!filtered.length}
              onClick={() => open({ type: "export", title: c.name + t(" · 群组节目单", " · Group picks"), items: filtered })}
            >
              <Copy size={17} />
              <span>{t("复制清单", "Copy list")}</span>
            </button>
            <button className="text-button" onClick={() => lottery(filtered)}>
              <Dice5 size={18} />
              {t("随机抽一个", "Surprise me")}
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
  const { t } = useLocale()
  const { data, club, open, guard } = useCinema()
  if (club) return <ClubPage club={club} />
  const actions = (
    <div className="actions">
      <button
        className="btn vanilla"
        onClick={() => guard(() => open({ type: "join" }), t("登录后可以用邀请码加入群组。", "Sign in to join a group with an invite code."))}
      >
        <Ticket size={19} />
        {t("邀请码加入", "Join with code")}
      </button>
      <button
        className="btn dark"
        onClick={() => guard(() => open({ type: "create" }), t("登录后就能创建自己的放映小组。", "Sign in to start your own group."))}
      >
        <Plus size={20} />
        {t("创建群组", "Create group")}
      </button>
    </div>
  )
  return (
    <>
      <div className="private-header">
        <div>
          <h1>{t("我的群组", "My groups")}</h1>
          <p>{t("一个群组，一份大家一起攒的节目单。", "One shared watchlist for each group of friends.")}</p>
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
          title={t("约上朋友一起看", "Invite friends to watch together")}
          body={t("朋友发来了邀请码？输入 8 位邀请码就能加入。你也可以自己建群，邀请大家来推荐。", "Got a code? Enter the 8 characters to join a group. Or create your own and invite friends to share their picks.")}
        >
          {actions}
        </Empty>
      )}
    </>
  )
}
