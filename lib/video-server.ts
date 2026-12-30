import { Buffer } from "node:buffer"
import { biliCoverUrl, biliInfo, biliViewUrl, type BiliData } from "./bili"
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

async function bilibili(source: Source) {
  try {
    const response = await fetch(biliViewUrl(source), {
      headers: { Accept: "application/json", "User-Agent": "Pickwave/1.0 (+https://github.com/LopoaySyen/pickwave)" },
      redirect: "manual",
      signal: AbortSignal.timeout(4500),
    })
    if (!response.ok) {
      console.warn("Bili preview: API HTTP", response.status)
      await response.body?.cancel()
      return
    }
    const result = (await response.json()) as { code: number; data?: BiliData }
    if (result.code === 0 && result.data?.title) return result.data
    console.warn("Bili preview: API code", Number(result.code))
  } catch (error) {
    console.warn("Bili preview: API", error instanceof Error ? error.name : "network error")
  }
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
    const thumbnailUrl = biliCoverUrl(url)
    if (!thumbnailUrl) return
    const response = await read(thumbnailUrl, 3000)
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
      const data = await bilibili(source)
      const info = data && biliInfo(source, data)
      if (data && info) {
        if (info.title) info.cover = await thumbnail(data.pic)
        return info
      }
      result.browserLookup = true
      result.url = source.publicUrl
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
