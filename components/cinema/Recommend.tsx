import { useLocale } from "./locale"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { Film, Globe2, ImagePlus, Link2, LoaderCircle, Play, Sparkles, Trash2, X } from "lucide-react"
import { completeBiliPreview } from "@/lib/bili-browser"
import { byId, KINDS, normalize, tidy, type Entry, type Kind } from "@/lib/shows"
import {
  parseSource,
  PLATFORMS,
  printDuration,
  readDuration,
  splitShare,
  type Platform,
  type VideoInfo,
} from "@/lib/video"
import { errorText, useCinema, type Modal } from "./store"
import { titles } from "./locale"
import { Poster } from "./Artwork"
import { distributionFor, distributionMessage, GroupSelector } from "./Sharing"

type Draft = Extract<Modal, { type: "recommend" }>

async function posterData(file: File) {
  const bitmap = await createImageBitmap(file)
  const ratio = Math.min(1, 640 / bitmap.width, 720 / bitmap.height)
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(bitmap.width * ratio)
  canvas.height = Math.round(bitmap.height * ratio)
  const pen = canvas.getContext("2d")!
  pen.fillStyle = "#fff9ec"
  pen.fillRect(0, 0, canvas.width, canvas.height)
  pen.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  let value = canvas.toDataURL("image/webp", 0.83)
  if (value.length > 240000 || !value.startsWith("data:image/webp"))
    value = canvas.toDataURL("image/jpeg", 0.68)
  return value
}

