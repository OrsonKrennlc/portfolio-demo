import React, { useState, useEffect, useRef } from 'react'
import {
  Bar,
  Button,
  Circle,
  I,
  Group,
  Exps,
  useApp,
  advice,
  condLabels,
  photo,
  guideTip,
  titleOf,
  placeOf,
  sceneKeys,
  exValue,
  id,
  clamp,
} from './core'
export function Conditions() {
  const { s, scene, L, patch, open, toast } = useApp(),
    g = s.active,
    labels = condLabels(L),
    [loading, wait] = useState(false)
  const names = [
    L('Weather', '天气'),
    L('Light', '光线'),
    L('Subject', '主体运动'),
    L('Support', '支撑'),
    L('Focal length', '焦距'),
    L('Sensor', '画幅'),
  ]
  const changes = sceneKeys.flatMap((k, i) =>
    scene[k] !== g.scene[k] ? [labels[i][g.scene[k]] + ' → ' + labels[i][scene[k]]] : [],
  )
  function edit(d) {
    patch({ scene: { ...scene, ...d }, manual: null })
  }
  async function weather() {
    wait(true)
    try {
      const [lng, lat] = g.pt,
        res = await fetch(
          'https://api.open-meteo.com/v1/forecast?latitude=' +
            lat +
            '&longitude=' +
            lng +
            '&current=temperature_2m,weather_code,is_day',
          { signal: AbortSignal.timeout(7500) },
        ),
        data = (await res.json()).current
      if (!Number.isFinite(data?.temperature_2m)) throw Error()
      const w = data.weather_code
      patch((prev) =>
        prev.active.id === g.id
          ? {
              scene: {
                ...prev.scene,
                weather: w === 0 ? 0 : w < 3 ? 1 : w === 3 ? 2 : w < 50 ? 3 : 4,
                temp: Math.round(data.temperature_2m),
                light: data.is_day ? 0 : 3,
                updated: true,
              },
              manual: null,
            }
          : {},
      )
      toast(L('Weather updated. Confirm the light.', '已刷新天气，请确认光线。'))
    } catch {
      toast(L('No forecast. Set conditions manually.', '天气不可用，请手动设置。'))
    } finally {
      wait(false)
    }
  }
  return (
    <>
      <Bar>{L('Check conditions', '确认现场条件')}</Bar>
      <div className="scroll pad">
        <button className="spot" onClick={() => open('map', g)}>
          <img src={photo(g)} />
          <div>
            <h3>{placeOf(g, L)}</h3>
            <small>{L('Confirm spot on map', '在地图上确认机位')}</small>
          </div>
          <I n="map" />
        </button>
        <div className="hrow">
          <h3>{L('On location', '现场情况')}</h3>
          <button className="link" onClick={weather} disabled={loading}>
            <I n="refresh" />
            {loading ? L('Updating…', '获取中…') : L('Get weather', '获取天气')}
          </button>
        </div>
        <small>
          {scene.updated ? 'Open-Meteo' : L('Manual reading', '手动读数')} · {scene.temp}°C
        </small>
        <div className="settings">
          {sceneKeys.map((k, i) => (
            <label key={k}>
              <I n={['cloud', 'wb_twilight', 'directions_run', 'photo_camera', 'camera', 'crop_free'][i]} />
              {names[i]}
              <strong>{labels[i][scene[k]]}</strong>
              <I n="expand_more" />
              <select
                aria-label={names[i]}
                value={scene[k]}
                onChange={(e) =>
                  edit({ [k]: +e.target.value, ...(k === 'weather' ? { updated: false } : {}) })
                }
              >
                {labels[i].map((x, j) => (
                  <option key={x} value={j}>
                    {x}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <Group
          values={[L('Spot accessible', '机位可用'), L('Access blocked', '无法到达')]}
          value={scene.access}
          change={(access) => edit({ access })}
        />
        <div className="hint">
          <b>
            {scene.access
              ? L('Pick another spot', '请选择其他机位')
              : L('Compared with the guide', '和原攻略对比')}
          </b>
          <p>
            {scene.access
              ? L('Check the map for a nearby alternative.', '在地图中查看附近的备选机位。')
              : changes.join(' · ') || L('Conditions match the original guide.', '现场情况与原攻略一致。')}
          </p>
        </div>
      </div>
      <div className="bottom">
        <Button onClick={() => open(scene.access ? 'map' : 'advice', scene.access ? g : undefined)}>
          {scene.access ? L('Find another spot', '寻找其他机位') : L('Get exposure advice', '获取曝光建议')}
          <I n="arrow_forward" />
        </Button>
      </div>
    </>
  )
}
export function Advice() {
  const { s, L, scene, values, patch, open } = useApp(),
    [editing, edit] = useState(!!s.manual),
    p = s.priority
  const base = advice(s.active.scene, p),
    auto = advice(scene, p)
  const changed = [2, 0, 1].find((i) => base[i] !== auto[i]),
    labels = [L('shutter speed', '快门速度'), L('aperture', '光圈'), 'ISO']
  const reason = p
    ? L('Keep the foreground and background sharp at ', '优先保留前后景细节，使用光圈 ') + exValue(auto, 1)
    : L('Freeze the subject at ', '凝固主体动作，使用快门 ') + exValue(auto, 0) + ' s'
  const info =
    changed !== undefined
      ? L('For these conditions, change ', '根据当前条件调整') +
        labels[changed] +
        L(' from ', '，从 ') +
        exValue(base, changed) +
        L(' to ', ' 改为 ') +
        exValue(auto, changed)
      : scene.support
        ? L('A faster shutter helps avoid hand shake.', '提高快门速度以减轻手抖。')
        : L(
            'The tripod lets you use a longer exposure for still subjects.',
            '三脚架使静止主体可以使用更长曝光。',
          )
  return (
    <>
      <Bar>{L('Exposure advice', '曝光建议')}</Bar>
      <div className="scroll pad">
        <div className="widePhoto">
          <img src={photo(s.active)} />
          <span>
            {condLabels(L)[1][scene.light]} · {condLabels(L)[4][scene.lens]}
          </span>
        </div>
        <h2>{L('What matters most?', '优先考虑什么？')}</h2>
        <Group
          values={[L('Motion', '动态优先'), L('Depth', '景深优先')]}
          value={p}
          change={(priority) => {
            patch({ priority, manual: null })
            edit(false)
          }}
        />
        <div className="hrow">
          <h3>{s.manual ? L('Your settings', '自定义参数') : L('Suggested settings', '推荐参数')}</h3>
          <button
            className="link"
            onClick={() => {
              if (editing) patch({ manual: null })
              edit(!editing)
            }}
          >
            <I n={editing ? 'restart_alt' : 'tune'} />
            {editing ? L('Reset', '重置') : L('Adjust', '调整')}
          </button>
        </div>
        <Exps v={values} change={editing ? (manual) => patch({ manual }) : null} />
        <div className="hint">
          <b>{L('Why these settings?', '为什么这样设置？')}</b>
          <p>
            {reason}
            {L('. ', '。')}
            {info}
          </p>
          {s.manual && (
            <small>
              {L('Manual override active', '已手动覆盖')} · {auto.map((v, i) => exValue(auto, i)).join(' / ')}
            </small>
          )}
        </div>
      </div>
      <div className="bottom">
        <Button n="center_focus_strong" onClick={() => open('finder')}>
          {L('Open viewfinder', '打开取景器')}
        </Button>
      </div>
    </>
  )
}
export const gridNames = (L) => [
  L('Thirds', '三分法'),
  L('Center', '中心'),
  L('Diagonal', '对角线'),
  L('Clean', '无网格'),
]
export function Grid({ mode }) {
  return (
    <svg className="grid" viewBox="0 0 300 300" preserveAspectRatio="none">
      {mode < 3 && (
        <path
          d={
            ['M100 0V300M200 0V300M0 100H300M0 200H300', 'M150 0V300M0 150H300', 'M0 0L300 300M0 300L300 0'][
              mode
            ]
          }
        />
      )}
    </svg>
  )
}
export function Finder() {
  const { s, scene, values, open, pop, patch, L, toast } = useApp(),
    g = s.active
  const [mode, grid] = useState(g.grid ?? 0),
    [live, setLive] = useState(false),
    [mark, move] = useState([0.5, 0.5]),
    [pos, pan] = useState([0.5, 0.5]),
    [adjust, show] = useState(false),
    [scale, zoom] = useState(1)
  const stream = useRef(),
    video = useRef(),
    pic = useRef(),
    box = useRef(),
    drag = useRef(),
    busy = useRef(false)
  function release() {
    stream.current?.getTracks().forEach((t) => t.stop())
    stream.current = null
  }
  useEffect(
    () => () => {
      release()
    },
    [],
  )
  async function camera() {
    if (live) {
      release()
      setLive(false)
      return
    }
    if (busy.current) return
    busy.current = true
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      })
      if (!video.current) {
        media.getTracks().forEach((t) => t.stop())
        return
      }
      stream.current = media
      video.current.srcObject = media
      await video.current.play()
      setLive(true)
    } catch {
      release()
      toast(L('Camera unavailable. Using the example.', '相机不可用，继续使用示例。'))
    } finally {
      busy.current = false
    }
  }
  function shoot() {
    const source = live ? video.current : pic.current,
      w = source.videoWidth || source.naturalWidth,
      h = source.videoHeight || source.naturalHeight
    if (!w || !h) return toast(L('Waiting for the image', '请等待画面加载'))
    const c = document.createElement('canvas')
    c.width = 900
    c.height = Math.round((900 * box.current.clientHeight) / box.current.clientWidth)
    const k = Math.max(c.width / w, c.height / h) * scale
    c.getContext('2d').drawImage(
      source,
      (c.width - w * k) * pos[0],
      (c.height - h * k) * pos[1],
      w * k,
      h * k,
    )
    open('review', {
      photo: c.toDataURL('image/jpeg', 0.84),
      grid: mode,
      live,
      mark,
      scale,
      created: Date.now(),
    })
  }
  const target = mode === 0 ? [2 / 3, 1 / 3] : [0.5, 0.5],
    dx = target[0] - mark[0],
    dy = target[1] - mark[1]
  const cue =
    Math.max(Math.abs(dx), Math.abs(dy)) < 0.05
      ? L('Subject aligned', '主体已对齐')
      : Math.abs(dx) > Math.abs(dy)
        ? dx > 0
          ? L('Move marker right', '将标记向右移')
          : L('Move marker left', '将标记向左移')
        : dy > 0
          ? L('Move marker down', '将标记下移')
          : L('Move marker up', '将标记上移')
  const style = {
    objectPosition: pos.map((v) => v * 100 + '%').join(' '),
    transform: 'scale(' + scale + ')',
    transformOrigin: pos.map((v) => v * 100 + '%').join(' '),
  }
  return (
    <>
      <div className="findbar">
        <Circle n="close" label={L('Close', '关闭')} act={pop} />
        <button onClick={() => show(!adjust)}>
          {exValue(values, 0)} · {exValue(values, 1)} · ISO {exValue(values, 2)} <I n="tune" />
        </button>
        <Circle
          n={live ? 'image' : 'photo_camera'}
          label={live ? L('Example', '示例') : L('Live camera', '实时相机')}
          act={camera}
        />
      </div>
      <div
        className="view"
        ref={box}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = [e.clientX, e.clientY, ...pos]
        }}
        onPointerMove={(e) => {
          if (!drag.current) return
          const [a, b, x, y] = drag.current
          pan([clamp(x - (e.clientX - a) / 190, 0, 1), clamp(y - (e.clientY - b) / 190, 0, 1)])
        }}
        onPointerUp={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          if (drag.current && Math.hypot(e.clientX - drag.current[0], e.clientY - drag.current[1]) < 6)
            move([(e.clientX - rect.x) / rect.width, (e.clientY - rect.y) / rect.height])
          drag.current = null
        }}
        onPointerCancel={() => (drag.current = null)}
      >
        <img ref={pic} style={style} src={photo(g)} />
        <video style={{ ...style, opacity: live ? 1 : 0 }} ref={video} playsInline muted />
        <Grid mode={mode} />
        {mode < 3 && (
          <>
            <div className="level" />
            <span className="focus" style={{ left: mark[0] * 100 + '%', top: mark[1] * 100 + '%' }} />
            <b>{cue}</b>
          </>
        )}
        <small>
          {live ? L('Live', '实时') : L('Demo', '演示')} · {L('Tap subject', '点击主体')}
        </small>
      </div>
      <section className="toolbar">
        {adjust ? (
          <Exps v={values} change={(manual) => patch({ manual })} />
        ) : (
          <Group values={gridNames(L)} value={mode} change={grid} />
        )}
        <div className="shutter">
          <Circle label={L('Composition tip', '构图提示')} n="lightbulb" act={() => toast(guideTip(g, L))} />
          <button aria-label={L('Take photo', '拍照')} onClick={shoot} />
          <button className="circle" onClick={() => zoom(scale === 1 ? 1.5 : scale === 1.5 ? 2 : 1)}>
            {scale}×
          </button>
        </div>
      </section>
    </>
  )
}
export function Review() {
  const {
      screen: { item },
      s,
      L,
      patch,
      go,
      pop,
      values,
      toast,
    } = useApp(),
    [text, write] = useState(''),
    [outcome, rate] = useState(0)
  const [saving, lock] = useState(false)
  async function commit() {
    if (saving) return
    lock(true)
    const note = {
      ...item,
      id: id(),
      text,
      outcome,
      settings: values,
      scene: s.scene,
      priority: s.priority,
      guide: s.active,
      route: s.route,
    }
    const ok = await patch({ notes: [note, ...s.notes] })
    go('notes')
    toast(
      ok
        ? L('Field note saved on this device', '手记已保存在本机')
        : L('Session only. Download your photo.', '仅本次会话可用，请下载照片。'),
    )
  }
  return (
    <>
      <Bar>{L('Save field note', '保存现场手记')}</Bar>
      <div className="scroll pad">
        <img className="shot" src={item.photo} />
        <h3>{placeOf(s.active, L)}</h3>
        <p>
          {item.live ? L('Camera', '相机') : L('Demo image', '示例图')} · {condLabels(L)[0][s.scene.weather]}{' '}
          · {gridNames(L)[item.grid]}
        </p>
        <Exps v={values} />
        <Group values={[L('Keeper', '满意'), L('Try again', '待改进')]} value={outcome} change={rate} />
        <textarea
          value={text}
          onChange={(e) => write(e.target.value)}
          placeholder={L('What worked? What would you change?', '记录成片感受和下次要改进的地方')}
          maxLength={650}
        />
      </div>
      <div className="bottom row">
        <Button cls="tonal" onClick={pop}>
          {L('Retake', '重拍')}
        </Button>
        <Button n="check" disabled={saving} onClick={commit}>
          {L('Save note', '保存手记')}
        </Button>
      </div>
    </>
  )
}
export function Note() {
  const {
      screen: { item: n },
      L,
      open,
      patch,
      go,
      s,
      select,
    } = useApp(),
    [confirm, ask] = useState(false)
  const g = n.guide
  return (
    <>
      <Bar action={<Circle n="delete" label={L('Delete', '删除')} act={() => ask(!confirm)} />}>
        {L('Field note', '现场手记')}
      </Bar>
      <div className="scroll pad">
        {confirm && (
          <Button
            cls="danger"
            onClick={() => {
              patch({ notes: s.notes.filter((t) => t.id !== n.id) })
              go('notes')
            }}
          >
            {L('Confirm deletion', '确认删除')}
          </Button>
        )}
        <img className="shot" src={n.photo} />
        <h2>{placeOf(g, L)}</h2>
        <p>
          {new Date(n.created).toLocaleString()} ·{' '}
          {n.outcome ? L('Try again', '待改进') : L('Keeper', '满意')}
        </p>
        <Exps v={n.settings} />
        <p>
          {sceneKeys.map((k, i) => condLabels(L)[i][n.scene[k]]).join(' · ')} · {gridNames(L)[n.grid]}
        </p>
        <p>{n.text || guideTip(g, L)}</p>
        <button className="spot" onClick={() => open('detail', g)}>
          <img src={photo(g)} />
          <div>
            <small>{L('Original guide', '原攻略')}</small>
            <h3>{titleOf(g, L)}</h3>
          </div>
          <I n="chevron_right" />
        </button>
        <a className="btn tonal" download="snap-helper.jpg" href={n.photo}>
          <I n="download" />
          {L('Save photo', '下载照片')}
        </a>
      </div>
      <div className="bottom row">
        <Button
          cls="tonal"
          onClick={() =>
            select({ ...g, scene: n.scene, settings: n.settings, priority: n.priority }, false, n.route)
          }
        >
          {L('Use settings', '复用参数')}
        </Button>
        <Button n="add_photo_alternate" onClick={() => open('post', n)}>
          {L('Share', '分享')}
        </Button>
      </div>
    </>
  )
}
