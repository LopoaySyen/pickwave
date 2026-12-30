import { parseSource, type Source } from "./video"
export const KINDS = ["自媒体", "电影", "剧集", "动画", "综艺", "纪录片", "其他"] as const
export type Kind = (typeof KINDS)[number]
export type Show = {
  id: string
  title: string
  kind: Kind
  year: number
  poster: string
  description?: string
  creator?: string
  platform?: string
  duration?: number
  publicUrl?: string
}
export type Entry = Show & { votes: number; recent: number; publicNotes?: string[] }
export type Me = { name: string }
export type ClubMember = { name: string; role: "owner" | "admin" | "member" }
export type Club = {
  id: string
  name: string
  code: string
  owner: number
  admin: number
  memberLimit: number | null
  joinOpen: number
  members: ClubMember[]
}
export function joinStatus(club: Club) {
  if (!club.joinOpen) return "已暂停加入"
  if (club.memberLimit && club.members.length >= club.memberLimit) return "人数已满"
  return ""
}
export type RecordItem = { id: string; watched: number; saved: number; changed: number }
export type Share = { id: string; name: string; club: string; note: string; url: string; created: number }
export type ShareScope = "all" | "selected"
export type Distribution = { scope: ShareScope; groups: string[] }
export type Pick = {
  id: string
  note: string
  publishNote: number
  url: string
  publicUrl?: string
  created: number
  scope: ShareScope
}
export type Board = {
  user: Me | null
  shows: Entry[]
  people: number
  clubs: Club[]
  shares: Share[]
  picks: Pick[]
  library: RecordItem[]
}
export const emptyBoard: Board = {
  user: null,
  shows: [],
  people: 0,
  clubs: [],
  shares: [],
  picks: [],
  library: [],
}
export const normalize = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s《》〈〉「」“”·:：\-—]/g, "")
export const tidy = (s: string) =>
  s
    .trim()
    .replace(/^《(.+)》$/u, "$1")
    .replace(/\s+/g, " ")
    .trim()

// Reference metadata enriches existing entries without seeding the list.
const filmCatalog: Array<[string, string, Kind, number, string]> = [
  [
    "157336",
    "星际穿越",
    "电影",
    2014,
    "一艘飞船穿过虫洞，一个父亲想要回家。留一整晚给宇宙，也留几分钟给片尾的音乐。",
  ],
  [
    "129",
    "千与千寻",
    "动画",
    2001,
    "误入神灵世界的千寻，在汤屋里找回了自己的名字。那趟开往远方的水上列车，值得再坐一次。",
  ],
  [
    "long",
    "漫长的季节",
    "剧集",
    2023,
    "一桩旧案，把三个东北老伙计拉回了二十年前的秋天。前面一起笑，后面一起沉默。",
  ],
  [
    "354912",
    "寻梦环游记",
    "动画",
    2017,
    "小米格抱着吉他闯进了亡灵世界。适合和家人一起看，记得在沙发旁边放一包纸巾。",
  ],
  ["37165", "楚门的世界", "电影", 1998, "如果你每天打招呼的邻居都拿着剧本呢？楚门决定沿着海平线去找答案。"],
  [
    "313369",
    "爱乐之城",
    "电影",
    2016,
    "想当演员的女孩和热爱爵士的钢琴师，在洛杉矶相遇。有关梦想，也有关人生的另一种可能。",
  ],
  [
    "happy",
    "快乐再出发",
    "综艺",
    2022,
    "几个认识了很多年的老朋友，带着吉他出发。看他们互相拆台，也听他们认真唱歌。",
  ],
  ["10681", "机器人总动员", "动画", 2008, "孤单的瓦力每天清理地球上的垃圾，直到有一天，伊娃从天而降。"],
  ["490132", "绿皮书", "电影", 2018, "一次跨越美国南部的巡演，让钢琴家和司机逐渐听懂对方。"],
  [
    "stranger",
    "怪奇物语",
    "剧集",
    2016,
    "小镇男孩离奇失踪，一群骑自行车的伙伴和一个神秘女孩，闯进了另一个世界。",
  ],
  ["515042", "徒手攀岩", "纪录片", 2018, "一面近乎垂直的岩壁，一次攀登。镜头也转向了在山下等待的人。"],
  ["14160", "飞屋环游记", "动画", 2009, "无数气球带着一栋小屋起飞，一老一小意外成为了探险搭档。"],
  ["842675", "流浪地球2", "电影", 2023, "太阳危机来临时，人类选择带着家园踏上旅途。"],
  ["508442", "心灵奇旅", "动画", 2020, "爵士乐手乔遇见灵魂二十二号后，开始留意生活里不起眼的瞬间。"],
  ["10997", "霸王别姬", "电影", 1993, "戏台上是霸王和虞姬，戏台下是两位京剧演员辗转半生的命运。"],
  [
    "27205",
    "盗梦空间",
    "电影",
    2010,
    "一次层层深入的梦境任务。适合看完之后，大家围着桌子争论最后那个陀螺。",
  ],
  [
    "1160164",
    "泰勒·斯威夫特：时代巡回演唱会",
    "其他",
    2023,
    "把客厅变成演唱会现场，和朋友一起重温不同年代的舞台。",
  ],
  ["10376", "海上钢琴师", "电影", 1998, "一位从未上岸的钢琴师，把一生都交给了往返大洋的邮轮。"],
  ["269149", "疯狂动物城", "动画", 2016, "兔子警官和狐狸搭档，追查动物城接连发生的失踪案。"],
  ["682110", "我的章鱼老师", "纪录片", 2020, "南非海岸的海藻森林里，一位潜水者和一只章鱼逐渐熟悉了彼此。"],
  ["47423", "纵横四海", "电影", 1991, "三位从小一同长大的神偷卷入一场名画骗局。"],
  ["1022789", "头脑特工队2", "动画", 2024, "青春期到了，莱莉脑海里的情绪控制台迎来一批新同事。"],
  ["378064", "声之形", "动画", 2016, "一位少年试着向曾经被自己伤害的同学道歉，重新学习如何与人相处。"],
  [
    "12477",
    "萤火虫之墓",
    "动画",
    1988,
    "战火中的兄妹试着守住最后的日常。故事很沉重，适合留一段安静的时间慢慢看。",
  ],
]
const videoCatalog: Array<[string, string, string, number]> = [
  ["BV1Tw411e7Mq", "在世界尽头的冰岛，寻找世界上最孤独的房子！", "Linksphotograph", 1714],
  ["BV1W14y1b7Mq", "【何同学】我做了一个自己打字的键盘...", "老师好我叫何同学", 537],
  ["BV1CZ4y127YD", "小县城街头夜宵摊，个个都有拿手小吃！", "盗月社食遇记", 794],
  ["BV1Ec411z7j2", "我们买了一颗国产卫星。", "影视飓风", 818],
  ["BV1GH4y1p7vE", "【毕导】为什么你的耳朵能听出冷水和热水的区别？", "毕导", 816],
  ["BV1Ys411a7wq", "自制棉花糖＋热巧克力，圣诞必备", "绵羊料理", 306],
  ["BV1Pe4y1k7NJ", "那天，我们一起看了12道彩虹", "Linksphotograph", 348],
  ["BV1Sk4y1471G", "【何同学】我们做了一台中文打字机...", "老师好我叫何同学", 570],
]

