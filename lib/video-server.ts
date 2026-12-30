import { Buffer } from "node:buffer"
import { biliCoverUrl, biliInfo, biliViewUrl, type BiliData } from "./bili"
import { pageInfo, readPage } from "./page-preview"
import { parseSource, type Source, type VideoInfo } from "./video"

const read = (url: string, ms = 4500) => fetch(url, { redirect: "manual", signal: AbortSignal.timeout(ms) })

// Re-check every redirect. A pasted URL is never permission to fetch an arbitrary host.
async function openPage(source: Source, expandOnly = false) {
  const signal = AbortSignal.timeout(expandOnly ? 3200 : 4500)
  let current = source
  for (let n = 0; n < 4; n++) {
    if (expandOnly && !current.short) return { source: current }
    const url = new URL(current.url)
    if (current.platform === "其他平台" || url.port) break
    url.protocol = "https:"
    const response = await fetch(url, {
      redirect: "manual", signal,
      headers: { Accept: "text/html", "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.7" },
    })
    const location = response.headers.get("location")
    if (response.ok && !expandOnly && response.headers.get("content-type")?.includes("text/html"))
      return { source: current, response }
    await response.body?.cancel()
    if (!location || response.status < 300 || response.status >= 400) break
    const target = parseSource(new URL(location, url).href)
    if (!target || target.platform === "其他平台" || target.url === current.url) break
    current = target
  }
  return { source: current }
}

export async function expandShortLink(source: Source): Promise<Source> {
  if (!source.short) return source
  try {
    const target = (await openPage(source, true)).source
    if (target.short || /\/(login|passport|captcha)(\/|$)/i.test(new URL(target.url).pathname)) return source
    if (source.part && source.part > 1 && (target.bv || target.av)) {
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

// Only read public thumbnails from media CDNs. Keep uploads within the existing data URL limit.
async function thumbnail(value: string) {
  try {
    const url = new URL(value.startsWith("//") ? "https:" + value : value)
    if (url.username || url.password || url.port || !/^https?:$/.test(url.protocol)) return
    if (!/(^|\.)(hdslb\.com|ytimg\.com|vimeocdn\.com|doubanio\.com|qq\.com|qpic\.cn|qiyipic\.com|ykimg\.com|hitv\.com|mgtv\.com|xiaohongshu\.com|xhscdn\.com|douyinpic\.com|douyincdn\.com|sinaimg\.cn|tmdb\.org|themoviedb\.org|media-amazon\.com|nflxso\.net|mzstatic\.com|tiktokcdn\.com|tiktokcdn-us\.com)$/.test(url.hostname)) return
    if (url.hostname.endsWith(".hitv.com") && url.pathname.includes("/icons/")) return
    url.protocol = "https:"
    const response = await read(url.href, 2600)
    const type = response.headers.get("content-type")?.split(";")[0]
    if (!response.ok || !response.body || !type || !["image/webp", "image/jpeg", "image/png"].includes(type) || Number(response.headers.get("content-length")) > 175000) {
      await response.body?.cancel()
      return
    }
    const reader = response.body.getReader()
    const parts: Uint8Array[] = []
    let size = 0
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.length
      if (size > 175000) {
        await reader.cancel()
        return
      }
      parts.push(value)
    }
    if (size) return "data:" + type + ";base64," + Buffer.concat(parts).toString("base64")
  } catch {
    return
  }
}

async function embed(source: Source) {
  const endpoint = source.youtube ? "https://www.youtube.com/oembed?format=json&url="
    : source.platform === "Vimeo" ? "https://vimeo.com/api/oembed.json?url="
    : source.platform === "TikTok" ? "https://www.tiktok.com/oembed?url=" : ""
  if (!endpoint || !source.publicUrl) return
  const response = await read(endpoint + encodeURIComponent(source.publicUrl))
  if (!response.ok) return
  const data = await response.json() as {title?: string; author_name?: string; duration?: number; thumbnail_url?: string}
  if (!data.title) return
  return {
    url: source.publicUrl, title: data.title, creator: data.author_name || "",
    duration: data.duration || 0, cover: data.thumbnail_url ? await thumbnail(data.thumbnail_url) : undefined,
  }
}

export async function fetchVideoInfo(source: Source): Promise<VideoInfo> {
  const result: VideoInfo = {
    url: source.url, title: "", creator: "", duration: 0, platform: source.platform, kind: source.kind,
  }
  if (source.bv || source.av) {
    const data = await bilibili(source)
    const info = data && biliInfo(source, data)
    if (data && info) {
      if (info.title && data.pic) info.cover = await thumbnail(biliCoverUrl(data.pic) || "")
      return info
    }
    return { ...result, browserLookup: true, url: source.publicUrl }
  }
  if (source.platform === "其他平台" || source.short) return result
  try {
    const meta = await embed(source).catch(() => undefined)
    if (meta) return { ...result, ...meta }
    const page = await openPage(source)
    if (page.response) {
      const { image, ...info } = pageInfo(page.source, await readPage(page.response))
      const preview = image && page.source.platform === "B站" ? biliCoverUrl(image) : image
      return { ...result, ...info, cover: preview ? await thumbnail(preview) : undefined }
    }
  } catch {
    // Keep the classification and let the form use the share text when a site requires login.
  }
  return result
}
