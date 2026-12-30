import { useEffect, useRef, useState } from "react"
import {
  ArrowLeft,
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
import { catalog, normalize } from "@/lib/shows"
import { parseSource, splitShare } from "@/lib/video"
import { Poster, Toast } from "./Artwork"
import { errorText, showInfo, useCinema, type Modal } from "./store"
import { Recommend } from "./Recommend"
import { Sharing } from "./Sharing"
import { GroupInfo } from "./GroupInfo"

type Kind<T extends Modal["type"]> = Extract<Modal, { type: T }>

export function Dialogs() {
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
        <button className="close" aria-label="关闭" onClick={close} disabled={busy}>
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
            <h2 id="dialog-title">你已不在这个群组</h2>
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
          message(signup ? "注册成功，欢迎来到同频放映室！" : "欢迎回来，" + name)
        } catch (err) {
          setError(errorText(err))
        }
      }}
    >
      <div className="auth-intro">
        <img width="65" height="61" src="/favicon.svg" alt="" />
        <h2 id="dialog-title">{signup ? "注册账号" : "登录同频放映室"}</h2>
        <p>{value.reason || (signup ? "取个昵称，和朋友一起攒节目单。" : "欢迎回来，今天想看点什么？")}</p>
      </div>
      <label className="field">
        昵称
        <input
          required
          data-focus
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="username"
          placeholder={signup ? "2–18 个字符，用作登录名" : "请输入昵称"}
          maxLength={18}
          minLength={2}
        />
      </label>
      <label className="field">
        密码
        <span className="inline-field">
          <input
            type={visible ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={signup ? "new-password" : "current-password"}
            required
            minLength={8}
            maxLength={128}
            placeholder={signup ? "至少 8 个字符" : "请输入密码"}
          />
          <button
            type="button"
            aria-label={visible ? "隐藏密码" : "显示密码"}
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
        {busy ? "请稍候…" : signup ? "注册并登录" : "登录"}
      </button>
      <p className="switch">
        {signup ? "已经有账号？" : "还没有账号？"}
        <button
          type="button"
          onClick={() => {
            setSignup(!signup)
            setError("")
          }}
        >
          {signup ? "直接登录" : "注册账号"}
        </button>
      </p>
    </form>
  )
}

function Profile() {
  const { update, data, go, open, busy, message } = useCinema()
  return (
    <div className="stack">
      <h2 id="dialog-title">{data.user?.name}</h2>
      <p>
        加入了 {data.clubs.length} 个群组，推荐了 {data.picks.length} 个节目。
      </p>
      <button className="btn vanilla" onClick={() => go("mine")}>
        <Bookmark size={18} />
        节目管理
      </button>
      <button className="btn vanilla" onClick={() => open({ type: "join" })}>
        <Ticket size={18} />
        用邀请码加入群组
      </button>
      <button
        className="btn soft"
        disabled={busy}
        onClick={async () => {
          try {
            await update("logout")
            go("home")
            message("已退出登录")
          } catch (err) {
            message(errorText(err))
          }
        }}
      >
        <LogOut size={17} />
        退出登录
      </button>
    </div>
  )
}

function Rules() {
  return (
    <div className="stack rules-text">
      <h2 id="dialog-title">
        <CircleHelp size={23} />
        节目单怎么来的？
      </h2>
      <section>
        <h3>全站的公约数</h3>
        <p>
          公开榜显示推荐人数和匿名推荐语，不显示推荐人的昵称或群组。点开节目就能读到全部公开推荐语。每人每个节目只算一票，分享到多个群也一样。选「全员推荐」可以只看所有参与推荐的人都选了的节目。
        </p>
      </section>
      <section>
        <h3>群组里的私藏</h3>
        <p>
          新推荐默认同步到所有群组，包括以后加入或创建的群组。选「指定群组」可以只分享给部分群。到「节目管理
          → 我推荐的」点带群组图标的按钮，就能修改同步范围。群组内默认显示推荐人的昵称和推荐语。想把推荐语只留给群友，在编辑推荐时取消勾选「在公开榜匿名展示」即可。
        </p>
      </section>
      <section>
        <h3>分享有趣内容</h3>
        <p>
          粘贴 B 站链接、BV 号或整段分享文案，识别后可以修改标题和 UP 主。同一视频合并统计，不同分 P
          各算一个。其他平台也能手填标题和作者。
        </p>
      </section>
      <section>
        <h3>放映厅的私域节目单</h3>
        <p>
          首页默认打开「私域」，合并群友推荐，去重、跳过已看，并优先展示多个群都推荐的节目。切到「广场」可看全站推荐。「节目管理」里能修改推荐、整理想看和看过的记录。
        </p>
      </section>
      <p className="help">
        公约数节目单从空白开始。只有提交推荐才会计票，浏览、加入「想看」或标记「看过」都不会让节目上榜。
      </p>
    </div>
  )
}

