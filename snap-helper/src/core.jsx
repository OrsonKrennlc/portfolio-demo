import React, { useContext, createContext } from 'react'
import lakePath from './assets/route.json'
const images = import.meta.glob('./assets/*.jpg', { query: '?photo', eager: true, import: 'default' })
export const pics = Object.fromEntries(
  Object.entries(images).map(([s, url]) => [s.split('/').pop().split('.')[0], url]),
)
export const C = createContext(null),
  useApp = () => useContext(C)
export const I = ({ n, fill = false }) => (
  <i aria-hidden="true" className={'mi' + (fill ? ' filled' : '')}>
    {n}
  </i>
)
export const Circle = ({ n, label, act, fill, cls = '', ...rest }) => (
  <button aria-label={label} title={label} className={'circle ' + cls} onClick={act} {...rest}>
    <I n={n} fill={fill} />
  </button>
)
export const Button = ({ n, children, cls = '', ...props }) => (
  <button className={'btn ' + cls} {...props}>
    {n && <I n={n} />}
    {children}
  </button>
)
export const Bar = ({ children, action, back }) => {
  const { pop, L } = useApp()
  return (
    <header className="bar">
      <Circle n="arrow_back" label={L('Back', '返回')} act={back || pop} />
      <h2>{children}</h2>
      {action}
    </header>
  )
}
export const Group = ({ values, value, change }) => (
  <div className="group">
    {values.map((v, i) => (
      <button key={i} aria-pressed={value === i} onClick={() => change(i)}>
        {v}
      </button>
    ))}
  </div>
)
export const Exps = ({ v, change }) => {
  const { L } = useApp()
  return (
    <div className="exp">
      {[L('Shutter', '快门'), L('Aperture', '光圈'), 'ISO'].map((s, i) => (
        <label key={i}>
          <small>{s}</small>
          <b>{exValue(v, i)}</b>
          {change && (
            <select
              aria-label={s}
              value={v[i]}
              onChange={(e) => change(v.map((x, j) => (i === j ? +e.target.value : x)))}
            >
              {steps[i].map((x, j) => (
                <option key={x} value={j}>
                  {display(x, i)}
                </option>
              ))}
            </select>
          )}
          {change && <I n="expand_more" />}
        </label>
      ))}
    </div>
  )
}
export const display = (x, i) => [x >= 2 ? '1/' + x : x === 1 ? '1″' : 1 / x + '″', 'ƒ/' + x, String(x)][i]
export const exValue = (v, i) => display(steps[i][v[i]], i)
export const steps = [
  [0.125, 0.25, 0.5, 1, 2, 4, 8, 15, 30, 60, 125, 250, 500, 1000, 2000, 4000, 8000],
  [1.4, 2, 2.8, 4, 5.6, 8, 11, 16, 22],
  [100, 200, 400, 800, 1600, 3200, 6400, 12800, 25600, 51200],
]
export const clamp = (x, l, h) => Math.max(l, Math.min(h, x))
export const condLabels = (L) => [
  [
    L('Clear sky', '晴天'),
    L('Partly cloudy', '少云'),
    L('Overcast', '阴天'),
    L('Fog', '雾'),
    L('Rain', '雨'),
  ],
  [L('Daylight', '日光'), L('Golden hour', '黄金时刻'), L('Blue hour', '蓝调时刻'), L('Night', '夜景')],
  [L('Still', '静止'), L('Walking', '步行'), L('Fast', '快速')],
  [L('Tripod', '三脚架'), L('Handheld', '手持')],
  ['16 mm', '24 mm', '35 mm', '50 mm', '85 mm', '135 mm', '200 mm'],
  ['Full frame', 'APS-C', 'Micro 4/3'],
]
export const defaultScene = {
  weather: 1,
  light: 1,
  motion: 0,
  support: 0,
  lens: 2,
  sensor: 0,
  temp: 18,
  access: 0,
}
export const sceneKeys = ['weather', 'light', 'motion', 'support', 'lens', 'sensor']
export function advice(s, priority) {
  const ev = [14, 12, 9, 6][s.light] - [0, 1, 2, 2, 3][s.weather]
  const safety = Math.ceil(Math.log2([16, 24, 35, 50, 85, 135, 200][s.lens] * [1, 1.5, 2][s.sensor])) + 3
  const min = Math.max(s.support ? safety : 0, [0, 10, 12][s.motion])
  let aperture = priority ? [5, 5, 4][s.sensor] : [3, 3, 2][s.sensor]
  let shutter = priority
    ? Math.max(min, ev - 1 - aperture + 3)
    : Math.max(min, [10, 11, 13][s.motion], ev - 1 - aperture + 3)
  shutter = clamp(shutter, 0, 16)
  const iso = clamp(shutter - 3 + 1 + aperture - ev, 0, 9)
  return [shutter, aperture, iso]
}
export const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
export const dist = (a, b) => {
  const r = Math.PI / 180
  return (
    12742 *
    Math.asin(
      Math.min(
        1,
        Math.sqrt(
          Math.sin(((a[1] - b[1]) * r) / 2) ** 2 +
            Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(((a[0] - b[0]) * r) / 2) ** 2,
        ),
      ),
    )
  )
}
export const length = (path) => path.reduce((d, p, i) => (i ? d + dist(p, path[i - 1]) : 0), 0)
export const mapsURL = (pt) =>
  'https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=' + pt[1] + ',' + pt[0]
