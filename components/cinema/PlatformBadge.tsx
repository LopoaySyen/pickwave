import type { ReactElement } from "react"
import type { Platform } from "@/lib/video"
import { useLocale } from "./locale"

// Small one-colour drawings, keyed by the original platform name in both languages.
const marks: Record<Platform, ReactElement> = {
  B站: <path d="m5 2 4 4m6-4-4 4M5 6h10q3 0 3 3v6q0 3-3 3H5q-3 0-3-3V9q0-3 3-3Zm2 5v2m6-2v2" />,
  抖音: <path d="M11 12.6a4.6 4.6 0 1 1-4.6-4.5M11 12.6 10.8 2q1.8 4.8 6.1 5.1" strokeWidth="3.3" />,
  小红书: <path d="M6 2.5h9q2 0 2 2v11q0 2-2 2H6q-2.5 0-2.5-2.5V5q0-2.5 2.5-2.5ZM2 7h3m-3 6h3m4-10v7l2.5-2 2.5 2V3" />,
  快手: <><circle cx="6" cy="5" r="3" /><circle cx="13" cy="5.5" r="2.2" /><path d="M4 10h8v7H4q-2 0-2-2v-3q0-2 2-2Zm8 3 5.8-3v7L12 14" /></>,
  视频号: <path d="M9 9C2 1 1 13 7 17c3 2 6-1 4-6C18 19 19 7 13 3c-3-2-6 1-4 6Zm0 0 2 2" strokeWidth="2.5" />,
  微博: <><path d="M3 10q5-8 7-5l-.3 2q6-2 4.6 1.7C22 12 13 18 7 17S1 12 3 10Zm10-8q5 0 5 5" /><ellipse cx="8.5" cy="12.4" rx="3" ry="2.1" /></>,
  西瓜视频: <path d="M2 6 17 3.5C21 18 4 21 2 6ZM3 9q8 7 13-2M7 7v.8m4-1.6V7" />,
  今日头条: <path d="M2.5 4 15 2.5l1.5 13q.3 2 1.7 1L6 18q-1.7 0-2-2ZM6 7l6-.8M7 11l5.5-.7M7 14l3-.4" />,
  AcFun: <path d="m2 17 6-14h4l6 14m-13-5 10-.3M2 4l1 2m15-2-1 2" strokeWidth="2.5" />,
  YouTube: <path fill="currentColor" fillRule="evenodd" stroke="none" d="M1 6Q1 3.5 4 3.3a56 56 0 0 1 12 0Q19 3.5 19 6v8q0 2.5-3 2.7a56 56 0 0 1-12 0Q1 16.5 1 14Zm7 .4v7.2l6-3.6Z" />,
  TikTok: <path d="M12 13.5a4.6 4.6 0 1 1-4.5-4.7M12 13.5V2q1 4 5.7 4.6M5 4v1M3 4.5h4" strokeWidth="2.8" />,
  Vimeo: <path d="m2 7 3-2q1.5-1 2 2l2.1 9C11 20 23 1 15 4l-2 1.2" strokeWidth="3.2" />,
  Instagram: <><rect x="2.3" y="2.3" width="15.4" height="15.4" rx="4.8" /><circle cx="10" cy="10" r="3.6" /><circle cx="14.6" cy="5.6" r="1.1" stroke="none" fill="currentColor" /></>,
  Facebook: <path d="M14 3q-6-1-5.7 5L8 18M4.5 10h9" strokeWidth="3.6" />,
  X: <path d="M2.5 3h4.7l10.3 14H13Zm14 0-5.4 6.4M3 17l5.6-6.3" />,
  腾讯视频: <path d="M4 4.5q0-3 3-1.8l10 5.8q2 1.5 0 3L7 17.3q-3 1.2-3-1.8ZM9 8l3 2-3 2Z" />,
  爱奇艺: <><rect x="1.6" y="3.1" width="16.8" height="13.8" rx="4" /><path d="M5.6 8v4.4m6.3-1.2 2.1 2.2" /><ellipse cx="11.4" cy="9.8" rx="2.6" ry="3" /></>,
  优酷: <path d="m4 4 7 6-7 6m8-11 5 5-5 5" strokeWidth="3" />,
  芒果TV: <path d="M4.5 16C-1 11 5 2 11 2s9 6 6 11q-1.7 3.6-4 3.4l.2-10L9 14 7.6 8 5 16" strokeWidth="2.3" />,
  搜狐视频: <path d="m2 4 5 2q3-1.4 6 0l5-2-1 7-7 6-7-6Zm4.5 6 .8.8m6.2-.8-.8.8M9 14h2" />,
  乐视视频: <path d="M5 2.5 3 15q0 2 2 2h9M9 4l8 4-8 4Z" strokeWidth="2.6" />,
  央视网: <><path d="M1.5 10q8.5-12 17 0-8.5 12-17 0Z" /><path d="M13 10a3 3 0 1 1-3-3" strokeWidth="2.7" /></>,
  "1905电影网": <path d="M2 9h16v8H4q-2 0-2-2Zm0 0L1.5 5l15-3 .8 4ZM6 4l3 3m2-4 3 3" />,
  豆瓣: <path d="M3 3h14M5 6.5h10V11H5ZM6 13l1.5 3.5M14 13l-1.5 3.5M2 17h16" />,
  Netflix: <path d="M5.5 17V3l9 14V3" strokeWidth="3.6" />,
  "Disney+": <path d="M2 6q5-6 12-2M6 9v8M3 9c12-3 13 8 1 8M16 6v5m-2.5-2.5h5" />,
  "Apple TV": <path fill="currentColor" stroke="none" d="M10 5c0-2.2 1.6-3.6 4-4q-.1 3.4-4 4Zm0 1C4 3 0 9 5 16.4c1.8 3.1 3 1 5.1 1s3.9 2.9 6.5-3.2c-3.2-1.7-3.5-5.3-.6-7.4Q14 4 10 6Z" />,
  "Prime Video": <path d="M7 2.8 14 7l-7 4Zm-5 11q7 6.3 15-.2M14 13l4-.4-.7 3.4" />,
  "HBO Max": <><circle cx="10" cy="10" r="7.6" /><circle cx="10" cy="10" r="3.3" strokeWidth="2.8" /></>,
  IMDb: <path d="M2 4h16v4q-3 2 0 4v4H2v-4q3-2 0-4Zm10 3v1m0 4v1" />,
  TMDB: <path d="M2.5 3h9a2.5 2.5 0 0 1 0 5h-9Zm15 9h-9a2.5 2.5 0 0 0 0 5h9Z" />,
  其他平台: <><circle cx="10" cy="10" r="8" /><path d="M2 10h16M10 2q-7 8 0 16 7-8 0-16Z" /></>,
}

export function PlatformMark({ platform, size = 14 }: { platform: string; size?: number }) {
  const icon = Object.hasOwn(marks, platform) ? marks[platform as Platform] : marks.其他平台
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true"
      fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      {icon}
    </svg>
  )
}

export function PlatformBadge({ platform }: { platform: string }) {
  const { label } = useLocale()
  const name = label(platform)
  return (
    <span className="cover-platform" title={name}>
      <PlatformMark platform={platform} />
      <span>{name}</span>
    </span>
  )
}
