import { database } from "@/lib/club-server"
import { Buffer } from "node:buffer"

export const dynamic = "force-dynamic"
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const result = await database()
    .prepare("SELECT cover FROM programs WHERE id=?")
    .bind(id)
    .first<{ cover: string | null }>()
  if (!result?.cover) return new Response("没有封面", { status: 404 })
  const [type, base64] = result.cover.split(",")
  return new Response(new Uint8Array(Buffer.from(base64, "base64")), {
    headers: { "content-type": type.slice(5, -7), "cache-control": "public, max-age=86400" },
  })
}