import { Buffer } from "node:buffer"
import { parseSource, type Source, type VideoInfo } from "./video"

const read = (url: string, ms = 4500) => fetch(url, { redirect: "manual", signal: AbortSignal.timeout(ms) })

export async function expandShortLink(source: Source): Promise<Source> {
  if (!source.shortBili) return source
  try {
    const res = await read("https://b23.tv/" + source.shortBili, 3200)
    const location = res.headers.get("location")
    await res.body?.cancel()
    const target = location ? parseSource(location) : null
    if (!target || !(target.bv || target.av)) return source
    if (source.part && source.part > 1) {
      const url = new URL(target.url)
      url.searchParams.set("p", String(source.part))
      return parseSource(url.href) || target
    }
    return target
  } catch {
    return source
  }
}

type BiliData = {
  bvid: string
  title: string
  owner: { name: string }
  pic: string
  duration: number
  pages?: Array<{ page: number; part: string; duration: number }>
}

async function bilibili(source: Source) {
  const code = source.bv ? "bvid=" + source.bv : "aid=" + source.av
  const response = await read("https://api.bilibili.com/x/web-interface/view?" + code)
  if (!response.ok) return
  const result = (await response.json()) as { code: number; data?: BiliData }
  if (result.code === 0 && result.data?.title) return result.data
}

export async function resolveVideo(source: Source) {
  const expanded = await expandShortLink(source)
  if (!expanded.av) return expanded
  try {
    const info = await bilibili(expanded)
    if (info)
      return (
        parseSource(expanded.publicUrl.replace("/av" + expanded.av + "/", "/" + info.bvid + "/")) ||
        expanded
      )
  } catch {
    /* Keep the original playable link if metadata isn't available. */
  }
  return expanded
}

async function thumbnail(url: string) {
  try {
    const parsed = new URL(url)
    if (!/^i[0-9]+\.hdslb\.com$/.test(parsed.hostname) || !parsed.pathname.startsWith("/bfs/")) return
    const response = await read("https://" + parsed.hostname + parsed.pathname + "@640w_360h_1c.webp", 3000)
    if (!response.ok) return
    const type = response.headers.get("content-type")?.split(";")[0]
    if (type !== "image/webp" && type !== "image/jpeg") return
    const bytes = await response.arrayBuffer()
    if (!bytes.byteLength || bytes.byteLength > 175000) return
    return "data:" + type + ";base64," + Buffer.from(bytes).toString("base64")
  } catch {
    return
  }
}

export async function fetchVideoInfo(source: Source): Promise<VideoInfo> {
  const result: VideoInfo = {
    url: source.url,
    title: "",
    creator: "",
    duration: 0,
    platform: source.platform,
  }
  try {
    if (source.bv || source.av) {
      const info = await bilibili(source)
      if (info) {
        const page = info.pages?.find((part) => part.page === source.part)
        if ((source.part || 1) > 1 && !page) {
          result.notice = "没找到这个分 P，请核对链接里的 p 参数。"
          return result
        }
        const multi = (info.pages?.length || 0) > 1
        result.url = source.publicUrl.replace("/av" + source.av + "/", "/" + info.bvid + "/")
        result.title =
          info.title +
          (multi && page
            ? " · P" + page.page + (page.part && page.part !== info.title ? " " + page.part : "")
            : "")
        result.creator = info.owner.name
        result.duration = page?.duration || info.duration
        result.cover = await thumbnail(info.pic)
        return result
      }
    } else if (source.youtube) {
      const response = await read(
        "https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent(source.publicUrl),
      )
      if (response.ok) {
        const meta = (await response.json()) as { title: string; author_name: string }
        result.title = meta.title
        result.creator = meta.author_name
        result.url = source.publicUrl
        return result
      }
    }
  } catch {
    /* A failed preview does not block manual submission. */
  }
  if (source.shortBili) result.notice = "短链暂时打不开。可以换用 BV 号、视频长链，或手填标题。"
  else if (source.bv || source.av || source.youtube)
    result.notice = "暂时读不到视频信息，可以保留链接并手填标题。"
  return result
}