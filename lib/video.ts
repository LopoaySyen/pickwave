export const PLATFORMS = [
  "B站",
  "抖音",
  "小红书",
  "YouTube",
  "快手",
  "视频号",
  "微博",
  "西瓜视频",
  "其他平台",
] as const
export type Platform = (typeof PLATFORMS)[number]

export type Source = {
  url: string
  platform: Platform
  // The cleaned address may be published only if a contributor opts in.
  publicUrl: string
  identity: string
  bv?: string
  av?: string
  part?: number
  shortBili?: string
  youtube?: string
}
export type VideoInfo = {
  title: string
  creator: string
  duration: number
  url: string
  platform: Platform
  cover?: string
  browserLookup?: boolean
  matched?: string
  notice?: string
}

const bvPattern = /^BV[a-z0-9]{10}$/i
const avPattern = /^av(\d+)$/i
function platformOf(hostname: string): Platform {
  const host = (domain: string) => hostname === domain || hostname.endsWith("." + domain)
  if (host("bilibili.com") || host("b23.tv")) return "B站"
  if (host("youtube.com") || host("youtu.be")) return "YouTube"
  if (host("douyin.com") || host("iesdouyin.com")) return "抖音"
  if (host("xiaohongshu.com") || host("xhslink.com")) return "小红书"
  if (host("kuaishou.com") || host("gifshow.com")) return "快手"
  if (host("channels.weixin.qq.com") || host("weixin.qq.com")) return "视频号"
  if (host("weibo.com") || host("weibo.cn")) return "微博"
  if (host("ixigua.com")) return "西瓜视频"
  return "其他平台"
}

export function parseSource(value: string): Source | null {
  let raw = value.trim()
  if (/^(?:BV[a-z0-9]{10}|av\d+)(?:\?p=\d+)?$/i.test(raw)) raw = "https://www.bilibili.com/video/" + raw
  if (/^(?:(?:www|m)\.)?(?:bilibili\.com|b23\.tv|youtube\.com|youtu\.be)\//i.test(raw))
    raw = "https://" + raw
  let link: URL
  try {
    link = new URL(raw)
  } catch {
    return null
  }
  if (!["https:", "http:"].includes(link.protocol) || link.username || link.password) return null
  const platform = platformOf(link.hostname)
  const parts = link.pathname.split("/").filter(Boolean)
  const query = link.searchParams
  const url = link.href
  const isShort = link.hostname === "b23.tv"
  if (platform === "B站") {
    const id = (isShort ? parts[0] : parts[0] === "video" ? parts[1] : query.get("bvid")) || ""
    const av = id.match(avPattern)?.[1]
    const bv = bvPattern.test(id) ? "BV" + id.slice(2) : undefined
    const part = /^[1-9]\d{0,3}$/.test(query.get("p") || "") ? Number(query.get("p")) : 1
    if (bv || av) {
      const ref = bv || "av" + av
      const clean = "https://www.bilibili.com/video/" + ref + "/" + (part > 1 ? "?p=" + part : "")
      return { platform, bv, av, part, url, publicUrl: clean, identity: "bili:" + ref + ":" + part }
    }
    if (isShort && /^[a-z0-9_-]{2,32}$/i.test(id)) {
      return { platform, url, part, shortBili: id, publicUrl: "", identity: "b23:" + id + ":" + part }
    }
  }
  if (platform === "YouTube") {
    const id =
      (link.hostname === "youtu.be"
        ? parts[0]
        : ["shorts", "live", "embed"].includes(parts[0])
          ? parts[1]
          : query.get("v")) || ""
    if (/^[\w-]{11}$/.test(id)) {
      return {
        platform,
        url,
        publicUrl: "https://www.youtube.com/watch?v=" + id,
        identity: "youtube:" + id,
        youtube: id,
      }
    }
  }
  if (platform === "抖音") {
    const id = link.pathname.match(/\/video\/(\d+)/)?.[1] || query.get("modal_id")
    if (id && /^\d+$/.test(id))
      return { platform, url, publicUrl: "https://www.douyin.com/video/" + id, identity: "douyin:" + id }
  }
  if (platform === "小红书") {
    const id = link.pathname.match(/\/(?:explore|discovery\/item)\/([a-zA-Z0-9]+)/)?.[1]
    if (id)
      return {
        platform,
        url,
        publicUrl: "https://www.xiaohongshu.com/explore/" + id,
        identity: "xhs:" + id,
      }
  }
  // Keep content-specific parameters on other platforms. Only common tracking fields are ignored.
  const normalized = new URL(url)
  for (const key of [...normalized.searchParams.keys()]) {
    if (
      /^(?:utm_.*|spm_id_from|share_source|share_medium|share_from|share_token|share_session_id|from_spmid|vd_source|spm|fbclid|gclid)$/i.test(
        key,
      )
    )
      normalized.searchParams.delete(key)
  }
  normalized.searchParams.sort()
  return { platform, url, publicUrl: "", identity: "url:" + normalized.href }
}

export function splitShare(input: string) {
  const text = input.trim()
  const direct = text
    .match(/https?:\/\/[^\s<>"“”【】〖〗]+/i)?.[0]
    ?.replace(/[，。！？；、）》」』\]】,;]+$/, "")
  const source = parseSource(direct || text)
  if (!source) return null
  let title = direct ? text.slice(0, text.indexOf(direct)).trim() : ""
  const creator = source.platform === "抖音" ? title.match(/看看【(.+?)的作品】/)?.[1]?.trim() : undefined
  if ((title.startsWith("【") && title.endsWith("】")) || (title.startsWith("〖") && title.endsWith("〗")))
    title = title.slice(1, -1)
  title = title
    .replace(/\s*[-_｜|]\s*(哔哩哔哩|bilibili|B站|抖音|小红书|YouTube)\s*$/i, "")
    .replace(/^.*?复制打开抖音，?看看【(.+?)的作品】\s*/, "")
    .replace(/^[\d.]+\s+复制打开抖音[，,]?\s*/, "")
    .trim()
  return { source, creator, title: title.slice(0, 200) }
}

export function printDuration(seconds?: number) {
  if (!seconds) return ""
  const pad = (s: number) => String(s).padStart(2, "0")
  const hours = Math.floor(seconds / 3600)
  return (hours ? hours + ":" : "") + pad(Math.floor(seconds / 60) % 60) + ":" + pad(seconds % 60)
}

export function readDuration(text: string) {
  const trimmed = text.trim().replace(/：/g, ":")
  if (!trimmed) return 0
  if (/^\d+(\.\d+)?$/.test(trimmed)) return Math.round(Number(trimmed) * 60)
  if (!/^(?:\d{1,3}:)?\d{1,3}:[0-5]?\d$/.test(trimmed)) return -1
  const parts = trimmed.split(":").map(Number)
  if (parts.length === 3 && parts[1] >= 60) return -1
  return parts.reduce((a, x) => a * 60 + x, 0)
}
