import { headers } from "next/headers"
import { board, viewer } from "@/lib/club-server"
import Cinema from "@/components/cinema/Cinema"

export const dynamic = "force-dynamic"

type Props = { searchParams: Promise<{ lang?: string }> }

async function languageFor({ searchParams }: Props) {
  const { lang } = await searchParams
  if (lang === "en" || lang === "zh") return lang
  const cookie = (await headers()).get("cookie") || ""
  return /(?:^|;\s*)pw_lang=en(?:;|$)/.test(cookie) ? "en" : "zh"
}

export async function generateMetadata(props: Props) {
  const robots = "noindex, nofollow"
  if ((await languageFor(props)) === "en") return {
    robots,
    title: "Pickwave · What’s on tonight?",
    description: "See what your friends recommend, from creator videos to films and series. Pickwave combines your groups’ picks and lets you show or hide watched titles.",
  }
  return { robots }
}

export default async function Home(props: Props) {
  const user = await viewer({ headers: await headers() })
  return <Cinema initial={await board(user)} language={await languageFor(props)} />
}
