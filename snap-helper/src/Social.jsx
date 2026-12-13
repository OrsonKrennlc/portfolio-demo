import React, { useState } from 'react'
import {
  useApp,
  Button,
  I,
  Circle,
  Group,
  Bar,
  Exps,
  validPt,
  guideTip,
  titleOf,
  placeOf,
  routeName,
  routeSummary,
  matchesGuide,
  condLabels,
  presets,
  original,
  photo,
  advice,
  id,
  mapsURL,
  defaultScene,
  steps,
  pics,
  sceneKeys,
} from './core'
import oldBookmarks from './assets/legacy-bookmarks.json'
import { Chart } from './Map'
import { Grid, gridNames } from './Shoot'
function safe(url) {
  try {
    return typeof url === 'string' && ['http:', 'https:'].includes(new URL(url).protocol)
  } catch {
    return false
  }
}
function validGuide(data) {
  if (
    !data ||
    !validPt(data.pt) ||
    typeof data.title !== 'string' ||
    !data.title.trim() ||
    typeof data.place !== 'string' ||
    typeof data.tip !== 'string'
  )
    throw Error('guide')
  const scene = { ...defaultScene }
  sceneKeys.forEach((k, i) => {
    let n = data.scene?.[k]
    if (Number.isInteger(n) && n >= 0 && n < condLabels((a) => a)[i].length) scene[k] = n
  })
  const settings =
    data.settings?.length === 3 &&
    steps.every((s, i) => Number.isInteger(data.settings[i]) && s[data.settings[i]])
      ? [...data.settings]
      : null
  return {
    id: id(),
    title: data.title.slice(0, 60),
    place: data.place.slice(0, 70),
    pt: data.pt.slice(0, 2),
    tip: data.tip.slice(0, 500),
    key: Object.hasOwn(pics, data.key) ? String(data.key) : 'summer',
    grid: [0, 1, 2, 3].includes(data.grid) ? data.grid : 0,
    author: String(data.author || 'Guest').slice(0, 42),
    source: safe(data.source) ? String(data.source) : '',
    settings,
    scene,
    unverified: true,
  }
}
export function shareIn() {
  try {
    if (location.hash.startsWith('#guide='))
      return validGuide(JSON.parse(decodeURIComponent(location.hash.slice(7))))
  } catch {}
  return null
}
function exportData(g) {
  const { title, place, pt, tip, key, grid, author, scene, settings, source } = g
  return { title, place, pt, tip, key, grid, author, scene, settings, source }
}
async function share(g, L, toast) {
  const text = [
    titleOf(g, L) + ' · ' + placeOf(g, L),
    guideTip(g, L),
    gridNames(L)[g.grid],
    mapsURL(g.pt),
  ].join('\n')
  const url =
    location.protocol.startsWith('http') && !['127.0.0.1', 'localhost'].includes(location.hostname)
      ? location.href.split('#')[0] + '#guide=' + encodeURIComponent(JSON.stringify(exportData(g)))
      : ''
  try {
    if (navigator.share) {
      const a = { title: g.title, text, ...(url ? { url } : {}) }
      if (g.photo) {
        const raw = atob(g.photo.split(',')[1]),
          file = new File([Uint8Array.from(raw, (c) => c.charCodeAt(0))], 'snap.jpg', { type: 'image/jpeg' })
        if (navigator.canShare?.({ files: [file] })) a.files = [file]
      }
      await navigator.share(a)
    } else {
      await navigator.clipboard.writeText(text + (url ? '\n' + url : ''))
      toast(L('Tip and location copied', '已复制构图建议和位置'))
    }
  } catch (e) {
    if (e.name !== 'AbortError') toast(L('Use Download guide to share a file', '可下载攻略文件分享'))
  }
}
function Toggle({ item: g, like = false }) {
  const { s, L, toggle } = useApp(),
    key = like ? 'liked' : 'saved',
    on = s[key].includes(g.id)
  const label = like ? L('Like', '点赞') : L('Save guide', '收藏攻略')
  if (like)
    return (
      <button
        className={'like ' + (on ? 'liked' : '')}
        aria-label={label}
        aria-pressed={on}
        onClick={() => toggle(key, g.id)}
      >
        <I n="favorite" fill={on} />
        {(g.likes || 0) + Number(on)}
      </button>
    )
  return <Circle n="bookmark" label={label} aria-pressed={on} fill={on} act={() => toggle(key, g.id)} />
}
// Removed examples remain accessible only when a previous visitor bookmarked them.
function savedExamples(saved) {
  return [
    ...original.stops.slice(1),
    ...oldBookmarks
      .filter((g) => saved.includes(g.id))
      .map((g) => ({ ...g, scene: { ...defaultScene, ...g.scene } })),
  ].filter((g) => saved.includes(g.id))
}
function ListItem({ g, act, sub }) {
  const { L } = useApp()
  return (
    <button className="spot" onClick={act}>
      <img src={photo(g)} />
      <div>
        <h3>{titleOf(g, L) || placeOf(g.guide, L)}</h3>
        <small>{sub || placeOf(g, L)}</small>
      </div>
      <I n="chevron_right" />
    </button>
  )
}
export function Community() {
  const { L, s, open } = useApp(),
    [filter, set] = useState(0),
    [query, search] = useState('')
  const list = [...s.posts, ...presets, ...(filter === 1 ? savedExamples(s.saved) : [])].filter(
    (g) => (!filter || (filter === 1 ? s.saved.includes(g.id) : g.mine)) && matchesGuide(g, query),
  )
  return (
    <>
      <header>
        <h1>{L('Community', '社区')}</h1>
        <Circle n="add" cls="primary" label={L('Share a shot', '分享作品')} act={() => open('post')} />
      </header>
      <div className="scroll pad">
        <label className="search">
          <I n="search" />
          <input
            placeholder={L('Find a spot or photographer', '搜索机位或摄影师')}
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <Group
          value={filter}
          change={set}
          values={[L('Explore', '发现'), L('Saved', '已收藏'), L('My posts', '我的发布')]}
        />
        {list.map((g) => (
          <article key={g.id}>
            <button
              className="postImg"
              data-photo={g.photo ? undefined : g.key}
              onClick={() => open('detail', g)}
            >
              <img loading="lazy" src={photo(g)} />
              <span>
                <I n="location_on" fill />
                {placeOf(g, L)}
              </span>
            </button>
            <div className="postInfo">
              <button onClick={() => open('detail', g)}>
                <h3>{titleOf(g, L)}</h3>
                <small>
                  {g.author} · {gridNames(L)[g.grid]}
                </small>
              </button>
              <Toggle item={g} like />
              <Toggle item={g} />
            </div>
          </article>
        ))}
        {!list.length && (
          <div className="empty">
            <I n="photo_library" />
            <p>{L('No shots here yet', '还没有作品')}</p>
            <Button
              onClick={() => {
                set(0)
                search('')
              }}
            >
              {L('Explore all', '浏览所有作品')}
            </Button>
          </div>
        )}
      </div>
    </>
  )
}
export function Library() {
  const { s, open, L } = useApp(),
    [tab, set] = useState(0)
  const guides = [...presets, ...s.guides, ...s.posts]
  const items =
    tab === 0
      ? s.notes
      : tab === 2
        ? guides
        : [
            ...new Map(
              [
                ...s.notes.map((n) => n.guide),
                ...savedExamples(s.saved),
                ...s.route.stops,
                s.active,
                ...guides,
              ]
                .filter((g) => s.saved.includes(g.id))
                .map((g) => [g.id, g]),
            ).values(),
          ]
  return (
    <>
      <header>
        <h1>{L('Field notes', '现场手记')}</h1>
        <Circle n="help" label={L('Help', '帮助')} act={() => open('help')} />
        <Circle n="add" label={L('Import guide', '导入攻略')} cls="primary" act={() => open('import')} />
      </header>
      <div className="scroll pad">
        <Group
          values={[L('Shots', '拍摄记录'), L('Saved', '收藏'), L('Guides', '攻略')]}
          value={tab}
          change={set}
        />
        {items.map((g) => (
          <ListItem
            g={g}
            key={g.id}
            sub={
              !tab ? new Date(g.created).toLocaleDateString() + ' · ' + gridNames(L)[g.grid] : placeOf(g, L)
            }
            act={() => open(tab ? 'detail' : 'note', g)}
          />
        ))}
        {!items.length && (
          <div className="empty">
            <I n={tab ? 'bookmark' : 'add_a_photo'} />
            <h2>{tab ? L('Save a guide', '收藏攻略') : L('Your next shot', '下一次快门')}</h2>
            <p>
              {tab
                ? L('Bookmark guides to find them here.', '收藏的拍摄攻略会出现在这里。')
                : L(
                    'Keep a photo, the conditions and the settings you used together.',
                    '把照片、现场条件和使用的参数一并保留。',
                  )}
            </p>
            <Button
              n={tab ? 'explore' : 'center_focus_strong'}
              onClick={() => (tab ? set(2) : open('finder'))}
            >
              {tab ? L('Browse guides', '浏览攻略') : L('Open viewfinder', '打开取景器')}
            </Button>
          </div>
        )}
      </div>
    </>
  )
}
export function Detail() {
  const {
      s,
      L,
      screen: { item: g },
      open,
      select,
      toast,
      patch,
      go,
    } = useApp(),
    [grid, show] = useState(false),
    [confirm, ask] = useState(false)
  const v = g.settings || advice(g.scene, g.priority ?? 1),
    isStop = s.route.stops.some((t) => t.id === g.id)
  function add() {
    patch({ route: { name: L('My photo walk', '我的摄影路线'), stops: [...s.route.stops, g] } })
    open('route')
  }
  const download = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify({ ...exportData(g), photo: g.photo })], { type: 'application/json' }),
    )
    a.download = 'Snap-Helper.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 3000)
  }
  return (
    <>
      <Bar action={<Toggle item={g} />}>{L('Photo guide', '拍摄攻略')}</Bar>
      <div className="scroll pad detailBody">
        <button
          className="widePhoto"
          data-photo={g.photo ? undefined : g.key}
          onClick={() => show(!grid)}
          aria-pressed={grid}
        >
          <img src={photo(g)} />
          {grid && <Grid mode={g.grid} />}
          <span>
            <I n="grid_on" />
            {gridNames(L)[g.grid]}
          </span>
        </button>
        <h2>{titleOf(g, L)}</h2>
        <div className="hrow">
          <small>
            {g.author} · {condLabels(L)[4][g.scene.lens]}
          </small>
          <Toggle like item={g} />
        </div>
        <p>{guideTip(g, L)}</p>
        <Exps v={v} />
        <small>
          {g.settings ? L('Recorded settings', '记录的参数') : L('Suggested settings', '建议参数')} ·{' '}
          {condLabels(L)[1][g.scene.light]}
        </small>
        <button className="spot" onClick={() => open('map', g)}>
          <I n="location_on" fill />
          <div>
            <h3>{placeOf(g, L)}</h3>
            <small>
              {g.pt[1].toFixed(5)}, {g.pt[0].toFixed(5)}
            </small>
          </div>
          <I n="map" />
        </button>
        <button className="link" onClick={() => (isStop ? open('route') : add())}>
          <I n="route" />
          {isStop ? L('View route', '查看路线') : L('Add to route', '加入路线')}
        </button>
        {g.unverified && (
          <p className="hint">
            {L(
              'User provided. Verify the location and light before shooting.',
              '用户提供，拍摄前请核实位置和光线。',
            )}
          </p>
        )}
        {g.key === 'salk' && !g.photo && (
          <small>
            © Travis Zhang (Qi Zhang) ·{' '}
            <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">
              CC BY-SA 4.0
            </a>
          </small>
        )}
        {g.id === 'salk' && (
          <a
            className="link"
            href="https://www.salk.edu/about/visiting-salk/"
            target="_blank"
            rel="noreferrer"
          >
            {L('Plan a visit · Reservation required', '参观须预约 · 查看访客须知')}
            <I n="open_in_new" />
          </a>
        )}
        {safe(g.source) && (
          <a className="link" href={g.source} target="_blank" rel="noopener noreferrer">
            {L('Original source', '原始来源')} · {new URL(g.source).hostname}
            <I n="open_in_new" />
          </a>
        )}
        <div className="row">
          <Button cls="tonal" n="share" onClick={() => share(g, L, toast)}>
            {L('Share', '分享')}
          </Button>
          <Button cls="tonal" n="download" onClick={download}>
            {L('Guide file', '下载攻略')}
          </Button>
        </div>
        {g.mine && (
          <Button
            cls="danger"
            onClick={() => {
              if (!confirm) return ask(true)
              patch({ posts: s.posts.filter((p) => p.id !== g.id) })
              go('community')
            }}
          >
            {confirm ? L('Confirm removal', '确认移除') : L('Remove from feed', '从社区移除')}
          </Button>
        )}
      </div>
      <div className="bottom row">
        <Button cls="tonal" n="map" onClick={() => open('map', g)}>
          {L('On map', '地图查看')}
        </Button>
        <Button n="add_a_photo" onClick={() => select(g)}>
          {L('Use guide', '使用攻略')}
        </Button>
      </div>
    </>
  )
}
export function Route() {
  const { s, L, open, patch, go, select, toast } = useApp(),
    r = s.route
  const update = (stops) => patch({ route: { name: L('My photo walk', '我的摄影路线'), stops } })
  return (
    <>
      <Bar action={<Circle n="add" label={L('Import guide', '导入攻略')} act={() => open('import')} />}>
        {L('Photo route', '拍摄路线')}
      </Bar>
      <div className="scroll pad">
        <button className="routePreview" onClick={() => open('map', s.active)}>
          <Chart route={r} mini />
          <b>
            <I n="open_in_full" />
          </b>
        </button>
        <h2>{routeName(r, L)}</h2>
        <p>
          {routeSummary(r, L)}
          {r.stops.length > 1 && ' · ' + (r.path ? L('Track', '轨迹') : L('Straight lines', '直线示意'))}
        </p>
        {r.stops.map((g, i) => (
          <div key={g.id} className="routeRow">
            <button className="spot" onClick={() => open('detail', g)}>
              <b>{i + 1}</b>
              <img loading="lazy" src={photo(g)} />
              <div>
                <h3>{placeOf(g, L)}</h3>
                <small>{titleOf(g, L)}</small>
              </div>
            </button>
            {i > 0 && (
              <Circle
                n="arrow_upward"
                label={L('Move up', '上移')}
                act={() => {
                  const a = [...r.stops]
                  a.splice(i, 1)
                  a.splice(i - 1, 0, g)
                  update(a)
                }}
              />
            )}
            {r.stops.length > 1 && (
              <Circle
                n="close"
                label={L('Remove stop', '移除机位')}
                act={() => {
                  const a = r.stops.filter((p) => p.id !== g.id)
                  if (s.active.id === g.id) select(a[0], false, { name: r.name, stops: a })
                  else update(a)
                }}
              />
            )}
          </div>
        ))}
        <Button cls="tonal" n="add_location_alt" onClick={() => go('community')}>
          {L('Find another spot', '发现更多机位')}
        </Button>
        <button className="link" onClick={() => open('import')}>
          <I n="file_upload" />
          {L('Import route', '导入路线')}
        </button>
        {!r.example && (
          <button className="link" onClick={() => select(presets[0], false, original)}>
            {L('Restore Kunming Lake walk', '恢复昆明湖路线')}
          </button>
        )}
        <small>© OpenStreetMap · OpenFreeMap</small>
      </div>
      <div className="bottom">
        <Button n="map" onClick={() => go('map')}>
          {L('Open map', '打开地图')}
        </Button>
      </div>
    </>
  )
}
function getTrack(src) {
  const xml = new DOMParser().parseFromString(src, 'application/xml')
  const points = (names) =>
    Array.from(xml.querySelectorAll(names), (el) => [
      Number(el.getAttribute('lon')),
      Number(el.getAttribute('lat')),
    ]).filter(validPt)
  if (xml.querySelector('gpx')) {
    const path = points('trkpt,rtept'),
      stops = points('wpt')
    return { path: path.length ? path : stops, stops }
  }
  const a = JSON.parse(src)
  if (a.pt)
    return {
      guide: validGuide(a),
      image:
        typeof a.photo === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(a.photo)
          ? a.photo
          : null,
    }
  const gs = (a.features || [a]).map((f) => f.geometry || f)
  const pts = gs
    .filter((g) => g.type === 'Point')
    .map((g) => g.coordinates)
    .filter(validPt)
  return { path: gs.find((g) => g.type === 'LineString')?.coordinates?.filter(validPt) || pts, stops: pts }
}
async function readPhoto(file) {
  const image = await createImageBitmap(file),
    c = document.createElement('canvas'),
    k = Math.min(1, 1300 / Math.max(image.width, image.height))
  c.width = image.width * k
  c.height = image.height * k
  c.getContext('2d').drawImage(image, 0, 0, c.width, c.height)
  image.close()
  const meta = await import('exifr/dist/lite.esm.mjs')
      .then(({ default: exifr }) => exifr.parse(file))
      .catch(() => null),
    pt = [meta?.longitude, meta?.latitude]
  let ocr = ''
  if (window.TextDetector)
    try {
      ocr = (await new window.TextDetector().detect(c))
        .map((x) => x.rawValue)
        .join(' ')
        .slice(0, 450)
    } catch {}
  return { photo: c.toDataURL('image/jpeg', 0.84), pt: validPt(pt) ? pt : null, lens: meta?.FocalLength, ocr }
}

