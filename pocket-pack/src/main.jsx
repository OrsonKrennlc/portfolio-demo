import React, { useEffect, useState, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { Stage, Icon, Circle } from './Page'
import { initial, stock, bags, measure, places, needs, linked, suggest, options } from './plan'
import './style.css'

const KEY = 'pocket-pack-v1'
const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || initial()
  } catch {
    return initial()
  }
}
function Row({ icon, thumb, title, sub, action, click, cls = '' }) {
  const Tag = click ? 'button' : 'div'
  return (
    <Tag className={'row ' + cls} onClick={click}>
      {thumb || (icon && <Icon name={icon} />)}
      <span className="text">
        <b>{title}</b>
        {sub && <small>{sub}</small>}
      </span>
      {action ?? (click && <Icon name="chevron_right" />)}
    </Tag>
  )
}
function Switch({ on }) {
  return (
    <span className={'switch' + (on ? ' on' : '')}>
      <i />
    </span>
  )
}
function Button({ children, icon, click, disabled, cls = '' }) {
  return (
    <button disabled={disabled} className={'btn ' + cls} onClick={click}>
      {icon && <Icon name={icon} />}
      <span>{children}</span>
    </button>
  )
}
const pct = (a, b) => Math.round((a / b) * 100)
function LoadingScene({ cn }) {
  return (
    <div className="modelStatus" role="status">
      {cn ? '正在载入三维背包…' : 'Loading 3D backpack…'}
    </div>
  )
}
function MissingScene({ cn }) {
  return (
    <button className="modelStatus" onClick={() => location.reload()}>
      {cn ? '三维模型载入失败，重新加载页面' : '3D unavailable · Reload page'}
    </button>
  )
}
function Placeholder({ bag }) {
  return (
    <span className="thumb placeholder">
      <Icon name={bag ? 'backpack' : 'photo_camera'} />
    </span>
  )
}
function App() {
  const [{ Scene, Thumb }, setScene] = useState({ Scene: LoadingScene, Thumb: Placeholder })
  useEffect(() => {
    import('./Scene').then(setScene, () => setScene({ Scene: MissingScene, Thumb: Placeholder }))
  }, [])
  const [db, save] = useState(read),
    [page, setPage] = useState(0),
    [sheet, show] = useState(''),
    [toast, notify] = useState(''),
    [id, choose] = useState('cam'),
    [mode, view] = useState('3d'),
    [expanded, expand] = useState(false),
    [reset, recenter] = useState(0),
    [focus, shine] = useState(''),
    [draft, edit] = useState({}),
    [query, search] = useState(''),
    [ack, allow] = useState(false),
    [custom, customize] = useState({}),
    [kitName, nameKit] = useState('')
  const body = useRef(),
    modal = useRef(),
    timer = useRef()
  const cn = !!db.cn,
    L = (en, zh) => (cn ? zh : en)
  const patch = (p) => save((v) => ({ ...v, ...p }))
  const t = db.trips[db.active],
    metric = db.metric
  const gear = [...stock, ...db.extra],
    dict = Object.fromEntries(gear.map((i) => [i.id, i]))
  const label = (i) => (cn ? i.zh : i.en),
    tripName = (i) => (cn && i.cn ? i.cn : i.title)
  const now = measure(t, dict),
    { items, bag, mass, volume, problems, side, forward, missing, reach, checks, issues } = now
  const placed = Object.fromEntries(items.map((i) => [i.id, i])),
    picked = dict[id]
  const weight = (g) => (metric ? +(g / 1000).toFixed(3) + ' kg' : +(g / 453.592).toFixed(2) + ' lb')
  const grams = (g) => (metric ? g + ' g' : (g / 28.3495).toFixed(1) + ' oz')
  const vol = (l) => (metric ? +l.toFixed(2) + ' L' : +(l / 0.94635).toFixed(1) + ' qt')
  const loc = (n) => places[n]?.[cn ? 4 : 3] || L('Outside · no slot', '包外 · 无空位')
  const inBag = (k) => t.gear.includes(k)
  const ready = (k) => t.confirmed.includes(k)
  const weather = [L('Sunny', '晴天'), L('Light rain', '小雨'), L('Cloudy', '多云'), L('Heavy rain', '大雨')]
  const goals = [L('Street', '街拍'), L('Landscape', '风光'), L('Portrait', '人像'), L('Night', '夜景')]
  const previewTitle = [L('My pack', '背包'), L('Gear', '器材'), L('Bags', '选包'), L('Ready', '检查')]
  const msg = (s) => {
    clearTimeout(timer.current)
    notify(s)
    timer.current = setTimeout(() => notify(''), 2400)
  }
  function change(p) {
    const trips = db.trips.slice()
    trips[db.active] = { ...t, lastReport: t.report || t.lastReport, report: null, ...p }
    patch({ trips })
    allow(false)
  }
  function go(n) {
    notify('')
    setPage(n)
    expand(false)
    show('')
    allow(false)
    view('3d')
    shine('')
    body.current?.scrollTo(0, 0)
    search('')
  }
  function open(k) {
    show(k)
    search('')
    notify('')
  }
  function detail(k) {
    choose(k)
    open('detail')
  }
  function backToPack(k) {
    if (expanded && page === 0) {
      show('')
      view('3d')
      allow(false)
    } else go(0)
    shine(k)
    recenter((x) => x + 1)
  }
  function add(k) {
    const ids = [k, ...(db.auto ? needs[k] || [] : [])].filter((i) => !inBag(i))
    if (!ids.length) return
    change({ gear: [...t.gear, ...ids] })
    backToPack(k)
    msg(
      label(dict[k]) +
        L(' added', ' 已加入') +
        (ids.length > 1 ? L(' with linked parts', '，已关联配件') : ''),
    )
  }
  function remove(k) {
    const moves = { ...t.moves }
    delete moves[k]
    change({ gear: t.gear.filter((i) => i !== k), confirmed: t.confirmed.filter((i) => i !== k), moves })
    backToPack('')
    msg(label(dict[k]) + L(' removed', ' 已移除'))
  }
  function confirm(k) {
    change({ confirmed: ready(k) ? t.confirmed.filter((i) => i !== k) : [...t.confirmed, k] })
  }
  function move(k, to, check = false) {
    const other = items.find((i) => i.pos === to),
      from = placed[k].pos
    if (other && !options(other).includes(from)) return
    const moves = { ...Object.fromEntries(items.map((i) => [i.id, i.pos])), [k]: to }
    if (other) moves[other.id] = from
    change({ moves })
    backToPack(k)
    if (check) open('balance')
    else msg(L('Moved to ', '已移至') + loc(to))
  }
  function plan(fresh) {
    edit(
      fresh
        ? { title: '', city: '', hours: 6, goal: 0, weather: 0, limit: 4, bag: 1, fresh: true }
        : { ...t, title: tripName(t), fresh: false },
    )
    open('plan')
  }
  function applyPlan() {
    const { fresh, ...p } = draft
    const title = p.title.trim() || p.city.trim() + ' ' + goals[p.goal]
    const ids = suggest(p),
      old = fresh ? [] : suggest(t)
    const selected = fresh ? ids : [...new Set([...t.gear, ...ids.filter((i) => !old.includes(i))])]
    const next = {
      ...p,
      title: !fresh && title === tripName(t) ? t.title : title,
      cn: !fresh && title === tripName(t) ? t.cn : null,
      gear: selected,
      confirmed: fresh ? [] : t.confirmed,
      moves: fresh ? {} : t.moves,
      report: null,
    }
    if (fresh) patch({ trips: [...db.trips, next], active: db.trips.length })
    else change(next)
    backToPack('')
    msg(L('Shoot plan saved', '拍摄计划已保存'))
  }
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(db))
    } catch {
      msg(L('Browser storage unavailable', '浏览器无法存储'))
    }
    document.documentElement.lang = cn ? 'zh-CN' : 'en'
  }, [db])
  useEffect(() => {
    modal.current?.scrollTo(0, 0)
    if (sheet) modal.current?.parentElement.querySelector('.circle')?.focus({ preventScroll: true })
    const escape = (e) => {
      if (e.key === 'Escape') {
        if (sheet) show('')
        else if (expanded) expand(false)
        else go(0)
      }
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [sheet, expanded])
  const progress = (
    <span className="count">
      {t.confirmed.length}/{t.gear.length}
    </span>
  )
  const bagName = (b) => label(b) + ' · ' + vol(b.l)
  function stats() {
    return (
      <div className="stats">
        {[
          [L('Weight', '重量'), 'weight', mass, t.limit * 1000, weight, 'balance'],
          [L('Volume', '容量'), 'deployed_code', volume, bag.l, vol, 'bags'],
        ].map(([name, icon, a, b, format, target]) => (
          <button
            key={name}
            onClick={() => (target === 'bags' ? go(2) : open('balance'))}
            className={a > b ? 'over' : ''}
          >
            <div>
              <Icon name={icon} />
              <span>{name}</span>
            </div>
            <div className="value">
              <strong className={format(a).split(' ')[0].length > 4 ? 'tight' : ''}>
                {format(a).split(' ')[0]}
              </strong>
              <span>/ {format(b)}</span>
            </div>
            <div className="track">
              <div style={{ width: Math.min(100, pct(a, b)) + '%' }} />
            </div>
          </button>
        ))}
      </div>
    )
  }
  const viewer = (
    <div className={'viewer ' + (expanded ? 'big' : '')}>
      <div className="floor" />
      <Scene
        items={items}
        bag={bag}
        reset={reset}
        mode={mode}
        select={detail}
        focus={focus}
        expanded={expanded}
        cn={cn}
      />
      <button className="viewMode" onClick={() => open('views')}>
        <Icon name={mode === '3d' ? 'view_in_ar' : 'grid_view'} />
        {mode === '3d' ? '3D' : L('Front', '正面')}
        <Icon name="keyboard_arrow_down" />
      </button>
      <Circle
        cls="full"
        name={expanded ? 'close_fullscreen' : 'open_in_full'}
        title={expanded ? L('Collapse', '缩小') : L('Expand', '放大')}
        click={() => expand(!expanded)}
      />
      {expanded && (
        <Circle
          cls="center"
          name="center_focus_strong"
          title={L('Reset view', '复位视角')}
          click={() => {
            shine('')
            recenter((x) => x + 1)
          }}
        />
      )}
      {Scene !== LoadingScene && Scene !== MissingScene && (
        <span className="rotate">
          <Icon name="360" />
          {L('Drag to rotate', '拖动旋转')}
        </span>
      )}
    </div>
  )
  function checklist(i) {
    const k = i.id,
      on = ready(k)
    return (
      <div key={k} className={'row gearRow' + (on ? '' : ' pending')}>
        <button className="openItem" onClick={() => detail(k)}>
          <Thumb item={i} />
          <span className="text">
            <b>{label(i)}</b>
            <small>
              {grams(i.g)}
              <span>·</span>
              {loc(i.pos)}
            </small>
          </span>
        </button>
        <button role="checkbox" aria-label={label(i)} aria-checked={on} onClick={() => confirm(k)}>
          <span>{on && <Icon name="check" />}</span>
        </button>
      </div>
    )
  }
  const home = (
    <>
      {!expanded && (
        <header>
          <div>
            <button className="title" onClick={() => open('trips')}>
              <h1>{tripName(t)}</h1>
              <Icon name="keyboard_arrow_down" />
            </button>
            <button className="context" onClick={() => plan(false)}>
              <Icon name={['sunny', 'rainy', 'cloud', 'rainy'][t.weather]} />
              {weather[t.weather]}
              <em /> {t.hours}
              {L(' hours', ' 小时')}
              <em />
              {goals[t.goal]}
            </button>
          </div>
          <Circle name="tune" title={L('Edit shoot', '编辑拍摄计划')} click={() => plan(false)} />
        </header>
      )}
      {expanded && <h2>{bagName(bag)}</h2>}
      {viewer}
      {expanded ? (
        <div className="actions">
          <Button icon="balance" cls="tonal" click={() => open('balance')}>
            {L('Balance', '重心')}
          </Button>
          <Button icon="add" click={() => open('add')}>
            {L('Add gear', '添加器材')}
          </Button>
        </div>
      ) : (
        <>
          {stats()}
          <div className="sectionHead">
            <h2>{L('Gear checklist', '器材清单')}</h2>
            {progress}
            <Button cls="small" icon="add" click={() => open('add')}>
              {L('Add gear', '添加器材')}
            </Button>
          </div>
          {problems.length > 0 && (
            <Row cls="warn" title={L(...problems[0])} click={() => go(2)} icon="error" />
          )}
          <div className="group">
            {items
              .slice()
              .sort((a, b) => Number(b.pos >= places.length) - Number(a.pos >= places.length))
              .map(checklist)}
            {missing
              .filter((k) => !inBag(k))
              .map((k) => (
                <Row
                  key={k}
                  cls="warn"
                  icon="link"
                  title={label(dict[k])}
                  sub={L('Required part · Tap to add', '缺少关联配件 · 点击添加')}
                  click={() => add(k)}
                  action={<Icon name="add" />}
                />
              ))}
          </div>
          {!items.length && <p>{L('Add gear to start planning.', '添加器材，开始规划背包。')}</p>}
          <div className="group more">
            <Row
              icon="balance"
              title={L('Load map', '重心分布')}
              sub={bagName(bag)}
              click={() => open('balance')}
            />
            <Row
              icon="bookmark_add"
              title={L('Save as a kit', '保存为套装')}
              click={() => {
                nameKit(tripName(t))
                open('kit')
              }}
            />
          </div>
          <Button icon="fact_check" click={() => go(3)}>
            {L('Ready check', '出发检查')}
          </Button>
        </>
      )}
    </>
  )
  const findGear = (only = false) => (
    <>
      <label className="find">
        <Icon name="search" />
        <input
          placeholder={L('Search gear', '搜索器材')}
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        {query && <Circle name="close" title={L('Clear', '清除')} click={() => search('')} />}
      </label>
      <div className="group">
        {gear
          .filter(
            (i) =>
              (!only || !inBag(i.id)) &&
              (i.en + i.zh + i.category).toLowerCase().includes(query.toLowerCase()),
          )
          .map((i) => (
            <Row
              key={i.id}
              thumb={<Thumb item={i} />}
              title={label(i)}
              sub={grams(i.g) + '  ·  ' + (i.l ? vol(i.l) : L('External', '外挂'))}
              action={<Icon name={inBag(i.id) ? 'check_circle' : 'add_circle'} fill={inBag(i.id)} />}
              click={() => (only ? add(i.id) : detail(i.id))}
            />
          ))}
      </div>
      <Button
        icon="add"
        cls="tonal more"
        click={() => {
          customize({ name: '', g: 100, l: 0.5, type: 'pouch' })
          open('custom')
        }}
      >
        {L('New custom item', '自定义器材')}
      </Button>
    </>
  )
  const gearPage = (
    <>
      <header>
        <h1>{L('Gear & kits', '器材与套装')}</h1>
        <Circle name="settings" title={L('Settings', '设置')} click={() => open('settings')} />
      </header>
      <div className="group">
        <Row
          icon="bookmarks"
          title={L('Saved kits', '已存套装')}
          sub={db.kits.length + 2 + L(' templates', ' 个模板')}
          click={() => open('kits')}
        />
        <Row
          icon="link"
          title={L('Linked parts', '关联配件')}
          sub={db.auto ? L('Add automatically', '自动添加') : L('Reminders only', '仅提醒')}
          click={() => open('settings')}
        />
      </div>
      <div className="sectionHead">
        <h2>{L('Gear library', '器材库')}</h2>
        <span className="count">{gear.length}</span>
      </div>
      {findGear()}
    </>
  )
  const bagsPage = (
    <>
      <header>
        <h1>{L('Choose a bag', '选择背包')}</h1>
        <Icon name="backpack" />
      </header>
      <p>
        {L('Compare your bags for ', '当前计划 · ')}
        {tripName(t)}
      </p>
      {bags.map((b, i) => {
        const m = measure({ ...t, bag: i }, dict),
          problem = m.problems[0],
          selected = i === t.bag
        return (
          <button
            key={i}
            className={'bagPick' + (selected ? ' selected' : '')}
            aria-pressed={selected}
            onClick={() => {
              change({ bag: i })
              msg(bagName(b) + L(' selected', ' 已选中'))
            }}
          >
            <Thumb bag={b} />
            <div className="text">
              <b>{bagName(b)}</b>
              <small>{L(...b.desc)}</small>
              <small>
                {weight(m.mass)} · {vol(Math.abs(b.l - volume))}{' '}
                {volume > b.l ? L('over', '超出') : L('free', '剩余')}
              </small>
            </div>
            <Icon name={selected ? 'radio_button_checked' : 'radio_button_unchecked'} />
            <span className={problem ? 'bad' : 'fine'}>
              <Icon name={problem ? 'error' : 'check'} />
              {problem ? m.problems.map((v) => L(...v)).join(' · ') : L('All items fit', '全部可容纳')}
            </span>
          </button>
        )
      })}
      <Button click={() => backToPack('')} icon="view_in_ar">
        {L('View in 3D', '在 3D 中查看')}
      </Button>
      <Button cls="textBtn" icon="balance" click={() => open('balance')}>
        {L('Check balance', '查看重心')}
      </Button>
    </>
  )
  const rules = [
    [
      L('Completeness', '完整性'),
      !items.length
        ? L('Add gear first', '先添加器材')
        : missing.length
          ? missing.map((k) => label(dict[k])).join(', ') + L(' · unconfirmed', ' · 未确认')
          : L('All linked parts confirmed', '所有配件已确认'),
      () => open('missing'),
    ],
    [L('Physical fit', '隔间适配'), problems[0] ? L(...problems[0]) : bagName(bag), () => go(2)],
    [L('Carry limit', '负重上限'), weight(mass) + ' / ' + weight(t.limit * 1000), () => plan(false)],
    [
      L('Balance', '重量平衡'),
      L('Left ', '左 ') + (100 - side) + '%  ·  ' + L('Right ', '右 ') + side + '%',
      () => open('balance'),
    ],
    [
      L('Quick access', '快速取用'),
      reach ? label(reach) + ' · ' + loc(reach.pos) : L('No priority gear', '暂无优先器材'),
      () => (reach ? detail(reach.id) : go(0)),
    ],
    [
      L('Weather protection', '天气防护'),
      weather[t.weather] +
        ' · ' +
        (checks[5] ? L('Covered', '已就绪') : L('Check rain cover', '请检查防雨罩')),
      () => (inBag('rain') ? detail('rain') : add('rain')),
    ],
  ]
  const warnings = rules.filter((_, i) => !checks[i]).map(([name, desc]) => name + ' · ' + desc)
  const readyPage = (
    <div className="readyPage">
      <header>
        <h1>{L('Ready check', '出发检查')}</h1>
        <Circle name="summarize" title={L('Pack report', '装包报告')} click={() => open('report')} />
      </header>
      <div className={'panel ' + (issues ? 'peach' : 'mint')}>
        <h2>
          {issues
            ? issues + L(issues === 1 ? ' warning' : ' warnings', ' 项提醒')
            : L('Ready to go', '一切就绪')}
        </h2>
        <p>
          {6 - issues}
          {L(' of 6 checks passed', ' / 6 项检查通过')}
        </p>
        <div className="track">
          <div style={{ width: pct(6 - issues, 6) + '%' }} />
        </div>
      </div>
      <div className="group">
        {rules.map(([name, sub, click], n) => (
          <Row
            key={n}
            icon={checks[n] ? 'check_circle' : 'error'}
            title={name}
            sub={sub}
            cls={checks[n] ? 'ok' : 'warn'}
            action={checks[n] ? null : <span className="fix">{L('Fix', '处理')} ›</span>}
            click={click}
          />
        ))}
      </div>
      {issues > 0 && (
        <Row
          title={L('Save with warnings', '保留提醒并保存')}
          sub={L('Open checks stay on this report.', '未完成事项会记入报告。')}
          action={<Switch on={ack} />}
          click={() => allow(!ack)}
          cls="more"
        />
      )}
      <Button
        disabled={!!issues && !ack}
        icon="task_alt"
        cls="more"
        click={() => {
          change({
            report: {
              warnings,
              summary: [tripName(t), bagName(bag), weight(mass), vol(volume)].join(' · '),
              date: new Date().toLocaleDateString(),
            },
          })
          open('report')
        }}
      >
        {L('Save & finish', '保存并完成')}
      </Button>
    </div>
  )
  const detailItem = placed[id]
  const detailPage = (
    <>
      <div className="itemIntro">
        <Thumb item={picked} />
        <div>
          <h2>{label(picked)}</h2>
          <p>
            {grams(picked.g)} · {picked.l ? vol(picked.l) : L('External mount', '外挂')}
          </p>
        </div>
      </div>
      {needs[id] && (
        <>
          <h3>{L('Required parts', '关联配件')}</h3>
          <div className="group">
            {needs[id].map((k) => (
              <Row
                key={k}
                icon={ready(k) ? 'check_circle' : 'link'}
                title={label(dict[k])}
                sub={
                  ready(k)
                    ? L('Confirmed', '已确认')
                    : inBag(k)
                      ? L('Not confirmed', '待确认')
                      : L('Tap to add', '点击添加')
                }
                click={() => (inBag(k) ? detail(k) : add(k))}
              />
            ))}
          </div>
        </>
      )}
      {detailItem ? (
        <>
          <Row
            cls="more"
            title={L('Packed', '已装好')}
            click={() => confirm(id)}
            action={<Switch on={ready(id)} />}
          />
          <h3>{L('Compartment', '放置位置')}</h3>
          <div className="chips">
            {options(picked).map((n) => {
              const occupant = items.find((i) => i.pos === n && i.id !== id)
              return (
                <button
                  key={n}
                  className={detailItem.pos === n ? 'active' : ''}
                  disabled={occupant && !options(occupant).includes(detailItem.pos)}
                  onClick={() => move(id, n)}
                >
                  {occupant && <Icon name="swap_horiz" />}
                  {loc(n)}
                </button>
              )
            })}
          </div>
          {detailItem.pos >= places.length && (
            <p>
              {L(
                'No compatible bay is free. This item appears below the pack until you free up space.',
                '没有适合的空仓，此物品暂时显示在背包下方。',
              )}
            </p>
          )}
          <Button cls="more" click={() => backToPack(id)} icon="view_in_ar">
            {L('Show in pack', '在背包中查看')}
          </Button>
          <Button cls="textBtn danger" click={() => remove(id)} icon="remove_circle">
            {L('Remove from pack', '从背包中移除')}
          </Button>
        </>
      ) : (
        <Button icon="add" cls="more" click={() => add(id)}>
          {L('Add to pack', '加入背包')}
        </Button>
      )}
    </>
  )
  const moves = []
  if (sheet === 'balance')
    for (const i of items)
      for (const n of options(i)) {
        if (n === i.pos) continue
        const occupant = items.find((v) => v.pos === n)
        if (occupant && !options(occupant).includes(i.pos)) continue
        const test = measure(
          {
            ...t,
            moves: {
              ...Object.fromEntries(items.map((j) => [j.id, j.pos])),
              [i.id]: n,
              ...(occupant ? { [occupant.id]: i.pos } : {}),
            },
          },
          dict,
        )
        const score = (m) => Math.abs(m.side - 50) + Math.abs(m.forward - 50) * 0.4
        if (
          test.problems.length <= problems.length &&
          score(now) > score(test) &&
          (!checks[4] || test.access)
        )
          moves.push({ i, n, score: score(test) })
      }
  const best = moves.sort((a, b) => a.score - b.score)[0]
  const balance = (
    <>
      <p>
        {bagName(bag)} · {weight(mass)}
      </p>
      <div className="balance">
        <b>
          {L('Front', '前')} {forward}%
        </b>
        <div>
          <span>
            {L('Left', '左')}
            <br />
            {100 - side}%
          </span>
          <div className="grid">
            <i style={{ left: side + '%', top: 100 - forward + '%' }} />
          </div>
          <span>
            {L('Right', '右')}
            <br />
            {side}%
          </span>
        </div>
        <b>
          {L('Back', '后')} {100 - forward}%
        </b>
      </div>
      <div className={'panel ' + (checks[3] ? 'mint' : 'peach')}>
        <h2>{checks[3] ? L('Balanced', '分布均衡') : L('Off center', '重心偏移')}</h2>
        <p>
          {best
            ? L('Try moving ', '建议移动 ') + label(best.i) + ' → ' + loc(best.n)
            : L('Estimated from item weights and positions.', '根据物品重量和位置估算。')}
        </p>
      </div>
      {best && (
        <Button icon="swap_horiz" click={() => move(best.i.id, best.n, true)}>
          {L('Apply move', '应用调整')}
        </Button>
      )}
      <Button cls={best ? 'textBtn' : ''} icon="view_in_ar" click={() => backToPack(focus)}>
        {L('View in 3D', '在 3D 中查看')}
      </Button>
      <Button cls="textBtn" click={() => plan(false)}>
        {L('Edit carry limit', '修改负重上限')} · {weight(t.limit * 1000)}
      </Button>
    </>
  )
  const report = (
    <>
      <div className="panel mint">
        <small>{t.report ? L('Saved · ', '已保存 · ') + t.report.date : L('Preview', '预览')}</small>
        <h1>
          {pct(6 - issues, 6)}% {L('ready', '就绪')}
        </h1>
        <p>
          {tripName(t)} · {bagName(bag)}
        </p>
      </div>
      <div className="chart">
        {items
          .slice()
          .sort((a, b) => b.g - a.g)
          .slice(0, 6)
          .map((i) => (
            <button key={i.id} onClick={() => detail(i.id)}>
              <b>{metric ? i.g : Math.round(i.g / 28.35)}</b>
              <div style={{ height: Math.max(5, (86 * i.g) / Math.max(...items.map((j) => j.g))) }} />
              <Thumb item={i} />
            </button>
          ))}
      </div>
      <small>
        {L('Heaviest gear', '主要负重')} ({metric ? 'g' : 'oz'})
      </small>
      <div className="group more">
        <Row title={L('Total weight', '总重量')} action={weight(mass)} />
        <Row title={L('Volume used', '容量占用')} action={pct(volume, bag.l) + '% · ' + vol(volume)} />
        <Row
          title={L('Estimated access', '预计取用时间')}
          sub={reach ? label(reach) + ' · ' + loc(reach.pos) : ''}
          action={reach ? (checks[4] ? 4.2 : 7) + (t.bag === 2 ? 2 : 0) + ' s' : '—'}
        />
      </div>
      <h3>
        {issues} {L(issues === 1 ? 'warning' : 'warnings', '条提醒')}
      </h3>
      {warnings.map((w) => (
        <p key={w}>{w}</p>
      ))}
      {!t.report && t.lastReport && (
        <details>
          <summary>
            {L('Previous report', '上次保存')} · {t.lastReport.date}
          </summary>
          <p>{t.lastReport.summary}</p>
          {t.lastReport.warnings.map((w) => (
            <p key={w}>{w}</p>
          ))}
        </details>
      )}
      <Button click={() => go(0)}>{L('Back to pack', '返回背包')}</Button>
    </>
  )
  const newButton = (
    <Button icon="add" cls="more" click={() => plan(true)}>
      {L('New shoot', '新建拍摄计划')}
    </Button>
  )
  const tripList = (
    <>
      <div className="group">
        {db.trips.map((i, n) => (
          <Row
            key={n}
            title={tripName(i)}
            icon={n === db.active ? 'radio_button_checked' : 'radio_button_unchecked'}
            sub={
              bagName(bags[i.bag]) +
              ' · ' +
              i.confirmed.length +
              '/' +
              i.gear.length +
              (i.report ? L(' · Saved', ' · 已保存') : '')
            }
            click={() => {
              patch({ active: n })
              go(0)
            }}
          />
        ))}
      </div>
      {newButton}
      <Button cls="textBtn" icon="edit" click={() => plan(false)}>
        {L('Edit current shoot', '编辑当前计划')}
      </Button>
    </>
  )
  const field = (key, name, placeholder = '') => (
    <label className="field">
      {name}
      <input
        maxLength={45}
        value={draft[key] || ''}
        placeholder={placeholder}
        onChange={(e) => edit({ ...draft, [key]: e.target.value })}
      />
    </label>
  )
  const chips = (key, list) => (
    <div className="chips">
      {list.map((name, n) => (
        <button
          key={n}
          className={draft[key] === n ? 'active' : ''}
          onClick={() => edit({ ...draft, [key]: n })}
        >
          {draft[key] === n && <Icon name="check" />}
          {name}
        </button>
      ))}
    </div>
  )
  const range = (key, name, min, max, step, value) => (
    <label className="range">
      {name}
      <b>{value}</b>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={draft[key]}
        onChange={(e) => edit({ ...draft, [key]: +e.target.value })}
      />
    </label>
  )
  const planner = sheet === 'plan' && (
    <>
      {field('title', L('Shoot name', '拍摄计划名称'), L('Optional', '选填'))}
      {field('city', L('Destination', '目的地'), L('City, mountain or coast', '城市、山地或海边'))}
      <h3>{L('Weather', '天气')}</h3>
      {chips('weather', weather)}
      <h3>{L('Shoot type', '拍摄主题')}</h3>
      {chips('goal', goals)}
      {range('hours', L('Duration', '时长'), 1, 48, 1, draft.hours + ' h')}
      {range('limit', L('Carry limit', '负重上限'), 1, 12, 0.1, weight(draft.limit * 1000))}
      <div className="panel mint">
        <h3>{L('Suggested kit', '推荐套装')}</h3>
        <p>
          {suggest(draft)
            .map((k) => label(dict[k]))
            .join(' · ')}
        </p>
        {db.weatherAlerts && [1, 3].includes(draft.weather) && (
          <p>
            {L('Rain expected. Keep the cover within reach.', '有雨，建议把防雨罩放在方便取用的位置。')}
          </p>
        )}
        {!draft.fresh && (
          <small>
            {L('New suggestions are added. Existing gear stays.', '会新增推荐器材，并保留原清单。')}
          </small>
        )}
      </div>
      <Button disabled={!draft.city.trim()} click={applyPlan}>
        {draft.fresh ? L('Build loadout', '生成装包清单') : L('Save plan', '保存计划')}
      </Button>
    </>
  )
  const settings = (
    <>
      <div className="group">
        {[
          [
            'auto',
            L('Link parts automatically', '自动关联配件'),
            L(
              'Camera → batteries & card. Tripod → plate & pouch.',
              '相机关联电池和卡，三脚架关联快装板和收纳袋。',
            ),
          ],
          [
            'weatherAlerts',
            L('Rain reminders', '下雨提醒'),
            L('Show cover tips when planning.', '规划时提示携带防雨罩。'),
          ],
          ['metric', L('Metric units', '公制单位'), 'kg / L'],
          ['cn', '中文界面', 'Chinese'],
        ].map(([k, name, sub]) => (
          <Row
            key={k}
            title={name}
            sub={sub}
            action={<Switch on={db[k]} />}
            click={() => patch({ [k]: !db[k] })}
          />
        ))}
        <Row title={L('How to use', '操作说明')} icon="help" click={() => open('help')} />
        <Row title={L('Reset demo', '重置演示')} icon="restart_alt" click={() => open('reset')} />
      </div>
    </>
  )
  const kits = (
    <>
      <div className="group">
        {[
          { name: L('Street essentials', '轻便街拍'), gear: ['cam', 'prime', 'card', 'power'] },
          { name: L('Tripod kit', '脚架套装'), gear: ['tripod', 'plate', 'pouch'] },
          ...db.kits,
        ].map((kit, n) => (
          <Row
            key={n}
            icon="add_circle"
            title={kit.name}
            sub={kit.gear.map((i) => label(dict[i])).join(' · ')}
            click={() => {
              change({ gear: [...new Set([...t.gear, ...kit.gear, ...(db.auto ? linked(kit.gear) : [])])] })
              backToPack(kit.gear[0])
              msg(L('Kit added', '套装已添加'))
            }}
          />
        ))}
      </div>
      <Button
        cls="more"
        click={() => {
          nameKit(tripName(t))
          open('kit')
        }}
      >
        {L('Save current kit', '保存当前套装')}
      </Button>
    </>
  )
  const kitForm = (
    <>
      <label className="field">
        {L('Kit name', '套装名称')}
        <input value={kitName} maxLength={40} onChange={(e) => nameKit(e.target.value)} />
      </label>
      <Button
        disabled={!kitName.trim() || !items.length}
        click={() => {
          patch({ kits: [...db.kits, { name: kitName, gear: t.gear }] })
          open('kits')
        }}
      >
        {L('Save kit', '保存套装')}
      </Button>
    </>
  )
  const customForm = sheet === 'custom' && (
    <>
      {['name', 'g', 'l'].map((k, j) => (
        <label className="field" key={j}>
          {[L('Item name', '名称'), L('Weight (g)', '重量 (g)'), L('Volume (L)', '体积 (L)')][j]}
          <input
            type={j ? 'number' : 'text'}
            maxLength={32}
            value={custom[k]}
            onChange={(e) => customize({ ...custom, [k]: e.target.value })}
          />
        </label>
      ))}
      <h3>{L('3D model', '三维模型')}</h3>
      <div className="chips">
        {['pouch', 'lens', 'camera', 'charger', 'light', 'drive'].map((v) => (
          <button
            key={v}
            className={custom.type === v ? 'active' : ''}
            onClick={() => customize({ ...custom, type: v })}
          >
            <Thumb item={{ type: v }} />
          </button>
        ))}
      </div>
      <Button
        cls="more"
        disabled={
          !custom.name.trim() || !(custom.g > 0 && custom.g <= 50000 && custom.l > 0 && custom.l <= 100)
        }
        click={() => {
          const k = 'item' + Date.now(),
            i = {
              id: k,
              en: custom.name,
              zh: custom.name,
              g: +custom.g,
              l: +custom.l,
              slot: stock.find((v) => v.type === custom.type).slot,
              type: custom.type,
              category: 'Custom',
            }
          patch({ extra: [...db.extra, i] })
          change({ gear: [...t.gear, k] })
          backToPack(k)
        }}
      >
        {L('Save & add', '保存并添加')}
      </Button>
    </>
  )
  const sheets = {
    trips: [L('My shoots', '拍摄计划'), tripList],
    plan: [L('Plan the shoot', '拍摄规划'), planner],
    add: [L('Add gear', '添加器材'), findGear(true)],
    balance: [L('Load map', '重心分布'), balance],
    report: [L('Pack report', '装包报告'), report],
    detail: [L('Gear details', '器材详情'), detailPage],
    settings: [L('Settings', '设置'), settings],
    kits: [L('Saved kits', '已存套装'), kits],
    kit: [L('Save as a kit', '保存为套装'), kitForm],
    custom: [L('New item', '新增器材'), customForm],
    views: [
      L('Pack view', '背包视图'),
      <div className="group">
        {[
          ['3d', 'view_in_ar', L('3D view', '三维视角')],
          ['front', 'grid_view', L('Front view', '正面视角')],
        ].map(([v, icon, name]) => (
          <Row
            key={v}
            icon={icon}
            title={name}
            click={() => {
              shine('')
              view(v)
              recenter((x) => x + 1)
              show('')
            }}
          />
        ))}
        <Row icon="balance" title={L('Load map', '重心分布')} click={() => open('balance')} />
        <Row icon="backpack" title={bagName(bag)} click={() => go(2)} />
      </div>,
    ],
    missing: [
      L('Still to pack', '待装物品'),
      <>
        <div className="group">
          {missing.map((k) =>
            placed[k] ? (
              checklist(placed[k])
            ) : (
              <Row
                key={k}
                title={label(dict[k])}
                sub={L('Tap to add required part', '添加关联配件')}
                icon="link"
                click={() => add(k)}
              />
            ),
          )}
        </div>
        <Button cls="more" click={() => (items.length ? show('') : open('add'))}>
          {items.length ? L('Recheck', '重新检查') : L('Add gear', '添加器材')}
        </Button>
      </>,
    ],
    reset: [
      L('Reset demo?', '重置演示？'),
      <>
        <p>
          {L(
            'This clears your saved shoots, gear and kits in this browser.',
            '将清除此浏览器中保存的计划、器材和套装。',
          )}
        </p>
        <Button
          click={() => {
            save({ ...initial(), cn })
            go(0)
          }}
        >
          {L('Reset demo', '重置演示')}
        </Button>
      </>,
    ],
    help: [
      L('Using Pocket Pack', '使用说明'),
      <>
        <div className="group">
          <Row
            icon="tune"
            title={L('Plan a shoot', '拍摄计划')}
            sub={L(
              'Tap the shoot name to switch or start a trip. Use the sliders icon to edit it.',
              '点击标题切换或新建计划，点调节图标编辑。',
            )}
          />
          <Row
            icon="view_in_ar"
            title={L('Arrange gear', '调整器材')}
            sub={L(
              'Drag the bag to rotate. Tap an item to move or remove it. Arrows indicate a swap.',
              '拖动旋转，点击物品换仓或移除。双箭头表示交换。',
            )}
          />
          <Row
            icon="weight"
            title={L('Check the load', '查看负重')}
            sub={L(
              'Tap Weight for balance. Volume includes padding. External gear only adds weight.',
              '点重量查看重心。容量包含缓冲空间，外挂器材仅计重量。',
            )}
          />
          <Row
            icon="fact_check"
            title={L('Confirm as you pack', '确认装包')}
            sub={L(
              'Check off packed items, then open Ready to fix or save warnings.',
              '勾选已装物品，进入检查页处理或保留提醒。',
            )}
          />
        </div>
        <p>
          {L(
            'Demo estimates use sample gear, fixed compartments and manually selected weather.',
            '数据为模拟估算，采用示例器材、固定隔间和手动选择的天气。',
          )}
        </p>
        <Button click={() => show('')}>{L('Got it', '知道了')}</Button>
      </>,
    ],
  }
  return (
    <Stage
      cn={cn}
      language={() => patch({ cn: !cn })}
      reset={() => open('reset')}
      help={() => open('help')}
    >
      <section className="content" ref={body} inert={!!sheet}>
        <div key={page} className={'page' + (expanded ? ' expanded' : '')}>
          {[home, gearPage, bagsPage, readyPage][page]}
        </div>
      </section>
      {!expanded && (
        <nav inert={!!sheet}>
          {previewTitle.map((title, n) => (
            <button key={n} onClick={() => go(n)} aria-current={page === n ? 'page' : undefined}>
              <span className="navicon">
                <Icon
                  name={['backpack', 'photo_camera', 'cases', 'assignment_turned_in'][n]}
                  fill={page === n}
                />
                {n === 3 && issues > 0 && <i className="dot" />}
              </span>
              <span className="navlabel">{title}</span>
            </button>
          ))}
        </nav>
      )}
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
      {sheet && (
        <div
          className="scrim"
          onClick={(e) => {
            if (e.target === e.currentTarget) show('')
          }}
        >
          <div role="dialog" aria-label={sheets[sheet][0]} aria-modal="true" className="sheet" key={sheet}>
            <div className="handle" />
            <div className="sheetTitle">
              <h2>{sheets[sheet][0]}</h2>
              <Circle title={L('Close', '关闭')} name="close" click={() => show('')} />
            </div>
            <div className="sheetInner" ref={modal}>
              {sheets[sheet][1]}
            </div>
          </div>
        </div>
      )}
    </Stage>
  )
}
createRoot(document.getElementById('root')).render(<App />)
