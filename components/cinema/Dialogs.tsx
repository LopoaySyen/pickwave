import { useLocale, countOf } from "./locale"
import { searchable } from "./locale"
import { useEffect, useRef, useState, type MouseEvent } from "react"
import {
  Bookmark,
  Download,
  Check,
  CircleHelp,
  Copy,
  Dice5,
  Eye,
  EyeOff,
  Heart,
  Link2,
  LogOut,
  Pencil,
  ExternalLink,
  Play,
  Plus,
  Quote,
  Search,
  Ticket,
  UsersRound,
  X,
} from "lucide-react"
import { normalize, recommendedEntries } from "@/lib/shows"
import { isInfoPage, parseSource, splitShare } from "@/lib/video"
import { BackArrow, Poster, Toast } from "./Artwork"
import { errorText, useCinema, type Modal } from "./store"
import { Recommend } from "./Recommend"
import { Sharing } from "./Sharing"
import { GroupInfo } from "./GroupInfo"
import { AutoWatchSwitch } from "./WatchHistory"

type Kind<T extends Modal["type"]> = Extract<Modal, { type: T }>

export function Dialogs() {
  const { t } = useLocale()
  const { modal, close, busy, data } = useCinema()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    el.querySelector<HTMLElement>("[data-focus]")?.focus()
    return () => el.close()
  }, [])
  if (!modal) return null
  const group =
    modal.type === "invite" || modal.type === "manage"
      ? data.clubs.find((c) => c.id === modal.group)
      : undefined
  return (
    <dialog
      className={"dialog d-" + modal.type}
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) close()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) close()
      }}
    >
      <div className="sheet">
        <button className="close" aria-label={t("关闭", "Close")} onClick={close} disabled={busy}>
          <X size={20} />
        </button>
        {modal.type === "auth" && <Auth value={modal} />}
        {modal.type === "profile" && <Profile />}
        {modal.type === "search" && <Find initial={modal} />}
        {modal.type === "rules" && <Rules />}
        {(modal.type === "create" || modal.type === "join") && (
          <GroupForm create={modal.type === "create"} initial={modal.type === "join" ? modal.code : ""} />
        )}
        {(modal.type === "invite" || modal.type === "manage") &&
          (group ? (
            <GroupInfo club={group} manage={modal.type === "manage"} />
          ) : (
            <h2 id="dialog-title">{t("你已不在这个群组", "You’re no longer in this group")}</h2>
          ))}
        {modal.type === "detail" && <Details key={modal.show.id} value={modal} />}
        {modal.type === "recommend" && <Recommend value={modal} />}
        {modal.type === "sharing" && <Sharing show={modal.show} />}
        {modal.type === "export" && <ExportSheet value={modal} />}
        {modal.type === "confirm" && <Confirm value={modal} />}
      </div>
      <Toast />
    </dialog>
  )
}

function Auth({ value }: { value: Kind<"auth"> }) {
  const { t, feedback } = useLocale()
  const { busy, afterLogin, update, message } = useCinema()
  const [signup, setSignup] = useState(!!value.signup)
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState("")
  const [name, setName] = useState("")
  const [password, setPassword] = useState("")
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault()
        setError("")
        try {
          await update(signup ? "register" : "login", { name, password })
          afterLogin()
          message(signup ? t("注册成功，欢迎来到同频放映室！", "Welcome to Pickwave!") : t("欢迎回来，", "Welcome back, ") + name)
        } catch (err) {
          setError(feedback(errorText(err)))
        }
      }}
    >
      <div className="auth-intro">
        <img width="65" height="61" src="/favicon.svg" alt="" />
        <h2 id="dialog-title">{signup ? t("注册账号", "Sign up") : t("登录同频放映室", "Sign in to Pickwave")}</h2>
        <p>{value.reason || (signup ? t("取个昵称，和朋友一起攒节目单。", "Pick a username and start sharing with friends.") : t("欢迎回来，今天想看点什么？", "Welcome back! What shall we watch?"))}</p>
      </div>
      <label className="field">
        {t("昵称", "Username")}
        <input
          required
          data-focus
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="username"
          placeholder={signup ? t("2–18 个字符，用作登录名", "2–18 characters, no spaces") : t("请输入昵称", "Enter your username")}
          maxLength={18}
          minLength={2}
        />
      </label>
      <label className="field">
        {t("密码", "Password")}
        <span className="inline-field">
          <input
            type={visible ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={signup ? "new-password" : "current-password"}
            required
            minLength={8}
            maxLength={128}
            placeholder={signup ? t("至少 8 个字符", "At least 8 characters") : t("请输入密码", "Enter your password")}
          />
          <button
            type="button"
            aria-label={visible ? t("隐藏密码", "Hide password") : t("显示密码", "Show password")}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        </span>
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button className="btn dark stretch" disabled={busy}>
        {busy ? t("请稍候…", "Please wait…") : signup ? t("注册并登录", "Create account") : t("登录", "Sign in")}
      </button>
      <p className="switch">
        {signup ? t("已经有账号？", "Already have an account? ") : t("还没有账号？", "New to Pickwave? ")}
        <button
          type="button"
          onClick={() => {
            setSignup(!signup)
            setError("")
          }}
        >
          {signup ? t("直接登录", "Sign in") : t("注册账号", "Sign up")}
        </button>
      </p>
    </form>
  )
}

