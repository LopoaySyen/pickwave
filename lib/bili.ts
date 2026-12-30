import { parseSource, type Source, type VideoInfo } from "./video"

export type BiliData = {
  aid: number
  bvid: string
  title: string
  redirect_url?: string
  tname?: string
  owner: { name: string }
  pic: string
  duration: number
  pages?: Array<{ page: number; part: string; duration: number }>
}

export function biliViewUrl(source: Source) {
  const code = source.bv ? "bvid=" + source.bv : "aid=" + source.av
  return "https://api.bilibili.com/x/web-interface/view?" + code
}

// Both the server and the browser must identify the same upload and part.
export function biliInfo(source: Source, data: BiliData): VideoInfo | undefined {
  if (!data?.title || !data.owner?.name || !/^BV[a-z0-9]{10}$/i.test(data.bvid)) return
  if (source.bv ? data.bvid !== source.bv : String(data.aid) !== source.av) return
  const series = data.redirect_url && parseSource(data.redirect_url)
  if (series && series.platform === "B站" && series.kind && series.kind !== "自媒体") {
    const genre = data.tname || ""
    const kind = /番剧|国创|动画/.test(genre) ? "动画" : /纪录片/.test(genre) ? "纪录片"
      : /电影/.test(genre) ? "电影" : /剧集|电视剧/.test(genre) ? "剧集" : /综艺/.test(genre) ? "综艺" : series.kind
    return { url: series.url, platform: "B站", kind, title: data.title, creator: "", duration: 0 }
  }
  const page = data.pages?.find((p) => p.page === source.part)
  const url = source.publicUrl.replace("/av" + source.av + "/", "/" + data.bvid + "/")
  if ((source.part || 1) > 1 && !page) {
    return { url, platform: "B站", kind: "自媒体", title: "", creator: "", duration: 0, notice: "没找到这个分 P，请核对链接里的 p 参数。" }
  }
  const suffix = page && (data.pages?.length || 0) > 1
    ? " · P" + page.page + (page.part && page.part !== data.title ? " " + page.part : "")
    : ""
  return {
    url,
    platform: "B站", kind: "自媒体",
    title: data.title + suffix,
    creator: data.owner.name,
    duration: page?.duration || data.duration,
  }
}

export function biliCoverUrl(pic: string) {
  if (!pic || !/^https?:\/\//.test(pic)) return
  const parsed = new URL(pic)
  if (!/^i[0-9]+\.hdslb\.com$/.test(parsed.hostname) || !parsed.pathname.startsWith("/bfs/")) return
  return "https://" + parsed.hostname + parsed.pathname + "@640w_720h_0e.webp"
}
