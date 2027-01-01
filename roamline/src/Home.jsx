import { useState } from 'react'
import {
  Ellipsis,
  Plus,
  ArrowRight,
  UserPlus,
  Map as MapIcon,
  Trash2,
  Pencil,
  CalendarDays,
  ChevronRight,
  CloudSun,
  Search,
  Star,
  ArrowUpRight,
} from 'lucide-react'
import {
  today,
  length,
  cityFor,
  diff,
  fmt,
  state,
  itinerary,
  scores,
  dateRange,
  thisDay,
  nextStop,
} from './data'
import { Art, useApp, Sheet, Empty } from './ui'
import { Timeline } from './Timeline'

function Title({ list }) {
  const { data, push } = useApp()
  return (
    <header className="headline row">
      <div>
        {!list && <p>{fmt(today, { weekday: 'long', month: 'long', day: 'numeric' })}</p>}
        <h1>{list ? 'Trips' : 'Today'}</h1>
      </div>
      <div className="line">
        <button className="glass circle" aria-label="Create trip" onClick={() => push('create')}>
          <Plus size={25} />
        </button>
        <button aria-label="Profile" className="avatar" onClick={() => push('profile')}>
          <Art id="jerry" alt={data.name} />
        </button>
      </div>
    </header>
  )
}
function Cover({ trip }) {
  const { push } = useApp()
  const live = state(trip) === 'Ongoing',
    day = thisDay(trip)
  return (
    <button
      className="cover"
      aria-label={'Open ' + trip.city}
      aria-description={dateRange(trip)}
      onClick={() => push('detail', { id: trip.id, initialDay: day })}
    >
      <Art fetchPriority="high" id={cityFor(trip.city).photo} />
      {live && trip.city === 'Shanghai' && (
        <span className="weather line">
          <CloudSun size={18} /> Cloudy
        </span>
      )}
      <div className="row">
        <div>
          <strong>{trip.city}</strong>
          <span>
            {live
              ? 'Day ' + (day + 1) + ' of ' + length(trip)
              : 'In ' + diff(today, trip.start) + (diff(today, trip.start) === 1 ? ' day' : ' days')}{' '}
            <i /> {dateRange(trip)}
          </span>
        </div>
        <span className="circle">
          <ArrowUpRight />
        </span>
      </div>
    </button>
  )
}
function TripRow({ trip, options = false }) {
  const { push, sheet } = useApp()
  const days = length(trip),
    city = cityFor(trip.city)
  return (
    <div className="triprow">
      <button
        className="line"
        aria-label={'Open ' + trip.city}
        aria-description={dateRange(trip)}
        onClick={() => push('detail', { id: trip.id, initialDay: thisDay(trip) })}
      >
        <Art thumb loading="lazy" fetchPriority="low" id={city.photo} />
        <div>
          <strong>{trip.city}</strong>
          <p>{dateRange(trip)}</p>
          {options && (
            <small>
              {days} {days === 1 ? 'day' : 'days'} · {trip.items.length}{' '}
              {trip.items.length === 1 ? 'stop' : 'stops'}
            </small>
          )}
        </div>
        {!options && <ChevronRight size={19} />}
      </button>
      {options && (
        <button
          className="circle"
          aria-label={trip.city + ' options'}
          onClick={() => sheet({ type: 'options', id: trip.id })}
        >
          <Ellipsis />
        </button>
      )}
    </div>
  )
}
export function Suggestion() {
  const { data, push } = useApp(),
    baseline = scores({})
  const weights = new Map(
    scores(data.ratings).map(({ cat, value }, i) => [cat, value - baseline[i].value * 0.93]),
  )
  const city = ['Kyoto', 'Guilin', 'Tokyo']
    .map(cityFor)
    .sort((a, b) => weights.get(b.category) - weights.get(a.category))[0]
  return (
    <button className="suggestion panel line" onClick={() => push('create', { destination: city.name })}>
      <Art thumb loading="lazy" fetchPriority="low" id={city.photo} />
      <div>
        <strong>Explore {city.name}</strong>
        <p>Based on your interest in {city.category.toLowerCase()}</p>
      </div>
      <ArrowRight size={20} />
    </button>
  )
}
export function Home({ page }) {
  const { data, push, sheet, root } = useApp(),
    [q, query] = useState('')
  const list = page === 'trips'
  const groups = ['Ongoing', 'Upcoming', 'Past'].map((title) => ({
    title,
    trips: data.trips
      .filter(
        (t) =>
          state(t) === title &&
          (!list ||
            [t.city, cityFor(t.city).country].join(' ').toLowerCase().includes(q.trim().toLowerCase())),
      )
      .sort((a, b) => (title === 'Past' ? -1 : 1) * a.start.localeCompare(b.start)),
  }))
  const [live, later, history] = groups.map((g) => g.trips)
  const trip = live[0] || later[0],
    day = trip ? thisDay(trip) : 0,
    next = trip && nextStop(trip)
  const plan = trip ? itinerary(trip, day) : [],
    items = plan.slice(next ? plan.indexOf(next) : 0).slice(0, 3)
  const past = history[0]
  return (
    <div className="scroll">
      <div className="landing">
        <Title list={list} />
        {list ? (
          <>
            <label className="search line">
              <Search size={20} />
              <input
                aria-label="Find a trip"
                type="search"
                placeholder="Search cities or countries"
                value={q}
                onChange={(e) => query(e.target.value)}
              />
            </label>
            {groups.map(
              (g) =>
                g.trips.length > 0 && (
                  <section key={g.title}>
                    <h2>{g.title === 'Ongoing' ? 'In progress' : g.title}</h2>
                    <div className="panel">
                      {g.trips.map((t) => (
                        <TripRow key={t.id} trip={t} options />
                      ))}
                    </div>
                  </section>
                ),
            )}
            {!groups.some((g) => g.trips.length > 0) && (
              <Empty>
                {q ? 'No matching trips. Try another city.' : 'Create your first trip with the + button.'}
              </Empty>
            )}
          </>
        ) : (
          <>
            {trip ? (
              <>
                <Cover trip={trip} />
                <section>
                  <div className="row">
                    <h2>{live.length ? 'Today’s plan' : 'First day'}</h2>
                    <button
                      className="textbutton"
                      onClick={() => push('detail', { id: trip.id, initialDay: day })}
                    >
                      Full itinerary <ChevronRight size={16} />
                    </button>
                  </div>
                  {items.length ? (
                    <Timeline trip={trip} items={items} compact />
                  ) : (
                    <button className="big soft" onClick={() => sheet({ type: 'add', id: trip.id, day })}>
                      <Plus />
                      Add a stop
                    </button>
                  )}
                </section>
              </>
            ) : (
              <button className="primary big" onClick={() => push('create')}>
                Plan a trip <Plus />
              </button>
            )}
            {live.length > 1 && (
              <section>
                <h2>Also in progress</h2>
                {live.slice(1).map((t) => (
                  <TripRow key={t.id} trip={t} />
                ))}
              </section>
            )}
            {later.some((t) => t !== trip) && (
              <section>
                <div className="row">
                  <h2>Upcoming trips</h2>
                  <button className="textbutton" onClick={() => root('trips')}>
                    See all <ChevronRight size={16} />
                  </button>
                </div>
                {later
                  .filter((t) => t !== trip)
                  .slice(0, 2)
                  .map((t) => (
                    <TripRow key={t.id} trip={t} />
                  ))}
              </section>
            )}
            <section>
              <h2>For you</h2>
              <Suggestion />
            </section>
            {past && (
              <section>
                <h2>Recent memories</h2>
                <button
                  className="suggestion panel line"
                  onClick={() => sheet({ type: 'rating', trip: past })}
                >
                  <Art thumb loading="lazy" fetchPriority="low" id={cityFor(past.city).photo} />
                  <div>
                    <strong>{past.city}</strong>
                    <p>{data.ratings[past.id]?.note || 'Rate your trip'}</p>
                  </div>
                  <Star size={18} />
                  {data.ratings[past.id]?.score}
                </button>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  )
}
export function TripOptions({ id }) {
  const { data, save, push, sheet, root, notify } = useApp(),
    trip = data.trips.find((t) => t.id === id),
    [confirm, set] = useState(false)
  return (
    <Sheet title={trip.city}>
      <div className="rows">
        {confirm ? (
          <>
            <p>Delete this trip and all of its itinerary items?</p>
            <button
              className="danger"
              onClick={() => {
                save({ trips: data.trips.filter((t) => t.id !== id) })
                root('trips')
                notify('Trip deleted')
              }}
            >
              Delete trip
            </button>
            <button onClick={() => set(false)}>Keep trip</button>
          </>
        ) : (
          <>
            <button onClick={() => push('detail', { id, initialDay: thisDay(trip) })}>
              <CalendarDays />
              View itinerary
            </button>
            <button onClick={() => push('create', { edit: id })}>
              <Pencil />
              Edit trip
            </button>
            <button onClick={() => sheet({ type: 'invite', id })}>
              <UserPlus />
              Travel companions
            </button>
            <button onClick={() => push('map', { selected: id, initialDay: thisDay(trip) })}>
              <MapIcon />
              View on map
            </button>
            {state(trip) === 'Past' && (
              <button onClick={() => sheet({ type: 'rating', trip })}>Rate trip</button>
            )}
            <button className="danger" onClick={() => set(true)}>
              <Trash2 />
              Delete trip
            </button>
          </>
        )}
      </div>
    </Sheet>
  )
}
export function Invite({ id }) {
  const { data, update, dismiss } = useApp(),
    trip = data.trips.find((t) => t.id === id)
  const [members, set] = useState(trip.members),
    [name, enter] = useState('')
  const include = () => (name.trim() ? [...new Set([...members, name.trim()])] : members)
  return (
    <Sheet
      title="Travel companions"
      dirty={members !== trip.members}
      done={() => {
        update(id, { members: include() })
        dismiss()
      }}
    >
      <p>Keep track of who’s coming. This demo saves names locally and sends no invitations.</p>
      <div className="rows">
        <p>{data.name} (you)</p>
        {members.map((m) => (
          <button aria-label={'Remove ' + m} key={m} onClick={() => set(members.filter((n) => n !== m))}>
            {m}
            <Trash2 size={18} />
          </button>
        ))}
      </div>
      <form
        className="line"
        onSubmit={(e) => {
          e.preventDefault()
          set(include())
          enter('')
        }}
      >
        <input
          placeholder="Companion’s name"
          value={name}
          onChange={(e) => enter(e.target.value)}
          maxLength={32}
        />
        <button className="primary circle" aria-label="Add companion">
          <Plus />
        </button>
      </form>
    </Sheet>
  )
}