function Profile() {
  const { t, en, feedback } = useLocale()
  const { update, data, go, open, busy, message } = useCinema()
  return (
    <div className="stack">
      <h2 id="dialog-title">{data.user?.name}</h2>
      <p>
        {en ? countOf(data.clubs.length, "group") + " · " + countOf(data.picks.length, "pick") : <>加入了 {data.clubs.length} 个群组，推荐了 {data.picks.length} 个节目。</>}
      </p>
      <button className="btn vanilla" onClick={() => go("mine")}>
        <Bookmark size={18} />
        {t("节目管理", "My library")}
      </button>
      <button className="btn vanilla" onClick={() => open({ type: "join" })}>
        <Ticket size={18} />
        {t("用邀请码加入群组", "Join with a code")}
      </button>
      <button
        className="btn soft"
        disabled={busy}
        onClick={async () => {
          try {
            await update("logout")
            go("home")
            message(t("已退出登录", "Signed out"))
          } catch (err) {
            message(feedback(errorText(err)))
          }
        }}
      >
        <LogOut size={17} />
        {t("退出登录", "Sign out")}
      </button>
    </div>
  )
}

function Rules() {
  const { t } = useLocale()
  return (
    <div className="stack rules-text">
      <h2 id="dialog-title">
        <CircleHelp size={23} />
        {t("节目单怎么来的？", "How do lists work?")}
      </h2>
      <section>
        <h3>{t("全站的公约数", "Community picks")}</h3>
        <p>
          {t("公开榜显示推荐人数和匿名推荐语，不显示推荐人的昵称或群组。打开详情可跳转到原平台，缺少观看链接时可以点「搜索观看」。每人每个节目只算一票，分享到多个群也一样。选「全员推荐」可以只看所有参与推荐的人都选了的节目。", "The public list shows votes and anonymous notes. Names and groups stay private. Open a pick to visit the original platform or search for where to watch. Each person gets one vote per title, even if they share it in several groups. Choose “Unanimous” to see picks recommended by every contributor.")}
        </p>
      </section>
      <section>
        <h3>{t("群组里的私藏", "Sharing with groups")}</h3>
        <p>
          {t("新推荐默认同步到所有群组，包括以后加入或创建的群组。选「指定群组」可以只分享给部分群。到「节目管理 → 我推荐的」点带群组图标的按钮，就能修改同步范围。群组内默认显示推荐人的昵称和推荐语。想把推荐语只留给群友，在编辑推荐时取消勾选「在公开榜匿名展示」即可。", "By default, a pick goes to all your groups, including ones you join later. Choose “Selected” to limit it to specific groups. To change this later, go to My library → My picks and select the group icon. Group members can see your name and note. Turn off “Show anonymously in Public” to keep the note in your groups.")}
        </p>
      </section>
      <section>
        <h3>{t("分享有趣内容", "Share a discovery")}</h3>
        <p>
          {t("粘贴链接或完整分享文案，系统会自动识别平台和分类。可以手动修改信息，也可以直接输入标题推荐。", "Paste a link or share message to detect the platform and category. Edit the details or just type in a title.")}
        </p>
      </section>
      <section>
        <h3>{t("放映厅的私域节目单", "Your private feed")}</h3>
        <p>
          {t("首页默认打开「私域」，合并群友推荐，去重并跳过已看。默认按推荐人数排序，人数相同时，更多群组推荐的节目排在前面。切到「广场」可看全站推荐。两边都能按分类和时长挑选节目。", "Home opens in Private. We combine your groups’ picks, remove duplicates and skip what you’ve watched. Picks with more votes come first. More groups break a tie. Switch to Public to explore everyone’s picks. Both feeds let you choose a category and runtime.")}
        </p>
      </section>
      <p className="help">
        {t("公约数节目单从空白开始。只有提交推荐才会计票，浏览、加入「想看」或标记「看过」都不会让节目上榜。", "The public list starts empty. Only recommendations count as votes. Viewing, saving or marking something as watched won’t add it to the list.")}
      </p>
    </div>
  )
}

