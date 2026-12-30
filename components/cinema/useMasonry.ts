import { useLayoutEffect, useRef } from "react"

export function arrangeCards(heights: number[], columns: number, gap: number, chronological = false) {
  const bottoms = Array<number>(columns).fill(0)
  function place(index: number, cursors: number[]) {
    const shortest = Math.min(...cursors)
    // Treat columns less than one gutter apart as level, filling from the left.
    const column = cursors.findIndex(y => y <= shortest + (chronological ? 0 : gap))
    const top = cursors[column]
    cursors[column] += heights[index] + gap
    return { index, column, top }
  }

  // Only revisit the end of the feed. Earlier cards stay in place as images load.
  const start = Math.max(0, heights.length - 2 * columns)
  const placed = []
  for (let i = 0; i < start; i++) placed.push(place(i, bottoms))

  const tail = heights.slice(start).map((_, i) => start + i)
  function pack(order: number[]) {
    const cursors = bottoms.slice()
    const positions = order.map(index => place(index, cursors))
    return { positions, height: Math.max(gap, ...cursors) - gap, right: cursors[columns - 1] }
  }

  const original = pack(tail)
  let best = original
  // A late portrait can strand a whole column. Try bringing it up by at most
  // one row, keeping the first pick and the relative order of all other cards.
  if (!chronological && heights.length > columns) {
    for (let from = tail.length - 1; from >= tail.length - columns; from--) {
      for (let to = from - 1; to >= Math.max(start ? 0 : 1, from - columns); to--) {
        if (heights[tail[from]] <= heights[tail[to]]) continue
        const order = tail.slice()
        const [card] = order.splice(from, 1)
        order.splice(to, 0, card)
        const candidate = pack(order)
        // Prefer an incomplete row at the right edge over a hole in the middle.
        if (candidate.height < best.height ||
            (candidate.height === best.height && candidate.right < best.right)) best = candidate
      }
    }
  }
  if (original.height - best.height < gap) best = original
  return { positions: placed.concat(best.positions), height: best.height }
}

export function useMasonry(enabled: boolean, items: readonly unknown[], chronological: boolean) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const wall = ref.current
    if (!enabled || !wall) return
    const cards = Array.from(wall.children) as HTMLElement[]

    const arrange = () => {
      const style = getComputedStyle(wall)
      const columns = Number(style.getPropertyValue("--columns"))
      const gap = parseFloat(style.rowGap)
      const { positions, height } = arrangeCards(cards.map(card => card.offsetHeight), columns, gap, chronological)
      for (const { index, column, top } of positions) {
        const card = cards[index]
        card.style.setProperty("--place", "1 / " + (column + 1))
        card.style.setProperty("--offset", top + "px")
      }
      wall.style.setProperty("--wall-height", height + "px")
    }

    arrange()
    const observer = new ResizeObserver(arrange)
    cards.forEach(card => observer.observe(card))
    return () => observer.disconnect()
  }, [enabled, items, chronological])
  return ref
}
