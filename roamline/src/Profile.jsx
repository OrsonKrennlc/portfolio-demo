import { useState, useEffect, useRef } from 'react'
import { ChevronRight, Pencil, Images, Star, SlidersHorizontal, MapPin } from 'lucide-react'
import { useApp, Art, Sheet, Bar } from './ui'
import { art, cityFor, scores, categories, passport, dateRange, state } from './data'
import { Suggestion } from './Home'
function StatsRow() {
  const { data } = useApp()
  return (
    <div className="stats">
      {passport(data.trips).map((n, i) => (
        <div key={i}>
          <strong>{n}</strong>
          <small>{['Trips', 'Days', 'Countries', 'Cities'][i]}</small>
        </div>
      ))}
    </div>
  )
}
function Interests({ limit = 6, ratings }) {
  return (
    <div className="interests">
      {scores(ratings)
        .sort((a, b) => b.value - a.value)
        .slice(0, limit)
        .map(({ cat, value }) => (
          <div className="line" key={cat}>
            {cat}
            <meter value={value} max={100} aria-label={cat} />
            <span>{value}</span>
          </div>
        ))}
    </div>
  )
}
export function Profile() {
  const { data, sheet, push } = useApp()
  return (
    <div className="scroll">
      <Bar title="Profile">
        <button className="circle glass" aria-label="Edit profile" onClick={() => sheet({ type: 'account' })}>
          <Pencil size={20} />
        </button>
      </Bar>
      <div className="content persona">
        <Art id="jerry" className="portrait" />
        <h1>{data.name}</h1>
        <p>
          {data.base} · {data.experience}
        </p>
        <button className="panel" onClick={() => sheet({ type: 'stats' })}>
          <div className="row">
            <h2>Travel passport</h2>
            <ChevronRight size={19} />
          </div>
          <StatsRow />
        </button>
        <button className="panel" onClick={() => sheet({ type: 'preferences' })}>
          <div className="row">
            <h2>Top interests</h2>
            <ChevronRight size={19} />
          </div>
          <Interests ratings={data.ratings} limit={3} />
          <small>Interest scores out of 100</small>
        </button>
        <div className="rows">
          <button onClick={() => push('setup')}>
            <SlidersHorizontal />
            Set up preferences
            <ChevronRight />
          </button>
          <button onClick={() => push('map', { initialPhotos: true })}>
            <Images />
            Photo map
            <ChevronRight />
          </button>
        </div>
        <p className="hint">Demo profile · Saved in this browser</p>
      </div>
    </div>
  )
}
export function Stats() {
  const { data, push } = useApp()
  return (
    <Sheet title="Travel passport">
      <StatsRow />
      <p>Completed trips only. Country totals exclude custom destinations with no country.</p>
      <div className="rows">
        {data.trips
          .filter((t) => state(t) === 'Past')
          .map((t) => (
            <button key={t.id} onClick={() => push('detail', { id: t.id })}>
              <MapPin />
              <span>
                {t.city}
                <small>{dateRange(t)}</small>
              </span>
              <ChevronRight />
            </button>
          ))}
      </div>
    </Sheet>
  )
}
export function Preferences() {
  const { data, push } = useApp()
  return (
    <Sheet title="Travel interests">
      <Interests ratings={data.ratings} />
      <p>
        Each score starts with the sample profile. Every star above or below three adds or subtracts three
        points, up to 100.
      </p>
      <h2>For you</h2>
      <Suggestion />
      <button className="big primary" onClick={() => push('setup')}>
        Set up preferences
      </button>
    </Sheet>
  )
}
export function Account() {
  const { data, save, dismiss } = useApp()
  const [values, set] = useState({
    name: data.name,
    base: data.base,
    experience: data.experience,
    gender: data.gender || 'Prefer not to say',
  })
  return (
    <Sheet
      title="Your profile"
      done={() => {
        save({ ...values, name: values.name.trim() })
        dismiss()
      }}
      disabled={!values.name.trim() || !values.base.trim()}
    >
      <div className="form">
        <label>
          Name
          <input
            maxLength={32}
            value={values.name}
            onChange={(e) => set({ ...values, name: e.target.value })}
          />
        </label>
        <Details values={values} set={set} />
      </div>
    </Sheet>
  )
}
function Details({ values, set }) {
  const field = (k) => ({ value: values[k], onChange: (e) => set({ ...values, [k]: e.target.value }) })
  return (
    <>
      <label>
        Gender
        <select {...field('gender')}>
          {['Prefer not to say', 'Male', 'Female', 'Nonbinary'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        Travel experience
        <select {...field('experience')}>
          {['First-time traveler', 'Occasional', 'Experienced', 'Frequent'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        Home location
        <input {...field('base')} maxLength={44} placeholder="City" />
      </label>
    </>
  )
}
function Stars({ value, change }) {
  return (
    <div className="stars">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} aria-label={n + ' stars'} aria-pressed={value === n} onClick={() => change(n)}>
          <Star size={30} fill={value >= n ? 'currentColor' : 'none'} />
        </button>
      ))}
    </div>
  )
}
export function Rating({ trip, item }) {
  const { data, save, dismiss, notify } = useApp(),
    id = item?.id || trip.id,
    city = cityFor(trip.city),
    previous = data.ratings[id]
  const [score, change] = useState(previous?.score || 0),
    [note, write] = useState(previous?.note || ''),
    [category, choose] = useState(previous?.category || item?.category || city.category)
  function submit() {
    save({ ratings: { ...data.ratings, [id]: { score, note, category } } })
    dismiss()
    notify('Travel preferences updated')
  }
  return (
    <Sheet
      title={item ? 'Rate this place' : 'Rate your trip'}
      done={submit}
      action="Save rating"
      dirty={score !== (previous?.score || 0)}
      disabled={!score}
    >
      <div className="form">
        <Art className="ratingpic" id={city.photo} />
        <h2>How was {item?.title || trip.city}?</h2>
        <Stars value={score} change={change} />
        <label>
          What stood out?
          <select value={category} onChange={(e) => choose(e.target.value)}>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Notes
          <textarea
            maxLength={500}
            value={note}
            onChange={(e) => write(e.target.value)}
            placeholder="A moment to remember…"
          />
        </label>
      </div>
    </Sheet>
  )
}
const sample = { src: art.cd957, label: 'Melbourne, Australia', date: 'July 25, 2024' }
const picks = [
  { src: art.ee431, label: 'Dali, China', date: 'October 12, 2024' },
  { src: art.ba509, label: 'Kyoto, Japan', date: 'January 3, 2025' },
  { src: art['0f5dd'], label: 'Shanghai, China', date: 'November 13, 2025' },
]
async function readPhoto(file) {
  const src = URL.createObjectURL(file),
    img = new Image()
  img.src = src
  try {
    await img.decode()
  } catch {
    URL.revokeObjectURL(src)
    return null
  }
  const meta = await import('exifr')
    .then(({ default: exifr }) =>
      exifr.parse(file, [
        'DateTimeOriginal',
        'GPSLatitude',
        'GPSLongitude',
        'GPSLatitudeRef',
        'GPSLongitudeRef',
      ]),
    )
    .catch(() => null)
  const date = meta?.DateTimeOriginal?.toLocaleString('en-US', { dateStyle: 'medium' }) || 'Date unknown'
  const label =
    Number.isFinite(meta?.latitude) && Number.isFinite(meta?.longitude)
      ? meta.latitude.toFixed(2) + '°, ' + meta.longitude.toFixed(2) + '°'
      : 'Selected photo'
  return { src, label, date }
}
export function Setup() {
  const { data, save, back, notify, guard } = useApp()
  const [photos, load] = useState([]),
    [index, choose] = useState(-1),
    [score, rate] = useState(0),
    [category, setCat] = useState('Nature')
  const [draft, record] = useState({}),
    [busy, loading] = useState(false)
  const input = useRef(),
    alive = useRef(true)
  useEffect(
    () => () => {
      alive.current = false
    },
    [],
  )
  useEffect(
    () => () =>
      photos.forEach((p) => {
        if (p !== sample) URL.revokeObjectURL(p.src)
      }),
    [photos],
  )
  const all = [...photos, ...picks],
    pick = all[index]
  const start = (list) => {
    load(list)
    choose(0)
  }
  async function process(files) {
    if (!files.length) return
    loading(true)
    const valid = (await Promise.all([...files].slice(0, 6).map(readPhoto))).filter(Boolean)
    if (!alive.current) {
      valid.forEach((p) => URL.revokeObjectURL(p.src))
      return
    }
    loading(false)
    input.current.value = ''
    if (!valid.length) return notify('Choose a browser-readable photo.')
    if (files.length !== valid.length) notify('Using ' + valid.length + ' readable photos')
    start(valid)
  }
  const next = (include) => {
    if (include)
      record({
        ...draft,
        [(index < photos.length ? 'setup2-' : 'setup3-') +
        (index < photos.length ? index : index - photos.length)]: { score, category },
      })
    choose(index + 1)
    rate(0)
    setCat(['Nature', 'History', 'Culture'][index + 1 - photos.length] || 'Nature')
  }
  const count = Object.keys(draft).length
  return (
    <div className="scroll">
      <Bar
        title={
          index < 0 ? 'Roamline' : pick ? 'Photo ' + (index + 1) + ' of ' + all.length : 'Your preferences'
        }
        cancel
        onBack={() => guard(count || score, back)}
      />
      <div className="content onboarding" key={index}>
        {index < 0 ? (
          <>
            <Art className="splash" id="d33eb" />
            <h1>What moves you?</h1>
            <p>
              Rate a few places to personalize your next trip. Use sample photos or choose up to six from your
              library.
            </p>
            <button className="primary big" disabled={busy} onClick={() => start([sample])}>
              Use sample photos
            </button>
            <input
              type="file"
              ref={input}
              multiple
              hidden
              accept="image/*"
              onChange={(e) => process(e.target.files)}
            />
            <button className="big soft" disabled={busy} onClick={() => input.current.click()}>
              <Images size={19} />
              {busy ? 'Reading photos…' : 'Choose photos'}
            </button>
            <p className="hint">
              Photos, dates and GPS stay on this device. Only categories and ratings are saved.
            </p>
            <button className="link" onClick={back}>
              Skip setup
            </button>
          </>
        ) : pick ? (
          <>
            <img src={pick.src} alt={pick.label} />
            <h2>{pick.label}</h2>
            <p>{pick.date}</p>
            <h3>How much do you like this place?</h3>
            <Stars value={score} change={rate} />
            <label>
              Interest
              <select value={category} onChange={(e) => setCat(e.target.value)}>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <button className="primary big" disabled={!score} onClick={() => next(true)}>
              Continue
            </button>
            <button className="link" onClick={() => next(false)}>
              Skip photo
            </button>
          </>
        ) : (
          <>
            <h1>{count ? 'Your interests' : 'No new ratings'}</h1>
            <p>
              {count
                ? count + ' of ' + all.length + ' photos rated · Scores out of 100'
                : 'Your preferences will stay the same.'}
            </p>
            <div className="panel">
              <Interests ratings={{ ...data.ratings, ...draft }} />
            </div>
            <button
              className="primary big"
              onClick={() => {
                if (count) {
                  save({ ratings: { ...data.ratings, ...draft } })
                }
                back()
                if (count) notify('Preferences saved')
              }}
            >
              {count ? 'Save preferences' : 'Done'}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
