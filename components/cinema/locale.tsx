"use client"

import { createContext, useContext } from "react"
import { byId, combine, type Board, type Entry } from "@/lib/shows"
import { printDuration } from "@/lib/video"
import { englishCatalog } from "./catalog-en"

const labels: Record<string, string> = {
  全部: "All", 自媒体: "Videos", 电影: "Movies", 剧集: "Series", 动画: "Animation",
  综艺: "Variety", 纪录片: "Docs", 其他: "Other", B站: "Bilibili", 抖音: "Douyin",
  小红书: "RedNote", 快手: "Kuaishou", 视频号: "WeChat Channels", 微博: "Weibo",
  西瓜视频: "Xigua Video", 其他平台: "Other", 已暂停加入: "Joins paused", 人数已满: "Group full",
}

const errors: Record<string, string> = {
  "尚未配置节目单数据库": "The database is unavailable.",
  "请填写 2 至 18 个字符的昵称。": "Use 2–18 characters for your username.",
  "昵称至少 2 个字符，不能有空格。": "Usernames need at least 2 characters and can’t contain spaces.",
  "密码长度应为 8 至 128 个字符。": "Passwords must be 8–128 characters long.",
  "昵称已被使用，换一个试试，或直接登录。": "That username is taken. Choose a different name or sign in.",
  "昵称或密码不正确，请重新输入。": "Incorrect username or password.",
  "群名请填写 1 至 30 个字符。": "Use 1–30 characters for the group name.",
  "请输入邀请码。": "Enter your invite code.",
  "邀请码无效或已更换，请向群友确认。": "This code is invalid or has changed. Ask for a new one.",
  "你已经在这个群组里了。": "You’re already in this group.",
  "群组已暂停加入，请联系管理员。": "This group has paused new members. Contact an admin.",
  "群组人数已满，请联系管理员。": "This group is full. Contact an admin.",
  "请选择群组。": "Choose a group.",
  "你不在这个群组里。": "You’re not a member of this group.",
  "请先转让群主，再退出群组。": "Transfer ownership before leaving.",
  "只有群主或管理员能执行此操作。": "Only the owner or an admin can do that.",
  "请填写邀请码。": "Enter the invite code.",
  "邀请码需为 8 位英文字母或数字。": "Use 8 letters (A–Z) or digits.",
  "请选择是否开放加入。": "Choose whether the group accepts new members.",
  "人数上限必须是正整数，留空表示不限。": "Enter a positive whole number or leave blank for no limit.",
  "没有要保存的修改。": "No changes to save.",
  "人数上限不能低于当前成员数。": "The limit can’t be lower than the current member count.",
  "这个邀请码已被使用，请换一个。": "That code is in use. Try another.",
  "只有群主能执行此操作。": "Only the owner can do that.",
  "请选择群成员。": "Select a member.",
  "对方已不在本群。": "That person has left the group.",
  "不能对自己执行此操作。": "You can’t do this to yourself.",
  "不能更改群主的身份或移出群主。": "You can’t change the owner’s role or remove them.",
  "只有群主能移出管理员。": "Only the owner can remove an admin.",
  "成员状态已变化，请刷新后再试。": "Membership changed. Refresh and try again.",
  "请选择要设置的身份。": "Choose a role.",
  "群主或成员状态已变化，请刷新后再试。": "The owner or members changed. Refresh and try again.",
  "节目不存在，请刷新后重试。": "This title no longer exists. Refresh and try again.",
  "链接指向其他视频，请另建一条推荐。": "That link belongs to a different video. Create a separate pick.",
  "这个链接已收录，请在对应视频里推荐。": "This link is already in the catalog. Choose the matching video.",
  "请选择节目。": "Choose a title.",
  "节目标题请填写 1 至 200 个字符。": "Use 1–200 characters for the title.",
  "请输入有效的标题。": "Enter a valid title.",
  "请选择节目类型。": "Choose a category.",
  "请填写 1880 至 2100 之间的年份，或留空。": "Enter a year between 1880 and 2100 or leave it blank.",
  "请选择视频平台。": "Choose a video platform.",
  "创作者名称最多 64 个字符。": "Creator names can be up to 64 characters.",
  "请检查视频时长。": "Check the video length.",
  "有多个同名节目，请选择已有条目或填写年份。": "Choose a matching title or enter a year.",
  "请重新选择封面图片。": "Select the cover image again.",
  "请选择有效的同步范围。": "Choose a valid sharing option.",
  "请选择有效的群组。": "Choose a valid group.",
  "你只能分享到自己加入的群组。": "You can only share with groups you belong to.",
  "请选择要编辑的推荐。": "Select a pick to edit.",
  "请选择同步范围。": "Choose who to share with.",
  "这条推荐已撤回，或不属于你。": "This pick was removed or belongs to someone else.",
  "推荐语最多 260 字。": "Notes can be up to 260 characters.",
  "链接过长。": "That link is too long.",
  "请填写完整的网页链接或 BV 号。": "Enter a full link or a BV ID.",
  "你已经推荐过这个节目，请在「我推荐的」中编辑。": "You’ve already shared this. Edit it in My picks.",
  "请先登录。": "Please sign in first.",
  "请选择要撤回的节目。": "Choose the pick you want to remove.",
  "操作无效。": "Invalid action.",
  "没找到这个分 P，请核对链接里的 p 参数。": "Part not found. Check the p parameter in the link.",
  "短链暂时打不开。可以换用 BV 号、视频长链，或手填标题。": "Couldn’t open that short link. Use a BV ID, full URL or enter the title.",
  "暂时读不到视频信息，可以保留链接并手填标题。": "Details unavailable. Keep the link and type a title.",
  "暂时无法读取节目单，请稍后重试。": "Couldn’t load the list. Please try again.",
  "请求格式不正确。": "Invalid request format.",
  "请检查填写的信息。": "Check the form and try again.",
  "登录后可以识别视频。": "Sign in to fetch video details.",
  "请粘贴分享链接、分享文案或 BV 号。": "Paste a share link, message or BV ID.",
  "暂时无法连接，请重试。": "Couldn’t connect. Please try again.",
  "封面过大，请换一张图片。": "That cover is too large. Try a smaller image."
}

export const countOf = (n: number, noun: string) => n + " " + noun + (n === 1 ? "" : "s")

function createLocale(en: boolean) {
  const t = (chinese: string, english: string) => en ? english : chinese
  const label = (name: string) => en ? labels[name] ?? name : name
  const feedback = (message: string) => en ? errors[message] ?? message : message
  function showInfo(entry: Entry) {
    return (entry.kind === "自媒体"
      ? [label(entry.platform || "自媒体"), entry.creator, printDuration(entry.duration)]
      : [label(entry.kind), entry.year || ""]).filter(Boolean).join(" · ")
  }
  return { en, t, label, feedback, showInfo }
}
export const locales = { en: createLocale(true), zh: createLocale(false) }
export const Locale = createContext(locales.zh)
export const useLocale = () => useContext(Locale)

// Keep the original ID, platform and category for votes, saved items and sharing.
export function localizedEntries(data: Board, en: boolean) {
  const entries = combine(data)
  if (en) for (const [id, entry] of entries) {
    const translated = englishCatalog[id]
    if (translated) entries.set(id, { ...entry, title: translated[0], description: translated[1] })
  }
  return entries
}

export function titles(p: Entry) {
  return [byId.get(p.id)?.title ?? p.title, englishCatalog[p.id]?.[0]].filter(Boolean) as string[]
}
export function searchable(p: Entry) {
  return [...titles(p), p.platform, labels[p.platform || ""], p.creator, p.kind, labels[p.kind]].join(" ")
}