function Find({ initial }: { initial: Kind<"search"> }) {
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
  const results = [...all.values()]
    .filter((p) =>
      link
        ? matchingIds.has(p.id) || (p.publicUrl && parseSource(p.publicUrl)?.identity === link.identity)
        : normalize([p.title, p.platform, p.creator, p.kind].join(" ")).includes(key),
    )
    .sort((a, b) => b.votes - a.votes)
  return (
    <div className="stack">
      <h2 id="dialog-title">搜索节目</h2>
      <label className="inline-field search-field">
        <Search size={19} />
        <input
          data-focus
          aria-label="搜索节目、UP 主或平台"
          placeholder="搜标题、UP 主、平台，或粘贴视频链接"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="search-body" ref={resultsRef}>
        <p className="help">
          {results.length
            ? query
              ? "找到 " + results.length + " 个节目"
              : "全部节目"
            : link
              ? "可以直接用这个链接添加推荐。"
              : "没有找到相关节目，你可以自己添加。"}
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
            {s.votes > 0 && <small>{s.votes} 人推荐</small>}
          </button>
        ))}
      </div>
      <button className="btn dark" onClick={() => recommend(undefined, query)}>
        <Plus size={17} />
        {link ? "用链接推荐" : "添加推荐"}
      </button>
    </div>
  )
}

function GroupForm({ create, initial = "" }: { create: boolean; initial?: string }) {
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
          else message("已加入群组，看看群友都推荐了什么吧")
        } catch (err) {
          setError(errorText(err))
        }
      }}
    >
      <h2 id="dialog-title">{create ? "创建群组" : "加入群组"}</h2>
      <p>
        {create
          ? "建群后会生成专属邀请码，分享给朋友就能一起攒节目单。"
          : "输入群友给你的 8 位邀请码，字母不分大小写。"}
      </p>
      {automatic > 0 && (
        <p className="sync-notice">
          <UsersRound size={17} />
          <span>
            {create ? "创建" : "加入"}后，你设为「所有群组」的 {automatic} 条推荐和推荐语将同步到这个群。
          </span>
        </p>
      )}
      <label className="field">
        {create ? "群组名称" : "邀请码"}
        <input
          data-focus
          required
          className={create ? "" : "code-input"}
          maxLength={create ? 30 : 12}
          placeholder={create ? "例如，春节客厅放映队" : "XXXX XXXX"}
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
        {create ? "创建群组" : "加入群组"}
      </button>
      <p className="switch">
        <button type="button" onClick={() => open({ type: create ? "join" : "create" })}>
          {create ? "我有邀请码，加入已有群组" : "没有邀请码？自己建一个"}
        </button>
      </p>
    </form>
  )
}

