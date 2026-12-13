import { useEffect, useReducer } from 'react'
import index from 'virtual:tiles'

const loaded = new Map()
let tiles = []

export function covers(x, y) {
  return index.some(([tx, ty]) => tx === Math.floor(x) && ty === Math.floor(y))
}

export function useTiles(cx, cy, z, w, h) {
  const [, redraw] = useReducer((v) => v + 1, 0)
  const left = Math.floor(cx - w / (2 * z)),
    right = Math.floor(cx + w / (2 * z))
  const top = Math.floor(cy - h / (2 * z)),
    bottom = Math.floor(cy + h / (2 * z))
  const enabled = w > 0 && h > 0 && z > 0
  useEffect(() => {
    if (!enabled) return
    let active = true
    for (const [x, y, load] of index) {
      if (x < left || x > right || y < top || y > bottom) continue
      const key = x + '/' + y
      if (loaded.has(key)) continue
      load()
        .then(({ default: data }) => {
          if (!loaded.has(key)) {
            const paths = Object.entries(data).map(([name, path]) => [name, new Path2D(path)])
            loaded.set(key, [x, y, Object.fromEntries(paths)])
            tiles = [...loaded.values()]
          }
          if (active) redraw()
        })
        .catch(() => {
          // Leave pins and route controls usable. Re-entering this area retries the tile.
        })
    }
    return () => {
      active = false
    }
  }, [enabled, left, right, top, bottom])
  return tiles
}
