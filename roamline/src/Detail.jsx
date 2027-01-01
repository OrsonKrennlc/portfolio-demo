import { useLayoutEffect, useRef, useState } from 'react'
import { ChevronDown, Clock, Ellipsis, Map, Plus, Star, LockKeyhole } from 'lucide-react'
import { useApp, Close, Art } from './ui'
import {
  add,
  dateRange,
  duration,
  fmt,
  itinerary,
  length,
  state,
  transportLabel,
  nextStop,
  demoTime,
} from './data'
import { adjustment, clashes, fixed, modes, span } from './schedule'
import { stopIcon } from './Timeline'

function Stop({ item, open, next, overlap }) {
  const { type, title, start, end, from, to, overnight, note } = item
  const Icon = stopIcon(item)
  const elapsed = duration(span(item))
  const label = transportLabel(item)
  const status = next && <span className="stop-now">{start <= demoTime ? 'Now' : 'Next'}</span>
  const info = overlap && <small className="warning">Overlaps {transportLabel(overlap)}</small>
  const lock = fixed(item) && <LockKeyhole size={13} aria-label="Fixed time" />
  if (modes.includes(type)) {
    return (
      <button
        className="leg"
        onClick={open}
        aria-label={[
          label,
          type,
          title !== label ? title : '',
          start + ' to ' + end,
          overnight ? 'next day' : '',
          note,
          overlap ? 'time conflict' : '',
        ]
          .filter(Boolean)
          .join(', ')}
      >
        <span className="line">
          <Icon size={18} />
          <strong>{from}</strong>
          {status}
          <Ellipsis size={18} />
        </span>
        <span className="line leg-info">
          <span>
            {title && title !== label ? title : type} · {elapsed}
          </span>
          <time>{start} Departure</time>
        </span>
        <span className="line">
          <Icon size={18} />
          <strong>{to}</strong>
          <time>
            {end}
            {overnight ? ' +1' : ''} Arrival
          </time>
        </span>
        <small>
          {lock}
          {note || 'Fixed booking'}
        </small>
        {info}
      </button>
    )
  }
  if (['Start', 'Stay', 'Transfer'].includes(type)) {
    return (
      <button className="connection" onClick={open}>
        <span className="line">
          <i>
            <Icon size={14} />
          </i>
          {type === 'Transfer' ? (
            <span className="ride">
              {title} {elapsed}
              <ChevronDown size={14} />
            </span>
          ) : (
            <span>{title}</span>
          )}
          {lock}
          {status}
          <time>{start}</time>
        </span>
        {info}
      </button>
    )
  }
  return (
    <button className={'visit ' + (type === 'Activity' ? 'scheduled' : '')} onClick={open}>
      <span className="line">
        <Icon size={18} />
        <strong>{title}</strong>
        {status}
        <Ellipsis size={18} />
      </span>
      <span className="line">
        <Clock size={14} />
        {elapsed}
        {lock}
        <time>
          {start} – {end}
        </time>
      </span>
      {note && <small>{note}</small>}
      {info}
    </button>
  )
}

function Day({ trip, day, open, jump, next, undo, setUndo }) {
  const { update } = useApp()
  const [preview, show] = useState(null)
  const list = itinerary(trip, day)
  const previous = itinerary(trip, day - 1)
  const stay = previous.find((i) => i.type === 'Stay')
  const arrivals = previous.filter((i) => i.overnight)
  const active = state(trip) !== 'Past'
  const date = add(trip.start, day)
  const overlaps = list.map((item) => clashes(item, trip.items)[0])
  const conflict = overlaps.some(Boolean)
  const changes = conflict ? adjustment(trip.items, day) : null
  function apply() {
    const items = trip.items.map((i) => changes.find((c) => c.item === i)?.moved || i)
    setUndo({ day, old: trip.items, items })
    show(null)
    update(trip.id, { items })
  }
  return (
    <section className="journey-day">
      <div className="day-title line">
        <h2>Day {day + 1}</h2>
        <time dateTime={date}>
          {fmt(date)} {fmt(date, { weekday: 'short' })}
        </time>
        {changes?.length > 0 && preview !== trip.items && (
          <button className="auto" aria-label="Preview time changes" onClick={() => show(trip.items)}>
            <span>Auto adjust</span>
          </button>
        )}
      </div>
      {conflict && (
        <div className="conflict">
          <strong>Overlapping times</strong>
          {!changes?.length ? (
            <p>Change a stop or move it to another day. Fixed bookings stay in place.</p>
          ) : preview !== trip.items ? (
            <p>Use Auto adjust to preview new times.</p>
          ) : (
            <>
              {changes.map(({ item, moved }) => (
                <p key={item.id}>
                  {item.title} · {item.start}–{item.end} → {moved.start}–{moved.end}
                </p>
              ))}
              <div className="line">
                <button className="link" onClick={() => show(null)}>
                  Cancel
                </button>
                <button className="primary big" onClick={apply}>
                  Apply changes
                </button>
              </div>
            </>
          )}
        </div>
      )}
      {undo?.day === day && undo.items === trip.items && (
        <button
          className="link"
          onClick={() => {
            update(trip.id, { items: undo.old })
            setUndo(null)
          }}
        >
          Undo time changes
        </button>
      )}
      {arrivals.map((i) => (
        <button className="link" key={i.id} onClick={() => jump(day - 1)}>
          Arrive {i.to} at {i.end} · From Day {day}
        </button>
      ))}
      <div className="journey-line">
        {active && !list.some((i) => i.type === 'Start') && (
          <button
            className="connection line optional"
            onClick={() => open('item', day, { kind: 'Start', prefill: stay?.title })}
          >
            <i />
            {stay ? 'Start at ' + stay.title : 'Set starting place'}
          </button>
        )}
        {list.map((item, index) => (
          <Stop
            key={item.id}
            item={item}
            overlap={overlaps[index]}
            next={item.id === next?.id}
            open={() => open('item', day, { kind: item.type, item })}
          />
        ))}
        {!list.length && (
          <button
            className="create-stop line"
            aria-label={'Add first stop to Day ' + (day + 1)}
            onClick={() => open('add', day)}
          >
            Add a stop <Plus size={21} />
          </button>
        )}
        {active && !list.some((i) => i.type === 'Stay') && (
          <button className="connection line optional" onClick={() => open('item', day, { kind: 'Stay' })}>
            <i />
            Add a stay
          </button>
        )}
      </div>
    </section>
  )
}

