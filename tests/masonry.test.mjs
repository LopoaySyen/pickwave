// Run with node --import tsx --test tests/masonry.test.mjs
import test from "node:test"
import assert from "node:assert/strict"
import { arrangeCards } from "../components/cinema/useMasonry.ts"

// Five landscape thumbnails and a portrait from a short, filtered group feed.
const heights = [318, 318, 293, 318, 321, 534]

test("a late poster can take a first-row slot without changing its ranking", () => {
  const wall = arrangeCards(heights, 4, 34)
  const newest = arrangeCards(heights, 4, 34, true)
  assert.ok(wall.height < newest.height)
  assert.equal(wall.positions.find(p => p.index === 5).top, 0)
  assert.deepEqual(newest.positions.map(p => p.index), [0, 1, 2, 3, 4, 5])
})

test("the layout covers each card once and keeps the gutter on resize and filtering", () => {
  for (const columns of [2, 3, 4]) {
    for (const cards of [[], [280], heights, [...heights, ...heights]]) {
      const { positions, height } = arrangeCards(cards, columns, 30)
      const bottoms = Array(columns).fill(0)
      assert.deepEqual(positions.map(p => p.index).sort((a, b) => a - b), cards.map((_, i) => i))
      for (const { index, column, top } of positions) {
        assert.equal(top, bottoms[column] ? bottoms[column] + 30 : 0)
        bottoms[column] = top + cards[index]
      }
      assert.equal(Math.max(...bottoms), height)
    }
  }
})