function Details({ value }: { value: Kind<"detail"> }) {
  const { all, data, library, mark, recommend, lottery, view, busy, open } = useCinema()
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
  const enabled = pool && pool.filter((s) => !library.get(s.id)?.watched && s.id !== entry.id).length > 0
  const groupList = [...new Set(shares.map((s) => s.club))].map(
    (id) => data.clubs.find((c) => c.id === id)?.name,
  )
  const desc = entry.description || catalog.find((x) => x.id === show.id)?.description
  const video = entry.kind === "自媒体"
  const watch = video
    ? shares.find((s) => s.url)?.url || (personal && pick?.url) || entry.publicUrl
    : undefined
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
          <ArrowLeft size={17} />
          返回搜索结果
        </button>
      )}
      {pool && (
        <div className="draw-win">
          <Dice5 size={20} />
          今晚就看这个！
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
              {votes} 人推荐
            </span>
          )}
          {desc && <p className="synopsis">{desc}</p>}
        </div>
      </div>
      {watch && (
        <a href={watch} className="btn watch-link" target="_blank" rel="noopener noreferrer">
          <Play size={17} fill="currentColor" />
          {entry.platform === "B站"
            ? "在 B 站观看"
            : entry.platform && entry.platform !== "其他平台"
              ? "在" + entry.platform + "观看"
              : "打开原视频"}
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
          {record?.saved ? "已想看" : "想看"}
        </button>
        <button
          className="btn vanilla"
          aria-pressed={!!record?.watched}
          disabled={busy}
          onClick={() => mark(entry, "watched")}
        >
          {record?.watched ? <Check size={17} /> : <Eye size={17} />}
          {record?.watched ? "已看过" : "看过"}
        </button>
        <button className="btn dark" onClick={() => recommend(entry)}>
          {pick ? <Pencil size={16} /> : <Plus size={18} />}
          {pick ? "编辑推荐" : "我也推荐"}
        </button>
      </div>
      {!!publicNotes?.length && (
        <div className="notes public-notes">
          <h3>
            <Quote size={18} />
            匿名推荐语
            <small>{publicNotes.length} 条</small>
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
            {groupList.join("、")}
          </h3>
          {notes.map((s) => (
            <section key={s.name}>
              <strong>{s.name}</strong>
              <p>{s.note || "推荐了这个节目"}</p>
              {s.url && s.url !== watch && (
                <a href={s.url} rel="noopener noreferrer" target="_blank">
                  <Link2 size={14} />
                  观看链接
                </a>
              )}
            </section>
          ))}
        </div>
      )}
      {personal && !notes.length && pick && (pick.note || pick.url) && (
        <div className="notes">
          <h3>我的推荐</h3>
          <p>{pick.note}</p>
          {pick.url && pick.url !== watch && (
            <a href={pick.url} rel="noopener noreferrer" target="_blank">
              <Link2 size={14} />
              观看链接
            </a>
          )}
        </div>
      )}
      {pool && (
        <button className="btn soft" disabled={!enabled} onClick={() => lottery(pool, show.id, group)}>
          <Dice5 size={17} />
          {enabled ? "再抽一个" : "没有其他未看的节目了"}
        </button>
      )}
      {!pool && !groupList.length && !publicNotes?.length && !pick && !desc && (
        <p className="help">点击「我也推荐」，把这个节目分享给群友。</p>
      )}
    </div>
  )
}

function ExportSheet({ value }: { value: Kind<"export"> }) {
  const { message } = useCinema()
  const ref = useRef<HTMLTextAreaElement>(null)
  const [withLinks, setWithLinks] = useState(false)
  const text = [
    value.title,
    ...value.items.map(
      (s, i) =>
        i +
        1 +
        ". 《" +
        s.title +
        "》  " +
        showInfo(s) +
        (withLinks && s.publicUrl ? "\n" + s.publicUrl : ""),
    ),
  ].join("\n")
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      message("已复制 " + value.items.length + " 个节目")
    } catch {
      ref.current?.select()
      message("节目单已选中，请手动复制")
    }
  }
  function download() {
    const a = document.createElement("a")
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }))
    a.href = url
    a.download = "同频放映室-节目单.txt"
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <div className="stack">
      <h2 id="dialog-title">复制节目单</h2>
      <p className="help">按当前顺序整理了 {value.items.length} 个节目，不包含推荐语和群内私密链接。</p>
      {value.items.some((s) => s.publicUrl) && (
        <label className="checkbox">
          <input type="checkbox" checked={withLinks} onChange={(e) => setWithLinks(e.target.checked)} />
          附上已公开的视频链接
        </label>
      )}
      <label className="field">
        <textarea
          aria-label="节目单内容"
          readOnly
          value={text}
          rows={Math.min(value.items.length + 2, 9)}
          ref={ref}
        />
      </label>
      <div className="actions">
        <button className="btn vanilla" onClick={download}>
          <Download size={17} />
          下载文本
        </button>
        <button className="btn dark" onClick={copy}>
          <Copy size={17} />
          复制节目单
        </button>
      </div>
    </div>
  )
}

function Confirm({ value }: { value: Kind<"confirm"> }) {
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
          取消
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