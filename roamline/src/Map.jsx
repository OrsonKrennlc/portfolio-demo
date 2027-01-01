import { useRef, useState, useLayoutEffect } from 'react'
import { ChevronLeft, ChevronRight, Check, List, Minus, Plus, Scan, MapPin } from 'lucide-react'
import { state, cityFor, itinerary, length, fmt, add, dateRange, transportLabel, thisDay } from './data'
import { useApp, Art, Bar, Sheet, Segments } from './ui'
import { useTiles } from '../../shared/useTiles'
const albums = {
  Shanghai: ['0f5dd', 'c149b', '368a7'],
  Kyoto: ['937e9', 'ba509'],
  Dali: ['ee431', '390ba', '5f813'],
  Sydney: ['fc1ef', 'b94d7', 'f3b86'],
  Melbourne: ['cd957'],
  Bukhara: ['19606', 'fcac2', 'f737b'],
}
const album = (t) => (Object.hasOwn(albums, t.city) ? albums[t.city] : [cityFor(t.city).photo])
export function Gallery({ photos, title }) {
  const [i, set] = useState(0)
  return (
    <Sheet title={title}>
      <div className="gallery">
        <Art id={photos[i]} alt={title + ' photo ' + (i + 1)} />
        {photos.length > 1 && (
          <>
            <div className="row">
              <button
                aria-label="Previous photo"
                onClick={() => set((i + photos.length - 1) % photos.length)}
              >
                <ChevronLeft />
              </button>
              {i + 1} of {photos.length}
              <button aria-label="Next photo" onClick={() => set((i + 1) % photos.length)}>
                <ChevronRight />
              </button>
            </div>
            {photos.map((p, j) => (
              <button key={j} aria-label={'Photo ' + (j + 1)} onClick={() => set(j)} aria-pressed={j === i}>
                <Art id={p} />
              </button>
            ))}
          </>
        )}
      </div>
    </Sheet>
  )
}
const sights = {
  Shanghai: {
    sha: [121.336, 31.197],
    'Fudan University': [121.503, 31.298],
    'Crowne Plaza Fudan': [121.505, 31.295],
    'Shanghai Hopsan': [121.518, 31.3],
    'Tubestation Pizza': [121.51, 31.3],
    'The Bund': [121.49, 31.24],
    'Yu Garden': [121.4935, 31.227],
    'City God Temple': [121.492, 31.225],
    'Shanghai Museum': [121.475, 31.23],
    'People’s Square': [121.474, 31.232],
  },
  Kyoto: { 'Kinkaku-ji': [135.729, 35.04], Gion: [135.776, 35.003], Arashiyama: [135.68, 35.01] },
  Sydney: {
    'Sydney Opera House': [151.215, -33.857],
    'Circular Quay': [151.21, -33.861],
    'Bondi Beach': [151.277, -33.891],
    'The Rocks': [151.208, -33.859],
  },
  Bukhara: {
    'Kalyan Minaret': [64.415, 39.776],
    'Ark of Bukhara': [64.411, 39.779],
    'Lyabi-Hauz': [64.42, 39.773],
  },
  Melbourne: {
    'Fitzroy Gardens': [144.981, -37.813],
    'Royal Botanic Gardens': [144.98, -37.83],
    'National Gallery of Victoria': [144.969, -37.822],
  },
  Dali: { 'Erhai Lake': [100.21, 25.7], 'Dali Old Town': [100.16, 25.69], Cangshan: [100.1, 25.68] },
}
function position(city, item) {
  const places = sights[city]
  if (!places) return null
  const names = [item.title, item.to, item.from].map((s) => s?.toLowerCase())
  const point = Object.entries(places).find(([name]) => names.includes(name.toLowerCase()))?.[1]
  if (!point) return null
  const [lon, lat] = point
  return {
    x: ((lon + 180) * 1024) / 360,
    y: (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) * 512,
  }
}
function draw(ctx, view, w, h, pins, tiles) {
  const size = view.z
  ctx.fillStyle = '#e9e7dc'
  ctx.fillRect(0, 0, w, h)
  for (const [a, b, layers] of tiles) {
    const x = (a - view.x) * size + w / 2,
      y = (b - view.y) * size + h / 2
    if (x > w || x + size < 0 || y > h || y + size < 0) continue
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(size / 2048, size / 2048)
    ctx.beginPath()
    ctx.rect(0, 0, 2049, 2049)
    ctx.clip()
    for (const [key, color, weight] of [
      ['park', '#c9dfc4'],
      ['water', '#acd7e6'],
      ['river', '#acd7e6', 2],
      ['street', '#fff', 0.9],
      ['road', '#fff', 1.8],
      ['highway', '#fff9d6', 3],
    ]) {
      if (!layers[key]) continue
      if (weight) {
        ctx.strokeStyle = color
        ctx.lineWidth = (weight * 2048) / size
        ctx.stroke(layers[key])
      } else {
        ctx.fillStyle = color
        ctx.fill(layers[key])
      }
    }
    ctx.restore()
  }
  ctx.beginPath()
  for (const p of pins) ctx.lineTo(w / 2 + (p.x - view.x) * size, h / 2 + (p.y - view.y) * size)
  ctx.lineWidth = 5
  ctx.strokeStyle = 'white'
  ctx.stroke()
  ctx.setLineDash([6, 5])
  ctx.lineWidth = 3
  ctx.strokeStyle = '#006d77'
  ctx.stroke()
}
const clamp = (val, lo, hi) => Math.max(lo, Math.min(hi, val))
function Plot({ pins, overview, selection, select, photos, anchor }) {
  const focus = selection.id
  const box = useRef(),
    canvas = useRef(),
    [size, resize] = useState([330, 370]),
    [view, move] = useState(null),
    points = useRef(new Map())
  const [w, h] = size
  useLayoutEffect(() => {
    const obs = new ResizeObserver(() => {
      const el = box.current
      if (el?.clientWidth) resize([el.clientWidth, el.clientHeight])
    })
    obs.observe(box.current)
    return () => obs.disconnect()
  }, [])
  const xs = pins.map((p) => p.x),
    ys = pins.map((p) => p.y)
  const min = overview ? 0.23 : 420,
    max = overview ? 2.3 : 4400
  const world = { x: 180, y: 482, z: Math.min(0.82, (w - 130) / 316) }
  const first = pins.find((p) => p.id === anchor)
  if (
    first &&
    (Math.abs(first.x - world.x) * world.z > w / 2 - 42 || Math.abs(first.y - world.y) * world.z > h / 2 - 56)
  ) {
    world.x = first.x
    world.y = first.y
  }
  const home = overview
    ? world
    : {
        x: (Math.min(...xs) + Math.max(...xs)) / 2,
        y: (Math.min(...ys) + Math.max(...ys)) / 2,
        z: clamp(
          Math.min(
            (w - 166) / (Math.max(...xs) - Math.min(...xs)),
            (h - 106) / (Math.max(...ys) - Math.min(...ys)),
          ),
          min,
          2600,
        ),
      }
  const current = view || home
  const tiles = useTiles(current.x, current.y, current.z, overview || !pins.length ? 0 : w, h)
  // Group stops that share a hit area. List rows can focus every stop individually.
  const groups = []
  for (const pin of pins) {
    const group = groups.find((g) => Math.hypot(pin.x - g.x, pin.y - g.y) * current.z < (overview ? 62 : 48))
    if (group) group.members.push(pin)
    else groups.push({ ...pin, members: [pin] })
  }
  const markers = groups.map((g) => {
    const active = g.members.find((p) => p.id === focus) || g.members[0]
    const next = g.members.findIndex((m) => m.id === focus) + 1
    return {
      ...active,
      cycle: g.members[next % g.members.length].id,
      count: g.members.length,
      n: g.members.map((m) => m.n).join('·'),
    }
  })
  const zoom = (n) => move({ ...current, z: clamp(current.z * n, min, max) })
  useLayoutEffect(() => {
    if (overview || !pins.length) return
    const ctx = canvas.current.getContext('2d')
    ctx.setTransform(2, 0, 0, 2, 0, 0)
    draw(ctx, current, w, h, pins, tiles)
  })
  const selected = pins.find((p) => p.id === focus)
  useLayoutEffect(() => {
    if (!selected) return
    move((v) => ({
      ...(v || home),
      x: selected.x,
      y: selected.y,
      z: overview ? (v || home).z : Math.max((v || home).z, 1800),
    }))
  }, [selection])
  const release = (e) => points.current.delete(e.pointerId)
  const drag = (e) => {
    const touches = points.current
    if (!touches.has(e.pointerId)) return
    const [a, b] = touches.get(e.pointerId),
      dx = e.clientX - a,
      dy = e.clientY - b
    touches.set(e.pointerId, [e.clientX, e.clientY])
    if (touches.size === 2) {
      const [x, y] = [...touches.values()].find((pt) => pt !== touches.get(e.pointerId))
      zoom(Math.hypot(e.clientX - x, e.clientY - y) / Math.max(1, Math.hypot(a - x, b - y)))
      return
    }
    const scale = (box.current.getBoundingClientRect().width / w) * current.z
    const { x, y, z } = current
    move({
      x: clamp(x - dx / scale, overview ? -2423 : home.x - 0.45, overview ? 835 : home.x + 0.45),
      y: clamp(y - dy / scale, overview ? -106 : home.y - 0.45, overview ? 1509 : home.y + 0.45),
      z,
    })
  }
  return (
    <div className="plot" ref={box}>
      <div
        className="surface"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          points.current.set(e.pointerId, [e.clientX, e.clientY])
        }}
        onPointerMove={drag}
        onLostPointerCapture={release}
        onPointerUp={release}
        onPointerCancel={release}
      >
        {overview ? (
          <Art
            id="b2aec"
            style={{
              width: 3258 * current.z,
              left: w / 2 - (2423 + current.x) * current.z,
              top: h / 2 - (106 + current.y) * current.z,
            }}
          />
        ) : (
          <canvas ref={canvas} width={w * 2} height={h * 2} />
        )}
      </div>
      {markers.map((p) => (
        <button
          className={'pin ' + (overview ? 'destination' : '')}
          key={p.id}
          style={{ left: w / 2 + (p.x - current.x) * current.z, top: h / 2 + (p.y - current.y) * current.z }}
          aria-pressed={focus === p.id}
          aria-label={'Locate ' + p.label}
          onClick={() => select(p.cycle)}
        >
          {photos ? (
            <Art id={album(p.trip)[0]} />
          ) : overview ? (
            p.count > 1 ? (
              p.count
            ) : (
              <MapPin size={21} />
            )
          ) : (
            p.n
          )}
          {(overview || focus === p.id) && (
            <small>
              {p.label}
              {overview && p.count > 1 ? ' +' + (p.count - 1) : ''}
            </small>
          )}
        </button>
      ))}
      <div className="zoom glass">
        {[
          [Plus, 'Zoom in', 1.5],
          [Minus, 'Zoom out', 0.67],
          [Scan, 'Reset map', 0],
        ].map(([Icon, name, n]) => (
          <button
            key={name}
            disabled={(n > 1 && current.z >= max) || (n > 0 && n < 1 && current.z <= min)}
            aria-label={name}
            onClick={() => {
              if (n) zoom(n)
              else {
                move(null)
                select(null)
              }
            }}
          >
            <Icon size={20} />
          </button>
        ))}
      </div>
      {!overview && (
        <div className="credits">
          <a target="_blank" rel="noreferrer" href="https://openfreemap.org/">
            OpenFreeMap
          </a>{' '}
          ·{' '}
          <a target="_blank" rel="noreferrer" href="https://openmaptiles.org/">
            OpenMapTiles
          </a>{' '}
          ·{' '}
          <a target="_blank" rel="noreferrer" href="https://www.openstreetmap.org/copyright">
            © OpenStreetMap
          </a>
        </div>
      )}
    </div>
  )
}
export function PhotoMap({ selected, initialDay = 0, isTab, initialPhotos }) {
  const { data, push, sheet } = useApp()
  const [filter, choose] = useState(initialPhotos ? 'Photos' : 'Trips'),
    [selection, setSelection] = useState({ id: null }),
    [requested, change] = useState(initialDay),
    [expanded, expand] = useState(false)
  const focus = selection.id
  const select = (id) => setSelection({ id })
  const photos = filter === 'Photos',
    overview = !selected
  const trips = data.trips.filter((t) => !photos || (state(t) === 'Past' && Object.hasOwn(albums, t.city)))
  const trip = trips.find((t) => t.id === (selected || focus)) || trips[0]
  const day = overview ? 0 : Math.min(requested, length(trip) - 1)
  const items = overview ? [] : itinerary(trip, day)
  const rows = overview
    ? trips.map((t) => ({ ...cityFor(t.city), id: t.id, label: t.city, trip: t }))
    : items.map((item, i) => ({
        ...position(trip.city, item),
        n: i + 1,
        id: item.id,
        label: transportLabel(item),
        item,
      }))
  const pins = rows.filter(
    (r, i) =>
      r.x != null && (!overview || rows.findIndex((o) => o.label === r.label) === i || r.id === focus),
  )
  const list = useRef()
  const locate = (id) => {
    select(id)
    if (overview) {
      expand(false)
      return
    }
    const el = list.current?.querySelector('[data-stop="' + id + '"]')
    if (el) list.current.scrollTop = el.offsetTop - list.current.offsetTop
  }
  const open = (t) =>
    photos
      ? sheet({ type: 'gallery', photos: album(t), title: t.city })
      : push('map', { selected: t.id, initialDay: thisDay(t) })
  return (
    <div className="scroll">
      <div className={'atlas ' + (isTab ? 'docked' : '')}>
        {isTab ? (
          <header className="headline row">
            <h1>Map</h1>
            <button
              className="glass circle"
              onClick={() => expand(!expanded)}
              aria-pressed={expanded}
              aria-label="Destination list"
            >
              <List />
            </button>
          </header>
        ) : (
          <Bar title={overview ? 'Photo map' : trip.city} />
        )}
        {overview ? (
          <Segments
            labels={['Trips', 'Photos']}
            value={filter}
            change={(f) => {
              choose(f)
              select(null)
            }}
          />
        ) : (
          <div className="row datebar">
            <button
              aria-label="Previous day"
              disabled={!day}
              onClick={() => {
                change(day - 1)
                select(null)
              }}
            >
              <ChevronLeft />
            </button>
            Day {day + 1} · {fmt(add(trip.start, day))}
            <button
              aria-label="Next day"
              disabled={day + 1 === length(trip)}
              onClick={() => {
                change(day + 1)
                select(null)
              }}
            >
              <ChevronRight />
            </button>
          </div>
        )}
        {pins.length ? (
          <Plot
            key={filter + day}
            {...{ overview, photos, pins, selection }}
            select={locate}
            anchor={trips[0]?.id}
          />
        ) : (
          <div className="emptyplan">
            <MapPin />
            <h3>
              {overview ? 'No mapped trips' : items.length ? 'No matching map locations' : 'No stops yet'}
            </h3>
            <p>
              {overview
                ? 'Only sample destinations have map locations.'
                : 'Add a suggested place in the itinerary to see it here.'}
            </p>
          </div>
        )}
        {overview ? (
          <>
            <div className="row maplabel">
              <strong>
                {photos ? 'Travel albums' : 'Destinations'} · {trips.length}
              </strong>
              <button className="link" onClick={() => expand(!expanded)}>
                {expanded ? 'Collapse' : 'View all'}
              </button>
            </div>
            <div className={'places ' + (expanded ? 'expanded' : '')}>
              {(expanded ? trips : trip ? [trip] : []).map((t) => (
                <div className="triprow" key={t.id}>
                  <button className="line" onClick={() => open(t)}>
                    <Art id={cityFor(t.city).photo} />
                    <div>
                      <strong>{t.city}</strong>
                      <p>
                        {photos
                          ? album(t).length + (album(t).length === 1 ? ' photo' : ' photos')
                          : dateRange(t)}
                      </p>
                    </div>
                    <ChevronRight size={18} />
                  </button>
                  {cityFor(t.city).x != null && (
                    <button
                      className="circle"
                      aria-label={'Center ' + t.city}
                      onClick={() => {
                        select(t.id)
                        expand(false)
                      }}
                    >
                      <MapPin size={20} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="row maplabel">
              <small>
                Approximate stop order · {pins.length}/{items.length} pinned
              </small>
              <button className="link" onClick={() => push('detail', { id: trip.id, initialDay: day })}>
                Itinerary
              </button>
            </div>
            <div className="places expanded" ref={list}>
              {rows.map((r) => (
                <button
                  key={r.id}
                  data-stop={r.id}
                  className="line stop"
                  aria-pressed={r.id === focus}
                  onClick={() =>
                    r.x == null || r.id === focus
                      ? sheet({
                          type: 'item',
                          kind: r.item.type,
                          item: r.item,
                          id: trip.id,
                          day,
                          onDay: change,
                        })
                      : select(r.id)
                  }
                >
                  <span>{r.n}</span>
                  <div>
                    {r.label}
                    <small>
                      {r.item.start} ·{' '}
                      {r.x == null ? 'No pin · Edit' : r.id === focus ? 'Edit stop' : 'Show on map'}
                    </small>
                  </div>
                  <ChevronRight size={18} />
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
