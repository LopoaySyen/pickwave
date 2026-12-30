import type { Kind } from "./shows"
import { readDuration, type Source } from "./video"

type Fields = Record<string, string>

function addStructured(fields: Fields, raw: string) {
  try {
    const data = JSON.parse(raw)
    const entries = Array.isArray(data) ? data : data?.["@graph"] || [data]
    const crumbs = entries.find((x: Fields) => x?.["@type"] === "BreadcrumbList")
    if (Array.isArray(crumbs?.itemListElement))
      fields.breadcrumb = crumbs.itemListElement[1]?.item?.name || crumbs.itemListElement[1]?.name || ""
    const item = entries.find((x: Fields) => /^(Movie|TVSeries|TVEpisode|TVSeason|VideoObject|TVShow|SocialMediaPosting)$/.test(x?.["@type"]))
    if (!item) return
    const author = Array.isArray(item.author) ? item.author[0] : item.author
    const image = item.thumbnailUrl || item.image
    const values = {
      type: item["@type"], name: item.partOfSeries?.name || item.name || item.headline,
      author: author?.name || author, duration: item.duration,
      image: Array.isArray(image) ? image[0] : image?.url || image,
      date: /^(Movie|TVSeries|TVShow)$/.test(item["@type"]) ? item.datePublished : undefined, genre: Array.isArray(item.genre) ? item.genre.join(" ") : item.genre,
    }
    for (const [k, v] of Object.entries(values)) if (typeof v === "string" && v) fields[k] ||= v
  } catch {
    // Incomplete or invalid JSON-LD doesn't invalidate the page's other metadata.
  }
}

// Stream just the start of the public page, without running scripts or loading any subresources.
export async function readPage(response: Response) {
  const fields: Fields = Object.create(null)
  let title = "", json = ""
  const parsed = new HTMLRewriter()
    .on("head title", { text(t) { title += t.text } })
    .on("meta", {
      element(el) {
        const key = el.getAttribute("property") || el.getAttribute("name") || el.getAttribute("itemprop")
        const value = el.getAttribute("content")?.trim()
        if (key && value) fields[key.toLowerCase()] ||= value
      },
    })
    .on('script[type="application/ld+json"]', {
      element(el) {
        json = ""
        el.onEndTag(() => addStructured(fields, json))
      },
      text(t) { json += t.text },
    })
    .transform(response)
  const reader = parsed.body!.getReader()
  try {
    let bytes = 0
    while (bytes < 1310720) {
      const chunk = await reader.read()
      if (chunk.done) break
      bytes += chunk.value.byteLength
    }
  } finally {
    await reader.cancel()
  }
  fields.pageTitle = title.trim()
  return fields
}

function clean(text = "") {
  return text.replace(/&(#\d+|#x[\da-f]+|amp|quot|apos|lt|gt|nbsp);/gi, (_, code: string) => {
    if (code.startsWith("#")) {
      const n = Number(code.slice(1).replace(/^x/i, "0x"))
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ""
    }
    return ({amp:"&", quot:'"', apos:"'", lt:"<", gt:">", nbsp:" "} as Fields)[code]
  }).replace(/\s+/g, " ").trim()
}

export function mediaKind(text: string): Kind | undefined {
  if (/纪录片|documentary/i.test(text)) return "纪录片"
  if (/综艺|真人秀|variety show/i.test(text)) return "综艺"
  if (/国创|番剧|动画|动漫|animation|anime\b/i.test(text)) return "动画"
  if (/连续剧|电视剧|剧集|网剧|第\s*\d+\s*集|TVSeries|TVEpisode|TVSeason|TVShow|video\.tv_show|video\.episode/i.test(text)) return "剧集"
  if (/电影|\bmovie\b/i.test(text)) return "电影"
}

function duration(text = "") {
  if (/^\d+$/.test(text)) return Number(text)
  const time = text.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i)
  if (time) return Number(time[1] || 0) * 3600 + Number(time[2] || 0) * 60 + Number(time[3] || 0)
  return Math.max(0, readDuration(text))
}

export function pageInfo(source: Source, fields: Fields) {
  const pageTitle = clean(fields.pageTitle)
  const type = [fields.type, fields["og:type"]].join(" ")
  const structured = mediaKind(type)
  const film = structured || (source.kind && source.kind !== "自媒体")
  // A creator's review or trailer mentioning a film is still a creator post.
  const kind = film ? mediaKind([fields.genre, fields.breadcrumb, fields["video:tag"], pageTitle, type].join(" ")) || source.kind : source.kind
  const raw = clean(fields["og:title"] || fields["twitter:title"] || fields.name || pageTitle)
  let title = raw.replace(/\s*[-_–—|｜]\s*(?:腾讯视频|爱奇艺|优酷|芒果TV|MangoTV|YouTube|TikTok|抖音|快手|小红书|西瓜视频|微博|Netflix|Disney\+|Apple TV|Prime Video|The Movie Database|IMDb|哔哩哔哩|bilibili|搜狐视频|央视网|CCTV).*$/i, "")
    .replace(/\s*[（(]豆瓣[）)]$/, "").trim()
  if (film) title = title
    .replace(/^Watch\s+/i, "")
    .replace(/[-_](?:电影|电视剧|综艺|动漫|国创|番剧|纪录片|全集|高清|免费|完整版|在线观看).*$/, "")
    .replace(/\s*(?:第\s*\d+\s*集.*|[（(](?:(?:TV Series|TV Mini Series)\s+)?(?:19|20)\d\d.*[）)].*)$/i, "").trim()
  const unavailable = /你访问的页面不见了|页面不存在|内容不存在|内容已删除|视频已下架|请完成安全验证|page not found|video unavailable|未找到该页面/i.test(raw)
  if (unavailable || title === source.platform || /^(YouTube|TikTok|Facebook|Instagram|X|Weibo|Vimeo|MangoTV|Netflix|iQIYI|Youku|哔哩哔哩|新浪微博|微博国际版|小红书|腾讯视频)$/i.test(title) || /^(?:登录|请登录|安全验证|验证码|页面错误|访问受限|出错了|访问异常|拒绝访问|系统错误|Just a moment|Access Denied|Sign in|Log in|Captcha|Attention Required|404\b|403\b|Error\b|微信公众平台|爱奇艺-在线视频网站|哔哩哔哩_bilibili|抖音[ -]记录美好生活|小红书 - 你的生活兴趣社区)/i.test(raw)) title = ""
  // VideoObject dates often describe an upload, not the original film or season.
  const date = fields.date || (fields.type !== "VideoObject" && kind !== "剧集"
    ? fields["video:release_date"] || fields["og:video:release_date"] : undefined)
  const year = film && title && (date?.match(/^(?:19|20)\d\d/)?.[0] || pageTitle.match(/[（(]((?:19|20)\d\d)[）)]/)?.[1])
  const seconds = duration(fields.duration || fields["video:duration"] || fields["og:video:duration"])
  return {
    kind, title: title.slice(0, 200), year: year ? Number(year) : undefined,
    creator: !title || film ? "" : clean(fields.author || fields["og:video:actor"] || fields["twitter:creator"]).slice(0, 64),
    duration: title && seconds <= 604800 ? seconds : 0,
    image: title ? clean(fields["og:image"] || fields["twitter:image"] || fields.image) : "",
  }
}
