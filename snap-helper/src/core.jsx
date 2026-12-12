import React, { useContext, createContext } from 'react'
import coastal from './assets/route.json'
const images = import.meta.glob('./assets/*.jpg', { eager: true, import: 'default' })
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
export const presets = [
  [
    'gate',
    'Golden Gate',
    'Golden Gate Overlook',
    -122.477816,
    37.804042,
    'Avery Lin',
    'Align the two towers. Let the roadway sweep into the lower right corner.',
    '将两座桥塔对齐，让桥面从画面右下角延伸出去。',
    2,
    1,
  ],
  [
    'rocks',
    'Rock window',
    'Marshall’s Beach',
    -122.480357,
    37.800626,
    'Elliot Tan',
    'Let the rocks frame the far tower. Wait for a breaking wave.',
    '利用礁石框住远处的桥塔，等一朵浪花翻起。',
    3,
    1,
  ],
  [
    'baker',
    'Soft tide',
    'Baker Beach',
    -122.483175,
    37.793797,
    'Nora Kim',
    'Keep the shoreline diagonal and leave space above the birds.',
    '让海岸线斜穿画面，在飞鸟上方留白。',
    1,
    1,
  ],
  [
    'palace',
    'Still waters',
    'Palace of Fine Arts',
    -122.44761,
    37.80292,
    'Mila Cruz',
    'Center the dome above its reflection. Leave both edges framed by trees.',
    '让穹顶和倒影上下对齐，保留两侧的树木。',
    2,
    0,
  ],
  [
    'fog',
    'Above the fog',
    'Battery Spencer',
    -122.4835,
    37.8271,
    'Leo Park',
    'Place the nearest tower on a third and let the cable fade into fog.',
    '近处塔楼置于三分线，让桥索消失在雾中。',
    4,
    1,
  ],
  [
    'tram',
    'Street rhythm',
    'Powell & Market',
    -122.4078,
    37.7848,
    'Kai Wu',
    'Use the rails as leading lines. Keep space ahead of the cable car.',
    '用轨道作引导线，在缆车前方留白。',
    2,
    0,
  ],
  [
    'ladies',
    'Pastel skyline',
    'Alamo Square',
    -122.4348,
    37.7763,
    'Sam Rivera',
    'Stack the city behind the roofline. Keep the horizon level.',
    '让城市天际线叠在屋顶后面，保持地平线水平。',
    3,
    0,
  ],
  [
    'point',
    'Under the span',
    'Fort Point',
    -122.47645,
    37.80958,
    'Lena Song',
    'Aim low to catch the foam as it leads toward the bridge.',
    '低角度取景，让浪花引向桥梁。',
    1,
    1,
  ],
  [
    'pier',
    'Last light',
    'Torpedo Wharf',
    -122.4699,
    37.8093,
    'Alex Doe',
    'Leave open sky above the cables and anchor the left edge with the fort.',
    '桥索上方大面积留白，让左边的堡垒稳住画面。',
    2,
    1,
  ],
  [
    'trees',
    'Amber haze',
    'Presidio',
    -122.4724,
    37.8,
    'Jules Ho',
    'Use the tree as a border to isolate the tower in the light.',
    '用树影作边框，突出光线中的桥塔。',
    4,
    1,
  ],
].map(([id, title, place, x, y, author, tip, zh, lens, light], i) => ({
  id,
  title,
  place,
  pt: [x, y],
  author,
  tip,
  zh,
  key: id,
  scene: { ...defaultScene, lens, light, weather: id === 'fog' ? 3 : 0, motion: id === 'tram' ? 2 : 0 },
  likes: [128, 76, 96, 85, 161, 45, 59, 112, 65, 40][i],
  grid: [0, 0, 0, 1, 0, 2, 1, 2, 0, 0][i],
  source:
    'https://unsplash.com/photos/' +
    [
      '3RgTssYUUSg',
      'bjBKScf35no',
      'fFeUlum1tJ8',
      'RfBWHMk_8pA',
      'UAMMYDJo0I0',
      'QHfy9JGc1L8',
      'KiIf5KO5WsA',
      'H-nrCo02cic',
      'GfWk23uAHY0',
      'EXIduUa0Zao',
    ][i],
}))
export const original = { name: 'Coastal walk', stops: presets.slice(0, 3), path: coastal, example: true }
export const initial = {
  active: presets[0],
  scene: defaultScene,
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
export const photo = (g) => g.photo || pics[g.key] || pics.gate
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