export function Detail({ id, initialDay = 0 }) {
  const { data, sheet, push } = useApp()
  const trip = data.trips.find((t) => t.id === id)
  const days = Array.from({ length: length(trip) }, (_, i) => i)
  const [day, change] = useState(Math.min(initialDay, days.length - 1))
  const [collapsed, collapse] = useState(false)
  const [undo, setUndo] = useState(null)
  const past = state(trip) === 'Past',
    next = nextStop(trip)
  const scroll = useRef(),
    sections = useRef(),
    strip = useRef(),
    bar = useRef()
  function jump(i) {
    const section = sections.current.children[i]
    if (!section) return
    scroll.current.scrollTop = i === 0 ? 0 : section.offsetTop - bar.current.offsetHeight - 8
    change(i)
  }
  function sync() {
    const top = scroll.current.scrollTop
    collapse(top > 53)
    const threshold = top + bar.current.offsetHeight + 16
    let i = 0
    while (i + 1 < days.length && sections.current.children[i + 1].offsetTop <= threshold) i++
    change(i)
  }
  useLayoutEffect(() => {
    jump(Math.min(initialDay, days.length - 1))
  }, [initialDay, trip.start, trip.end])
  useLayoutEffect(() => {
    const el = strip.current.children[day]
    if (el) strip.current.scrollLeft = el.offsetLeft - (strip.current.clientWidth - el.clientWidth) / 2
  }, [day])
  const open = (type, d = day, props = {}) =>
    sheet({
      type,
      id,
      day: d,
      ...props,
      onDay: (target) => {
        if (target !== d || target !== day)
          requestAnimationFrame(() => {
            if (scroll.current) jump(target)
          })
      },
    })
  const map = () => push('map', { selected: id, initialDay: day })
  return (
    <>
      <div className={'journey-bar ' + (collapsed ? 'condensed' : '')} ref={bar}>
        {collapsed && (
          <>
            <button className="glass circle" aria-label="Map for this day" onClick={map}>
              <Map size={19} />
            </button>
            <strong>{trip.city}</strong>
          </>
        )}
        <Close />
      </div>
      <div className="scroll" ref={scroll} onScroll={sync}>
        <article className="journey">
          <header>
            <p className="trip-prefix">{past ? 'You’ve been to' : 'Trip to'}</p>
            <div className="row">
              <h1>{trip.city}</h1>
              <button
                className="party"
                aria-label={'Companions · ' + (trip.members.length + 1)}
                onClick={() => open('invite')}
              >
                <Art id="jerry" alt={data.name} />
                {trip.members.slice(0, 2).map((name) => (
                  <span key={name} title={name}>
                    {name
                      .trim()
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((part) => Array.from(part)[0])
                      .join('')
                      .toUpperCase()}
                  </span>
                ))}
                {trip.members.length > 2 && <small>+{trip.members.length - 2}</small>}
              </button>
            </div>
            <div className="row">
              <p>
                {dateRange(trip)} · {days.length} {days.length === 1 ? 'day' : 'days'}
              </p>
              <button className="manage-party" onClick={() => open('invite')}>
                <span>
                  People <Plus size={13} />
                </span>
              </button>
            </div>
            <div className="trip-actions line">
              <button className="glass" onClick={map}>
                <Map size={17} />
                Trip map
              </button>
              {past && (
                <button className="glass" onClick={() => sheet({ type: 'rating', trip })}>
                  <Star size={16} />
                  Rate trip
                </button>
              )}
              <button className="glass circle" aria-label="Trip options" onClick={() => open('options')}>
                <Ellipsis />
              </button>
            </div>
          </header>
          <div ref={sections}>
            {days.map((i) => (
              <Day key={i} day={i} {...{ trip, open, jump, next, undo, setUndo }} />
            ))}
          </div>
        </article>
      </div>
      <nav className="journey-tabs" aria-label="Trip days">
        <div className="glass" ref={strip}>
          {days.map((i) => (
            <button key={i} aria-pressed={i === day} onClick={() => jump(i)}>
              Day {i + 1}
            </button>
          ))}
        </div>
        <button className="glass circle" aria-label={'Add to Day ' + (day + 1)} onClick={() => open('add')}>
          <Plus size={27} />
        </button>
      </nav>
    </>
  )
}
