import React, { useState, useMemo } from 'react'
import { Icon, Circle } from './Page'
import portrait from './assets/portrait.jpg?photo'
import coffee from './assets/coffee.jpg?photo'
import night from './assets/night.jpg?photo'
import action from './assets/action.jpg?photo'
const images = [portrait, night, action, coffee]
const choices = [
  [1.4, 2, 2.8, 4, 5.6, 8, 11, 16],
  [15, 30, 60, 125, 250, 500, 1000, 2000],
  [100, 200, 400, 800, 1600, 3200, 6400, 12800],
]
const format = (i, n) => ['ƒ/' + choices[0][n], '1/' + choices[1][n], 'ISO ' + choices[2][n]][i]
const names = (L) => [L('Aperture', '光圈'), L('Shutter', '快门'), L('ISO', '感光度')]
const scenes = (L) => [
  L('Portrait', '人像'),
  L('Night', '夜景'),
  L('Action', '运动'),
  L('Still life', '静物'),
]
export function ExposureLine({ values }) {
  return (
    <span className="expLine">
      {values.map((v, i) => (
        <b key={i}>{format(i, v)}</b>
      ))}
    </span>
  )
}
const grains = () => {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 176
  const c = canvas.getContext('2d'),
    pixels = c.createImageData(176, 176)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const n = Math.random() * 255
    pixels.data.set([n, n, n, 255], i)
  }
  c.putImageData(pixels, 0, 0)
  return canvas.toDataURL()
}
const ev = ([a, b, c], scene) => 2 - a + 4 - b + c - 2 - [0, 2, -1, 0][scene]
function Preview({ scene, values, children, L }) {
  const [a, b, c] = values,
    grain = useMemo(grains, [])
  const level = ev(values, scene),
    blur = [7, 5, 3, 2, 1, 0.5, 0, 0][a],
    speed = [12, 8, 5, 2.6, 1.4, 0.65, 0, 0][b] * (scene === 2 ? 1 : 0.48)
  return (
    <div className={'preview scene' + scene}>
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <filter id="motion">
          <feGaussianBlur stdDeviation={speed + ' 0'} />
        </filter>
      </svg>
      <div
        className="optics"
        style={{
          filter: 'brightness(' + Math.pow(2, Math.max(-6, Math.min(5, level)) * 0.31) + ') url(#motion)',
        }}
      >
        <img src={images[scene]} alt={scenes(L)[scene]} style={{ filter: 'blur(' + blur + 'px)' }} />
        <img alt="" src={images[scene]} className="subject" />
        <div
          className="grain"
          style={{
            backgroundImage: 'url(' + grain + ')',
            opacity: [0, 0.02, 0.04, 0.07, 0.13, 0.22, 0.35, 0.55][c],
          }}
        />
      </div>
      {children}
    </div>
  )
}
function Range({ values, setting, change, L }) {
  const index = values[setting]
  function set(n) {
    change(values.map((v, i) => (i === setting ? n : v)))
  }
  return (
    <div className="slider">
      <button disabled={!index} onClick={() => set(index - 1)} aria-label={L('Decrease', '减小')}>
        <Icon name="remove" />
      </button>
      <input
        type="range"
        aria-label={names(L)[setting]}
        aria-valuetext={format(setting, index)}
        min="0"
        max="7"
        step="1"
        value={index}
        onChange={(e) => set(+e.target.value)}
        style={{ '--range': (index * 100) / 7 + '%' }}
      />
      <button disabled={index === 7} onClick={() => set(index + 1)} aria-label={L('Increase', '增大')}>
        <Icon name="add" />
      </button>
    </div>
  )
}
export function Simulator({ s, patch, L, toast, profileBtn }) {
  const [scene, set] = useState(3),
    [setting, choose] = useState(0),
    [compare, hold] = useState(false)
  const [draft, update] = useState(s.exp)
  const v = compare ? s.exp : draft
  const tips = [
    L(
      'A smaller f-number softens the background and lets in more light.',
      '光圈数值越小，背景越虚化，进光越多。',
    ),
    L(
      'Shorter exposures freeze movement. Try the Action scene to see the difference.',
      '快门越快，动作越清晰。试试运动场景。',
    ),
    L(
      'Raising ISO makes a dark image brighter, but adds grain.',
      '调高感光度能提亮暗部，同时也会增加噪点。',
    ),
  ]
  const level = ev(v, scene)
  return (
    <div className="page">
      <header>
        <h1>{L('Exposure lab', '曝光实验室')}</h1>
        {profileBtn}
      </header>
      <div className="segment">
        {[3, 0, 1, 2].map((i) => (
          <button key={i} aria-pressed={scene === i} onClick={() => set(i)}>
            {scenes(L)[i]}
          </button>
        ))}
      </div>
      <Preview scene={scene} L={L} values={v}>
        <span className="meter">
          {level > 0 ? '+' : ''}
          {level} EV
        </span>
        <button aria-pressed={compare} className="compare" onClick={() => hold(!compare)}>
          <Icon name="compare" />
          {compare ? L('Original', '原始') : L('Compare', '对比')}
        </button>
      </Preview>
      <div className="exposure">
        {names(L).map((name, i) => (
          <button
            key={i}
            aria-pressed={i === setting}
            onClick={() => {
              choose(i)
              hold(false)
            }}
          >
            <small>{name}</small>
            <b>{format(i, v[i])}</b>
          </button>
        ))}
      </div>
      <Range
        values={draft}
        setting={setting}
        change={(exp) => {
          hold(false)
          update(exp)
        }}
        L={L}
      />
      <div className="tip">
        <Icon name="lightbulb" fill />
        {tips[setting]}
      </div>
      <div className="actions more">
        <Circle
          name="restart_alt"
          title={L('Reset settings', '恢复默认参数')}
          click={() => {
            update([2, 4, 2])
            hold(false)
          }}
        />
        <button
          className="btn"
          onClick={() => {
            patch({ exp: draft, tab: 0 })
            toast(L('Exposure applied', '曝光设置已更新'))
          }}
        >
          {L('Apply settings', '应用参数')}
          <Icon name="check" />
        </button>
      </div>
    </div>
  )
}
const targets = [
  [54, 29],
  [50, 63],
  [46, 46],
]
const presets = [
  [5, 4, 2],
  [2, 4, 0],
  [2, 1, 3],
]
export function Missions({ s, patch, L, profileBtn, go }) {
  const m = s.active,
    scene = m?.scene
  const [warn, warning] = useState(''),
    [result, success] = useState(false),
    [guide, hint] = useState(false)
  const titles = [
    L('A softer portrait', '柔和人像'),
    L('After dark', '夜色街道'),
    L('Freeze the stride', '定格步伐'),
  ]
  const briefs = [
    L(
      'Focus on the eyes and soften the mountains with a wide aperture.',
      '点按眼睛对焦，用大光圈虚化远山。',
    ),
    L(
      'Focus on the street and brighten the shadows without blowing out the signs.',
      '点按街道对焦，提亮阴影，保留霓虹细节。',
    ),
    L(
      'Focus on the runner and choose a fast shutter to freeze the motion.',
      '点按跑者对焦，选择高速快门凝固动作。',
    ),
  ]
  const tips = [
    L('Set the aperture to ƒ/2.8 or wider.', '将光圈设为 ƒ/2.8 或更大。'),
    L('Aim for ISO 800–1600.', '将感光度设为 ISO 800–1600。'),
    L('Set the shutter to 1/1000 or faster.', '将快门设为 1/1000 或更快。'),
  ]
  const start = (i) => {
    success(false)
    hint(false)
    warning('')
    patch({ active: { scene: i, values: presets[i], focused: false } })
  }
  if (result)
    return (
      <div className="page win">
        <header>
          <h1>{L('Shot complete', '拍摄完成')}</h1>
          {profileBtn}
        </header>
        <Preview values={result.values} scene={result.scene} L={L}>
          <ExposureLine values={result.values} />
        </Preview>
        <div className="sticker">
          <Icon name={['face', 'nightlight', 'directions_run'][result.scene]} fill />
        </div>
        <h2>{titles[result.scene]}</h2>
        <p>
          {L(
            'You earned a sticker. Your settings are now in Exposure lab.',
            '已获得贴纸，拍摄参数已同步到曝光实验室。',
          )}
        </p>
        <button className="btn" onClick={() => success(false)}>
          {L('All missions', '全部任务')}
        </button>
        <button className="btn textBtn" onClick={() => start(result.scene)}>
          {L('Shoot again', '再拍一次')}
        </button>
      </div>
    )
  if (!m)
    return (
      <div className="page">
        <header>
          <h1>{L('Missions', '拍摄任务')}</h1>
          {profileBtn}
        </header>
        {titles.map((title, i) => (
          <button className="missionCard" key={i} onClick={() => start(i)}>
            <img src={images[i]} />
            <div>
              <span className={s.won.includes(i) ? 'success' : ''}>
                <Icon name={s.won.includes(i) ? 'check_circle' : 'flag'} fill />
                {s.won.includes(i) ? L('Completed', '已完成') : scenes(L)[i]}
              </span>
              <h2>{title}</h2>
            </div>
            <Icon name="arrow_forward" />
          </button>
        ))}
        <button className="btn tonal more" onClick={() => go(3)}>
          <Icon name="health_and_safety" />
          {L('Check camera', '检查相机')}
        </button>
      </div>
    )
  const setting = [0, 2, 1][scene],
    n = m.values[setting]
  const ok = [n <= 2, n === 3 || n === 4, n >= 6][scene]
  const target = targets[scene]
  const adjust = (v) => {
    patch({ active: { ...m, ...v } })
    warning('')
  }
  function shoot() {
    patch({ photos: s.photos + 1 })
    if (!m.focused) return warning(L('Tap the focus box first.', '请先点按对焦框。'))
    if (!ok) return warning(tips[scene])
    success(m)
    patch({ won: [...new Set([...s.won, scene])], exp: m.values, active: null })
  }
  return (
    <div className="page mission">
      <header>
        <Circle name="arrow_back" title={L('Back', '返回')} click={() => patch({ active: null })} />
        <h2>{titles[scene]}</h2>
        {profileBtn}
      </header>
      <Preview values={m.values} scene={scene} L={L}>
        <span className="meter">{scenes(L)[scene]}</span>
        <button
          className={'target ' + (m.focused ? 'locked' : '')}
          aria-label={L('Focus', '对焦')}
          style={{ left: target[0] + '%', top: target[1] + '%' }}
          onClick={() => adjust({ focused: !m.focused })}
        >
          {m.focused && <Icon name="check_circle" fill />}
        </button>
        <ExposureLine values={m.values} />
      </Preview>
      <div className={warn ? 'tip warning' : ok && m.focused ? 'tip success' : 'tip'} role="status">
        <Icon name={warn ? 'info' : ok && m.focused ? 'check_circle' : 'tips_and_updates'} />
        {warn ||
          (ok && m.focused
            ? L('Focus and exposure locked. Take the shot!', '对焦与曝光已锁定，按下快门！')
            : guide
              ? tips[scene]
              : briefs[scene])}
      </div>
      <div className="adjust">
        <b>{names(L)[setting]}</b>
        <b>{format(setting, n)}</b>
      </div>
      <Range values={m.values} setting={setting} change={(values) => adjust({ values })} L={L} />
      <div className="capture">
        <button
          onClick={() => {
            hint(!guide)
            warning('')
          }}
        >
          {guide ? L('Brief', '目标') : L('Hint', '提示')}
        </button>
        <button aria-label={L('Take photo', '拍摄')} className="release" onClick={shoot} />
        <button onClick={() => start(scene)}>{L('Retry', '重试')}</button>
      </div>
    </div>
  )
}