function Find({ initial }: { initial: Kind<"search"> }) {
  const { t, en, showInfo } = useLocale()
  const { all, data, open, recommend, club, view } = useCinema()
  const [query, setQuery] = useState(initial.query || "")
  const resultsRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (resultsRef.current && initial.scroll) resultsRef.current.scrollTop = initial.scroll
  }, [initial.scroll])
  const link = splitShare(query)?.source
  const key = normalize(query)
  const matchingIds = new Set(
    link && (club || view.tab === "mine" || view.tab === "home")
      ? (club ? data.shares.filter((s) => s.club === club.id) : [...data.shares, ...data.picks])
          .filter((s) => s.url && parseSource(s.url)?.identity === link.identity)
          .map((s) => s.id)
      : [],
  )
  const results = recommendedEntries(all)
    .filter((p) =>
      link
        ? matchingIds.has(p.id) || (p.publicUrl && parseSource(p.publicUrl)?.identity === link.identity)
        : normalize(searchable(p)).includes(key),
    )
    .sort((a, b) => b.votes - a.votes)
  return (
    <div className="stack">
      <h2 id="dialog-title">{t("搜索节目", "Search picks")}</h2>
      <label className="inline-field search-field">
        <Search size={19} />
        <input
          data-focus
          aria-label={t("搜索标题、创作者或平台", "Search by title, creator or platform")}
          placeholder={t("搜标题、创作者、平台，或粘贴链接", "Search titles or creators, or paste a link")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="search-body" ref={resultsRef}>
        <p className="help">
          {results.length
            ? query
              ? en ? countOf(results.length, "result") : "找到 " + results.length + " 个节目"
              : t("全部推荐", "All recommendations")
            : !query.trim()
              ? t("还没有人推荐内容。来分享第一条吧！", "No recommendations yet. Share the first one!")
              : link
                ? t("可以直接用这个链接添加推荐。", "Share this link as a new pick.")
                : t("没有找到相关节目，你可以自己添加。", "No matches. You can add your own pick.")}
        </p>
        {results.map((s) => (
          <button
            className={"result" + (s.kind === "自媒体" ? " result-video" : "")}
            key={s.id}
            onClick={() =>
              open({
                type: "detail",
                show: s,
                group: club?.id,
                search: { query, scroll: resultsRef.current?.scrollTop || 0 },
              })
            }
          >
            <Poster show={s} />
            <span>
              <b>{s.title}</b>
              <small>{showInfo(s)}</small>
            </span>
            {s.votes > 0 && <small>{en ? countOf(s.votes, "vote") : s.votes + " 人推荐"}</small>}
          </button>
        ))}
      </div>
      <button className="btn dark" onClick={() => recommend(undefined, query)}>
        <Plus size={17} />
        {link ? t("用链接推荐", "Use this link") : t("添加推荐", "Add a pick")}
      </button>
    </div>
  )
}

