"use client"
import { createContext, useContext } from "react"
import type { Board, Club, Entry, RecordItem } from "@/lib/shows"

export type Tab = "home" | "square" | "groups" | "mine"
export type View = { tab: Tab; group?: string }
export type Modal =
  | { type: "auth"; signup?: boolean; reason?: string }
  | { type: "rules" | "profile" | "create" | "extension" }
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

export type Result = { data: Board; id?: string; changed?: string[] }
export type WatchUndo = { ids: string[]; value: boolean; owner: string }
export type Mark = "saved" | "watched"
export type CinemaStore = {
  data: Board
  all: Map<string, Entry>
  library: Map<string, RecordItem>
  view: View
  club?: Club
  modal: Modal | null
  busy: boolean
  status: { text: string; undo?: WatchUndo }
  autoWatch: boolean
  setAutoWatch: (value: boolean) => void
  recent: string[]
  watchOpened: (show: Entry) => void
  setWatched: (ids: string[], value: boolean, undo?: boolean) => Promise<boolean>
  open: (value: Modal | null) => void
  close: () => void
  go: (tab: Tab, group?: string) => void
  guard: (callback: () => void, reason: string) => void
  afterLogin: () => void
  message: (text: string, undo?: WatchUndo) => void
  update: (action: string, body?: Record<string, unknown>) => Promise<Result>
  mark: (show: Entry, key: Mark) => void
  recommend: (show?: Entry, title?: string) => void
  lottery: (items: Entry[], previous?: string, group?: string) => void
}

export const Context = createContext<CinemaStore | null>(null)
export const useCinema = () => useContext(Context)!
export const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "暂时无法连接，请重试。"
export const invite = (code: string) => code.substring(0, 4) + " " + code.substring(4)
