// Run with node --import tsx --test tests/recommendations.test.mjs
import test from "node:test"
import assert from "node:assert/strict"
import { matchesRuntime } from "../lib/video.ts"
import { byId, combine, emptyBoard, rankPicks, recommendedEntries } from "../lib/shows.ts"

test("runtime filters include exactly an hour in both ranges and skip unknown durations", () => {
  const seconds = [undefined, 0, 1, 3599, 3600, 3601, 7400]
  const matching = limit => seconds.filter(value => matchesRuntime(value, limit))
  assert.deepEqual(matching(0), seconds)
  assert.deepEqual(matching(15), [1])
  assert.deepEqual(matching(60), [1, 3599, 3600])
  assert.deepEqual(matching("60+"), [3600, 3601, 7400])
})

test("a fresh site has no suggested videos or films", () => {
  assert.equal(combine(emptyBoard).size, 0)
  assert.deepEqual(recommendedEntries(combine(emptyBoard)), [])
})

test("rank visible picks by votes, breaking ties by recency even when browsing newest first", () => {
  const picks = [
    { id: "new", votes: 1, recent: 9 },
    { id: "old", votes: 3, recent: 2 },
    { id: "popular", votes: 5, recent: 1 },
    { id: "tie", votes: 3, recent: 6 },
  ]
  const ids = items => items.map(item => item.id)
  const { items, top } = rankPicks(picks, true)
  assert.deepEqual(ids(items), ["new", "tie", "old", "popular"])
  assert.deepEqual(ids(top), ["popular", "tie", "old"])
  assert.deepEqual(ids(rankPicks(picks.filter(p => p.id !== "popular")).top), ["tie", "old", "new"])
  assert.deepEqual(ids(rankPicks(picks.slice(0, 2)).top), ["old", "new"])
  assert.deepEqual(ids(rankPicks(picks.slice(0, 1)).top), ["new"])
  assert.deepEqual(rankPicks([]).top, [])
})

test("private picks count people first and use group reach to break a tie", () => {
  const picks = [
    { id: "one", votes: 2, groupCount: 1, recent: 20 },
    { id: "both", votes: 2, groupCount: 2, recent: 10 },
    { id: "popular", votes: 3, groupCount: 1, recent: 1 },
  ]
  const { items, top } = rankPicks(picks, true)
  assert.deepEqual(items.map(p => p.id), ["one", "both", "popular"])
  assert.deepEqual(top.map(p => p.id), ["popular", "both", "one"])
})

test("only active recommendations appear, including user-added titles", () => {
  const video = { ...byId.get("BV1Tw411e7Mq"), votes: 1 }
  const original = { id: "own", title: "用户的短片", kind: "其他", year: 0, votes: 2, recent: 1, poster: "" }
  const entries = combine({ ...emptyBoard, shows: [original, video] })
  assert.deepEqual(recommendedEntries(entries).map(p => p.id), ["own", video.id])
  assert.equal(entries.get(video.id).creator, "Linksphotograph")
})

test("withdrawn picks can stay in a personal library without appearing in search", () => {
  const film = { ...byId.get("157336"), votes: 0 }
  const entries = combine({ ...emptyBoard, shows: [film], library: [
    { id: film.id, saved: 1, watched: 1, changed: 123 },
  ] })
  assert.deepEqual(recommendedEntries(entries), [])
  assert.equal(entries.get(film.id).title, "星际穿越")
})
