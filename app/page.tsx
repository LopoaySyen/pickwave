import { headers } from "next/headers"
import { board, viewer } from "@/lib/club-server"
import Cinema from "@/components/cinema/Cinema"

export const dynamic = "force-dynamic"

export default async function Home() {
  const user = await viewer({ headers: await headers() })
  return <Cinema initial={await board(user)} />
}
