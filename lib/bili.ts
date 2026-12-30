import type { Source, VideoInfo } from "./video"

export type BiliData = {
  aid: number
  bvid: string
  title: string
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
  const page = data.pages?.find((p) => p.page === source.part)
  const url = source.publicUrl.replace("/av" + source.av + "/", "/" + data.bvid + "/")
  if ((source.part || 1) > 1 && !page) {
    return { url, platform: "B站", title: "", creator: "", duration: 0, notice: "没找到这个分 P，请核对链接里的 p 参数。" }
  }
  const suffix = page && (data.pages?.length || 0) > 1
    ? " · P" + page.page + (page.part && page.part !== data.title ? " " + page.part : "")
    : ""
  return {
    url,
    platform: "B站",
    title: data.title + suffix,
    creator: data.owner.name,
    duration: page?.duration || data.duration,
  }
}

export function biliCoverUrl(pic: string) {
  const parsed = new URL(pic)
  if (!/^i[0-9]+\.hdslb\.com$/.test(parsed.hostname) || !parsed.pathname.startsWith("/bfs/")) return
  return "https://" + parsed.hostname + parsed.pathname + "@640w_360h_1c.webp"
}
