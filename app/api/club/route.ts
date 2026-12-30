import { applyChange, board, ClubError, cookie, viewer, watchIndex } from "@/lib/club-server"

export const dynamic = "force-dynamic"

function json(value: unknown, status = 200, session?: string) {
  const headers = new Headers({ "Cache-Control": "no-store" })
  if (session) headers.set("Set-Cookie", session)
  return Response.json(value, { status, headers })
}

function failed(error: unknown) {
  if (error instanceof ClubError) return json({ error: error.message }, error.status)
  console.error("节目单请求失败", error)
  return json({ error: "暂时无法读取节目单，请稍后重试。" }, 500)
}

export async function GET(request: Request) {
  try {
    const user = await viewer(request)
    if (new URL(request.url).searchParams.get("view") === "watch")
      return json({ data: await watchIndex(user) })
    return json({ data: await board(user) })
  } catch (error) {
    return failed(error)
  }
}

export async function POST(request: Request) {
  try {
    if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
      throw new ClubError("请求格式不正确。")
    const input = await request.json().catch(() => null) as Record<string, unknown> | null
    if (!input || typeof input !== "object") throw new ClubError("请检查填写的信息。")
    const { user, id, session, changed } = await applyChange(request, input)
    if (input.action === "watched" && input.existingOnly === true) return json({ changed })
    return json(
      { data: await board(user), id, changed },
      200,
      session === undefined ? undefined : cookie(request, session),
    )
  } catch (error) {
    return failed(error)
  }
}