const videos: Entry[] = videoCatalog.map(([id, title, creator, duration]) => ({
  id,
  title,
  creator,
  duration,
  votes: 0,
  kind: "自媒体",
  platform: "B站",
  year: 0,
  poster: "",
  publicUrl: "https://www.bilibili.com/video/" + id + "/",
  recent: 0,
}))

const films: Entry[] = filmCatalog.map(([id, title, kind, year, description]) => ({
  id,
  title,
  kind,
  year,
  votes: 0,
  description,
  poster: "",
  recent: 0,
}))
export const catalog = [...videos, ...films]
export const byId = new Map(catalog.map((p) => [p.id, p]))
export const byVideoSource = new Map(videos.map((show) => [parseSource(show.publicUrl!)!.identity, show]))
export const videoKey = (source: Source | null, title: string, creator: string, platform: string) =>
  source ? "video:" + source.identity : JSON.stringify([normalize(title), normalize(creator), platform])

export function combine(data: Board) {
  const all = new Map<string, Entry>()
  for (const show of data.shows) {
    const metadata = byId.get(show.id)
    all.set(show.id, {
      ...metadata,
      ...show,
      publicUrl: show.publicUrl || metadata?.publicUrl,
    })
  }
  return all
}

// Saved and watched items can remain in a private library after the last vote is withdrawn.
export function recommendedEntries(all: Map<string, Entry>) {
  return [...all.values()].filter(entry => entry.votes > 0)
}

// Rank only visible picks. Newest-first changes their display order, not the badges.
export function rankPicks(visible: (Entry & { groupCount?: number })[], newestFirst = false) {
  const items = [...visible].sort((a, b) =>
    b.votes - a.votes || (b.groupCount ?? 0) - (a.groupCount ?? 0) || b.recent - a.recent,
  )
  const top = items.slice(0, 3)
  if (newestFirst) items.sort((a, b) => b.recent - a.recent)
  return { items, top }
}

export function forClubs(shares: Share[], all: Map<string, Entry>, clubs: Set<string>) {
  const programs = new Map<string, { voters: Set<string>; groups: Set<string>; recent: number }>()
  for (const share of shares) {
    if (!clubs.has(share.club)) continue
    const item = programs.get(share.id) || {
      voters: new Set<string>(),
      groups: new Set<string>(),
      recent: 0,
    }
    item.groups.add(share.club)
    item.voters.add(share.name)
    item.recent = Math.max(item.recent, share.created)
    programs.set(share.id, item)
  }
  return Array.from(programs, ([id, item]) => ({
    ...all.get(id)!,
    votes: item.voters.size,
    recent: item.recent,
    groupCount: item.groups.size,
  }))
}
