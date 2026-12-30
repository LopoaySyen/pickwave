import { database, viewer } from "@/lib/club-server"
import { byVideoSource, videoKey } from "@/lib/shows"
import { parseSource, splitShare, type VideoInfo } from "@/lib/video"
import { expandShortLink, fetchVideoInfo } from "@/lib/video-server"

export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  const input = (await request.json().catch(() => null)) as { text?: string } | null
  if (!(await viewer(request))) return Response.json({ error: "登录后可以识别视频。" }, { status: 401 })
  const text = typeof input?.text === "string" ? input.text.trim() : ""
  const share = text.length <= 4096 ? splitShare(text) : null
  if (!share) return Response.json({ error: "请粘贴分享链接、分享文案或 BV 号。" }, { status: 400 })
  const source = await expandShortLink(share.source)
  const known = byVideoSource.get(source.identity)
  let info: VideoInfo
  if (known) {
    info = {
      matched: known.id,
      platform: "B站",
      title: known.title,
      creator: known.creator!,
      duration: known.duration!,
      url: source.publicUrl,
    }
  } else {
    info = await fetchVideoInfo(source)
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
  if (!info.title) info.title = share.title
  if (!info.creator && share.creator) info.creator=share.creator
  return Response.json(info, { headers: { "Cache-Control": "no-store" } })
}