function GroupForm({ create, initial = "" }: { create: boolean; initial?: string }) {
  const { t, en, feedback } = useLocale()
  const [input, setInput] = useState(initial)
  const [error, setError] = useState("")
  const { update, go, open, message, busy, data } = useCinema()
  const automatic = data.picks.filter((p) => p.scope === "all").length
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault()
        setError("")
        try {
          const result = await update(
            create ? "create" : "join",
            create ? { name: input } : { code: input },
          )
          go("groups", result.id)
          if (create && result.id) open({ type: "invite", group: result.id })
          else message(t("已加入群组，看看群友都推荐了什么吧", "You’re in! See what the group recommends."))
        } catch (err) {
          setError(feedback(errorText(err)))
        }
      }}
    >
      <h2 id="dialog-title">{create ? t("创建群组", "Create group") : t("加入群组", "Join group")}</h2>
      <p>
        {create
          ? t("建群后会生成专属邀请码，分享给朋友就能一起攒节目单。", "Create a group to get an invite code you can share with friends.")
          : t("输入群友给你的 8 位邀请码，字母不分大小写。", "Enter the 8-character code from a friend. Uppercase and lowercase both work.")}
      </p>
      {automatic > 0 && (
        <p className="sync-notice">
          <UsersRound size={17} />
          <span>
            {en ? "This group will see your " + countOf(automatic, "pick") + " shared with all groups, including your notes." : <>{create ? "创建" : "加入"}后，你设为「所有群组」的 {automatic} 条推荐和推荐语将同步到这个群。</>}
          </span>
        </p>
      )}
      <label className="field">
        {create ? t("群组名称", "Group name") : t("邀请码", "Invite code")}
        <input
          data-focus
          required
          className={create ? "" : "code-input"}
          maxLength={create ? 30 : 12}
          placeholder={create ? t("例如，春节客厅放映队", "e.g. Friday Movie Club") : "XXXX XXXX"}
          value={input}
          onChange={(e) => setInput(create ? e.target.value : e.target.value.toUpperCase())}
        />
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button className="btn dark" disabled={busy}>
        {create ? t("创建群组", "Create group") : t("加入群组", "Join group")}
      </button>
      <p className="switch">
        <button type="button" onClick={() => open({ type: create ? "join" : "create" })}>
          {create ? t("我有邀请码，加入已有群组", "Have a code? Join a group") : t("没有邀请码？自己建一个", "No code? Create a group")}
        </button>
      </p>
    </form>
  )
}

