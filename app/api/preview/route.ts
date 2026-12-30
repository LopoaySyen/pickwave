import { database, viewer } from "@/lib/club-server"
import { byVideoSource, videoKey, catalog, normalize } from "@/lib/shows"
import { parseSource, splitShare, type VideoInfo } from "@/lib/video"
import { mediaKind } from "@/lib/page-preview"
import { expandShortLink, fetchVideoInfo } from "@/lib/video-server"

export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  const input = (await request.json().catch(() => null)) as { text?: string } | null
  if (!(await viewer(request))) return Response.json({ error: "登录后可以识别链接。" }, { status: 401 })
  const text = typeof input?.text === "string" ? input.text.trim() : ""
  const share = text.length <= 4096 ? splitShare(text) : null
  if (!share) return Response.json({ error: "请粘贴链接或含有链接的分享文案。" }, { status: 400 })
  const source = await expandShortLink(share.source)
  const known = byVideoSource.get(source.identity)
  let info: VideoInfo
  if (known) {
    info = {
      matched: known.id,
      platform: source.platform,
      kind: known.kind,
      title: known.title,
      creator: known.creator!,
      duration: known.duration!,
      url: source.publicUrl,
    }
  } else {
    info = await fetchVideoInfo(source)
  }
  if (!known && info.kind === "自媒体") {
    const resolved = parseSource(info.url) || source
    const key = videoKey(resolved, "", "", "")
    const match = await database()
      .prepare(
        `SELECT p.id FROM programs p JOIN recommendations r ON p.id=r.program_id WHERE p.kind='自媒体' AND p.normalized=? LIMIT 1`,
      )
      .bind(key)
      .first<{ id: string }>()
    info.matched = byVideoSource.get(resolved.identity)?.id || match?.id
  }
  const film = info.kind && info.kind !== "自媒体"
  if (!info.title) info.title = film ? share.title.match(/《([^》]+)》/)?.[1] || share.title : share.title
  if (film) {
    const caption = text.replace(/https?:\/\/\S+/g, "")
    if (!info.year) info.year = Number(caption.match(/[（(]((?:19|20)\d\d)[）)]/)?.[1]) || undefined
    if (info.kind === "其他") info.kind = mediaKind(caption) || "其他"
    const matches = catalog.filter(item =>
      item.kind !== "自媒体" && normalize(item.title) === normalize(info.title) &&
      (!info.year || item.year === info.year))
    if (matches.length === 1) {
      info.kind = matches[0].kind
      info.year = matches[0].year
    }
  } else if (!info.creator && share.creator) info.creator = share.creator
  return Response.json(info, { headers: { "Cache-Control": "no-store" } })
}
