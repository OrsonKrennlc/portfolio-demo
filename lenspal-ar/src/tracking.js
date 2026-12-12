import { useEffect, useState } from 'react'

// Local contrast matching on a reduced viewfinder image. Track the median shift of
// reliable patches as one body so individual markers cannot drift apart.
export function track(reference, current, w, h, origin, previous) {
  const candidates = []
  for (const [px, py] of origin) {
    const x = Math.round(px),
      y = Math.round(py)
    if (x < 8 || x > w - 9 || y < 8 || y > h - 9) continue
    let lo = 255,
      hi = 0
    const offsets = []
    for (let j = -8; j <= 8; j += 2)
      for (let i = -8; i <= 8; i += 2) {
        const p = (y + j) * w + x + i
        offsets.push(p)
        lo = Math.min(lo, reference[p])
        hi = Math.max(hi, reference[p])
      }
    if (hi - lo < 25) continue
    let best = Infinity,
      vector = null
    for (let dy = previous[1] - 10; dy <= previous[1] + 10; dy++)
      for (let dx = previous[0] - 10; dx <= previous[0] + 10; dx++) {
        if (x + dx < 8 || x + dx > w - 9 || y + dy < 8 || y + dy > h - 9) continue
        const shift = dy * w + dx
        let error = Math.abs(dx - previous[0]) + Math.abs(dy - previous[1])
        for (const index of offsets) {
          error += Math.abs(reference[index] - current[index + shift])
          if (error >= best) break
        }
        if (error < best) {
          best = error
          vector = [dx, dy]
        }
      }
    if (vector && best / offsets.length < 25) candidates.push(vector)
  }
  if (!candidates.length) return null
  const median = (i) => candidates.map((d) => d[i]).sort((a, b) => a - b)[Math.floor(candidates.length / 2)]
  return [median(0), median(1)]
}
export function usePinTracking(feed, enabled, pins) {
  const [state, set] = useState({ points: pins, lost: false })
  useEffect(() => {
    const video = feed.current
    if (!enabled || !video || pins.length !== 4) {
      set({ points: pins, lost: false })
      return
    }
    const cv = document.createElement('canvas'),
      ctx = cv.getContext('2d', { willReadFrequently: true })
    const w = (cv.width = 205),
      h = (cv.height = Math.round(video.clientHeight / 2))
    const original = pins.map(([x, y]) => [x / 2, y / 2])
    let reference,
      previous = [0, 0],
      lost = 0
    function sample() {
      if (video.readyState < 2 || document.hidden) return
      const iw = video.videoWidth,
        ih = video.videoHeight,
        k = Math.max(w / iw, h / ih)
      ctx.drawImage(video, (w - iw * k) / 2, (h - ih * k) / 2, iw * k, ih * k)
      const rgba = ctx.getImageData(0, 0, w, h).data
      const gray = new Uint8Array(w * h)
      for (let i = 0; i < gray.length; i++)
        gray[i] = (rgba[4 * i] + 2 * rgba[4 * i + 1] + rgba[4 * i + 2]) / 4
      if (!reference) {
        reference = gray
        set({ points: pins, lost: false })
        return
      }
      const delta = track(reference, gray, w, h, original, previous)
      if (!delta) {
        if (++lost === 10) set((v) => ({ ...v, lost: true }))
        return
      }
      if (lost >= 10 || previous[0] !== delta[0] || previous[1] !== delta[1]) {
        set({ points: pins.map(([x, y, a, b]) => [x + delta[0] * 2, y + delta[1] * 2, a, b]), lost: false })
      }
      previous = delta
      lost = 0
    }
    const id = setInterval(sample, 65)
    return () => clearInterval(id)
  }, [enabled, pins, feed])
  return state
}
