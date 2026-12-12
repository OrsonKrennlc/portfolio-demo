// Gear volume includes a padding allowance. Coordinates use the local frame of the open bag.
export const stock = [
  ['cam', 'Nikon Z8', '尼康 Z8', 'camera', 680, 3.3, 0, 'Camera'],
  ['zoom', '24–70mm f/2.8', '24–70mm f/2.8', 'lens', 805, 2.4, 1, 'Lens'],
  ['tripod', 'Carbon tripod', '碳纤维三脚架', 'tripod', 710, 0, 8, 'Support'],
  ['prime', '50mm f/1.8', '50mm f/1.8', 'prime', 175, 1.7, 2, 'Lens'],
  ['rain', 'Rain cover', '防雨罩', 'roll', 85, 1.8, 3, 'Protection'],
  ['power', 'Battery pair', '备用电池 ×2', 'battery', 160, 0.8, 4, 'Power'],
  ['card', 'SD card case', 'SD 卡盒', 'card', 35, 0.4, 5, 'Storage'],
  ['plate', 'Quick-release plate', '快装板', 'plate', 65, 0.5, 6, 'Support'],
  ['pouch', 'Plate pouch', '快装板收纳袋', 'pouch', 35, 0.7, 7, 'Protection'],
  ['filter', 'ND filter', '减光镜', 'filter', 45, 0.4, 9, 'Lens'],
  ['flash', 'Speedlight', '闪光灯', 'flash', 310, 1.6, 11, 'Light'],
  ['cloth', 'Lens cloth', '擦镜布', 'cloth', 20, 0.3, 10, 'Care'],
  ['tele', '70–200mm f/4', '70–200mm f/4', 'tele', 820, 3.4, 3, 'Lens'],
  ['mini', 'Compact camera', '便携相机', 'mini', 310, 1.5, 3, 'Camera'],
  ['charger', 'USB-C charger', 'USB-C 充电器', 'charger', 125, 0.8, 12, 'Power'],
  ['drive', 'Portable SSD', '移动固态硬盘', 'drive', 80, 0.5, 13, 'Storage'],
  ['bottle', 'Water bottle', '水壶', 'bottle', 520, 0, 11, 'Travel'],
  ['light', 'LED panel', 'LED 补光灯', 'light', 155, 1.2, 3, 'Light'],
].map(([id, en, zh, type, g, l, slot, category]) => ({ id, en, zh, type, g, l, slot, category }))
export const bags = [
  {
    en: 'Daypack',
    zh: '轻便日行包',
    l: 10,
    g: 420,
    x: 0.88,
    y: 0.9,
    d: 0.78,
    color: 0x52678a,
    desc: ['Compact · Narrow dividers', '轻巧便携 · 窄隔板'],
  },
  {
    en: 'Camera Pack',
    zh: '摄影双肩包',
    l: 18,
    g: 650,
    x: 1,
    y: 1,
    d: 1,
    color: 0x537765,
    desc: ['Padded dividers · Rear access', '缓冲隔板 · 背部快取'],
  },
  {
    en: 'Rolltop',
    zh: '卷顶背包',
    l: 24,
    g: 1070,
    x: 1.07,
    y: 1.12,
    d: 1.1,
    color: 0x9c653b,
    desc: ['Extra space · Slower access', '空间充足 · 取用较慢'],
  },
]
export const places = [
  [-0.69, 1.32, 0.51, 'Camera bay', '相机主仓'],
  [1.18, 1.38, 0.59, 'Top right', '右上仓'],
  [-1.08, -0.3, 0.56, 'Middle left', '左中仓'],
  [0.78, -0.3, 0.49, 'Middle right', '右中仓'],
  [-1.29, -1.73, 0.7, 'Lower A', '底仓 A'],
  [-0.39, -1.73, 0.72, 'Lower B', '底仓 B'],
  [0.43, -1.73, 0.74, 'Lower C', '底仓 C'],
  [1.28, -1.73, 0.7, 'Lower D', '底仓 D'],
  [2.385, 0, 0.05, 'Right strap', '右侧绑带'],
  [-2.28, 1.01, 0.82, 'Left upper', '左上快取'],
  [-2.28, -0.9, 0.82, 'Left lower', '左下快取'],
  [-2.49, 0.05, -0.34, 'Left strap', '左侧绑带'],
  [-1.02, 2.95, -0.22, 'Top pocket L', '顶部左袋'],
  [1.02, 2.95, -0.22, 'Top pocket R', '顶部右袋'],
  [0, 3.04, 0.94, 'Top straps', '顶部绑带'],
]
export const needs = { cam: ['power', 'card'], mini: ['card'], tripod: ['plate', 'pouch'] }
export const keys = ['cam', 'zoom', 'tripod', 'prime', 'rain', 'power', 'card', 'plate', 'pouch']
export function initial() {
  let basic = {
    title: 'Hangzhou Shoot',
    cn: '杭州街拍',
    city: 'Hangzhou',
    hours: 14,
    weather: 1,
    goal: 0,
    limit: 4,
    bag: 1,
    gear: keys,
    confirmed: keys.slice(0, -1),
    moves: {},
  }
  return {
    active: 0,
    metric: true,
    auto: true,
    weatherAlerts: true,
    extra: [],
    kits: [],
    trips: [
      basic,
      {
        ...basic,
        title: 'Mountain Dawn',
        cn: '山间日出',
        city: 'Huangshan',
        bag: 2,
        goal: 1,
        weather: 0,
        limit: 5,
        gear: [...keys, 'filter'],
        confirmed: [...keys, 'filter'],
      },
      {
        ...basic,
        title: 'Street Walk',
        cn: '城市漫步',
        city: 'Shanghai',
        bag: 0,
        hours: 3,
        weather: 2,
        gear: ['cam', 'prime', 'power', 'card'],
        confirmed: ['cam', 'prime', 'power', 'card'],
      },
    ],
  }
}
export const linked = (ids) => [...new Set(ids.flatMap((id) => needs[id] || []))]
export function suggest(t) {
  const scene = t.city.toLowerCase()
  const ids = [
    'cam',
    ...[['prime'], ['zoom', 'tripod', 'filter'], ['prime', 'light'], ['zoom', 'tripod', 'flash']][t.goal],
  ]
  if (t.hours >= 8) ids.push('charger')
  if (t.weather === 1 || t.weather === 3) ids.push('rain')
  if (t.weather === 0 && t.goal !== 2) ids.push('filter')
  if (/mount|peak|hill|shan|山|山顶/.test(scene)) ids.push('tripod', 'bottle')
  if (/sea|beach|coast|lake|hai|湖|海/.test(scene)) ids.push('cloth', 'filter')
  return [...new Set([...ids, ...linked(ids)])]
}
export function options(i) {
  if (i.type === 'tripod' || i.type === 'bottle') return [i.slot, i.slot === 8 ? 11 : 8]
  if (i.slot === 11) return [11, 3, 1, 2, 0]
  if (i.type === 'camera') return [0]
  if (i.type === 'roll') return [3, 14, 0]
  if (['mini', 'tele', 'light'].includes(i.type)) return [3, 0]
  if (i.type === 'lens' || i.type === 'prime') return [...new Set([i.slot, 1, 2, 3, 0])]
  return [...new Set([i.slot, 4, 5, 6, 7, 9, 10, 12, 13, 2, 1, 3, 0])]
}
export function arrange(t, dict) {
  const used = new Set(),
    slots = {}
  const all = t.gear.map((id) => dict[id])
  for (const i of all)
    if (options(i).includes(t.moves[i.id]) && !used.has(t.moves[i.id])) {
      slots[i.id] = t.moves[i.id]
      used.add(t.moves[i.id])
    }
  let n = places.length
  for (const i of all.slice().sort((a, b) => options(a).length - options(b).length)) {
    if (i.id in slots) continue
    slots[i.id] = options(i).find((s) => !used.has(s)) ?? n++
    used.add(slots[i.id])
  }
  return all.map((i) => ({ ...i, pos: slots[i.id] }))
}
export function measure(t, dict) {
  const bag = bags[t.bag],
    items = arrange(t, dict)
  const mass = items.reduce((v, i) => v + i.g, bag.g),
    volume = +items.reduce((v, i) => v + i.l, 0).toFixed(3)
  const problems = []
  if (volume > bag.l) problems.push(['Over capacity', '超出容量'])
  if (t.bag === 0 && items.some((i) => ['lens', 'tele'].includes(i.type)))
    problems.push(['Divider too narrow for zoom lens', '隔板太窄，放不下变焦镜头'])
  if (items.some((i) => i.pos >= places.length)) problems.push(['No free compartment', '没有空余隔间'])
  if (t.bag === 0 && items.some((i) => i.pos === 12 || i.pos === 13))
    problems.push(['No top pockets', '没有顶部口袋'])
  const moment = items.reduce((v, i) => v + (places[i.pos]?.[0] || 0) * i.g, 0)
  const side = Math.max(0, Math.min(100, Math.round(50 + (moment / mass) * 21)))
  const forward = Math.round(
    50 + (items.reduce((v, i) => v + ((places[i.pos]?.[2] || 0) - 0.48) * i.g, 0) / mass) * 40,
  )
  const missing = [...new Set([...t.gear, ...linked(t.gear)])].filter((i) => !t.confirmed.includes(i))
  const reach =
    items.find((i) => ['lens', 'prime', 'filter', 'tele'].includes(i.type)) ||
    items.find((i) => i.type === 'camera')
  const access = reach ? [0, 1, 2, 9, 10, 12, 13].includes(reach.pos) : true
  const wet = [1, 3].includes(t.weather)
  const checks = [
    !!items.length && !missing.length,
    !problems.length,
    mass <= t.limit * 1000,
    Math.abs(side - 50) <= 8 && Math.abs(forward - 50) <= 12,
    access,
    !wet || t.confirmed.includes('rain'),
  ]
  return {
    items,
    bag,
    mass,
    volume,
    problems,
    side,
    forward,
    missing,
    reach,
    access,
    checks,
    issues: checks.filter((x) => !x).length,
  }
}