function guide(id, title, titleZh, place, placeZh, pt, author, likes, grid, scene, source, tip, zh) {
  return {
    id,
    key: id,
    title,
    titleZh,
    place,
    placeZh,
    pt,
    author,
    likes,
    grid,
    scene: { ...defaultScene, ...scene },
    source,
    tip,
    zh,
  }
}
export const presets = [
  guide(
    'summer',
    'Summer Palace',
    '颐和园',
    'South Lake Island, Beijing',
    '北京 · 南湖岛',
    [116.269241, 39.989949],
    'Lin Yue',
    168,
    1,
    { lens: 4 },
    'https://unsplash.com/photos/palace-on-a-hill-overlooking-a-calm-lake-QIkL0-8956A',
    'From South Lake Island, look north across Kunming Lake. Center the tower on Longevity Hill and leave the lower third for ripples catching the evening light.',
    '从南湖岛向北望，把万寿山上的佛香阁放在中轴线上。让昆明湖占画面下三分之一，等晚霞点亮水纹。',
  ),
  guide(
    'palacecn',
    'Forbidden City',
    '故宫',
    'Northwest Corner, Beijing',
    '北京 · 故宫西北角楼',
    [116.383919, 39.923157],
    'Ming Zhao',
    132,
    1,
    { lens: 3, weather: 0 },
    'https://unsplash.com/photos/corner-tower-of-forbidden-city-beijing-ulorI4TWSPo',
    'Stand across the moat from the northwest corner tower. Shoot vertically, keeping the waterline halfway up the frame so the roof and its reflection both fit.',
    '在护城河对岸竖拍西北角楼。将水线放在画面中间，给檐角和它的倒影各留一点空间。',
  ),
  guide(
    'wall',
    'Great Wall',
    '长城',
    'Mutianyu, Beijing',
    '北京 · 慕田峪长城',
    [116.558306, 40.431886],
    'Kai Wu',
    152,
    2,
    { lens: 5, light: 0, support: 1, temp: 14 },
    'https://unsplash.com/photos/great-wall-of-china-on-forested-mountains-sSsDca_J1I0',
    'Look along the ridge from the rampart. Start with the nearest watchtower low in the frame and follow the bends of the wall toward the distant peaks.',
    '从城墙上顺山脊取景。把最近的敌楼压在画面下方，用长焦把蜿蜒的城墙和远山叠在一起。',
  ),
  guide(
    'bund',
    'The Bund',
    '外滩',
    'Huangpu River, Shanghai',
    '上海 · 黄浦江畔',
    [121.486039, 31.240325],
    'Jia Chen',
    119,
    0,
    { lens: 1, light: 2, weather: 0, temp: 23 },
    'https://unsplash.com/photos/a-city-skyline-at-night-with-lights-reflecting-off-the-water-br09pUVI3aA',
    'Face Pudong at blue hour. Place the Oriental Pearl Tower on the left third and keep the camera level. Try a slow shutter to stretch the lights across the river.',
    '蓝调时刻面向浦东，将东方明珠置于左侧三分线。保持机身水平，用慢门把灯光拉成江面上的色带。',
  ),
  guide(
    'fuji',
    'Mount Fuji',
    '富士山',
    'Lake Kawaguchiko, Japan',
    '日本 · 河口湖北岸',
    [138.764759, 35.523517],
    'Yui Sato',
    196,
    1,
    { lens: 3, weather: 0, temp: 6 },
    'https://unsplash.com/photos/mount-fuji-reflected-in-calm-water-at-sunrise-WJAl9CtgdyA',
    'Look south from the north shore at first light. Line up the summit with its reflection and wait for the last ripples to fade before releasing the shutter.',
    '清晨从河口湖北岸向南拍。让山尖和倒影在中线上对齐，等水面最后一圈涟漪散去再按快门。',
  ),
  guide(
    'seine',
    'River Seine',
    '塞纳河',
    'Pont de l’Alma, Paris',
    '巴黎 · 阿尔玛桥',
    [2.30191, 48.86368],
    'Léa Morel',
    106,
    0,
    { lens: 2, support: 1, temp: 17 },
    'https://unsplash.com/photos/eiffel-tower-and-seine-river-at-sunset-pqmy90uUxuc',
    'Look downstream from Pont de l’Alma. Place the Eiffel Tower on the left third and use the line of moored boats to lead the eye toward the sunset.',
    '从阿尔玛桥向下游望，把埃菲尔铁塔放在左侧三分线上，让岸边停泊的船只把视线引向落日。',
  ),
  guide(
    'salk',
    'Salk Institute',
    '索尔克生物研究所',
    'La Jolla, San Diego',
    '圣迭戈 · 拉霍亚',
    [-117.24585, 32.88705],
    'Alex Doe',
    143,
    1,
    { lens: 1, light: 0, support: 1, temp: 21, weather: 0 },
    'https://commons.wikimedia.org/wiki/File:Salk_Institute_courtyard_looking_west_to_the_Pacific.jpg',
    'On a reserved visit, face west down the courtyard. Align the water channel with the center line and balance the concrete walls on both sides.',
    '预约参观后，从庭院东端向西取景。把水渠对准中线，保持两侧混凝土墙体对称，让视线落在海平线上。',
  ),
  guide(
    'gate',
    'Golden Gate',
    '金门大桥',
    'Golden Gate Overlook, SF',
    '旧金山 · 金门大桥观景台',
    [-122.477816, 37.804042],
    'Avery Lin',
    128,
    0,
    { lens: 2, weather: 0 },
    'https://unsplash.com/photos/3RgTssYUUSg',
    'Align the two towers. Let the roadway sweep into the lower right corner.',
    '将两座桥塔对齐，让桥面从画面右下角延伸出去。',
  ),
  guide(
    'baker',
    'Soft tide',
    '柔浪',
    'Baker Beach, SF',
    '旧金山 · 贝克海滩',
    [-122.483175, 37.793797],
    'Nora Kim',
    96,
    0,
    { lens: 1, weather: 0 },
    'https://unsplash.com/photos/fFeUlum1tJ8',
    'Keep the shoreline diagonal and leave space above the birds.',
    '让海岸线斜穿画面，在飞鸟上方留白。',
  ),
]
export const original = {
  name: 'Kunming Lake walk',
  example: true,
  path: lakePath,
  stops: [
    presets[0],
    guide(
      'willow',
      'Willow frame',
      '柳影入画',
      'Bronze Ox',
      '铜牛',
      [116.273459, 39.989374],
      'Lin Yue',
      51,
      0,
      { lens: 2, support: 1 },
      'https://unsplash.com/photos/tranquil-lake-with-a-weeping-willow-and-distant-pagoda-7DRfeBMKYdc',
      'Look northwest from the Bronze Ox. Frame the hill with a curtain of willow leaves, leaving clear water between the branches and the tower.',
      '从铜牛旁望向西北，用垂柳框住万寿山。在柳枝和佛香阁之间留一片水面。',
    ),
    guide(
      'longevity',
      'Longevity Hill',
      '万寿山',
      'Zhichun Pavilion',
      '知春亭',
      [116.27331, 39.995412],
      'Lin Yue',
      72,
      1,
      { lens: 4, support: 1 },
      'https://unsplash.com/photos/a-building-on-a-hill-by-the-water-z0_4Xf4mHX4',
      'From the pavilion, zoom in across the bay. Line up the stacked roofs and leave a narrow strip of water beneath the trees.',
      '在知春亭用长焦收紧画面，让佛香阁层叠的屋檐居中，在树下留一线湖水。',
    ),
  ],
}
export const titleOf = (g, L) => L(g.title, g.titleZh || g.title)
export const placeOf = (g, L) => L(g.place, g.placeZh || g.place)
export const matchesGuide = (g, q) =>
  [
    g.title,
    g.place,
    g.titleZh,
    g.placeZh,
    g.id === 'summer' ? 'Kunming Lake 昆明湖 北京颐和园' : '',
    g.id === 'wall' ? '北京长城' : '',
    g.id === 'salk' ? 'Salk Institute for Biological Studies 索尔克研究所' : '',
    g.author,
    ...(['gate', 'baker'].includes(g.id) ? ['San Francisco'] : []),
  ]
    .join(' ')
    .toLowerCase()
    .includes(q.trim().toLowerCase())
