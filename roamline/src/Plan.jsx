import { useState, useRef } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  MapPin,
  ArrowRight,
  Plane,
  Bike,
  Trash2,
  Star,
  Compass,
  Search,
  Check,
  X,
} from 'lucide-react'
import { useApp, Art, Bar, Sheet, Segments } from './ui'
import {
  today,
  add,
  diff,
  fmt,
  length,
  cities,
  cityFor,
  cityLabel,
  uid,
  categories,
  dateRange,
  transportLabel,
} from './data'
import { alternative, initialSlot, modes, clashes, span } from './schedule'
const full = (d) => fmt(d, { year: 'numeric', month: 'short', day: 'numeric' })
export function Create({ edit, destination }) {
  const { data, push, save, update, guard, back } = useApp(),
    existing = data.trips.find((t) => t.id === edit)
  const initialCity = existing?.city || destination
  const [city, setCity] = useState(initialCity ? cityFor(initialCity) : null)
  const [q, query] = useState(city ? cityLabel(city) : ''),
    [search, show] = useState(false),
    [index, pick] = useState(0)
  const [start, setStart] = useState(existing?.start || ''),
    [end, setEnd] = useState(existing?.end || '')
  const [month, move] = useState((start || today).slice(0, 7) + '-01'),
    [target, setTarget] = useState('Start')
  const input = useRef()
  const term = q.trim().toLowerCase()
  const matches = cities.filter((c) => !term || city || cityLabel(c).toLowerCase().includes(term))
  if (term && !city && !cities.some((c) => [c.name, cityLabel(c)].some((n) => n.toLowerCase() === term)))
    matches.push(cityFor(q.trim()))
  const offset = (new Date(month).getUTCDay() + 6) % 7,
    nextMonth = add(month, 32).slice(0, 7) + '-01'
  const days = start ? diff(start, end || start) + 1 : 0
  const blocked = existing?.items.some((i) => i.day + Number(!!i.overnight) >= days)
  const dirty =
    city?.name !== initialCity ||
    start !== (existing?.start || '') ||
    end !== (existing?.end || '') ||
    (!city && q)
  const choose = (c) => {
    setCity(c)
    query(cityLabel(c))
    show(false)
    input.current.blur()
  }
  function select(d) {
    if (target === 'Start' || !start || d < start) {
      setStart(d)
      setEnd('')
      setTarget('End')
    } else {
      setEnd(d)
      setTarget('Start')
    }
    move(d.slice(0, 7) + '-01')
  }
  function create() {
    if (!days || !city || blocked) return
    const id = edit || uid(),
      patch = { city: city.name, start, end: end || start }
    if (existing) update(id, patch)
    else save({ trips: [{ ...patch, id, items: [], members: [] }, ...data.trips] })
    push('detail', { id }, true)
  }
  return (
    <div className="scroll">
      <Bar title={edit ? 'Edit trip' : 'Create a trip'} cancel onBack={() => guard(dirty, back)} />
      <div className="planner content">
        <h2>Destination</h2>
        <div
          className="searchwrap"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) show(false)
          }}
        >
          <div className="search line">
            <Search size={20} />
            <input
              ref={input}
              role="combobox"
              aria-expanded={search}
              aria-controls="citylist"
              aria-activedescendant={search ? 'opt' + index : undefined}
              aria-label="Destination"
              autoComplete="off"
              onClick={() => show(true)}
              value={q}
              maxLength={48}
              placeholder="Search or enter a city"
              onFocus={(e) => {
                show(true)
                pick(0)
                e.target.select()
              }}
              onChange={(e) => {
                query(e.target.value)
                setCity(null)
                pick(0)
                show(true)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && search) {
                  e.preventDefault()
                  e.stopPropagation()
                  show(false)
                }
                if (e.key === 'Enter' && matches[index]) {
                  e.preventDefault()
                  choose(matches[index])
                }
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                  e.preventDefault()
                  const j = (index + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length
                  show(true)
                  pick(j)
                  document.getElementById('opt' + j)?.scrollIntoView({ block: 'nearest' })
                }
              }}
            />
            {city && <Check size={18} />}
            {q && (
              <button
                className="circle"
                aria-label="Clear destination"
                onClick={() => {
                  setCity(null)
                  query('')
                  pick(0)
                  input.current.focus()
                  show(true)
                }}
              >
                <X size={17} />
              </button>
            )}
          </div>
          {search && (
            <div className="results panel" role="listbox" id="citylist">
              {matches.map((c, i) => (
                <button
                  role="option"
                  aria-selected={index === i}
                  id={'opt' + i}
                  key={c.name}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(c)}
                >
                  {c.country ? <Art id={c.photo} /> : <Plus />}
                  <span>
                    {c.country ? cityLabel(c) : 'Add “' + c.name + '”'}
                    {!c.country && <small>Custom destination · No offline map</small>}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
        {city?.country ? (
          <Art id={city.photo} className="citypic" />
        ) : city ? (
          <p>This custom destination has no offline map.</p>
        ) : (
          <div className="chips">
            {cities.slice(0, 3).map((c) => (
              <button key={c.name} onClick={() => choose(c)}>
                {c.name}
              </button>
            ))}
          </div>
        )}
        <h2>Travel dates</h2>
        <div className="pair">
          {['Start', 'End'].map((s, i) => (
            <button
              key={s}
              disabled={i === 1 && !start}
              aria-pressed={target === s}
              onClick={() => {
                setTarget(s)
                move(((i ? end : start) || start || today).slice(0, 7) + '-01')
              }}
            >
              <small>{s}</small>
              {i ? (end ? full(end) : 'Same day') : start ? full(start) : 'Select date'}
            </button>
          ))}
        </div>
        <div className="calendar panel">
          <div className="row">
            <strong>{fmt(month, { month: 'long', year: 'numeric' })}</strong>
            <button
              className="circle"
              aria-label="Previous month"
              onClick={() => move(add(month, -1).slice(0, 7) + '-01')}
            >
              <ChevronLeft />
            </button>
            <button className="circle" aria-label="Next month" onClick={() => move(nextMonth)}>
              <ChevronRight />
            </button>
          </div>
          <div className="week">
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((w, i) => (
              <small key={i}>{w}</small>
            ))}
            {Array.from({ length: Math.ceil((offset + diff(month, nextMonth)) / 7) * 7 }, (_, i) => {
              const d = add(month, i - offset),
                range = d >= start && d <= end
              return (
                <button
                  key={d}
                  aria-label={d}
                  aria-current={d === today ? 'date' : undefined}
                  aria-pressed={range || d === start}
                  className={[
                    d < month || d >= nextMonth ? 'outside' : '',
                    range ? 'range' : '',
                    d === start ? 'first' : '',
                    d === end ? 'last' : '',
                  ].join(' ')}
                  onClick={() => select(d)}
                >
                  <span>{Number(d.slice(-2))}</span>
                </button>
              )
            })}
          </div>
        </div>
        <p aria-live="polite" className={blocked ? 'warning' : 'hint'}>
          {blocked
            ? 'Move later stops before shortening this trip.'
            : !start
              ? 'Choose a start date.'
              : !end
                ? 'Day trip selected. Pick an end date for a longer stay.'
                : dateRange({ start, end }) + ' · ' + days + (days === 1 ? ' day' : ' days')}
        </p>
        <button className="primary big" disabled={!city || !days || blocked} onClick={create}>
          {edit ? 'Save changes' : 'Create itinerary'} <ArrowRight size={19} />
        </button>
      </div>
    </div>
  )
}

export function AddMenu({ id, day, onDay }) {
  const { sheet } = useApp()
  return (
    <Sheet title={'Add to Day ' + (day + 1)}>
      <div className="rows">
        {[
          ['Place', MapPin, 'A landmark, shop or restaurant'],
          ['Activity', Compass, 'A visit, event or reservation'],
          ['Intercity transport', Plane, 'Flight, train or ferry'],
          ['Local transport', Bike, 'Walk, taxi, subway or bike'],
        ].map(([name, Icon, sub], i) => (
          <button
            key={name}
            onClick={() =>
              sheet({
                type: 'item',
                id,
                day,
                onDay,
                fromMenu: true,
                kind: ['Place', 'Activity', 'Flight', 'Transfer'][i],
              })
            }
          >
            <Icon />
            <span>
              {name}
              <small>{sub}</small>
            </span>
            <ChevronRight />
          </button>
        ))}
      </div>
    </Sheet>
  )
}
export function EditItem({ id, day, kind, item, onDay, fromMenu, prefill }) {
  const { data, dismiss, update, sheet, guard } = useApp(),
    trip = data.trips.find((t) => t.id === id)
  const [original] = useState(
    () =>
      item || {
        ...initialSlot(trip, day, kind),
        type: kind,
        title: prefill || (kind === 'Transfer' ? 'Walk' : ''),
        from: '',
        to: '',
        note: '',
        category: cityFor(trip.city).category,
      },
  )
  const [form, set] = useState(original),
    [deleting, confirm] = useState(false)
  const travel = modes.includes(form.type),
    transfer = form.type === 'Transfer',
    place = ['Place', 'Activity'].includes(kind)
  const field = (k) => ({ value: form[k] ?? '', onChange: (e) => set({ ...form, [k]: e.target.value }) })
  const others = trip.items.filter((a) => a.id !== item?.id)
  const bad = !form.start || !form.end || span(form) <= 0 || (form.overnight && form.day + 1 >= length(trip))
  const overlaps = bad ? [] : clashes(form, others)
  const suggestion = overlaps.length ? alternative(trip, form, others) : null
  const valid = travel ? form.from?.trim() && form.to?.trim() : form.title.trim()
  const ready = !bad && valid
  const dirty = JSON.stringify(form) !== JSON.stringify(original)
  const done = () => {
    update(id, {
      items: [
        ...others,
        {
          ...form,
          id: item?.id || uid(),
          title: form.title.trim(),
          from: form.from?.trim(),
          to: form.to?.trim(),
        },
      ],
    })
    onDay?.(form.day)
    dismiss()
  }
  const city = cityFor(trip.city)
  function moveTo(d) {
    const change = { day: d }
    if (!item && (!form.start || !form.end)) Object.assign(change, initialSlot(trip, d, kind))
    set({ ...form, ...change })
  }
  return (
    <Sheet
      title={
        (item ? 'Edit ' : 'New ') +
        (travel
          ? 'transport'
          : kind === 'Start'
            ? 'starting place'
            : kind === 'Stay'
              ? 'stay'
              : kind.toLowerCase())
      }
      dirty={dirty}
      onBack={fromMenu ? () => sheet({ type: 'add', id, day: form.day, onDay }) : undefined}
      done={overlaps.length ? null : done}
      action="Save item"
      disabled={!ready}
    >
      {travel && <Segments labels={modes} value={form.type} change={(type) => set({ ...form, type })} />}
      <div className="form">
        {travel && (
          <div className="pair">
            <label>
              From
              <input {...field('from')} maxLength={30} placeholder="Origin" />
            </label>
            <label>
              To
              <input {...field('to')} maxLength={30} placeholder="Destination" />
            </label>
          </div>
        )}
        {transfer ? (
          <label>
            Mode
            <select {...field('title')}>
              {['Walk', 'Bike', 'Taxi', 'Subway', 'Bus', 'Car'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        ) : (
          <label>
            {travel
              ? form.type + ' number (optional)'
              : kind === 'Start'
                ? 'Starting place'
                : kind === 'Stay'
                  ? 'Accommodation'
                  : kind + ' name'}
            <input {...field('title')} maxLength={60} placeholder={travel ? 'Booking number' : 'Name'} />
          </label>
        )}
        {place && city.places.length > 0 && (
          <div className="chips">
            {city.places.map((p) => (
              <button key={p} onClick={() => set({ ...form, title: p })}>
                {p}
              </button>
            ))}
          </div>
        )}
        <label>
          Day
          <select value={form.day} onChange={(e) => moveTo(Number(e.target.value))}>
            {Array.from({ length: length(trip) }, (_, i) => (
              <option value={i} key={i}>
                Day {i + 1} · {fmt(add(trip.start, i))}
              </option>
            ))}
          </select>
        </label>
        <div className="pair">
          <label>
            {travel ? 'Departure' : 'Start time'}
            <input type="time" {...field('start')} />
          </label>
          <label>
            {travel ? 'Arrival' : 'End time'}
            <input type="time" {...field('end')} />
          </label>
        </div>
        {travel ? (
          <>
            <label className="line">
              <input
                type="checkbox"
                checked={!!form.overnight}
                onChange={(e) => set({ ...form, overnight: e.target.checked })}
              />
              Arrive next day · {fmt(add(trip.start, form.day + 1))}
            </label>
            <p className="hint">Fixed booking · Enter both times in the same time zone.</p>
          </>
        ) : (
          <label className="line">
            <input
              type="checkbox"
              checked={!!form.locked}
              onChange={(e) => set({ ...form, locked: e.target.checked })}
            />
            Keep this time fixed
          </label>
        )}
        {bad ? (
          <p role="alert" className="warning">
            {form.overnight && form.day + 1 >= length(trip)
              ? 'Extend the trip before adding a next-day arrival.'
              : !form.start || !form.end
                ? 'No time selected. Choose another day or set both times.'
                : 'Choose an end time after the start.'}
          </p>
        ) : (
          overlaps.length > 0 && (
            <div className="conflict">
              <strong>Time conflict</strong>
              {overlaps.map((o) => (
                <p key={o.id}>
                  {transportLabel(o)} · {o.start}–{o.end}
                </p>
              ))}
              {suggestion ? (
                <button className="link" onClick={() => set({ ...form, ...suggestion })}>
                  Use {fmt(add(trip.start, suggestion.day))}, {suggestion.start}–{suggestion.end}
                </button>
              ) : (
                <p>Choose another day or shorten this stop.</p>
              )}
              <button className="link" disabled={!ready} onClick={done}>
                Save with conflict
              </button>
            </div>
          )
        )}
        {place && (
          <label>
            Category
            <select {...field('category')}>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        )}
        <label>
          Notes
          <textarea {...field('note')} placeholder="Add a note…" maxLength={600} />
        </label>
        {!valid && (
          <p className="hint">
            {travel ? 'Enter the origin and destination to save.' : 'Add a name to save this stop.'}
          </p>
        )}
        {item && place && (
          <button className="link" onClick={() => guard(dirty, () => sheet({ type: 'rating', trip, item }))}>
            Rate this place <Star size={17} />
          </button>
        )}
        {item && (
          <button
            className="danger link"
            onClick={() => {
              if (!deleting) return confirm(true)
              update(id, { items: others })
              dismiss()
            }}
          >
            <Trash2 size={17} />
            {deleting ? 'Confirm delete' : 'Delete item'}
          </button>
        )}
      </div>
    </Sheet>
  )
}
