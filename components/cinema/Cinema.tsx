"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { ArrowLeft, Clapperboard, CodeXml, ListChecks, Search, UsersRound } from "lucide-react"
import { combine, type Board, type Entry } from "@/lib/shows"
import { Context, errorText, type CinemaStore, type Modal, type Result, type View } from "./store"
import { Groups, Home } from "./Pages"
import { Management } from "./Management"
import { Dialogs } from "./Dialogs"
import { Toast } from "./Artwork"

const repository = "https://github.com/LopoaySyen/pickwave"

function getView(): View {
  const [page, group] = location.hash.slice(1).split("/")
  if (page === "groups") return { tab: page, group }
  if (page === "mine" || page === "square") return { tab: page }
  return { tab: "home" }
}
const navigation = [
  { id: "home", label: "放映厅", Icon: Clapperboard },
  { id: "groups", label: "我的群组", Icon: UsersRound },
  { id: "mine", label: "节目管理", Icon: ListChecks },
] as const

export default function Cinema({ initial }: { initial: Board }) {
  const [data, setData] = useState(initial)
  const [view, setView] = useState<View>({ tab: "home" })
  const home = view.tab === "home" || view.tab === "square"
  const [modal, setModal] = useState<Modal | null>(null)
  const [status, setStatus] = useState("")
  const [busy, setBusy] = useState(false)
  const [offline, setOffline] = useState(false)
  const inflight = useRef(false)
  const signedIn = useRef(!!initial.user)
  useEffect(() => {
    signedIn.current = !!data.user
  }, [data.user])
  const sequence = useRef(0)
  const pending = useRef<null | (() => void)>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const message = useCallback((text: string) => {
    clearTimeout(timer.current)
    setStatus(text)
    timer.current = setTimeout(() => setStatus(""), 2600)
  }, [])
  const open = useCallback((value: Modal | null) => {
    if (value?.type !== "auth") pending.current = null
    setStatus("")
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
  }, [])

  const update: CinemaStore["update"] = async (action, body = {}) => {
    if (inflight.current) throw new Error("上一步还在保存，请稍等。")
    inflight.current = true
    sequence.current++
    setBusy(true)
    try {
      const response = await fetch("/api/club", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...body }),
      })
      const result: Result & { error?: string } = await response.json()
      if (!response.ok) {
        if (response.status === 401) {
          setModal({ type: "auth", reason: "登录已过期，请重新登录。" })
          setData((prev) => ({ ...prev, user: null, clubs: [], picks: [], shares: [], library: [] }))
        }
        throw new Error(result.error || "没有保存成功，请重试。")
      }
      setData(result.data)
      setOffline(false)
      return result
    } catch (error) {
      if (error instanceof TypeError || error instanceof SyntaxError) {
        setOffline(true)
        throw new Error("连接失败，请检查网络后重试。")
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
    [close, home],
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
          open({ type: "auth", reason: "登录后即可用这张邀请加入群组。" })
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
      clearTimeout(timer.current)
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

  const all = useMemo(() => combine(data), [data])
  const library = useMemo(() => new Map(data.library.map((x) => [x.id, x])), [data])
  const club = data.clubs.find((c) => c.id === view.group)
  const mark: CinemaStore["mark"] = (show, key) => {
    const value = !library.get(show.id)?.[key]
    guard(
      () => {
        update(key, { id: show.id, value })
          .then(() => {
            message(
              key === "watched"
                ? value
                  ? "已看过，待看单会自动跳过"
                  : "已取消看过"
                : value
                  ? "已加入「想看」"
                  : "已从「想看」移除",
            )
          })
          .catch((error) => message(errorText(error)))
      },
      key === "saved" ? "登录后，想看的节目会收进你的节目单。" : "登录后可以记录看过的节目。",
    )
  }
  const recommend: CinemaStore["recommend"] = (show, title) =>
    guard(
      () => open({ type: "recommend", show, title, group: club?.id }),
      "登录后就能推荐节目，和朋友一起攒节目单。",
    )
  const lottery: CinemaStore["lottery"] = (items, previous, group) => {
    const available = items.filter((x) => !library.get(x.id)?.watched)
    if (!available.length) {
      message("这里还没有未看的节目，换个筛选试试吧")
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
    recommend,
    lottery,
    afterLogin,
  }
  const nav = (
    <nav aria-label="主要导航" className="navigation">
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
    <Context.Provider value={store}>
      <header className="mast">
        <div className="wrap head-content">
          <button className="brand" onClick={() => go("home")} aria-label="同频放映室首页">
            <img width="48" height="45" src="/favicon.svg" alt="" />
            同频放映室
          </button>
          {nav}
          <div className="head-side">
            <button
              className="search-trigger"
              onClick={() => open({ type: "search" })}
              aria-label="搜索节目"
            >
              <Search size={18} />
              <span>搜节目、UP 主</span>
              <kbd>Ctrl K</kbd>
            </button>
            {data.user ? (
              <button
                className="account"
                aria-label={"我的账号，" + data.user.name}
                onClick={() => open({ type: "profile" })}
              >
                <span className="avatar">{Array.from(data.user.name)[0]}</span>
                <span className="account-name">{data.user.name}</span>
              </button>
            ) : (
              <button className="login-btn" onClick={() => open({ type: "auth" })}>
                登录 / 注册
              </button>
            )}
          </div>
        </div>
      </header>
      <main className="wrap stage" key={home ? "home" : view.tab + view.group}>
        {offline && (
          <div role="alert" className="offline">
            连接中断，节目单可能不是最新的。<button onClick={refresh}>重新连接</button>
          </div>
        )}
        {club && (
          <div className="crumb">
            <button className="back-link" onClick={back}>
              <ArrowLeft size={18} strokeWidth={2.4} />
              返回上一页
            </button>
          </div>
        )}
        {home ? <Home /> : view.tab === "groups" ? <Groups /> : <Management />}
      </main>
      <footer className="wrap site-foot">
        <span>
          <img src="/favicon.svg" width="26" height="25" alt="" />
          <span className="footer-brand">同频放映室 <small lang="en">Pickwave</small></span>
        </span>
        <nav className="source-links" aria-label="源码与许可">
          <a href={repository} target="_blank" rel="noopener noreferrer">
            <CodeXml size={17} aria-hidden="true" />GitHub 源码
          </a>
          <a href={repository + "/blob/main/LICENSE"} target="_blank" rel="license noopener noreferrer"
            aria-label="查看 MITNC-1.1 许可证">MITNC-1.1</a>
        </nav>
        <button onClick={() => open({ type: "rules" })}>节目单是怎么生成的？</button>
      </footer>
      {modal && <Dialogs key={modal.type} />}
      {!modal && <Toast />}
    </Context.Provider>
  )
}
