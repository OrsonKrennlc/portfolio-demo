import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Stage, Icon, Circle } from './Page'
import { usePinTracking } from './tracking'
import { Simulator, Missions, ExposureLine } from './Practice'
import garden from './assets/garden.jpg?photo'
import dial from './assets/dial.jpg?photo'
import scanner from './assets/scan.jpg?photo'
import align from './assets/calibrate.jpg?photo'
import careImg from './assets/care.jpg?photo'
import './style.css'
import './lens.css'

const key = 'lenspal-ar.demo.1'
const cameras = ['Nikon Z8', 'Sony α7 IV', 'Canon EOS R6 II']
const start = {
  cn: false,
  model: 0,
  lesson: 0,
  tab: 0,
  learned: [],
  won: [],
  care: [],
  exp: [2, 4, 2],
  calibrated: {},
  attempts: 0,
  photos: 0,
}
function read() {
  try {
    return { ...start, ...JSON.parse(localStorage.getItem(key)) }
  } catch {
    return start
  }
}

function Hotspots({ points, active, choose, controls }) {
  return (
    <div className="overlay">
      <svg width="410" height="560" viewBox="0 0 410 560" aria-hidden="true">
        {points.map(([x, y, l, t], i) => {
          const ex = l < 200 ? l + 52 : l + 38,
            ey = t + 18
          return (
            <path
              key={i}
              d={'M' + x + ' ' + y + ' L' + ex + ' ' + (ey + (ey > y ? -42 : 42)) + ' V' + ey}
              stroke={i === active ? 'var(--ar-highlight)' : '#fffe'}
              fill="none"
              strokeWidth="1.65"
              strokeLinejoin="round"
            />
          )
        })}
      </svg>
      {points.map(([x, y, l, t, dx = 0, dy = 0], i) => (
        <React.Fragment key={i}>
          <button
            className={'hot ' + (i === active ? 'lit' : '')}
            onClick={() => choose(i)}
            aria-label={controls[i][0]}
            aria-pressed={i === active}
            style={{ left: l, top: t }}
          >
            {controls[i][0]}
          </button>
          <button
            className={'pin ' + (i === active ? 'lit' : '')}
            style={{ left: x + dx, top: y + dy }}
            aria-pressed={i === active}
            onClick={() => choose(i)}
            aria-label={controls[i][0] + ' •'}
          >
            <span style={{ translate: `${-dx}px ${-dy}px` }} />
          </button>
        </React.Fragment>
      ))}
    </div>
  )
}
// Pin position, label position, then optional hit-area offset for adjacent demo controls.
const pins = [
  [163, 278, 28, 166, 9, 0],
  [132, 311, 250, 172, -10, -6],
  [135, 348, 22, 453, 0, 6],
  [250, 353, 281, 445],
]
function App() {
  const [s, save] = useState(read),
    [sheet, open] = useState(''),
    [note, tell] = useState(''),
    [wrong, fail] = useState(false),
    [showAll, visible] = useState(true),
    [step, setStep] = useState(0),
    [matched, match] = useState([]),
    [profile, pick] = useState(s.model),
    [live, setLive] = useState(null),
    [placing, place] = useState(false),
    [custom, setCustom] = useState([]),
    [requesting, request] = useState(false)
  const timer = useRef(),
    feed = useRef(),
    body = useRef(),
    attempt = useRef(0)
  const patch = (data) => save((old) => ({ ...old, ...data }))
  const cn = s.cn,
    L = (en, zh) => (cn ? zh : en)
  const controls = [
    [
      L('Mode dial', '模式拨盘'),
      'camera',
      L(
        'Turn to ' +
          (s.model === 2 ? 'Av' : 'A') +
          ' to choose the aperture. The camera sets the shutter speed for you.',
        '切换到 ' + (s.model === 2 ? 'Av' : 'A') + ' 模式，由你选择光圈，相机自动设置快门速度。',
      ),
      L(
        'You want to choose the aperture and let the camera set shutter speed. Which mode?',
        '要自己设置光圈，让相机选择快门速度，应该选哪个模式？',
      ),
      ['S / Tv', 'A / Av', 'M'],
      1,
      L('A or Av gives you control of aperture.', 'A 或 Av 表示光圈优先。'),
    ],
    [
      L('Shutter', '快门按钮'),
      'camera_alt',
      L(
        'Press halfway to focus, then press all the way to take the shot.',
        '半按对焦，确认主体清晰后再按到底拍摄。',
      ),
      L('How do you focus before taking a picture?', '拍照前怎样先对焦？'),
      [L('Half-press', '半按快门'), L('Double tap', '双击'), L('Turn the dial', '旋转拨盘')],
      0,
      L('Half-press to focus before releasing the shutter.', '先半按快门对焦。'),
    ],
    [
      L('Command dial', '指令拨盘'),
      'tune',
      L(
        'Turn this dial to change a setting. In shutter priority, a faster speed freezes movement.',
        '旋转拨盘调整参数。快门优先模式下，更快的快门能凝固动作。',
      ),
      L('Which shutter speed freezes a runner most effectively?', '哪种快门速度最能凝固奔跑的动作？'),
      ['1/30 s', '1/125 s', '1/1000 s'],
      2,
      L('The shorter the exposure, the less motion blur.', '曝光时间越短，运动模糊越少。'),
    ],
    [
      L('Focus ring', '对焦环'),
      'center_focus_strong',
      L(
        'Switch to manual focus and rotate the ring until your subject looks crisp.',
        '切换至手动对焦，转动对焦环，直到主体清晰。',
      ),
      L('What does the focus ring adjust in manual focus?', '手动对焦下，对焦环调节什么？'),
      [L('Sensitivity', '感光度'), L('Focus distance', '对焦距离'), L('White balance', '白平衡')],
      1,
      L('The ring moves the plane of focus nearer or farther away.', '转动对焦环能让焦平面远近变化。'),
    ],
  ]
  const tabs = [
    [L('Explore', '探索'), 'view_in_ar'],
    [L('Exposure', '曝光'), 'exposure'],
    [L('Missions', '任务'), 'flag'],
    [L('Care', '养护'), 'health_and_safety'],
  ]
  const lesson = controls[s.lesson],
    camera = cameras[s.model]
  const toast = (t) => {
    clearTimeout(timer.current)
    tell(t)
    timer.current = setTimeout(() => tell(''), 2100)
  }
  function stop() {
    attempt.current++
    request(false)
    live?.getTracks().forEach((t) => t.stop())
    setLive(null)
    place(false)
  }
  useEffect(() => {
    if (live && feed.current) feed.current.srcObject = live
    return () => live?.getTracks().forEach((t) => t.stop())
  }, [live])
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(s))
    } catch {}
    document.documentElement.lang = cn ? 'zh-CN' : 'en'
  }, [s])
  useEffect(() => {
    if (sheet !== 'profile' && requesting) {
      attempt.current++
      request(false)
    }
  }, [sheet, requesting])
  useEffect(() => {
    if (sheet) document.querySelector('[role=dialog] .circle')?.focus({ preventScroll: true })
  }, [sheet])
  useEffect(() => {
    const close = (e) => {
      if (e.key === 'Escape') open('')
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [])
  async function webcam() {
    const id = ++attempt.current
    request(true)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' } },
      })
      if (id !== attempt.current) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        setLive(null)
        place(false)
      })
      patch({ tab: 0 })
      setLive(stream)
      place(true)
      setCustom([])
      visible(true)
      open('')
    } catch {
      if (id === attempt.current) open('denied')
    } finally {
      request(false)
    }
  }
  function go(tab) {
    if (tab !== 0) stop()
    patch({ tab })
    open('')
    tell('')
    body.current?.scrollTo(0, 0)
  }
  function learn(i) {
    go(0)
    patch({ lesson: i })
    fail(false)
    visible(true)
  }
  function setup() {
    pick(s.model)
    match([])
    setStep(0)
    open('setup')
  }
  function quiz() {
    fail(false)
    open('quiz')
  }
  function answer(n) {
    const correct = n === lesson[5]
    patch({ attempts: s.attempts + 1 })
    if (!correct) {
      fail(true)
      return
    }
    patch({ learned: [...new Set([...s.learned, s.lesson])] })
    open('reward')
  }
  const api = { s, patch, cn, L, toast, go, camera, open }
  const profileBtn = (
    <Circle
      cls="progressButton"
      name="workspace_premium"
      title={L('My progress', '学习进度')}
      click={() => open('progress')}
    />
  )
  const tracking = usePinTracking(feed, live && !placing, custom)
  const points = live ? tracking.points : pins
  const home = (
    <div className="explorer">
      <div className="finder">
        {live ? (
          <video ref={feed} autoPlay muted playsInline />
        ) : (
          <img
            className="garden"
            fetchPriority="high"
            src={garden}
            alt={L('Camera on a café table', '咖啡桌上的相机')}
          />
        )}
        <div className="shade" />
        <div className="hud">
          <button className="model" onClick={() => open('profile')}>
            <Icon name="photo_camera" />
            {camera}
            <Icon name="expand_more" />
          </button>
          <Circle name="document_scanner" title={L('Identify camera', '识别相机')} click={setup} />
          {profileBtn}
        </div>
        {placing ? (
          <button
            className="placer"
            aria-label={L('Place anchor', '放置锚点')}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect(),
                i = custom.length
              setCustom([
                ...custom,
                [
                  ((e.clientX - r.x) * 410) / r.width,
                  ((e.clientY - r.y) * e.currentTarget.clientHeight) / r.height,
                  ...pins[i].slice(2, 4),
                ],
              ])
              if (i === 3) place(false)
            }}
          >
            <b>
              {L('Tap the ', '点击标记 ')}
              {controls[custom.length]?.[0]} · {custom.length + 1}/4
            </b>
            {custom.map(([x, y], i) => (
              <em key={i} style={{ left: x, top: y }}>
                {i + 1}
              </em>
            ))}
          </button>
        ) : (
          showAll && <Hotspots points={points} controls={controls} active={s.lesson} choose={learn} />
        )}
        {live && !placing && (
          <button
            className="tracking"
            onClick={() => {
              setCustom([])
              place(true)
            }}
          >
            {tracking.lost
              ? L('Reposition pins', '请重新标记')
              : L('Live · Recalibrate', '实时 · 重新校准')}
          </button>
        )}
        <div className="readout">
          <button onClick={() => go(1)}>
            <ExposureLine values={s.exp} />
          </button>
          <Circle
            name={showAll ? 'visibility' : 'visibility_off'}
            title={L('Toggle markers', '切换标记')}
            click={() => visible(!showAll)}
          />
        </div>
      </div>
      <div className="lesson">
        <div className="lessonHeader">
          <div className="flower">
            <Icon name={lesson[1]} fill />
          </div>
          <h1>{lesson[0]}</h1>
          <button
            className="pagination"
            aria-label={L('Next control', '下一个按键')}
            onClick={() => learn((s.lesson + 1) % 4)}
          >
            {controls.map((c, i) => (
              <i key={i} className={s.lesson === i ? 'active' : ''} />
            ))}
          </button>
        </div>
        <p>{lesson[2]}</p>
        <div className="actions">
          <button className="btn tonal" onClick={() => open('all')}>
            <Icon name="grid_view" />
            {L('All controls', '全部按键')}
          </button>
          <button className="btn" onClick={quiz}>
            <Icon name="play_arrow" fill />
            {L('Practice', '练习')}
          </button>
        </div>
      </div>
    </div>
  )
  const checks = [
    [L('Lens cap off', '取下镜头盖'), L('Keep it in a side pocket.', '放在侧袋，便于找回。'), 'camera'],
    [L('Battery charged', '检查电池'), L('Demo battery · 62%', '示例电量 · 62%'), 'battery_5_bar'],
    [L('Memory card in', '装入存储卡'), L('Check for free space.', '确认有足够的剩余空间。'), 'sd_card'],
    [
      L('Lens clean', '清洁镜头'),
      L('Use a blower or a clean lens cloth.', '使用气吹或干净的镜头布。'),
      'cleaning_services',
    ],
  ]
  const anchors = [
    [42, 39],
    [40, 49],
    [41, 59],
    [65, 49],
    [52, 29],
  ]
  const labels = [
    ...controls.slice(0, 3).map((c) => c[0]),
    L('Lens mount', '镜头卡口'),
    L('Hot shoe', '热靴'),
  ]
  function scan() {
    setStep(1)
  }
  const setupUi = (
    <>
      <div className={'scanBox step' + step}>
        <img src={step ? align : scanner} />
        {!step ? (
          <>
            <div className="brackets" />
            <b>{L('Sample scan', '模拟扫描')}</b>
          </>
        ) : (
          anchors.map(([x, y], i) => (
            <button
              key={i}
              className="anchor"
              aria-pressed={matched.includes(i)}
              aria-label={labels[i]}
              style={{ left: x + '%', top: y + '%' }}
              onClick={() => match([...new Set([...matched, i])])}
            >
              <span>{matched.includes(i) ? <Icon name="check" /> : i + 1}</span>
            </button>
          ))
        )}
      </div>
      {!step ? (
        <>
          <p>{L('Use the demo camera or select your own model.', '使用演示相机，或选择自己的机型。')}</p>
          <div className="actions">
            <button className="btn tonal" onClick={() => open('profile')}>
              {L('Select model', '选择机型')}
            </button>
            <button
              className="btn"
              onClick={() => {
                pick(0)
                scan()
              }}
            >
              {L('Scan demo', '模拟识别')}
            </button>
          </div>
        </>
      ) : (
        <>
          <h3>
            {cameras[profile]} · {matched.length}/5
          </h3>
          <p>
            {matched.length === 5
              ? L('All anchors verified.', '已确认所有锚点。')
              : L('Tap to verify · ', '轻点确认 · ') +
                (labels.findIndex((_, i) => !matched.includes(i)) + 1) +
                ' ' +
                labels.find((_, i) => !matched.includes(i))}
          </p>
          <div className="actions">
            <button className="btn tonal" onClick={() => match([])}>
              {L('Recalibrate', '重新校准')}
            </button>
            <button
              className="btn"
              disabled={matched.length < 5}
              onClick={() => {
                stop()
                patch({
                  model: profile,
                  care: profile === s.model ? s.care : [],
                  calibrated: { ...s.calibrated, [profile]: true },
                })
                open('')
                toast(L('Anchors saved', '已保存锚点'))
              }}
            >
              {L('Lock anchors', '锁定锚点')}
            </button>
          </div>
        </>
      )}
    </>
  )
  const sheets = {
    profile: [
      L('Camera profile', '相机档案'),
      <>
        <img className="banner" src={scanner} />
        <p>
          {L(
            'Choose a practice profile. Camera images and control locations are illustrative.',
            '选择练习机型。机身图片和按键位置仅作示意。',
          )}
        </p>
        <div className="group">
          {cameras.map((name, i) => (
            <button
              key={name}
              className="row"
              onClick={() => {
                stop()
                patch({ model: i, care: i === s.model ? s.care : [] })
                open('')
              }}
            >
              <Icon name={i === s.model ? 'radio_button_checked' : 'radio_button_unchecked'} />
              <b>{name}</b>
              <small>{s.calibrated[i] ? L('Calibrated', '已校准') : ''}</small>
            </button>
          ))}
        </div>
        <button
          className="btn more"
          onClick={() => {
            pick(s.model)
            match([])
            scan()
            open('setup')
          }}
        >
          {L('Calibrate demo', '校准示例相机')}
        </button>
        <button className="btn tonal more" disabled={requesting} onClick={live ? stop : webcam}>
          <Icon name="videocam" />
          {live
            ? L('Stop live camera', '关闭实时相机')
            : requesting
              ? L('Requesting access…', '等待授权…')
              : L('Live camera · manual pins', '实时相机 · 手动标记')}
        </button>
        {live && (
          <button
            className="btn textBtn"
            onClick={() => {
              setCustom([])
              place(true)
              open('')
            }}
          >
            {L('Place markers again', '重新标记')}
          </button>
        )}
        <p>
          {L(
            'Live view stays on this device. Mark four controls, then move slowly so the pins can follow.',
            '画面仅在本地显示。标记四个按键后缓慢移动，让标记跟随相机。',
          )}
        </p>
        <button className="row" onClick={() => patch({ cn: !s.cn })}>
          <Icon name="language" />
          {L('中文界面', 'English')}
        </button>
      </>,
    ],
    denied: [
      L('Camera unavailable', '相机不可用'),
      <>
        <p>
          {L(
            'Allow camera access in the browser, or explore the offline example.',
            '请在浏览器中允许相机权限，或继续使用离线示例。',
          )}
        </p>
        <button className="btn" onClick={() => open('')}>
          {L('Use example', '使用示例')}
        </button>
      </>,
    ],
    setup: [step ? L('Match the anchors', '校准锚点') : L('Identify camera', '识别相机'), setupUi],
    all: [
      L('All controls', '全部按键'),
      <>
        <img className="banner" src={dial} />
        <div className="group">
          {controls.map(([title, icon, text], i) => (
            <button className="row" key={title} onClick={() => learn(i)}>
              <Icon name={icon} />
              <span className="text">
                <b>{title}</b>
                <small>{text}</small>
              </span>
              <Icon name={s.learned.includes(i) ? 'check_circle' : 'arrow_forward'} />
            </button>
          ))}
        </div>
      </>,
    ],
    quiz: [
      lesson[0],
      <>
        <img className="banner" src={s.lesson === 3 ? garden : dial} />
        <h2>{lesson[3]}</h2>
        <div className="group more">
          {lesson[4].map((a, i) => (
            <button className="row" key={a} onClick={() => answer(i)}>
              <Icon name="radio_button_unchecked" />
              {a}
            </button>
          ))}
        </div>
        {wrong && (
          <p role="alert">
            {L('Try again. ', '再试一次。')}
            {lesson[6]}
          </p>
        )}
      </>,
    ],
    reward: [
      L('Control unlocked', '已掌握按键'),
      <>
        <div className="sticker">
          <Icon name={lesson[1]} fill />
        </div>
        <h2>{lesson[0]}</h2>
        <p>{lesson[6]}</p>
        <button
          className="btn"
          onClick={() => {
            const next = controls.findIndex((_, i) => !s.learned.includes(i))
            if (next < 0) go(2)
            else learn(next)
          }}
        >
          {s.learned.length === 4 ? L('Try a mission', '开始任务') : L('Next control', '下一个按键')}
          <Icon name="arrow_forward" />
        </button>
      </>,
    ],
    progress: [
      L('Your field notes', '学习手记'),
      <>
        <div className="awardGrid">
          {[...controls.map((v) => v[1]), 'face', 'nightlight', 'directions_run'].map((icon, i) => (
            <div key={i} className={(i < 4 ? s.learned.includes(i) : s.won.includes(i - 4)) ? 'got' : ''}>
              <Icon name={icon} fill />
            </div>
          ))}
        </div>
        <h2>
          {s.learned.length + s.won.length} / 7 {L('stickers', '枚贴纸')}
        </h2>
        <p>
          {s.attempts} {L('quiz attempts', '次答题')} · {s.photos} {L('practice shots', '次拍摄')}
        </p>
        <div className="group">
          {[
            [L('Controls', '按键学习'), s.learned.length + '/4', 'camera', () => open('all')],
            [L('Missions', '拍摄任务'), s.won.length + '/3', 'flag', () => go(2)],
            [L('Camera care', '相机养护'), s.care.length + '/4', 'health_and_safety', () => go(3)],
            [L('Camera profile', '相机档案'), camera, 'photo_camera', () => open('profile')],
          ].map(([name, n, icon, click]) => (
            <button key={name} className="row" onClick={click}>
              <Icon name={icon} />
              <span className="text">{name}</span>
              {n}
              <Icon name="chevron_right" />
            </button>
          ))}
        </div>
        <button className="btn textBtn" onClick={() => open('help')}>
          {L('How to use', '使用帮助')}
        </button>
      </>,
    ],
    help: [
      L('Using LensPal AR', '使用 LensPal AR'),
      <>
        <p>
          {L(
            'Tap a label on the sample camera, then try a question. The camera selector opens profile setup and a live view with manual markers.',
            '点击相机上的标记，完成随堂练习。点击机型可切换相机，或使用实时画面和手动标记。',
          )}
        </p>
        <p>
          {L(
            'Explore exposure settings, then try a mission. Tap the medal for your stickers and open Care to check your camera before shooting.',
            '试调曝光，完成拍摄任务，点击奖章查看贴纸，出发前打开养护页面检查相机。',
          )}
        </p>
        <p>
          {L(
            'This offline demo simulates recognition and exposure. Your progress stays in this browser.',
            '本离线演示模拟机型识别和曝光效果。进度保存在本机浏览器。',
          )}
        </p>
        <button className="btn" onClick={() => open('')}>
          {L('Got it', '知道了')}
        </button>
      </>,
    ],
    reset: [
      L('Reset LensPal?', '重置 LensPal？'),
      <>
        <p>
          {L(
            'This clears saved progress, camera settings and care checks.',
            '这会清除学习进度、相机设置和养护检查。',
          )}
        </p>
        <button
          className="btn"
          onClick={() => {
            stop()
            save({ ...start, cn })
            visible(true)
            open('')
          }}
        >
          {L('Reset demo', '重置演示')}
        </button>
      </>,
    ],
  }
  const ready = s.care.length === checks.length
  const care = (
    <div className="page care">
      <header>
        <h1>{L('Camera care', '相机养护')}</h1>
        {profileBtn}
      </header>
      <div className="careHero">
        <img src={careImg} alt={L('Camera care essentials', '相机养护用品')} />
        <button className="model" onClick={() => open('profile')}>
          <Icon name="photo_camera" />
          {camera}
          <Icon name="expand_more" />
        </button>
      </div>
      <div className="sectionHead">
        <h2>{L('Before you shoot', '拍摄前检查')}</h2>
        <span className="count">{s.care.length}/4</span>
      </div>
      <div className="group">
        {checks.map(([title, sub, icon], i) => (
          <button
            className="row"
            key={title}
            aria-pressed={s.care.includes(i)}
            onClick={() =>
              patch({ care: s.care.includes(i) ? s.care.filter((x) => x !== i) : [...s.care, i] })
            }
          >
            <Icon name={icon} />
            <span className="text">
              <b>{title}</b>
              <small>{sub}</small>
            </span>
            <Icon name={s.care.includes(i) ? 'check_circle' : 'circle'} fill={s.care.includes(i)} />
          </button>
        ))}
      </div>
      <div className={ready ? 'tip success' : 'tip'}>
        <Icon name={ready ? 'check_circle' : 'lightbulb'} fill />
        {ready
          ? L('All set. Pick a mission to practice.', '全部就绪，选择一个任务开始练习吧。')
          : L('Next up · ', '下一项 · ') + checks.find((_, i) => !s.care.includes(i))[0]}
      </div>
      <div className="actions more">
        <button className="btn tonal" onClick={() => patch({ care: [] })}>
          <Icon name="restart_alt" />
          {L('Reset', '重置')}
        </button>
        <button
          className="btn"
          onClick={() => {
            if (ready) go(2)
            else open('profile')
          }}
        >
          {ready ? L('Missions', '拍摄任务') : L('Profile', '相机档案')}
          <Icon name="arrow_forward" />
        </button>
      </div>
    </div>
  )
  const panel = sheets[sheet]
  return (
    <Stage
      cn={cn}
      language={() => patch({ cn: !cn })}
      reset={() => open('reset')}
      help={() => open('help')}
    >
      <div ref={body} className={'content tab' + s.tab} inert={!!panel}>
        {s.tab === 0 ? (
          home
        ) : s.tab === 1 ? (
          <Simulator {...api} profileBtn={profileBtn} />
        ) : s.tab === 2 ? (
          <Missions {...api} profileBtn={profileBtn} />
        ) : (
          care
        )}
      </div>
      <nav inert={!!panel}>
        {tabs.map(([title, icon], i) => (
          <button key={i} onClick={() => go(i)} aria-current={s.tab === i ? 'page' : undefined}>
            <span className="navicon">
              <Icon name={icon} fill={s.tab === i} />
            </span>
            {title}
          </button>
        ))}
      </nav>
      {panel && (
        <div
          className="scrim"
          onClick={(e) => {
            if (e.target === e.currentTarget) open('')
          }}
        >
          <div className="sheet" role="dialog" aria-modal="true" aria-label={panel[0]} key={sheet}>
            <div className="handle" />
            <div className="sheetTitle">
              <h2>{panel[0]}</h2>
              <Circle name="close" title={L('Close', '关闭')} click={() => open('')} />
            </div>
            <div className="sheetInner">{panel[1]}</div>
          </div>
        </div>
      )}
      {note && (
        <div role="status" className="toast">
          {note}
        </div>
      )}
    </Stage>
  )
}
createRoot(document.getElementById('root')).render(<App />)