function Details({ value }: { value: Kind<"detail"> }) {
  const { t, en, label, showInfo } = useLocale()
  const { all, data, library, mark, recommend, lottery, view, busy, open, watchOpened } = useCinema()
  const { show, pool, group } = value
  const entry = all.get(show.id) || show
  const record = library.get(show.id)
  const pick = data.picks.find((p) => p.id === show.id)
  const personal = !group && (view.tab === "mine" || view.tab === "home")
  const publicNotes = view.tab === "square" ? all.get(show.id)?.publicNotes : undefined
  const shares = data.shares.filter(
    (s) => s.id === show.id && (group ? s.club === group : personal),
  )
  const notes = Array.from(new Map(shares.map((s) => [s.name, s])).values())
  const [rolling, setRolling] = useState(false)
  const enabled = pool?.some(s => !library.get(s.id)?.watched && s.id !== entry.id)
  function drawAgain(button: HTMLButtonElement) {
    if (!pool || !enabled || rolling) return
    const card = button.closest("dialog")!
    const next = () => {
      if (!button.isConnected || !card.open) return
      card.scrollTop = 0
      lottery(pool, show.id, group)
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return next()
    setRolling(true)
    const duration = 420
    card.querySelectorAll(".draw-win svg, .draw-again svg").forEach(die => {
      die.animate([
        { transform: "rotate(0deg)" },
        { transform: "rotate(165deg) scale(1.26)" },
        { transform: "rotate(360deg)" },
      ], { duration, easing: "cubic-bezier(.32,0,.2,1)" })
    })
    card.animate([
      { transform: "none" },
      { transform: "translateX(-5px) rotate(-1.25deg)", offset: .22 },
      { transform: "translateX(5px) rotate(1deg)", offset: .48 },
      { transform: "translateX(-2px) rotate(-.5deg)", offset: .72 },
      { transform: "none" },
    ], { duration, easing: "ease-in-out" }).onfinish = next
  }
  const groupList = [...new Set(shares.map((s) => s.club))].map(
    (id) => data.clubs.find((c) => c.id === id)?.name,
  )
  const desc = entry.description
  const video = entry.kind === "自媒体"
  const watch = shares.find(s => s.url)?.url || (personal && pick?.url) || entry.publicUrl
  const provider = (watch && parseSource(watch)?.platform) || entry.platform
  const infoOnly = isInfoPage(provider)
  function onWatchClick(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 && event.button !== 1) return
    const platform = parseSource(event.currentTarget.href)?.platform || entry.platform
    if (!isInfoPage(platform)) watchOpened(entry)
  }
  const query = encodeURIComponent([entry.title, video ? entry.creator : entry.year || "", en ? "watch" : "观看"].filter(Boolean).join(" "))
  const searchUrl = "https://www.bing.com/search?q=" + query
  const votes = group && notes.length
    ? notes.length
    : personal && "groupCount" in show ? show.votes : entry.votes
  return (
    <div className="stack">
      {value.search && (
        <button
          className="back-link return-search"
          onClick={() => open({ type: "search", ...value.search })}
        >
          <BackArrow />
          {t("返回搜索结果", "Back to results")}
        </button>
      )}
      {pool && (
        <div className="draw-win">
          <Dice5 size={20} />
          {t("今晚就看这个！", "Tonight’s pick!")}
        </div>
      )}
      <div className={"detail" + (video ? " detail-video" : "")}>
        <div className="detail-img">
          <Poster show={entry} priority />
        </div>
        <div>
          <h2 id="dialog-title">{entry.title}</h2>
          <p className="caption">{showInfo(entry)}</p>
          {votes > 0 && (
            <span className="votes">
              <Heart size={16} fill="currentColor" />
              {en ? countOf(votes, "vote") : votes + " 人推荐"}
            </span>
          )}
          {desc && <p className="synopsis">{desc}</p>}
        </div>
      </div>
      {watch && (
        <a href={watch} className={"btn " + (infoOnly ? "vanilla" : "watch-link")} target="_blank" rel="noopener noreferrer"
          onClick={onWatchClick} onAuxClick={onWatchClick}>
          {infoOnly ? <Link2 size={17} /> : <Play size={17} fill="currentColor" />}
          {infoOnly
            ? en ? "View on " + label(provider) : "在" + provider + "查看详情"
            : provider && provider !== "其他平台"
              ? en ? "Watch on " + label(provider) : "在" + provider + "观看"
              : t("打开观看链接", "Watch now")}
          <ExternalLink size={15} />
        </a>
      )}
      {data.user && watch && !infoOnly && <AutoWatchSwitch />}
      {(!watch || infoOnly) && (
        <a href={searchUrl} className="btn watch-link" target="_blank" rel="noopener noreferrer"
          title={t("在必应搜索观看方式", "Search Bing for where to watch")}>
          <Search size={17} />
          {t("搜索观看", "Find where to watch")}
          <ExternalLink size={15} />
        </a>
      )}
      <div className="detail-buttons">
        <button
          className="btn vanilla"
          aria-pressed={!!record?.saved}
          disabled={busy}
          onClick={() => mark(entry, "saved")}
        >
          <Bookmark fill={record?.saved ? "currentColor" : "none"} size={17} />
          {record?.saved ? t("已想看", "Saved") : t("想看", "Watchlist")}
        </button>
        <button
          className="btn vanilla"
          aria-pressed={!!record?.watched}
          disabled={busy}
          onClick={() => mark(entry, "watched")}
        >
          {record?.watched ? <Check size={17} /> : <Eye size={17} />}
          {record?.watched ? t("已看过", "Watched") : t("看过", "Watched")}
        </button>
        <button className="btn dark" onClick={() => recommend(entry)}>
          {pick ? <Pencil size={16} /> : <Plus size={18} />}
          {pick ? t("编辑推荐", "Edit pick") : t("我也推荐", "Recommend too")}
        </button>
      </div>
      {!!publicNotes?.length && (
        <div className="notes public-notes">
          <h3>
            <Quote size={18} />
            {t("匿名推荐语", "Anonymous notes")}
            <small>{publicNotes.length}{!en && " 条"}</small>
          </h3>
          {publicNotes.map((text, i) => (
            <section key={i}>
              <p>{text}</p>
            </section>
          ))}
        </div>
      )}
      {!!groupList.length && (
        <div className="notes">
          <h3>
            <UsersRound size={18} />
            {groupList.join(t("、", ", "))}
          </h3>
          {notes.map((s) => (
            <section key={s.name}>
              <strong>{s.name}</strong>
              <p>{s.note || t("推荐了这个节目", "Recommended this pick")}</p>
              {s.url && s.url !== watch && (
                <a href={s.url} rel="noopener noreferrer" target="_blank" onClick={onWatchClick} onAuxClick={onWatchClick}>
                  <Link2 size={14} />
                  {t("观看链接", "Watch link")}
                </a>
              )}
            </section>
          ))}
        </div>
      )}
      {personal && !notes.length && pick && (pick.note || pick.url) && (
        <div className="notes">
          <h3>{t("我的推荐", "My recommendation")}</h3>
          <p>{pick.note}</p>
          {pick.url && pick.url !== watch && (
            <a href={pick.url} rel="noopener noreferrer" target="_blank" onClick={onWatchClick} onAuxClick={onWatchClick}>
              <Link2 size={14} />
              {t("观看链接", "Watch link")}
            </a>
          )}
        </div>
      )}
      {pool && (
        <button className="btn soft draw-again" disabled={!enabled || rolling} aria-busy={rolling}
          onClick={event => drawAgain(event.currentTarget)}>
          <Dice5 size={17} />
          {enabled ? t("再抽一个", "Pick again") : t("没有其他未看的节目了", "No more unwatched picks")}
        </button>
      )}
      {!pool && !groupList.length && !publicNotes?.length && !pick && !desc && (
        <p className="help">{t("点击「我也推荐」，把这个节目分享给群友。", "Choose “Recommend too” to share this with your groups.")}</p>
      )}
    </div>
  )
}

