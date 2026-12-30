"use client"
import { createContext, useContext } from "react"
import { printDuration } from "@/lib/video"
import type { Board, Club, Entry, RecordItem } from "@/lib/shows"

export type Tab = "home" | "square" | "groups" | "mine"
export type View = { tab: Tab; group?: string }
export type Modal =
  | { type: "auth"; signup?: boolean; reason?: string }
  | { type: "rules" | "profile" | "create" }
  | { type: "search"; query?: string; scroll?: number }
  | { type: "join"; code?: string }
  | { type: "invite" | "manage"; group: string }
  | { type: "recommend"; show?: Entry; title?: string; group?: string }
  | { type: "sharing"; show: Entry }
  | {
      type: "detail"
      show: Entry
      pool?: Entry[]
      group?: string
      search?: { query: string; scroll: number }
    }
  | { type: "export"; title: string; items: Entry[] }
  | { type: "confirm"; title: string; body: string; label: string; action: () => Promise<void> }

export type Result = { data: Board; id?: string }
export type Mark = "saved" | "watched"
export type CinemaStore = {
  data: Board
  all: Map<string, Entry>
  library: Map<string, RecordItem>
  view: View
  club?: Club
  modal: Modal | null
  busy: boolean
  status: string
  open: (value: Modal | null) => void
  close: () => void
  go: (tab: Tab, group?: string) => void
  guard: (callback: () => void, reason: string) => void
  afterLogin: () => void
  message: (text: string) => void
  update: (action: string, body?: Record<string, unknown>) => Promise<Result>
  mark: (show: Entry, key: Mark) => void
  recommend: (show?: Entry, title?: string) => void
  lottery: (items: Entry[], previous?: string, group?: string) => void
}

export const Context = createContext<CinemaStore | null>(null)
export const useCinema = () => useContext(Context)!
export const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "暂时无法连接，请重试。"
export const showInfo = (entry: Entry) =>
  (entry.kind === "自媒体"
    ? [entry.platform || "自媒体", entry.creator, printDuration(entry.duration)]
    : [entry.kind, entry.year || ""]
  )
    .filter(Boolean)
    .join(" · ")
export const invite = (code: string) => code.substring(0, 4) + " " + code.substring(4)