export function Editor() {
  const { s, screen, L, open, select, locations, go, toast, patch } = useApp()
  const posting = screen.name === 'post',
    note = screen.item,
    start = note?.guide || s.active
  const [form, set] = useState({
      title: '',
      author: L('You', '我'),
      pt: start.pt,
      place: placeOf(start, L),
      key: start.key,
      tip: note?.text || '',
      source: '',
      scene: note?.scene || s.scene,
      settings: note?.settings,
      grid: note?.grid ?? start.grid,
      photo: note?.photo || start.photo,
    }),
    [track, setTrack] = useState(null),
    [busy, wait] = useState(false),
    [message, msg] = useState(''),
    [pick, show] = useState(false)
  const edit = (diff) => set((old) => ({ ...old, ...diff }))
  const input = (k, label, placeholder, max = 65) => (
    <label>
      {label}
      <input
        value={form[k]}
        placeholder={placeholder}
        maxLength={max}
        onChange={(e) => edit({ [k]: e.target.value })}
      />
    </label>
  )
  function updateLink(value) {
    edit({ source: value })
    try {
      const url = new URL(value)
      if (url.hash.startsWith('#guide=')) {
        const g = validGuide(JSON.parse(decodeURIComponent(url.hash.slice(7))))
        edit({ ...g, source: value, photo: null })
        msg(L('Guide loaded. Verify its pin.', '攻略已载入，请确认机位。'))
        return
      }
      const found = presets.find((g) => g.source === value)
      if (found) {
        edit({
          ...exportData(found),
          title: titleOf(found, L),
          place: placeOf(found, L),
          tip: guideTip(found, L),
          photo: null,
        })
        return
      }
      const match = decodeURIComponent(value).match(/(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/)
      if (match && validPt([+match[2], +match[1]])) {
        edit({ pt: [+match[2], +match[1]], place: '' })
        msg(L('Coordinates found. Add a name.', '已识别坐标，请补充地名。'))
      } else
        msg(L('Link kept as source. Confirm the details manually.', '链接已保留为来源，请手动确认详情。'))
    } catch {}
  }
  async function file(e) {
    const f = e.target.files?.[0]
    if (!f) return
    wait(true)
    msg('')
    try {
      if (f.size > 18000000) throw Error()
      if (f.type.startsWith('image/')) {
        const data = await readPhoto(f),
          lens = [16, 24, 35, 50, 85, 135, 200].findIndex((n) => Math.abs(n - data.lens) < 5)
        edit({
          photo: data.photo,
          ...(data.pt ? { pt: data.pt, place: '' } : {}),
          ...(lens >= 0 ? { scene: { ...form.scene, lens } } : {}),
          ...(data.ocr ? { tip: data.ocr } : {}),
        })
        msg(
          (data.pt ? L('GPS found. ', '已读取 GPS。') : L('No GPS. ', '无 GPS。')) +
            (data.ocr
              ? L('Review extracted text.', '请检查识别的文字。')
              : L('Confirm spot and enter your tip.', '请确认机位并填写构图说明。')),
        )
      } else {
        const { path, stops, guide, image } = getTrack(await f.text())
        if (guide) {
          setTrack(null)
          edit({ ...guide, photo: image })
          msg(L('Guide loaded. Check the details.', '攻略已载入，请核实。'))
        } else {
          if (!path?.length) throw Error()
          const nodes = stops.length
            ? stops
            : path.length > 2
              ? [path[0], path[Math.floor(path.length / 2)], path.at(-1)]
              : path
          setTrack({
            path: path.filter((_, i) => i % Math.ceil(path.length / 3000) === 0 || i === path.length - 1),
            nodes: nodes.slice(0, 24),
          })
          edit({
            title: f.name.replace(/\.[^.]+$/, ''),
            pt: nodes[0],
            place: L('Stop 1', '机位 1'),
            tip: L('Check the light on arrival.', '抵达后确认光线。'),
          })
          msg(nodes.length + ' ' + L('stops detected. Verify the route.', '个机位，请核对路线。'))
        }
      }
    } catch {
      msg(
        L(
          'Try a JPG, PNG, GPX or GeoJSON file under 18 MB.',
          '请使用 18 MB 以下的 JPG、PNG、GPX 或 GeoJSON。',
        ),
      )
    } finally {
      wait(false)
      e.target.value = ''
    }
  }
  async function scanText() {
    wait(true)
    msg(L('Reading English text on this device…', '正在本机识别英文文字…'))
    try {
      const { readEnglish } = await import('./ocr')
      const tip = await readEnglish(form.photo)
      if (!tip) throw Error()
      edit({ tip })
      msg(L('Text extracted. Review the tip before saving.', '文字已提取，请在保存前核对。'))
    } catch (e) {
      console.warn('ocr', String(e))
      msg(L('No readable text. Enter the tip manually.', '未识别到文字，请手动输入。'))
    } finally {
      wait(false)
    }
  }
  async function commit() {
    const g = {
      ...form,
      id: id(),
      mine: posting,
      unverified: !posting,
      title: form.title.trim(),
      tip: form.tip.trim(),
      place: form.place.trim(),
      author: form.author.trim() || L('Unknown', '未知'),
      settings: form.settings || null,
    }
    if (!g.title || !g.place || !g.tip || !validPt(g.pt) || (g.source && !safe(g.source)))
      return toast(L('Check title, tip, source and place.', '请检查标题、构图说明、来源和机位。'))
    if (posting) {
      wait(true)
      const ok = await patch({ posts: [g, ...s.posts] })
      go('community')
      toast(
        ok ? L('Posted to your local feed', '已发到本机社区') : L('This session only', '仅在本次会话保留'),
      )
    } else {
      const stops = track
        ? track.nodes.map((pt, i) => (!i ? g : { ...g, pt, id: id(), place: L('Stop ', '机位 ') + (i + 1) }))
        : [g]
      patch({ guides: [...stops, ...s.guides] })
      select(g, false, track ? { name: g.title, path: track.path, stops } : null)
    }
  }
  return (
    <>
      <Bar>{posting ? L('Share a shot', '分享作品') : L('Import guide', '导入攻略')}</Bar>
      <div className="scroll pad form">
        {!posting && (
          <>
            <button className="link" onClick={() => select(presets[0], false, original)}>
              <I n="route" />
              {L('Try Kunming Lake walk · 3 stops', '体验昆明湖路线 · 3 个机位')}
            </button>
            <label>
              {L('Source link (optional)', '来源链接（选填）')}
              <input
                type="url"
                placeholder="https://"
                value={form.source}
                onChange={(e) => updateLink(e.target.value)}
              />
            </label>
          </>
        )}
        <label className="file">
          <img src={photo(form)} />
          <span>
            <I n="upload_file" />
            {busy
              ? L('Loading…', '载入中…')
              : posting
                ? L('Choose photo', '选择照片')
                : L('Photo, screenshot, GPX or JSON', '照片、截图、GPX 或 JSON')}
          </span>
          <input type="file" accept={posting ? 'image/*' : 'image/*,.gpx,.json,.geojson'} onChange={file} />
        </label>
        {!posting && form.photo && !busy && (
          <button className="link" onClick={scanText}>
            <I n="document_scanner" />
            {L('Read English text', '识别英文文字')}
          </button>
        )}
        {message && <p className="hint">{message}</p>}
        {input('title', L('Title', '标题'), L('Give your shot a title', '为作品命名'), 42)}
        <label>
          {L('Composition tip', '构图建议')}
          <textarea
            placeholder={L('Where to stand and how to frame it', '描述拍摄位置和构图方式')}
            value={form.tip}
            maxLength={500}
            onChange={(e) => edit({ tip: e.target.value })}
          />
        </label>
        <Group values={gridNames(L)} value={form.grid} change={(grid) => edit({ grid })} />
        <label>
          {L('Select a photo spot', '选择机位')}
          <select
            value={locations.find((t) => placeOf(t, L) === form.place)?.id || ''}
            onChange={(e) => {
              const g = locations.find((x) => x.id === e.target.value)
              if (g) {
                edit({ place: placeOf(g, L), pt: g.pt })
                setTrack(null)
              } else show(true)
            }}
          >
            <option value="">{L('Custom location', '自定义位置')}</option>
            {locations.map((g) => (
              <option key={g.id} value={g.id}>
                {placeOf(g, L)}
              </option>
            ))}
          </select>
        </label>
        <button className="link" onClick={() => show(!pick)}>
          <I n="pin_drop" />
          {form.pt[1].toFixed(5)}, {form.pt[0].toFixed(5)} · {L('Edit pin', '编辑机位')}
        </button>
        {pick && (
          <>
            <div className="pickmap">
              <Chart
                route={{ stops: [{ ...form, id: 'spot' }] }}
                pick={(pt) => {
                  edit({ pt })
                  setTrack(null)
                }}
              />
            </div>
            <small>{L('Tap map to place pin.', '点击地图放置机位。')}</small>
            <div className="row">
              {[1, 0].map((i) => (
                <label key={i}>
                  {i ? L('Latitude', '纬度') : L('Longitude', '经度')}
                  <input
                    type="number"
                    key={form.pt.join()}
                    defaultValue={form.pt[i]}
                    onBlur={(e) => {
                      const pt = [...form.pt]
                      pt[i] = Number(e.target.value)
                      if (validPt(pt)) {
                        edit({ pt })
                        setTrack(null)
                      } else e.target.value = form.pt[i]
                    }}
                  />
                </label>
              ))}
            </div>
          </>
        )}
        {input('place', L('Spot name', '机位名称'), L('Name this location', '机位名称'))}
        {input('author', L('Author', '作者'), L('Source author', '来源作者'))}
        <label>
          {L('Focal length', '焦距')}
          <select
            value={form.scene.lens}
            onChange={(e) => edit({ scene: { ...form.scene, lens: +e.target.value } })}
          >
            {condLabels(L)[4].map((x, j) => (
              <option key={x} value={j}>
                {x}
              </option>
            ))}
          </select>
        </label>
        <p>
          {posting
            ? L(
                'This demo feed is local. The photo and pin are included when you share the guide file.',
                '演示动态仅存本机。分享攻略文件时会包含照片和机位。',
              )
            : L(
                'Verify the selected photo, author and location. Missing details use the current brief.',
                '请核对照片、作者和位置。缺失信息采用当前计划。',
              )}
        </p>
      </div>
      <div className="bottom">
        <Button n={posting ? 'publish' : 'file_download'} disabled={busy} onClick={commit}>
          {posting ? L('Post to community', '发布到社区') : L('Use this guide', '使用此攻略')}
        </Button>
      </div>
    </>
  )
}
