import React, { useRef, useState, useLayoutEffect, useEffect } from 'react'
import legs from './assets/walk.json'
import bay from './assets/bay.json'
import atlas from './assets/atlas.json'
import {
  I,
  Circle,
  Button,
  useApp,
  length,
  placeOf,
  titleOf,
  routeFor,
  routeName,
  matchesGuide,
  dist,
  photo,
  clamp,
  mapsURL,
} from './core'
const project = ([x, y]) => [
  ((x + 180) / 360) * 8192,
  (1 - Math.asinh(Math.tan((clamp(y, -85, 85) * Math.PI) / 180)) / Math.PI) * 4096,
]
const invert = ([x, y]) => [
  (x / 8192) * 360 - 180,
  (Math.atan(Math.sinh(Math.PI * (1 - y / 4096))) * 180) / Math.PI,
]
const cache = [...bay, ...atlas].map(([x, y, d]) => [
  x,
  y,
  Object.fromEntries(Object.entries(d).map(([k, p]) => [k, new Path2D(p)])),
])
const labels = [
  ['PACIFIC OCEAN', -122.493, 37.802],
  ['PRESIDIO', -122.463, 37.797],
  ['Golden Gate Bridge', -122.477, 37.817],
  ['San Francisco Bay', -122.442, 37.827],
  ['Marina District', -122.438, 37.801],
  ['Pacific Heights', -122.436, 37.792],
  ['San Francisco', -122.424, 37.778],
  ['Sea Cliff', -122.492, 37.787],
  ['Lincoln Blvd', -122.476, 37.798],
  ['Baker Beach', -122.484, 37.792],
  ['Fort Point', -122.475, 37.8105],
  ['Crissy Field', -122.466, 37.805],
  ['Kunming Lake', 116.2682, 39.9934, '昆明湖'],
  ['Longevity Hill', 116.26796, 39.9984, '万寿山'],
  ['East Gate', 116.2761, 39.9967, '东宫门'],
  ['Jingming Tower', 116.26775, 39.98497, '景明楼'],
  ['Forbidden City', 116.3903, 39.9167, '故宫'],
  ['Jingshan Park', 116.3904, 39.9245, '景山公园'],
  ['Beihai Park', 116.3821, 39.9273, '北海公园'],
  ['Mutianyu', 116.55379, 40.42541, '慕田峪村'],
  ['Huangpu River', 121.4901, 31.238, '黄浦江'],
  ['Lujiazui', 121.4997, 31.2395, '陆家嘴'],
  ['Lake Kawaguchiko', 138.764, 35.5203, '河口湖'],
  ['Eiffel Tower', 2.2945, 48.8583, '埃菲尔铁塔'],
  ['Seine', 2.2969, 48.8626, '塞纳河'],
  ['Pacific Ocean', -117.254, 32.885, '太平洋'],
  ['UC San Diego', -117.238, 32.882, '加州大学圣迭戈分校'],
  ['Golden Gate Park', -122.482, 37.77],
]
function extent(points, w, h, mini) {
  const a = points.map(project),
    xs = a.map((p) => p[0]),
    ys = a.map((p) => p[1]),
    x = Math.min(...xs),
    y = Math.min(...ys),
    dx = Math.max(...xs) - x,
    dy = Math.max(...ys) - y
  return [
    x + dx / 2,
    y + dy / 2,
    Math.min(
      2000,
      (w - (mini ? 26 : 95)) / (dx || 0.001),
      (h - (mini ? (h > 140 ? 54 : 23) : 120)) / (dy || 0.001),
    ),
  ]
}
export function Chart({ route, current, choose, mini = false, extra = [], gps, walk, pick }) {
  const { L } = useApp(),
    canvas = useRef(),
    [size, setSize] = useState([0, 0]),
    [view, setView] = useState(null),
    pointer = useRef({}),
    drag = useRef(false)
  const [w, h] = size,
    points = route.stops,
    path = route.path || points.map((p) => p.pt),
    coords = current?.pt
  useLayoutEffect(() => {
    const el = canvas.current
    function resize() {
      setSize([el.clientWidth, el.clientHeight])
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  useEffect(() => {
    setView(null)
  }, [route])
  const fit = () => extent(path.length ? path : [coords], w, h, mini)
  const [cx, cy, z] = view || fit()
  const xy = (p) => {
    const [a, b] = project(p)
    return [(a - cx) * z + w / 2, (b - cy) * z + h / 2]
  }
  const focus = (pt, zoom) => {
    if (pt) setView([...project(pt), zoom || Math.max(z, 1150)])
  }
  useEffect(() => {
    if (!w || mini) return
    if (walk && current) focus(current.pt, 1400)
    else if (current) {
      const [x, y] = xy(current.pt)
      if (x < 36 || x > w - 36 || y < 36 || y > h - 36) focus(current.pt, 1000)
    }
  }, [current?.id, walk, w])
  useEffect(() => {
    if (gps) focus(gps, 1400)
  }, [gps])
  const outside = !cache.some(([x, y]) => x === Math.floor(cx) && y === Math.floor(cy))
  useLayoutEffect(() => {
    if (!w || !h || z <= 0) return
    const c = canvas.current.getContext('2d'),
      d = 3
    c.canvas.width = w * d
    c.canvas.height = h * d
    c.scale(d, d)
    c.fillStyle = '#e8edf5'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#d4ddea'
    c.lineWidth = 1
    for (let q = 0; q < w + h; q += 38) {
      c.beginPath()
      c.moveTo(q, 0)
      c.lineTo(q, h)
      c.moveTo(0, q)
      c.lineTo(w, q)
      c.stroke()
    }
    for (const [tx, ty, paths] of cache) {
      const left = (tx - cx) * z + w / 2,
        top = (ty - cy) * z + h / 2
      if (left > w || top > h || left + z < 0 || top + z < 0) continue
      c.save()
      c.translate(left, top)
      c.beginPath()
      c.rect(-0.3, -0.3, z + 0.6, z + 0.6)
      c.clip()
      c.scale(z / 2048, z / 2048)
      c.fillStyle = '#eeece8'
      c.fillRect(-1, -1, 2050, 2050)
      for (const [key, col] of Object.entries({
        park: '#cde6ce',
        grass: '#bbdfbf',
        wood: '#a8d7b5',
        sand: '#ffebc5',
        sea: '#a3d4fa',
      })) {
        if (paths[key]) {
          c.fillStyle = col
          c.fill(paths[key], 'evenodd')
        }
      }
      for (const [key, width, col] of [
        ['path', 0.85, '#fcfffa'],
        ['st', 2, '#fff'],
        ['rd', 3.8, '#fff'],
        ['hwy', 6, '#fffffa'],
        ['hwy', 3.2, '#ffcf80'],
      ]) {
        if (paths[key]) {
          c.strokeStyle = col
          c.lineWidth = ((width * 2048) / z) * clamp(z / 800, 0.48, 1.7)
          c.stroke(paths[key])
        }
      }
      c.restore()
    }
    if (!mini)
      labels.forEach(([en, x, y, zh], i) => {
        const s = L(en, zh || en)
        if ((z < 500 && i > 7) || (z < 210 && i % 3)) return
        const [a, b] = xy([x, y])
        if (
          points.some((p) => {
            let [px, py] = xy(p.pt)
            return Math.abs(px - a) < 50 && Math.abs(py - b) < 24
          })
        )
          return
        c.font = i < 2 ? 'bold 11px sans-serif' : '600 11px sans-serif'
        c.fillStyle = i === 0 ? '#427b9f' : '#486054'
        c.textAlign = 'center'
        c.lineWidth = 2.6
        c.strokeStyle = '#ffffffa8'
        c.strokeText(s, a, b)
        c.fillText(s, a, b)
      })
    if (path.length > 1) {
      c.beginPath()
      path.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...xy(p)))
      c.lineJoin = 'round'
      c.lineCap = 'round'
      if (!route.path) c.setLineDash([6, 7])
      for (const [col, width] of [
        ['white', mini ? 5 : 9],
        ['#2355da', mini ? 2.7 : 5],
      ]) {
        c.strokeStyle = col
        c.lineWidth = width
        c.stroke()
      }
    }
  }, [w, h, cx, cy, z, route, L])
  const at = (e) => {
    let rect = canvas.current.getBoundingClientRect()
    return [((e.clientX - rect.left) * w) / rect.width, ((e.clientY - rect.top) * h) / rect.height]
  }
  const zoom = (k) => setView([cx, cy, clamp(z * k, 0.04, 4900)])
  const events = mini
    ? {}
    : {
        onPointerDown: (e) => {
          e.target.setPointerCapture(e.pointerId)
          pointer.current[e.pointerId] = at(e)
          drag.current = false
        },
        onPointerMove: (e) => {
          const old = pointer.current[e.pointerId]
          if (!old) return
          const pt = at(e),
            dx = pt[0] - old[0],
            dy = pt[1] - old[1]
          if (!drag.current && Math.hypot(dx, dy) < 3) return
          drag.current = true
          pointer.current[e.pointerId] = pt
          const other = Object.values(pointer.current).find((p) => p !== pt)
          if (other)
            zoom(
              Math.hypot(pt[0] - other[0], pt[1] - other[1]) /
                Math.max(1, Math.hypot(old[0] - other[0], old[1] - other[1])),
            )
          else setView([cx - dx / z, cy - dy / z, z])
        },
        onPointerUp: (e) => {
          delete pointer.current[e.pointerId]
          if (pick && !drag.current) {
            const [x, y] = at(e)
            pick(invert([(x - w / 2) / z + cx, (y - h / 2) / z + cy]))
          }
        },
        onPointerCancel: (e) => {
          delete pointer.current[e.pointerId]
        },
        onWheel: (e) => zoom(e.deltaY < 0 ? 1.22 : 0.82),
      }
  return (
    <div className={'mapview ' + (mini ? 'mini' : '')}>
      <canvas ref={canvas} {...events} />
      {w > 0 &&
        [...extra, ...points].map((p, i) => {
          const [left, top] = xy(p.pt),
            j = i - extra.length,
            sel = current?.id === p.id
          if (mini)
            return (
              <span className="tinyPin" key={i} style={{ left, top }}>
                {j + 1}
              </span>
            )
          if (left < 0 || left > w || top < 0 || top > h) return null
          return (
            <button
              className={'pin ' + (sel ? 'sel ' : '') + (j < 0 ? 'place' : '')}
              key={i}
              style={{ left, top }}
              aria-label={placeOf(p, L)}
              onClick={() => choose?.(p)}
            >
              <b>{j < 0 ? <I n="photo_camera" fill /> : j + 1}</b>
            </button>
          )
        })}
      {gps && <span className="gps" style={{ left: xy(gps)[0], top: xy(gps)[1] }} />}
      {!mini && (
        <>
          <div className="zoom">
            <Circle n="add" label={L('Zoom in', '放大')} act={() => zoom(1.5)} />
            <Circle n="remove" label={L('Zoom out', '缩小')} act={() => zoom(0.67)} />
            <Circle n="fit_screen" label={L('Fit route', '全览路线')} act={() => setView(null)} />
          </div>
          <a
            className="credit"
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer"
          >
            © OpenStreetMap · OpenFreeMap
          </a>
          {outside && (
            <small className="outside">
              {L('Outside offline map · use Maps', '超出离线范围，请用外部地图')}
            </small>
          )}
        </>
      )}
    </div>
  )
}
export function MapScreen() {
  const { s, L, open, pop, toast, select, locations, screen } = useApp(),
    [current, set] = useState(screen.item || s.active),
    [gps, locate] = useState(null),
    [walk, start] = useState(false),
    [leg, part] = useState(0),
    [step, stepTo] = useState(0),
    [search, query] = useState(''),
    [finding, find] = useState(false)
  const route = React.useMemo(() => routeFor(current, s.route), [current, s.route]),
    stops = route.stops,
    idx = stops.findIndex((p) => p.id === current.id),
    extras = locations.filter((p) => !stops.some((t) => t.id === p.id || dist(t.pt, p.pt) < 0.03))
  if (idx < 0 && !extras.some((p) => p.id === current.id)) extras.push(current)
  const goGPS = () => {
    if (!navigator.geolocation) return toast(L('Location unavailable', '定位不可用'))
    find(true)
    navigator.geolocation.getCurrentPosition(
      (p) => {
        locate([p.coords.longitude, p.coords.latitude])
        find(false)
      },
      () => {
        find(false)
        toast(L('Location unavailable. Choose a pin.', '定位不可用，请选择机位。'))
      },
      { timeout: 8500 },
    )
  }
  const next = idx >= 0 ? stops[idx + 1] : null
  const walking = walk && route.example,
    guide = walking ? legs[leg] : null,
    cue = guide?.steps[step],
    dest = walking ? stops[leg + 1] : current
  const nextTurn = () => {
    if (step < guide.steps.length - 1) stepTo(step + 1)
    else if (leg === 0) {
      part(1)
      stepTo(0)
      set(stops[1])
    } else {
      start(false)
      set(stops[2])
    }
  }
  const previous = () => {
    if (step > 0) stepTo(step - 1)
    else if (leg > 0) {
      part(0)
      stepTo(legs[0].steps.length - 1)
      set(stops[0])
    }
  }
  if (walking && guide && cue) {
    const dir =
      cue.type === 'depart'
        ? L('Start walking', '开始步行')
        : cue.type === 'arrive'
          ? L('Arrive at', '到达')
          : cue.dir === 'straight'
            ? L('Continue', '直行')
            : cue.dir?.includes('left')
              ? L('Turn left', '左转')
              : L('Turn right', '右转')
    return (
      <div className="mapPage">
        <div className="walkNav">
          <Circle label={L('End preview', '结束预览')} n="close" act={() => start(false)} />
          <div>
            <small>
              {L('Walk preview', '步行预览')} · {leg + 1} → {leg + 2} · {guide.minutes} {L('min', '分钟')}
            </small>
            <h3>{placeOf(dest, L)}</h3>
          </div>
        </div>
        <Chart
          current={dest}
          route={route}
          gps={cue.at}
          choose={(p) => {
            set(p)
            start(false)
          }}
        />
        <section className="pad">
          <div className="cue">
            <I
              n={
                cue.type === 'depart'
                  ? 'directions_walk'
                  : cue.type === 'arrive'
                    ? 'flag'
                    : cue.dir === 'straight'
                      ? 'directions_walk'
                      : cue.dir?.includes('left')
                        ? 'turn_left'
                        : 'turn_right'
              }
            />
            <div>
              <h3>
                {dir}{' '}
                {cue.type === 'arrive'
                  ? placeOf(dest, L)
                  : L(
                      { 十七孔桥: 'Seventeen-Arch Bridge', 东堤: 'East Causeway' }[cue.road] || cue.road,
                      cue.road,
                    )}
              </h3>
              <small>
                {cue.m > 0 ? cue.m + ' m · ' : ''}
                {L('Step', '步骤')} {step + 1}/{guide.steps.length}
              </small>
            </div>
          </div>
          <div className="row">
            <Circle
              n="arrow_back"
              label={L('Previous turn', '上一步')}
              disabled={!leg && !step}
              act={previous}
            />
            <Button cls="tonal" onClick={nextTurn}>
              {cue.type === 'arrive'
                ? leg
                  ? L('Finish', '完成')
                  : L('Next stop', '下一站')
                : L('Next turn', '下一步')}
            </Button>
            <a className="btn" target="_blank" rel="noreferrer" href={mapsURL(dest.pt)}>
              <I n="directions" />
              {L('Navigate', '导航')}
            </a>
          </div>
        </section>
      </div>
    )
  }
  return (
    <div className="mapPage">
      <div className="searchline">
        {screen.item && <Circle n="arrow_back" label={L('Back', '返回')} act={pop} />}
        <label>
          <I n="search" />
          <input
            placeholder={L('Find a photo spot', '搜索机位')}
            value={search}
            onChange={(e) => query(e.target.value)}
          />
          {search && <Circle n="close" label={L('Clear', '清空')} act={() => query('')} />}
        </label>
        <Circle
          n={finding ? 'hourglass_empty' : 'my_location'}
          label={L('My location', '我的位置')}
          act={goGPS}
        />
      </div>
      {search && (
        <div className="results">
          {[...stops, ...extras]
            .filter((p) => matchesGuide(p, search))
            .map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  set(p)
                  query('')
                  start(false)
                }}
              >
                <I n="place" />
                {placeOf(p, L)}
              </button>
            ))}
          {![...stops, ...extras].some((p) => matchesGuide(p, search)) && (
            <p>{L('No saved spot found', '未找到机位')}</p>
          )}
        </div>
      )}
      <Chart
        route={route}
        current={current}
        choose={(p) => {
          set(p)
          start(false)
        }}
        extra={extras}
        gps={gps}
        walk={walk}
      />
      <section className="mapinfo">
        <div className="hrow">
          {route === s.route && stops.length > 1 ? (
            <button className="link" onClick={() => open('route')}>
              <I n="route" />
              {routeName(route, L)} · {length(route.path || stops.map((p) => p.pt)).toFixed(1)} km
            </button>
          ) : (
            <button className="link" onClick={() => open('detail', current)}>
              <I n="location_on" />
              {titleOf(current, L)}
            </button>
          )}
          <Circle n="add_location_alt" label={L('Import a guide', '导入攻略')} act={() => open('import')} />
        </div>
        {stops.length > 1 && (
          <div className="stops">
            {stops.map((p, i) => (
              <button key={p.id} aria-pressed={p.id === current.id} onClick={() => set(p)}>
                {i + 1} · {placeOf(p, L)}
              </button>
            ))}
          </div>
        )}
        <button className="spot" onClick={() => open('detail', current)}>
          <img src={photo(current)} />
          <div>
            <h3>{placeOf(current, L)}</h3>
            <small>
              {gps ? dist(gps, current.pt).toFixed(2) + ' km · ' : ''}
              {current.pt[1].toFixed(4)}°, {current.pt[0].toFixed(4)}°
            </small>
          </div>
          <I n="chevron_right" />
        </button>
        {walk && (
          <p className="hint">
            {L('Route preview', '路线预览')} ·{' '}
            {next ? L('Next stop: ', '下一站：') + placeOf(next, L) : L('Final stop', '终点')}
          </p>
        )}
        <div className="row">
          {walk ? (
            <Button cls="tonal" n="close" onClick={() => start(false)}>
              {L('End', '结束')}
            </Button>
          ) : (
            <Button cls="tonal" n="center_focus_strong" onClick={() => select(current, true)}>
              {L('Shoot', '拍摄')}
            </Button>
          )}
          {walk && next ? (
            <Button onClick={() => set(next)}>
              {L('Next', '下一站')}
              <I n="arrow_forward" />
            </Button>
          ) : !walk && idx >= 0 && stops.length > 1 ? (
            <Button
              cls="tonal"
              n="directions_walk"
              onClick={() => {
                if (!next) set(stops[0])
                part(next ? idx : 0)
                stepTo(0)
                start(true)
              }}
            >
              {L('Preview', '预览')}
            </Button>
          ) : null}
          <a
            className="btn"
            target="_blank"
            rel="noreferrer"
            aria-label={L('Navigate', '导航')}
            href={mapsURL(current.pt)}
          >
            <I n="directions" />
            {L('Go', '导航')}
          </a>
        </div>
      </section>
    </div>
  )
}
