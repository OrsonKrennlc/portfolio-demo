import {
  Plane,
  TrainFront,
  Ship,
  Footprints,
  Bike,
  Car,
  Hotel,
  House,
  MapPin,
  Compass,
  ChevronRight,
  LockKeyhole,
  Bus,
} from 'lucide-react'
import { duration, nextStop, transportLabel, demoTime } from './data'
import { fixed, modes, span, clashes } from './schedule'
import { useApp } from './ui'
export function stopIcon({ type, title }) {
  return (
    {
      Flight: Plane,
      Rail: TrainFront,
      Ferry: Ship,
      Start: House,
      Stay: Hotel,
      Activity: Compass,
      Place: MapPin,
    }[type] ||
    { Bike, Subway: TrainFront, Bus, Walk: Footprints }[title] ||
    Car
  )
}
export function Timeline({ trip, items, compact = false }) {
  const { sheet } = useApp(),
    next = nextStop(trip)
  return (
    <div className={'timeline ' + (compact ? 'compact' : '')}>
      {items.map((item) => {
        const { id, title, type, start, end, day, overnight } = item,
          travel = modes.includes(type)
        const Icon = stopIcon(item)
        const conflicts = clashes(item, trip.items)
        const name =
          type === 'Start' ? (title === 'Home' ? 'Leave home' : 'Leave ' + title) : transportLabel(item)
        const sub = travel
          ? [type, title === transportLabel(item) ? null : title, item.note].filter(Boolean).join(' · ')
          : type === 'Start'
            ? 'Starting point'
            : type === 'Stay'
              ? 'Check in'
              : duration(span(item))
        return (
          <button
            className={'event ' + (next?.id === id ? 'focus' : '')}
            key={id}
            onClick={() => sheet({ type: 'item', id: trip.id, day, kind: type, item })}
          >
            <time>
              {start}
              {!compact && (
                <small>
                  {end}
                  {overnight ? ' +1' : ''}
                </small>
              )}
            </time>
            <span className="symbol">
              <Icon size={19} />
            </span>
            <div>
              <div className="line">
                <strong>{name}</strong>
                {next?.id === id && <em>{start <= demoTime ? 'Now' : 'Next'}</em>}
              </div>
              <p>
                {fixed(item) && !compact && <LockKeyhole size={13} />}
                {sub}
              </p>
              {item.note && !travel && !compact && <p>{item.note}</p>}
              {conflicts.length > 0 && (
                <small className="warning">Overlaps {transportLabel(conflicts[0])}</small>
              )}
            </div>
            <ChevronRight size={17} />
          </button>
        )
      })}
    </div>
  )
}