export function Recommend({ value }: { value: Draft }) {
  const { t, en, label, feedback, showInfo } = useLocale()
  const { data, library, update, close, message, busy, all, open } = useCinema()
  const initial = value.show
  const initialLink = !initial && value.title && splitShare(value.title) ? value.title : ""
  const initialTitle = initial?.title || (initialLink ? "" : value.title?.slice(0, 200)) || ""
  const names = initialTitle
    ? Array.from(all.values()).filter((p) => titles(p).some((name) => normalize(name) === normalize(initialTitle)))
    : []
  const [selected, setSelected] = useState<Entry | undefined>(initial)
  const [title, setTitle] = useState(initialTitle)
  const [kind, setKind] = useState<Kind | "">(initial?.kind || (names.length === 1 ? names[0].kind : ""))
  const [year, setYear] = useState(String(initial?.year || ""))
  const [creator, setCreator] = useState(initial?.creator || "")
  const [duration, setDuration] = useState(printDuration(initial?.duration))
  const [platform, setPlatform] = useState<Platform>((initial?.platform || "其他平台") as Platform)
  const [cover, setCover] = useState("")
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState("")
  const [focus, setFocus] = useState(false)
  const imageRef = useRef<HTMLInputElement>(null)
  const video = kind === "自媒体"
  const key = normalize(title)
  const options = key
    ? Array.from(all.values())
        .filter((p) => titles(p).some((name) => normalize(name).includes(key)))
        .sort(
          (a, b) =>
            Number(titles(b).some((name) => normalize(name) === key)) -
            Number(titles(a).some((name) => normalize(name) === key)) || b.votes - a.votes,
        )
    : []
  const matches = video || !kind
    ? []
    : options.filter(
        (p) => titles(p).some((name) => normalize(name) === key) && p.kind === kind && (!year || p.year === Number(year)),
      )
  const exact = selected || (matches.length === 1 ? matches[0] : undefined)
  const pick = data.picks.find((x) => x.id === exact?.id)
  const [sharing, setSharing] = useState(() => distributionFor(data, pick, value.group))
  const [note, setNote] = useState(pick?.note || "")
  const [publishNote, setPublishNote] = useState(pick ? !!pick.publishNote : true)
  const [url, setUrl] = useState(pick?.url || initial?.publicUrl || initialLink)
  const [publish, setPublish] = useState(!!pick?.publicUrl)
  const [watched, setWatched] = useState(
    selected && library.has(selected.id) ? !!library.get(selected.id)?.watched : true,
  )
  const [pending, setPending] = useState<{ text: string; now?: boolean } | null>(
    initialLink ? { text: initialLink, now: true } : null,
  )
  const [notice, setNotice] = useState("")
  const autofilled = useRef<VideoInfo | null>(null)
  const category = !kind ? "" : video ? "自媒体" : "影视"
  const manualKind = useRef(false)
  const extracted = url.trim() ? splitShare(url)?.source : undefined
  const catalogVideo = selected && byId.has(selected.id) && video
  const publishable = video && !!extracted?.publicUrl && !catalogVideo

  function choose(item?: Entry, link = "") {
    const previous = data.picks.find((p) => p.id === item?.id)
    autofilled.current = null
    manualKind.current = false
    setSelected(item)
    setTitle(item?.title || "")
    setKind(item?.kind || "")
    setYear(String(item?.year || ""))
    setPlatform((item?.platform || "其他平台") as Platform)
    setCreator(item?.creator || "")
    setDuration(printDuration(item?.duration))
    setCover("")
    if (previous || (selected && pick)) setSharing(distributionFor(data, previous, value.group))
    if (previous || !item || (selected && pick)) {
      setNote(previous?.note || "")
      setPublishNote(previous ? !!previous.publishNote : true)
    }
    setUrl(previous?.url || link || item?.publicUrl || "")
    setPublish(!!previous?.publicUrl)
    setWatched(item && library.has(item.id) ? !!library.get(item.id)?.watched : true)
    setPending(null)
    setNotice("")
    setError("")
    setFocus(false)
  }

  function setLink(text: string, now = false) {
    setUrl(text)
    setError("")
    setNotice("")
    setPublish(false)
    const share = splitShare(text)
    const prior = autofilled.current
    const replaced = splitShare(url)?.source.identity !== share?.source.identity
    if (replaced) manualKind.current = false
    if (prior && replaced) {
      if (title === prior.title.slice(0, 200)) setTitle("")
      if (creator === prior.creator.slice(0, 64)) setCreator("")
      if (duration === printDuration(prior.duration)) setDuration("")
      if (cover === prior.cover) setCover("")
      if (year === String(prior.year || "")) setYear("")
      autofilled.current = null
    }
    if (!selected) {
      if (!manualKind.current) setKind(share?.source.kind || "")
      setPlatform(share?.source.platform || "其他平台")
    }
    if (!share || selected) {
      setPending(null)
      if (now && text && !share) setError(t("请粘贴链接或含有链接的分享文案。", "Paste a link or a message containing one."))
      return
    }
    setPending({ text, now })
  }

  useEffect(() => {
    if (!pending) return
    const abort = new AbortController()
    const timer = setTimeout(
      async () => {
        const fallback = splitShare(pending.text)
        try {
          const response = await fetch("/api/preview", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: pending.text }),
            signal: abort.signal,
          })
          let info = (await response.json()) as VideoInfo & { error?: string }
          if (abort.signal.aborted) return
          if (!response.ok) throw new Error(info.error ? feedback(info.error) : t("暂时无法识别，仍可手动填写。", "We couldn’t fetch the details. You can enter them manually."))
          if (info.browserLookup && !info.matched) {
            info = await completeBiliPreview(info, abort.signal)
            if (abort.signal.aborted) return
          }
          const item = info.matched ? all.get(info.matched) : undefined
          if (item && !manualKind.current) {
            choose(item, info.url)
            setNotice(
              data.picks.some((p) => p.id === item.id)
                ? t("你推荐过这条内容，已载入原来的推荐。", "You’ve shared this video before. We’ve loaded your original pick.")
                : t("节目库里已有这条内容，已为你匹配。", "We found this video in the catalog."),
            )
          } else {
            autofilled.current = info
            setUrl(info.url)
            setPlatform(info.platform)
            if (!manualKind.current) setKind(info.kind || fallback?.source.kind || "")
            if (info.year) setYear((prev) => prev || String(info.year))
            if (info.title) setTitle((prev) => prev || info.title.slice(0, 200))
            if (info.creator) setCreator((prev) => prev || info.creator.slice(0, 64))
            if (info.duration)
              setDuration((prev) => prev || printDuration(info.duration))
            const thumb = info.cover
            if (thumb) setCover((prev) => prev || thumb)
            setFocus(false)
            setNotice(info.notice ? feedback(info.notice) : info.title
              ? t("已填入可读取的信息，可直接修改。", "Check the details and edit as needed.")
              : t("已保留链接，请补充标题。", "Link saved in the form. Add a title."))
          }
        } catch (err) {
          if (abort.signal.aborted) return
          if (fallback) {
            setUrl(fallback.source.url)
            if (fallback.title) setTitle(prev => prev || fallback.title)
            if (!manualKind.current) setKind(fallback.source.kind || "")
            setPlatform(fallback.source.platform)
            autofilled.current = { ...fallback.source, title: fallback.title, creator: "", duration: 0 }
          }
          setNotice(
            err instanceof Error && err.name !== "TypeError" ? err.message : t("暂时无法识别，仍可手动填写。", "We couldn’t fetch the details. You can enter them manually."),
          )
        } finally {
          if (!abort.signal.aborted) setPending(null)
        }
      },
      pending.now ? 0 : 450,
    )
    return () => {
      clearTimeout(timer)
      abort.abort()
    }
  }, [pending])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (pending || busy || uploading) return
    if (!tidy(title)) {
      setError(t("先填一个标题吧。", "Enter a title first."))
      return
    }
    if (url.trim() && !extracted) {
      setError(t("请填写有效的观看链接，或留空。", "Enter a valid link or leave it blank."))
      return
    }
    if (!selected && matches.length > 1) {
      setError(t("有多个同名节目，请选择已有作品或填写年份。", "Several titles match. Select one or add a year."))
      setFocus(true)
      return
    }
    if (!selected && exact && pick) {
      choose(exact)
      setError(t("你已经推荐过了，已载入原来的内容，确认后可以更新。", "You already recommended this. Review the details and save your changes."))
      return
    }
    const seconds = video ? readDuration(duration) : 0
    if (seconds < 0 || seconds > 604800) {
      setError(t("时长可以填分钟数，也可以写成 08:30 或 1:25:30。", "Enter minutes or a time like 08:30 or 1:25:30."))
      return
    }
    try {
      const result = await update("recommend", {
        id: exact?.id,
        title: tidy(title),
        kind: kind || "其他",
        year: !kind || video ? 0 : Number(year),
        creator,
        platform,
        duration: seconds,
        note,
        publishNote,
        url: extracted?.url || "",
        publish: publishable && publish,
        watched,
        ...sharing,
        cover,
      })
      close()
      message(
        (pick
          ? t("推荐已更新", "Recommendation updated")
          : t("已推荐《", "Shared “") + tidy(title).slice(0, 24) + (tidy(title).length > 24 ? "…" : "") + t("》", "”")) +
          " · " +
          distributionMessage(sharing, result.data.clubs.length, en),
      )
    } catch (err) {
      setError(feedback(errorText(err)))
    }
  }
  function withdraw() {
    if (!pick) return
    open({
      type: "confirm",
      title: t("撤回推荐？", "Remove this pick?"),
      body: t("这条推荐会从所有群组和公开统计中移除，你的「想看」和「看过」记录会保留。", "This removes your recommendation from your groups and the public vote count. Your watchlist and history stay intact."),
      label: t("确认撤回", "Remove pick"),
      action: async () => {
        await update("withdraw", { id: pick.id })
        close()
        message(t("已撤回推荐", "Recommendation removed"))
      },
    })
  }

  return (
    <form className="stack rec-form" onSubmit={submit}>
      <h2 id="dialog-title">{pick ? t("编辑推荐", "Edit pick") : t("推荐内容", "Recommend")}</h2>
      {selected ? (
        <div className={"chosen" + (video ? " chosen-video" : "")}>
          <Poster show={selected} priority />
          <div>
            <h3>{selected.title}</h3>
            <p>{showInfo(selected)}</p>
          </div>
          {(!pick || !initial) && (
            <button type="button" className="text-button push" onClick={() => choose()}>
              {t("重选", "Change")}
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="import-block">
            <div className="link-import">
              <label className="inline-field search-field">
                <Link2 size={18} />
                <input
                  data-focus
                  aria-label={t("链接或分享文案", "Link or share message")}
                  value={url}
                  maxLength={4096}
                  placeholder={t("粘贴链接或分享文案", "Paste a link or message")}
                  onChange={(e) => setLink(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      setLink(url, true)
                    }
                  }}
                />
                {url && (
                  <button
                    className="clear-source"
                    type="button"
                    onClick={() => setLink("")}
                    aria-label={t("清空链接", "Clear link")}
                  >
                    <X size={16} />
                  </button>
                )}
              </label>
              <button
                type="button"
                className="parse-link"
                disabled={!url.trim() || !!pending}
                onClick={() => setLink(url, true)}
              >
                {pending ? <LoaderCircle className="spin" size={16} /> : <Sparkles size={16} />}{t("识别", "Fetch")}
              </button>
            </div>
            <p className="video-hint" role="status">
              {extracted && platform !== "其他平台" && <b>{label(platform)}</b>}
              {pending ? t("正在读取内容信息…", "Looking up details…") : notice ||
                t("自动识别平台和分类，也可以直接填标题。", "We’ll detect the platform and category, or you can just enter a title.")}
            </p>
          </div>
          <div className={"rec-details" + (video ? " is-creator" : "")}>
            <div className="rec-title">
              <label className="field">
                {t("标题", "Title")}
                <textarea
                  className="show-title"
                  rows={1}
                  value={title}
                  maxLength={200}
                  required
                  placeholder={t("搜索节目库或输入标题", "Search or enter a title")}
                  onFocus={() => setFocus(true)}
                  onBlur={() => setFocus(false)}
                  onChange={(e) => {
                    const text = e.target.value.replace(/[\r\n]+/g, " ")
                    if (splitShare(text)) {
                      setLink(text, true)
                      return
                    }
                    setTitle(text)
                    setFocus(true)
                    setError("")
                  }}
                />
              </label>
              {(focus || matches.length > 0) && !!key && options.length > 0 && !url && (
                <div className="suggestions">
                  {options.slice(0, 3).map((s) => (
                    <button
                      type="button"
                      key={s.id}
                      onMouseDown={(e) => e.preventDefault()}
                      onPointerDown={(e) => e.preventDefault()}
                      onClick={() => choose(s)}
                    >
                      {s.kind === "自媒体" ? <Play size={15} /> : <Film size={15} />}
                      <b>{s.title}</b>
                      <small>{showInfo(s)}</small>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="rec-category">
              <label className="field">
                {t("分类", "Category")}
                <select
                  value={category}
                  onChange={(e) => {
                    manualKind.current = true
                    setKind(e.target.value === "影视" ? "电影" : e.target.value as Kind | "")
                    setPublish(false)
                  }}
                >
                  <option value="">{t("通用", "General")}</option>
                  <option value="自媒体">{t("自媒体", "Creator video")}</option>
                  <option value="影视">{t("影视", "Film & TV")}</option>
                </select>
              </label>
              {video && (
                <label className="field">
                  {t("平台", "Platform")}
                  <select
                    value={platform}
                    disabled={!!extracted && extracted.platform !== "其他平台"}
                    onChange={(e) => setPlatform(e.target.value as Platform)}
                  >
                    {PLATFORMS.map(p => <option key={p} value={p}>{label(p)}</option>)}
                  </select>
                </label>
              )}
              {category === "影视" && (
                <label className="field">
                  {t("类型", "Type")}
                  <select value={kind} onChange={(e) => {
                    manualKind.current = true
                    setKind(e.target.value as Kind)
                  }}>
                    {KINDS.filter(k => k !== "自媒体").map(k => <option key={k} value={k}>{label(k)}</option>)}
                  </select>
                </label>
              )}
              {category === "影视" && (
                <label className="field rec-year">
                  {t("年份", "Year")}
                  <input type="number" min={1880} max={2100} value={year}
                    onChange={e => setYear(e.target.value)} placeholder={t("选填", "Optional")} />
                </label>
              )}
            </div>
            <div className="rec-cover">
              {exact?.poster || cover ? (
                <div className="cover-preview">
                  <img alt={t("封面预览", "Cover preview")} src={exact?.poster || cover} />
                  {exact?.poster ? (
                    <span>{t("已匹配", "Matched")}</span>
                  ) : (
                    <button type="button" aria-label={t("移除封面", "Remove cover")} onClick={() => setCover("")}>
                      <X size={16} />
                    </button>
                  )}
                </div>
              ) : (
                <button type="button" className="cover-add" onClick={() => imageRef.current?.click()}>
                  <ImagePlus size={25} strokeWidth={1.65} />
                  {uploading ? t("处理中", "Loading") : t("添加封面", "Add cover")}
                </button>
              )}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                hidden
                ref={imageRef}
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  setUploading(true)
                  setError("")
                  try {
                    setCover(await posterData(file))
                  } catch {
                    setError(t("读取封面失败，请换用 JPG、PNG 或 WebP 图片。", "Couldn’t read the image. Try a JPG, PNG or WebP file."))
                  } finally {
                    setUploading(false)
                    e.target.value = ""
                  }
                }}
              />
            </div>
            {video && (
              <div className="rec-extra">
                <label className="field">
                  {t("创作者", "Creator")}
                  <input value={creator} maxLength={64} onChange={e => setCreator(e.target.value)} placeholder={t("选填", "Optional")} />
                </label>
                <label className="field">
                  {t("时长", "Length")}
                  <input value={duration} onChange={e => setDuration(e.target.value)}
                    placeholder={t("分:秒", "mm:ss")} title={t("可填分钟数或时分秒，例如 08:30", "Enter minutes, mm:ss or h:mm:ss")} maxLength={12} />
                </label>
              </div>
            )}
          </div>
        </>
      )}
      {selected && notice && (
        <p className="video-hint" role="status">
          {notice}
        </p>
      )}
      {(selected && !catalogVideo) && (
        <label className="inline-field search-field">
          <Link2 size={18} />
          <input
            aria-label={t("观看链接", "Watch link")}
            maxLength={4096}
            placeholder={t("观看链接（选填）", "Watch link (optional)")}
            value={url}
            onChange={(e) => {
              setUrl(e.target.value)
              setPublish(false)
            }}
          />
        </label>
      )}
      <div className="note-field">
        <div className="note-heading">
          <label htmlFor="recommendation-note">{t("推荐语", "Your note")}</label>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={publishNote}
              onChange={(e) => setPublishNote(e.target.checked)}
            />
            {t("在公开榜匿名展示", "Show anonymously in Public")}
          </label>
        </div>
        <div className="field">
          <textarea
            id="recommendation-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t("哪一点最打动你？（选填）", "What makes it worth watching? (optional)")}
            rows={2}
            maxLength={260}
          />
        </div>
      </div>
      <GroupSelector value={sharing} onChange={setSharing} />
      <div className="rec-flags">
        {publishable && (
          <label className="checkbox">
            <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} />
            {t("在公开榜分享原链接", "Include the link in Public")}
          </label>
        )}
        <label className="checkbox">
          <input type="checkbox" checked={watched} onChange={(e) => setWatched(e.target.checked)} />
          {t("我已经看过了", "I’ve already watched this")}
        </label>
      </div>
      <p className="help privacy">
        <Globe2 size={15} />
        <span>
          {publishNote
            ? t("公开榜匿名展示推荐语，请勿填写个人信息。", "Your note appears publicly without your name. Leave personal details out. ")
            : t("公开榜不显示你的昵称和推荐语。", "Your name and note stay off the public list. ")}
          {(sharing.scope === "all" && data.clubs.length > 0) || (sharing.scope === "selected" && sharing.groups.length > 0)
            ? t("群友可见你的昵称和推荐语。", "Groups you share with can see your name and note. ")
            : sharing.scope === "selected" ? t("这条推荐不会同步给群友。", "No groups will receive this pick. ") : ""}
          {publishable && publish ? t("公开链接会去掉分享参数。", "Public links omit tracking parameters.") : ""}
        </span>
      </p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="save-buttons">
        {pick && selected && (
          <button className="text-button danger-text" type="button" onClick={withdraw}>
            <Trash2 size={16} />
            {t("撤回", "Remove")}
          </button>
        )}
        <button type="submit" className="btn dark" disabled={busy || uploading || !!pending}>
          {busy ? t("保存中…", "Saving…") : pick ? t("保存修改", "Save changes") : t("提交推荐", "Share pick")}
        </button>
      </div>
    </form>
  )
}
