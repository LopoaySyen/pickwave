import type { Metadata } from "next"
import "./globals.css"
import "./video.css"
import "./sharing.css"
import "./home.css"
import "./groups.css"
import "./english.css"
import "./cards.css"
import "./extension.css"

export const metadata: Metadata = {
  title: "同频放映室 Pickwave · 今晚看点啥？",
  description: "群友精选，同频相遇。从短视频到电影和剧集，和朋友一起攒节目单。自动合并各群推荐，可随时显示或隐藏已看内容。",
  icons: { icon: "/favicon.svg" },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  )
}