export const routeName = (r, L) =>
  r.example ? L(r.name, '昆明湖漫步') : r.stops.length === 1 ? placeOf(r.stops[0], L) : r.name
export const routeSummary = (r, L) =>
  r.stops.length === 1
    ? L('Pinned location', '单个机位')
    : r.stops.length +
      ' ' +
      L('stops', '个机位') +
      ' · ' +
      length(r.path || r.stops.map((g) => g.pt)).toFixed(1) +
      ' km'
export function routeFor(g, route) {
  if (route.stops.some((t) => t.id === g.id)) return route
  return original.stops.some((t) => t.id === g.id) ? original : { name: g.place, stops: [g] }
}

export const initial = {
  catalogVersion: 2,
  active: presets[0],
  scene: presets[0].scene,
  route: original,
  liked: [],
  saved: [],
  posts: [],
  notes: [],
  guides: [],
  priority: 1,
  manual: null,
  cn: false,
}
// Keep personal routes, notes and photos when replacing the bundled walk.
export function restoreSession(seed) {
  if (!seed) return initial
  if (seed.catalogVersion === initial.catalogVersion) return seed
  const next = {
    ...seed,
    catalogVersion: initial.catalogVersion,
    notes: seed.notes.map((note) =>
      note.route?.example ? { ...note, route: { ...note.route, example: false } } : note,
    ),
  }
  if (seed.route.example || (seed.route.stops.length === 1 && seed.active.id === seed.active.key))
    return {
      ...next,
      route: original,
      active: initial.active,
      scene: initial.scene,
      manual: null,
      priority: initial.priority,
    }
  return next
}
export const photo = (g) => g.photo || pics[g.key] || pics.summer
export const guideTip = (g, L) => L(g.tip, g.zh || g.tip)
export const validPt = (p) =>
  Array.isArray(p) &&
  p.length >= 2 &&
  Number.isFinite(p[0]) &&
  Number.isFinite(p[1]) &&
  Math.abs(p[0]) <= 180 &&
  Math.abs(p[1]) <= 85
export function dbOpen() {
  return new Promise((ok, no) => {
    const q = indexedDB.open('snap-helper.v1', 1)
    q.onupgradeneeded = () => q.result.createObjectStore('data')
    q.onsuccess = () => ok(q.result)
    q.onerror = () => no(q.error)
  })
}
export function load(db) {
  return new Promise((ok, no) => {
    const q = db.transaction('data').objectStore('data').get('session')
    q.onsuccess = () => ok(q.result)
    q.onerror = () => no(q.error)
  })
}
export function save(db, data) {
  const tx = db.transaction('data', 'readwrite')
  tx.objectStore('data').put(data, 'session')
  return new Promise((ok, no) => {
    tx.oncomplete = ok
    tx.onabort = no
  })
}
