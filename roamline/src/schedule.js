import { clock, minutes, length, itinerary } from './data'
export const modes = ['Flight', 'Rail', 'Ferry']
export const fixed = (i) => modes.includes(i.type) || !!i.locked
export const begin = (i) => i.day * 1440 + minutes(i.start)
export const finish = (i) => (i.day + Number(!!i.overnight)) * 1440 + minutes(i.end)
export const span = (i) => finish(i) - begin(i)
export const clashes = (i, items) =>
  items.filter((j) => i.id !== j.id && begin(i) < finish(j) && finish(i) > begin(j))
export function bounds(start, duration) {
  const end = start + duration
  return {
    day: Math.floor(start / 1440),
    start: clock(start % 1440),
    end: clock(end % 1440),
    overnight: Math.floor(end / 1440) > Math.floor(start / 1440),
  }
}
// Search this day before offering a later one. Never move a booking implicitly.
export function available(items, day, duration, earliest = 8 * 60) {
  if (duration <= 0) return null
  let time = day * 1440 + earliest
  for (const item of [...items].sort((a, b) => begin(a) - begin(b))) {
    if (finish(item) <= time) continue
    if (begin(item) >= time + duration) break
    time = finish(item)
  }
  return time + duration < (day + 1) * 1440 ? bounds(time, duration) : null
}
export function initialSlot(trip, day, kind) {
  const last = itinerary(trip, day).at(-1)
  const base = kind === 'Start' ? 480 : kind === 'Stay' ? 1260 : 540
  const duration = ['Start', 'Stay', 'Transfer'].includes(kind) ? 15 : 60
  const after =
    last && !['Start', 'Stay'].includes(kind) ? Math.max(base, finish(last) - day * 1440 + 15) : base
  return (
    available(trip.items, day, duration, after) ||
    available(trip.items, day, duration, base) || { day, start: '', end: '' }
  )
}
export function adjustment(items, day) {
  const waiting = items.filter((i) => i.day === day && !fixed(i)).sort((a, b) => begin(a) - begin(b))
  const reserved = items.filter((i) => !waiting.includes(i))
  if (reserved.some((i) => i.day === day && clashes(i, reserved).length)) return null
  const changes = []
  let cursor = 0
  for (const item of waiting) {
    const start = Math.max(minutes(item.start), cursor)
    const slot = available(reserved, day, span(item), start)
    if (!slot) return null
    const moved = { ...item, ...slot }
    if (begin(moved) !== begin(item)) changes.push({ item, moved })
    reserved.push(moved)
    cursor = minutes(moved.end)
  }
  return changes
}
export function alternative(trip, form, others) {
  const duration = span(form)
  if (duration <= 0 || duration >= 1440) return null
  for (let day = form.day; day < length(trip); day++) {
    const slot = available(others, day, duration, day === form.day ? minutes(form.start) : 540)
    if (slot) return slot
  }
  return available(others, form.day, duration)
}
