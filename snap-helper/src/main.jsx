import React, { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  C,
  I,
  Button,
  Circle,
  Bar,
  useApp,
  initial,
  load,
  save,
  dbOpen,
  guideTip,
  photo,
  condLabels,
  length,
  advice,
  presets,
  original,
  id,
} from './core'
import { Chart, MapScreen } from './Map'
import { Conditions, Advice, Finder, Review, Note } from './Shoot'
import { Community, Library, Detail, Editor, Route, shareIn } from './Social'
import './style.css'
function Logo() {
  return (
    <svg width="45" height="45" viewBox="0 0 48 48" fill="currentColor">
      <path d="M24 3C31 -2 40 4 40 11C49 14 50 26 44 31C47 40 36 48 29 45C22 52 11 46 10 39C0 38 -3 26 4 20C1 11 10 3 17 5Q20 1 24 3" />
      <rect x="9" y="12" width="30" height="24" rx="8" fill="white" />
      <path d="M10 29L18 20Q19 19 20 20L27 27L31 24Q32 23 33 24L38 29V35H10" />
      <circle cx="29" cy="18.5" r="3" />
    </svg>
  )
}
function Contours() {
  return (
    <svg className="terrain" width="100%" height="100%" fill="none" stroke="currentColor">
      <defs>
        <g id="hills">
          {Array.from({ length: 40 }, (_, i) => (
            <path
              key={i}
              transform={'translate(' + -i * 7 + ' ' + i * 11 + ') rotate(' + -i * 0.6 + ')'}
              d="M-240 -385Q-40 -449 63 -284C174 -121 105 -103 267 -37S310 184 466 203S485 345 618 397"
            />
          ))}
        </g>
      </defs>
      <svg y="60%" overflow="visible">
        <use href="#hills" transform="translate(55 -45) scale(1.17)" />
      </svg>
      <svg x="100%" y="25%" overflow="visible">
        <use href="#hills" transform="rotate(180) translate(50 42) scale(1.45 1.2)" />
      </svg>
    </svg>
  )
}
function Stage({ children }) {
  const { s, patch, L, open } = useApp()
  const el = useRef()
  React.useLayoutEffect(() => {
    const node = el.current
    const resize = () => node.style.setProperty('--z', (node.getBoundingClientRect().width - 22) / 412)
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(node)
    return () => ro.disconnect()
  }, [])
  return (
    <main>
      <Contours />
      <div className="brand">
        <Logo />
        Snap Helper
      </div>
      <aside>
        <button className="lang" onClick={() => patch({ cn: !s.cn })}>
          <I n="language" />
          {L('中文', 'English')}
        </button>
        <Circle n="restart_alt" label={L('Reset demo', '重置演示')} act={() => open('reset')} />
        <Circle n="help" label={L('Help', '帮助')} act={() => open('help')} />
      </aside>
      <div className="device" ref={el}>
        <div className="screen">{children}</div>
      </div>
    </main>
  )
}
function Status() {
  return (
    <div className="status">
      <span>9:41</span>
      <div className="hole" />
      <div>
        <I n="wifi" fill />
        <I n="signal_cellular_4_bar" fill />
        <I n="battery_full" fill />
      </div>
    </div>
  )
}
function Home() {
  const { s, open, L, toggle, go, scene } = useApp(),
    g = s.active,
    labels = condLabels(L),
    r = s.route,
    marked = s.saved.includes(g.id)
  return (
    <div className="home">
      <div className="hero">
        <img src={photo(g)} alt={g.title} />
        <div className="shade" />
        <div className="today">
          <h1>{L('Today', '今天')}</h1>
          <Circle n="add" label={L('Import guide', '导入攻略')} act={() => open('import')} />
          <Circle
            n="bookmark"
            label={marked ? L('Remove bookmark', '取消收藏') : L('Bookmark', '收藏')}
            fill={marked}
            act={() => toggle('saved', g.id)}
          />
        </div>
        <button className="heroText" onClick={() => open('detail', g)}>
          <span className="sun">
            <I n={['light_mode', 'wb_twilight', 'twilight', 'dark_mode'][scene.light]} />
            {labels[1][scene.light]}
            {r.example && scene.light === 1 && L(' · 6:42 PM', ' · 18:42')}
          </span>
          <strong>{g.id === 'gate' ? L('Golden Gate', '金门大桥') : g.title}</strong>
          <span>
            <I n="location_on" fill />
            {g.id === 'gate' ? L('Golden Gate Overlook', '金门大桥观景台') : g.place}
            <I n="chevron_right" />
          </span>
        </button>
      </div>
      <div className="brief">
        <div className="hrow">
          <h2>{L('Shooting brief', '拍摄计划')}</h2>
          <Circle n="tune" label={L('Edit conditions', '编辑现场条件')} act={() => open('conditions')} />
        </div>
        <div className="quick">
          {[
            [
              ['sunny', 'partly_cloudy_day', 'cloud', 'foggy', 'rainy'][scene.weather],
              scene.temp + '°C',
              labels[0][scene.weather],
            ],
            ['camera', labels[4][scene.lens], L('Focal length', '焦距')],
            ['photo_camera', labels[3][scene.support], L('Support', '支撑')],
          ].map(([icon, value, label], i) => (
            <button key={i} onClick={() => open('conditions')}>
              <I n={icon} />
              <b>{value}</b>
              <small>{label}</small>
            </button>
          ))}
        </div>
        <button className="routeCard" onClick={() => open('route')}>
          <div className="thumb">
            <Chart route={r} mini />
          </div>
          <div>
            <h3>{r.example ? L('Coastal walk', '海岸漫步') : r.name}</h3>
            <small>
              {r.stops.length} {L(r.stops.length === 1 ? 'stop' : 'stops', '个机位')} ·{' '}
              {length(r.path || r.stops.map((p) => p.pt)).toFixed(1)} km
            </small>
          </div>
          <I n="chevron_right" />
        </button>
        <div className="row homeBtns">
          <Button onClick={() => open('conditions')}>
            {L('Check conditions', '确认现场条件')}
            <I n="arrow_forward" />
          </Button>
          <Circle
            cls="viewfinder"
            n="center_focus_strong"
            label={L('Open viewfinder', '打开取景器')}
            act={() => open('finder')}
          />
        </div>
      </div>
    </div>
  )
}
function Help() {
  const { s, L, patch, open } = useApp()
  return (
    <>
      <Bar>{L('Snap Helper', '使用帮助')}</Bar>
      <div className="pad scroll help">
        <h2>{L('From a guide to your shot', '从攻略到实拍')}</h2>
        {[
          [
            L('Start with a spot', '选一个机位'),
            L(
              'Tap + to import a guide, or use a community photo. Select a pin on the map. Go opens walking directions in Google Maps.',
              '点击 + 导入攻略，或选用社区照片。点选机位，“导航”用 Google 地图规划步行路线。',
            ),
          ],
          [
            L('Adapt the settings', '按现场调整'),
            L(
              'Confirm the light and your gear. Compare motion and depth, then fine-tune any value. Conditions and times start with sample data.',
              '确认光线和器材，比较动态与景深优先，可覆盖所有建议。初始天气与时间为演示值。',
            ),
          ],
          [
            L('Line up the shot', '取景与记录'),
            L(
              'Drag the example to reframe it or enable your camera. Tap to move the subject marker. Guidance is simulated. The app does not control camera exposure.',
              '拖动示例重新构图或开启相机，点按移动主体标记。引导是模拟的，不会控制相机曝光。',
            ),
          ],
          [
            L('Private by default', '默认保存在本机'),
            L(
              'Notes, favorites and your demo posts stay in this browser. Share sends a guide only when you choose an app. Sample posts use fictional authors.',
              '手记、收藏和演示帖子都留在当前浏览器。主动使用系统分享才能发送攻略。示例帖子使用虚构昵称。',
            ),
          ],
        ].map(([a, b]) => (
          <section key={a}>
            <h3>{a}</h3>
            <p>{b}</p>
          </section>
        ))}
        <Button n="language" onClick={() => patch({ cn: !s.cn })}>
          {L('中文', 'English')}
        </Button>
        <Button cls="tonal" n="restart_alt" onClick={() => open('reset')}>
          {L('Reset demo', '重置演示')}
        </Button>
        <p>
          Map ©{' '}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
            OpenStreetMap
          </a>{' '}
          · OpenFreeMap · OSRM
          <br />
          Weather by{' '}
          <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
            Open-Meteo
          </a>{' '}
          · Photos via Unsplash
        </p>
      </div>
    </>
  )
}
function App({ db, seed }) {
  const [s, set] = useState(seed),
    [stack, nav] = useState(() => {
      const incoming = shareIn()
      return incoming ? [{ name: 'today' }, { name: 'detail', item: incoming }] : [{ name: 'today' }]
    }),
    [msg, say] = useState(''),
    timer = useRef()
  const L = (en, cn) => (s.cn ? cn : en),
    screen = stack.at(-1),
    name = screen.name
  function toast(t) {
    say(t)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => say(''), 2450)
  }
  const latest = useRef(seed)
  async function patch(diff) {
    const prev = latest.current,
      next = { ...prev, ...(typeof diff === 'function' ? diff(prev) : diff) }
    latest.current = next
    set(next)
    try {
      if (db) {
        await save(db, next)
        return true
      }
    } catch {}
    toast(L('Storage unavailable. Session only.', '存储空间不足或不可用，仅在本次会话保留。'))
    return false
  }
  function open(name, item) {
    say('')
    nav((old) => [...old, { name, item }])
  }
  function go(name, item) {
    say('')
    nav([{ name, item }])
  }
  function pop() {
    say('')
    nav((old) => (old.length > 1 ? old.slice(0, -1) : [{ name: 'today' }]))
  }
  function toggle(k, id) {
    const has = s[k].includes(id)
    patch({
      [k]: has ? s[k].filter((x) => x !== id) : [...s[k], id],
      ...(!has && k === 'saved' && screen.name === 'detail' && !locations.some((g) => g.id === id)
        ? { guides: [screen.item, ...s.guides] }
        : {}),
    })
    if (k === 'saved')
      toast(has ? L('Removed from saved', '已移出收藏') : L('Saved to Notes', '已收藏到手记'))
  }
  function select(g, shoot = false, route = null) {
    const found = s.route.stops.some((t) => t.id === g.id)
    const useRoute =
      route ||
      (found ? s.route : original.stops.some((t) => t.id === g.id) ? original : { name: g.place, stops: [g] })
    patch({
      active: g,
      scene: { ...g.scene },
      manual: g.settings || null,
      priority: g.priority ?? 1,
      route: useRoute,
    })
    nav(shoot ? [{ name: 'today' }, { name: 'conditions' }] : [{ name: 'today' }])
    toast(L('Shooting brief updated', '已更新拍摄计划'))
  }
  const scene = s.scene,
    values = s.manual || advice(scene, s.priority)
  const locations = [
    ...new Map(
      [...s.route.stops, ...presets, ...s.guides, ...s.posts, s.active].map((g) => [g.id, g]),
    ).values(),
  ]
  useEffect(() => {
    document.documentElement.lang = L('en', 'zh-CN')
  }, [s.cn])
  useEffect(() => {
    const onkey = (e) => {
      if (e.key === 'Escape' && stack.length > 1) pop()
    }
    window.addEventListener('keydown', onkey)
    return () => window.removeEventListener('keydown', onkey)
  }, [stack])
  const tabs = [
    ['today', 'wb_sunny', L('Today', '今天')],
    ['map', 'map', L('Map', '地图')],
    ['community', 'groups', L('Community', '社区')],
    ['notes', 'book_2', L('Notes', '手记')],
  ]
  const Page = {
    today: Home,
    map: MapScreen,
    community: Community,
    notes: Library,
    conditions: Conditions,
    advice: Advice,
    finder: Finder,
    review: Review,
    note: Note,
    route: Route,
    detail: Detail,
    import: Editor,
    post: Editor,
    help: Help,
    reset: Reset,
  }[name]
  function Reset() {
    return (
      <>
        <Bar>{L('Reset demo', '重置演示')}</Bar>
        <div className="pad">
          <p>
            {L(
              'Delete all local notes, posts, saved guides and settings?',
              '删除本机手记、帖子、已存攻略和设置？',
            )}
          </p>
          <Button
            onClick={() => {
              patch({ ...initial, cn: s.cn })
              go('today')
            }}
          >
            {L('Delete and reset', '删除并重置')}
          </Button>
          <Button cls="tonal" onClick={pop}>
            {L('Cancel', '取消')}
          </Button>
        </div>
      </>
    )
  }
  return (
    <C.Provider
      value={{
        db,
        s,
        patch,
        stack,
        scene,
        open,
        go,
        pop,
        screen,
        select,
        toggle,
        toast,
        values,
        locations,
        L,
      }}
    >
      <Stage>
        <div className={'app ' + name} key={name + stack.length}>
          <Status />
          <div className="body">
            <Page />
          </div>
          {stack.length === 1 && (
            <nav>
              {tabs.map(([key, icon, label]) => (
                <button key={key} aria-current={name === key ? 'page' : undefined} onClick={() => go(key)}>
                  <span>
                    <I n={icon} fill={name === key} />
                  </span>
                  {label}
                </button>
              ))}
            </nav>
          )}
          <div className="gesture" />
          {msg && (
            <div role="status" className="toast">
              {msg}
            </div>
          )}
        </div>
      </Stage>
    </C.Provider>
  )
}
async function boot() {
  let db, seed
  try {
    db = await dbOpen()
    seed = await load(db)
  } catch {}
  createRoot(document.getElementById('root')).render(<App db={db} seed={seed || initial} />)
}
boot()
