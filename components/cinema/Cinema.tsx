"use client"

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from "react"
import { Clapperboard, CodeXml, Languages, ListChecks, Puzzle, Search, UsersRound } from "lucide-react"
import { Locale, locales, localizedEntries } from "./locale"
import type { Board } from "@/lib/shows"
import { Context, errorText, type CinemaStore, type Modal, type Result, type View } from "./store"
import { Groups, Home } from "./Pages"
import { Management } from "./Management"
import { Dialogs } from "./Dialogs"
import { BackArrow, Toast } from "./Artwork"
import { useWatchHistory } from "./useWatchHistory"

const repository = "https://github.com/LopoaySyen/pickwave"

function getView(): View {
  const [page, group] = location.hash.slice(1).split("/")
  if (page === "groups") return { tab: page, group }
  if (page === "mine" || page === "square") return { tab: page }
  return { tab: "home" }
}

export default function Cinema({ initial, language }: { initial: Board; language: "zh" | "en" }) {
  const [lang, setLang] = useState(language)
  const locale = locales[lang]
  const { t, en, feedback } = locale
  const htmlLang = en ? "en" : "zh-CN"
  useEffect(() => {
    document.documentElement.lang = htmlLang
    document.title = t("同频放映室 Pickwave · 今晚看点啥？", "Pickwave · What’s on tonight?")
    document.cookie = "pw_lang=" + lang + "; Path=/; Max-Age=31536000; SameSite=Lax"
  }, [lang, htmlLang, t])

  function switchLanguage() {
    const next = en ? "zh" : "en"
    const url = new URL(location.href)
    url.searchParams.set("lang", next)
    history.replaceState(history.state, "", url)
    setStatus({ text: "" })
    setLang(next)
  }
  const navigation = [
    { id: "home", label: t("放映厅", "Home"), Icon: Clapperboard },
    { id: "groups", label: t("我的群组", "My groups"), Icon: UsersRound },
    { id: "mine", label: t("节目管理", "My library"), Icon: ListChecks },
  ] as const
  const [data, setData] = useState(initial)
  const [view, setView] = useState<View>({ tab: "home" })
  const home = view.tab === "home" || view.tab === "square"
  const [modal, setModal] = useState<Modal | null>(null)
  const [status, setStatus] = useState<CinemaStore["status"]>({ text: "" })
  const [busy, setBusy] = useState(false)
  const [offline, setOffline] = useState(false)
  const inflight = useRef(false)
  const signedIn = useRef(!!initial.user)
  useEffect(() => {
    signedIn.current = !!data.user
  }, [data.user])
  const sequence = useRef(0)
  const pending = useRef<null | (() => void)>(null)
  const message = useCallback<CinemaStore["message"]>((text, undo) => {
    setStatus({ text, undo })
  }, [])
  useEffect(() => {
    if (!status.text) return
    // A video opens in another tab. Give the viewer time to undo after returning.
    let timer: ReturnType<typeof setTimeout>
    const resume = () => {
      clearTimeout(timer)
      if (!document.hidden) timer = setTimeout(() => message(""), status.undo ? 8000 : 3000)
    }
    resume()
    document.addEventListener("visibilitychange", resume)
    return () => {
      clearTimeout(timer)
      document.removeEventListener("visibilitychange", resume)
    }
  }, [status, message])
  const open = useCallback((value: Modal | null) => {
    if (value?.type !== "auth") pending.current = null
    setStatus(previous => previous.undo && !value ? previous : { text: "" })
    setModal(value)
  }, [])
  const close = useCallback(() => open(null), [open])

  const refresh = useCallback(async () => {
    if (inflight.current || document.hidden) return
    const next = ++sequence.current
    try {
      const response = await fetch("/api/club", { cache: "no-store" })
      if (!response.ok) throw new Error()
      const { data } = (await response.json()) as Result
      if (next === sequence.current) {
        setData(data)
        setOffline(false)
      }
    } catch {
      if (next === sequence.current) setOffline(true)
    }
  }, [setData, setOffline])

  const update: CinemaStore["update"] = async (action, body = {}) => {
    if (inflight.current) throw new Error(t("上一步还在保存，请稍等。", "Still saving your last change. Please wait."))
    inflight.current = true
    sequence.current++
    setBusy(true)
    try {
      const response = await fetch("/api/club", {
        method: "POST",
        keepalive: action === "watched",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...body }),
      })
      const result: Result & { error?: string } = await response.json()
      if (!response.ok) {
        if (response.status === 401) {
          setModal({ type: "auth", reason: t("登录已过期，请重新登录。", "Your session expired. Sign in again to continue.") })
          setData((prev) => ({ ...prev, user: null, clubs: [], picks: [], shares: [], library: [] }))
        }
        throw new Error(result.error ? feedback(result.error) : t("没有保存成功，请重试。", "Couldn’t save your changes. Try again."))
      }
      setData(result.data)
      setOffline(false)
      return result
    } catch (error) {
      if (error instanceof TypeError || error instanceof SyntaxError) {
        setOffline(true)
        throw new Error(t("连接失败，请检查网络后重试。", "Connection failed. Check your network and try again."))
      }
      throw error
    } finally {
      inflight.current = false
      setBusy(false)
    }
  }

  const go: CinemaStore["go"] = useCallback(
    (tab, group) => {
      close()
      const target =
        tab === "home" ? location.pathname + location.search : "#" + tab + (group ? "/" + group : "")
      if (location.hash !== new URL(target, location.href).hash) {
        history.replaceState({ ...history.state, scrollTop: window.scrollY }, "")
        history.pushState({ tongpinBack: true }, "", target)
      }
      setView({ tab, group })
      if (!(home && (tab === "home" || tab === "square"))) window.scrollTo({ top: 0 })
    },
    [close, home, setView],
  )
  function back() {
    if (history.state?.tongpinBack) {
      history.back()
      return
    }
    // Direct group links have no earlier in-app page to return to.
    history.replaceState(null, "", "#groups")
    setView(getView())
    window.scrollTo(0, 0)
  }
  const guard: CinemaStore["guard"] = (callback, reason) => {
    if (data.user) {
      callback()
      return
    }
    pending.current = callback
    open({ type: "auth", reason })
  }
  const afterLogin = () => {
    const callback = pending.current
    close()
    callback?.()
  }

  const inviteReason = useEffectEvent(() => t("登录后即可用这张邀请加入群组。", "Sign in to accept this invitation."))
  useEffect(() => {
    function onRoute() {
      close()
      setView(getView())
      const code = location.hash.match(/^#join\/([a-z0-9-]+)/i)?.[1]
      if (code) {
        history.replaceState(null, "", location.pathname + location.search)
        const join = () => open({ type: "join", code })
        if (signedIn.current) join()
        else {
          pending.current = join
          open({ type: "auth", reason: inviteReason() })
        }
      }
      const top = history.state?.scrollTop ?? 0
      requestAnimationFrame(() => window.scrollTo(0, top))
    }
    onRoute()
    const id = window.setInterval(refresh, 30000)
    window.addEventListener("hashchange", onRoute)
    window.addEventListener("focus", refresh)
    document.addEventListener("visibilitychange", refresh)
    return () => {
      window.clearInterval(id)
      window.removeEventListener("hashchange", onRoute)
      window.removeEventListener("focus", refresh)
      document.removeEventListener("visibilitychange", refresh)
    }
  }, [close, open, refresh])

  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (!modal && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        open({ type: "search" })
      }
    }
    document.addEventListener("keydown", handle)
    return () => document.removeEventListener("keydown", handle)
  }, [open, modal])

  const all = useMemo(() => localizedEntries(data, en), [data, en])
  const library = useMemo(() => new Map(data.library.map((x) => [x.id, x])), [data])
  const club = data.clubs.find((c) => c.id === view.group)
  const historyActions = useWatchHistory({ data, all, library, message, update })
  const mark: CinemaStore["mark"] = (show, key) => {
    const value = !library.get(show.id)?.[key]
    guard(
      () => {
        if (key === "watched") {
          void historyActions.setWatched([show.id], value)
          return
        }
        update(key, { id: show.id, value })
          .then(() => {
            message(
              value
                ? t("已加入「想看」", "Added to your watchlist")
                : t("已从「想看」移除", "Removed from your watchlist"),
            )
          })
          .catch((error) => message(feedback(errorText(error))))
      },
      key === "saved" ? t("登录后，想看的节目会收进你的节目单。", "Sign in to save this to your watchlist.") : t("登录后可以记录看过的节目。", "Sign in to track what you’ve watched."),
    )
  }
  const recommend: CinemaStore["recommend"] = (show, title) =>
    guard(
      () => open({ type: "recommend", show, title, group: club?.id }),
      t("登录后就能推荐内容，和朋友一起攒节目单。", "Sign in to share a pick with friends."),
    )
  const lottery: CinemaStore["lottery"] = (items, previous, group) => {
    const available = items.filter((x) => !library.get(x.id)?.watched)
    if (!available.length) {
      message(t("这里还没有未看的节目，换个筛选试试吧", "Nothing unwatched here. Try another filter."))
      return
    }
    const choices = available.length > 1 ? available.filter((x) => x.id !== previous) : available
    const show = choices[Math.floor(Math.random() * choices.length)]
    open({ type: "detail", show, pool: available, group: group || club?.id })
  }
  const store: CinemaStore = {
    data,
    all,
    library,
    view,
    club,
    open,
    close,
    modal,
    message,
    status,
    busy,
    go,
    guard,
    update,
    mark,
    ...historyActions,
    recommend,
    lottery,
    afterLogin,
  }
  const nav = (
    <nav aria-label={t("主要导航", "Main navigation")} className="navigation">
      {navigation.map(({ id, label, Icon }) => (
        <button key={id} aria-current={(home ? "home" : view.tab) === id ? "page" : undefined} onClick={() => go(id)}>
          <Icon size={19} strokeWidth={2.2} />
          {label}
          {(home ? "home" : view.tab) === id && (
            <svg className="nav-swoosh" viewBox="0 0 82 6" aria-hidden="true">
              <path
                d="M2 4Q36 -1 80 3"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.8"
                strokeLinecap="round"
              />
            </svg>
          )}
        </button>
      ))}
    </nav>
  )
  return (
    <Locale.Provider value={locale}>
    <Context.Provider value={store}>
      <header lang={htmlLang} className="mast">
        <div className="wrap head-content">
          <button className="brand" onClick={() => go("home")} aria-label={t("同频放映室首页", "Pickwave home")}>
            <img width="48" height="45" src="/favicon.svg" alt="" />
            {t("同频放映室", "Pickwave")}
          </button>
          {nav}
          <div className="head-side">
            <button
              className="search-trigger"
              onClick={() => open({ type: "search" })}
              aria-label={t("搜索节目", "Search picks")}
            >
              <Search size={18} />
              <span>{t("搜标题、创作者", "Titles, creators")}</span>
              <kbd>Ctrl K</kbd>
            </button>
            <button className="language-button" type="button" onClick={switchLanguage}
              lang={en ? "zh-CN" : "en"} aria-label={en ? "切换到中文" : "Switch to English"}>
              <Languages size={17} aria-hidden="true" />{en ? "中文" : "EN"}
            </button>
            {data.user ? (
              <button
                className="account"
                aria-label={t("我的账号，", "My account, ") + data.user.name}
                onClick={() => open({ type: "profile" })}
              >
                <span className="avatar">{Array.from(data.user.name)[0]}</span>
                <span className="account-name">{data.user.name}</span>
              </button>
            ) : (
              <button className="login-btn" onClick={() => open({ type: "auth" })}>
                {t("登录 / 注册", "Sign in / Join")}
              </button>
            )}
          </div>
        </div>
      </header>
      <main lang={htmlLang} className="wrap stage" key={home ? "home" : view.tab + view.group}>
        {offline && (
          <div role="alert" className="offline">
            {t("连接中断，节目单可能不是最新的。", "You’re offline. This list may be out of date.")}<button onClick={refresh}>{t("重新连接", "Reconnect")}</button>
          </div>
        )}
        {club && (
          <div className="crumb">
            <button className="back-link" onClick={back}>
              <BackArrow />
              {t("返回上一页", "Back")}
            </button>
          </div>
        )}
        {home ? <Home /> : view.tab === "groups" ? <Groups /> : <Management />}
      </main>
      <footer lang={htmlLang} className="wrap site-foot">
        <div className="foot-trail" aria-hidden="true">
          <svg viewBox="0 0 1200 34" preserveAspectRatio="none" fill="none">
            <path d="M2 18C106 0 192 35 328 18S517 8 625 18 776 28 874 17C991 4 980 33 953 31 923 28 946-1 1013 9S1115 30 1198 17"
              stroke="currentColor" strokeWidth="1.8" strokeDasharray="6 7" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M3 5Q10 9 17 16M15 3Q11 10 5 17" stroke="var(--red)" strokeWidth="3.3" strokeLinecap="round" />
          </svg>
        </div>
        <span>
          <img src="/favicon.svg" width="26" height="25" alt="" />
          <span className="footer-brand">{en ? "Pickwave" : <>同频放映室 <small lang="en">Pickwave</small></>}</span>
        </span>
        <nav className="source-links" aria-label={t("扩展、源码与许可", "Extension, source and license")}>
          <button onClick={() => open({ type: "extension" })}>
            <Puzzle size={16} fill="var(--gold)" aria-hidden="true" />{t("浏览器扩展", "Extension")}
          </button>
          <a href={repository} target="_blank" rel="noopener noreferrer">
            <CodeXml size={17} aria-hidden="true" />{t("GitHub 源码", "GitHub")}
          </a>
          <a href={repository + "/blob/main/LICENSE"} target="_blank" rel="license noopener noreferrer"
            aria-label={t("查看 MITNC-1.1 许可证", "View the MITNC-1.1 license")}>MITNC-1.1</a>
        </nav>
        <button onClick={() => open({ type: "rules" })}>{t("节目单是怎么生成的？", "How do lists work?")}</button>
      </footer>
      {modal && <Dialogs key={modal.type} />}
      {!modal && <Toast />}
    </Context.Provider>
    </Locale.Provider>
  )
}