function ExportSheet({ value }: { value: Kind<"export"> }) {
  const { t, en, showInfo } = useLocale()
  const { message } = useCinema()
  const ref = useRef<HTMLTextAreaElement>(null)
  const [withLinks, setWithLinks] = useState(false)
  const text = [
    value.title,
    ...value.items.map(
      (s, i) =>
        i +
        1 +
        t(". 《", ". ") +
        s.title +
        t("》  ", "  ") +
        showInfo(s) +
        (withLinks && s.publicUrl ? "\n" + s.publicUrl : ""),
    ),
  ].join("\n")
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      message(en ? "Copied " + countOf(value.items.length, "pick") : "已复制 " + value.items.length + " 个节目")
    } catch {
      ref.current?.select()
      message(t("节目单已选中，请手动复制", "List selected. Copy it manually."))
    }
  }
  function download() {
    const a = document.createElement("a")
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }))
    a.href = url
    a.download = t("同频放映室-节目单.txt", "Pickwave-watchlist.txt")
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <div className="stack">
      <h2 id="dialog-title">{t("复制节目单", "Copy list")}</h2>
      <p className="help">{en ? countOf(value.items.length, "pick") + " in the current order. Notes and private group links are excluded." : <>按当前顺序整理了 {value.items.length} 个节目，不包含推荐语和群内私密链接。</>}</p>
      {value.items.some((s) => s.publicUrl) && (
        <label className="checkbox">
          <input type="checkbox" checked={withLinks} onChange={(e) => setWithLinks(e.target.checked)} />
          {t("附上公开的作品链接", "Include public links")}
        </label>
      )}
      <label className="field">
        <textarea
          aria-label={t("节目单内容", "List contents")}
          readOnly
          value={text}
          rows={Math.min(value.items.length + 2, 9)}
          ref={ref}
        />
      </label>
      <div className="actions">
        <button className="btn vanilla" onClick={download}>
          <Download size={17} />
          {t("下载文本", "Download TXT")}
        </button>
        <button className="btn dark" onClick={copy}>
          <Copy size={17} />
          {t("复制节目单", "Copy list")}
        </button>
      </div>
    </div>
  )
}

function Confirm({ value }: { value: Kind<"confirm"> }) {
  const { t } = useLocale()
  const [error, setError] = useState("")
  const { close, busy } = useCinema()
  return (
    <div className="stack">
      <h2 id="dialog-title">{value.title}</h2>
      <p>{value.body}</p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        <button className="btn soft" data-focus onClick={close} disabled={busy}>
          {t("取消", "Cancel")}
        </button>
        <button
          className="btn danger"
          onClick={() => value.action().catch((e) => setError(errorText(e)))}
          disabled={busy}
        >
          {value.label}
        </button>
      </div>
    </div>
  )
}
