// Run with node --import tsx --test tests/link-preview.test.mjs
import test from "node:test"
import assert from "node:assert/strict"
import { parseSource, preferredPublicUrl, splitShare } from "../lib/video.ts"
import { pageInfo } from "../lib/page-preview.ts"
import { expandShortLink, fetchVideoInfo } from "../lib/video-server.ts"
import { biliInfo } from "../lib/bili.ts"

test("one input accepts shares, pasted IDs and platform URLs", () => {
  const video = parseSource("BV1Hh2EzoEXM")
  assert.equal(video.identity, parseSource("https://www.bilibili.com/video/BV1Hh2EzoEXM/?spm_id_from=333").identity)
  assert.notEqual(video.identity, parseSource("BV1Hh2EzoEXM?p=2").identity)
  assert.equal(parseSource("youtu.be/jNQXAC9IVRw").identity, parseSource("https://www.youtube.com/shorts/jNQXAC9IVRw").identity)
  const post = splitShare("3.21 复制打开抖音，看看【小林的作品】电影《流浪地球》解说 https://v.douyin.com/abcdef/ 复制此链接")
  assert.deepEqual([post.title, post.creator, post.source.kind], ["电影《流浪地球》解说", "小林", "自媒体"])
  const note = splitShare("海边日落 - 夏天 | 小红书 https://xhslink.com/a/123。")
  assert.deepEqual([note.title, note.creator, note.source.url], ["海边日落", "夏天", "https://xhslink.com/a/123"])
  for (const url of ["v.kuaishou.com/abc", "channels.weixin.qq.com/a", "weibo.com/1/abc",
    "www.ixigua.com/123", "www.tiktok.com/@pick/video/42", "instagram.com/reel/123", "vimeo.com/42"]) {
    assert.equal(parseSource(url).kind, "自媒体", url)
  }
})

test("streaming pages switch to Film & TV even without metadata", () => {
  for (const url of ["v.qq.com/x/cover/a.html", "www.iqiyi.com/v_a.html", "v.youku.com/v_show/id_a.html",
    "www.mgtv.com/b/1/2.html", "movie.douban.com/subject/123/", "www.bilibili.com/bangumi/play/ss1",
    "www.imdb.com/title/tt123/", "www.netflix.com/title/123", "tv.apple.com/us/movie/foo", "www.disneyplus.com/series/foo"]) {
    const kind = parseSource(url).kind
    assert.ok(kind && kind !== "自媒体", url)
  }
  assert.equal(splitShare("我在腾讯视频看《漫长的季节》 https://v.qq.com/x/cover/show.html").title, "漫长的季节")
  const video = parseSource("BV1Hh2EzoEXM")
  const info = biliInfo(video, {bvid: video.bv, owner: {name: "作者"}, title:"测试", tname:"番剧",
    redirect_url:"https://www.bilibili.com/bangumi/play/ep123"})
  assert.equal(info.kind, "动画")
})

test("page metadata identifies series and films, ignoring error pages and reviews", () => {
  const show = pageInfo(parseSource("www.iqiyi.com/v_a.html"), {pageTitle: "春天 第8集 大结局-电视剧-爱奇艺", type: "VideoObject", "video:release_date":"2018-03-26"})
  assert.deepEqual([show.kind, show.title], ["剧集", "春天"])
  assert.equal(show.year, undefined)
  const doc = pageInfo(parseSource("movie.douban.com/subject/123/"), {
    "og:title": "海洋 (豆瓣)", "og:type": "video.movie", genre:"纪录片", date:"2024-02-03",
  })
  assert.deepEqual([doc.title, doc.kind, doc.year], ["海洋", "纪录片", 2024])
  const post = pageInfo(parseSource("www.douyin.com/video/123"), {pageTitle:"电影里的彩蛋 - 抖音",duration:"PT1M5S"})
  assert.deepEqual([post.kind,post.duration], ["自媒体",65])
  assert.equal(pageInfo(parseSource("www.xiaohongshu.com/explore/123"), {pageTitle:"小红书 - 你访问的页面不见了"}).title,"")
})

test("unrecognized links use manual entry and redirects stay on supported sites", async t => {
  const mock = t.mock.method(globalThis, "fetch", async () => Response.redirect("https://example.org/outside"))
  const other = await fetchVideoInfo(parseSource("https://example.org/pick"))
  assert.equal(other.kind, undefined)
  assert.equal(mock.mock.callCount(), 0)
  const short = parseSource("https://v.douyin.com/abc/")
  assert.equal(await expandShortLink(short), short)
  assert.equal(mock.mock.callCount(), 1)
  mock.mock.mockImplementation(async () => Response.redirect("https://www.bilibili.com/bangumi/play/ep123"))
  assert.equal((await expandShortLink(parseSource("https://b23.tv/test"))).kind, "其他")
})

test("public watch links keep only the content ID and required playback fields", () => {
  for (const [shared,clean] of [
    ["https://www.bilibili.com/video/BV1Hh2EzoEXM/?spm_id_from=1&vd_source=secret&p=2", "https://www.bilibili.com/video/BV1Hh2EzoEXM/?p=2"],
    ["https://youtu.be/jNQXAC9IVRw?si=secret", "https://www.youtube.com/watch?v=jNQXAC9IVRw"],
    ["https://www.douyin.com/video/1234?sec_user_id=secret", "https://www.douyin.com/video/1234"],
    ["https://www.xiaohongshu.com/explore/abc123?xsec_token=secret", "https://www.xiaohongshu.com/explore/abc123"],
    ["https://v.qq.com/x/cover/show/ep1.html?share=secret#personal", "https://v.qq.com/x/cover/show/ep1.html"],
    ["https://www.iqiyi.com/v_1yzsojq1cg8.html?utm_source=secret", "https://www.iqiyi.com/v_1yzsojq1cg8.html"],
    ["https://v.youku.com/v_show/id_XMzcxNTk3NTc2.html?share_token=secret", "https://v.youku.com/v_show/id_XMzcxNTk3NTc2.html"],
    ["https://w.mgtv.com/h/822501/24776205.html?lang=zh-cn", "https://w.mgtv.com/h/822501/24776205.html"],
    ["https://www.bilibili.com/bangumi/play/ss1733?from=secret", "https://www.bilibili.com/bangumi/play/ss1733"],
    ["https://www.netflix.com/title/80057281?trackId=secret", "https://www.netflix.com/title/80057281"],
  ]) {
    const source = parseSource(shared)
    assert.equal(source.publicUrl, clean)
    assert.equal(source.url, shared)
  }
})

test("unresolved short links, personal pages and unknown URLs are not published", () => {
  for (const url of ["https://b23.tv/short", "https://v.douyin.com/short", "https://t.cn/abc",
    "https://example.org/private/abc?ticket=secret", "https://www.douyin.com/user/user-id",
    "https://v.qq.com/login?token=secret", "https://www.youtube.com/playlist?list=secret"]) {
    assert.equal(parseSource(url).publicUrl, "", url)
  }
})

test("a streaming link takes priority over a film listing on the public board", () => {
  const listing = "https://movie.douban.com/subject/123/"
  const stream = "https://v.qq.com/x/cover/show/ep1.html"
  assert.equal(preferredPublicUrl([listing, stream]), stream)
  assert.equal(preferredPublicUrl([listing]), listing)
  assert.equal(preferredPublicUrl([]), "")
})
