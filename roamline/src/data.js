const assets = {
  ...import.meta.glob(['./assets/*.png', '!./assets/335e72a79955e57a.png'], {
    eager: true,
    query: '?photo',
    import: 'default',
  }),
  ...import.meta.glob('./assets/*.svg', { eager: true, import: 'default' }),
}
export const art = Object.fromEntries(
  Object.entries(assets).map(([file, src]) => [file.split('/').at(-1).slice(0, 5), src]),
)
// Only the city covers used by trip rows and suggestions need a small rendition.
const previews = import.meta.glob(
  './assets/{0f5dd,ee431,ba509,b94d7,19606,cd957,5f813,c149b,f737b,7f68e,368a7}*.png',
  {
    eager: true,
    query: '?thumb',
    import: 'default',
  },
)
export const thumbs = Object.fromEntries(
  Object.entries(previews).map(([file, src]) => [file.split('/').at(-1).slice(0, 5), src]),
)
export const collage = [
  'f737b',
  '368a7',
  '572b2',
  '94102',
  'ba509',
  'fcac2',
  '5f813',
  '389c5',
  '95502',
  '7f68e',
  'c149b',
]
export const cities = [
  // City, country, cover, map position in the original Asia viewport, interests
  [
    'Shanghai',
    'China',
    '0f5dd',
    195,
    466,
    'Culture',
    'The Bund',
    'Yu Garden',
    'Fudan University',
    'Shanghai Museum',
  ],
  ['Dali', 'China', 'ee431', -11, 529, 'Nature', 'Erhai Lake', 'Dali Old Town', 'Cangshan'],
  ['Kyoto', 'Japan', 'ba509', 305, 429, 'History', 'Kinkaku-ji', 'Gion', 'Arashiyama'],
  ['Sydney', 'Australia', 'b94d7', 512, 1216, 'Culture', 'Sydney Opera House', 'Bondi Beach', 'The Rocks'],
  ['Bukhara', 'Uzbekistan', '19606', -380, 362, 'History', 'Kalyan Minaret', 'Ark of Bukhara', 'Lyabi-Hauz'],
  [
    'Melbourne',
    'Australia',
    'cd957',
    387,
    1299,
    'Nature',
    'Royal Botanic Gardens',
    'Fitzroy Gardens',
    'National Gallery of Victoria',
  ],
  ['Guilin', 'China', '5f813', 77, 529, 'Nature', 'Li River', 'Elephant Trunk Hill'],
  ['Tokyo', 'Japan', 'c149b', 350, 411, 'Culture', 'Ueno Park', 'Asakusa'],
  ['Beijing', 'China', 'f737b', 142, 364, 'History', 'Summer Palace', 'Forbidden City'],
  ['Singapore', 'Singapore', '7f68e', 62, 892, 'Nature', 'Gardens by the Bay', 'Marina Bay'],
  ['Paris', 'France', '368a7', -1013, 256, 'Culture', 'The Louvre', 'Musée d’Orsay'],
  ['London', 'United Kingdom', '368a7', -1038, 216, 'History', 'Tower Bridge', 'British Museum'],
  ['New York', 'United States', '368a7', -1663, 321, 'Culture', 'Central Park', 'The Met'],
].map(([name, country, photo, x, y, category, ...places]) => ({
  name,
  country,
  photo,
  x,
  y,
  category,
  places,
}))
export const cityFor = (name) =>
  cities.find((c) => c.name.toLowerCase() === name.toLowerCase()) || {
    name,
    country: '',
    photo: '368a7',
    category: 'Travel',
    places: [],
  }
export const today = '2025-11-13'
const dt = (d) => new Date(d + 'T12:00:00Z')
export const add = (d, n) => new Date(+dt(d) + n * 86400000).toISOString().slice(0, 10)
export const diff = (a, b) => Math.round((dt(b) - dt(a)) / 86400000)
export const fmt = (d, opts = { month: 'short', day: 'numeric' }) =>
  dt(d).toLocaleDateString('en-US', { ...opts, timeZone: 'UTC' })
export const length = (t) => diff(t.start, t.end) + 1
export const state = (t) => (t.end < today ? 'Past' : t.start > today ? 'Upcoming' : 'Ongoing')
export const uid = () => Math.random().toString(36).slice(2)
export const minutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(-2))
export const clock = (n) =>
  String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0')
export const duration = (n) =>
  [n >= 60 ? Math.floor(n / 60) + 'h' : '', n % 60 ? (n % 60) + ' min' : ''].join(' ').trim()
export const itinerary = (trip, day) =>
  trip.items.filter((i) => i.day === day).sort((a, b) => a.start.localeCompare(b.start))
export const categories = ['History', 'Nature', 'Culture', 'Food', 'Architecture', 'Travel']
export function scores(ratings) {
  const values = [58, 37, 16, 12, 8, 6]
  return categories.map((cat, i) => ({
    cat,
    value: Math.min(
      100,
      Math.max(
        0,
        values[i] +
          Object.values(ratings)
            .filter((r) => r.category === cat)
            .reduce((n, r) => n + (r.score - 3) * 3, 0),
      ),
    ),
  }))
}
function trip(city, start, days, plan) {
  return {
    id: city,
    city,
    start,
    end: add(start, days - 1),
    members: ['Alex Chen'],
    items: plan.flatMap((day, i) =>
      day.map(([title, time = '09:00', hours = 2, type = 'Activity', extra = {}], j) => ({
        title,
        day: i,
        start: time,
        end: clock(minutes(time) + hours * 60),
        type,
        id: city + i + '-' + j,
        note: '',
        ...extra,
      })),
    ),
  }
}
export const initial = {
  name: 'Jerry Shen',
  base: 'Chengdu',
  experience: 'Experienced',
  ratings: {},
  trips: [
    trip('Shanghai', today, 4, [
      [
        ['Home', '14:30', 0.25, 'Start'],
        ['Subway', '15:36', 67 / 60, 'Transfer'],
        ['9C6748', '17:30', 2.5, 'Flight', { from: 'TFU', to: 'SHA', note: 'Terminal 1' }],
        ['Taxi', '20:00', 47 / 60, 'Transfer'],
        ['Fudan University', '20:47', 2],
        ['Bike', '22:47', 1 / 3, 'Transfer'],
        ['Crowne Plaza Fudan', '23:07', 0.5, 'Stay'],
      ],
      [
        ['Crowne Plaza Fudan', '09:00', 0.25, 'Start'],
        ['Bike', '09:20', 1 / 3, 'Transfer'],
        ['Shanghai Hopsan', '09:40'],
        ['Walk', '11:40', 5 / 60, 'Transfer'],
        ['Tubestation Pizza', '11:45', 1, 'Activity', { category: 'Food' }],
        ['The Bund', '17:30', 2, 'Place', { note: 'Walk north along the river for the skyline at dusk.' }],
      ],
      [
        ['Yu Garden', '09:00', 2, 'Place'],
        ['City God Temple', '11:30', 1],
        ['Shanghai Museum', '14:00', 3],
      ],
      [['People’s Square'], ['SHA → TFU', '14:00', 3, 'Flight', { from: 'SHA', to: 'TFU' }]],
    ]),
    trip('Sydney', '2025-12-12', 9, [
      [
        ['Sydney Opera House', '10:00', 2, 'Place'],
        ['Circular Quay', '13:00'],
      ],
      [['Bondi Beach']],
    ]),
    trip('Bukhara', '2026-01-06', 6, [[['Kalyan Minaret'], ['Ark of Bukhara', '12:00']]]),
    trip('Kyoto', '2025-01-03', 6, [[['Kinkaku-ji'], ['Gion', '16:00']], [['Arashiyama']]]),
    trip('Dali', '2024-10-12', 7, [
      [
        [
          'Erhai Lake',
          '08:00',
          4,
          'Activity',
          { note: 'We rode past the fishing boats just after sunrise.' },
        ],
        ['Dali Old Town', '14:30'],
      ],
      [['Cangshan']],
    ]),
    trip('Melbourne', '2024-07-25', 5, [
      [
        [
          'Fitzroy Gardens',
          '16:00',
          2,
          'Place',
          { note: 'The last light caught the branches just as we reached the park.' },
        ],
      ],
    ]),
  ],
}

export function passport(trips) {
  const visited = trips.filter((t) => state(t) === 'Past')
  const count = (key) => new Set(visited.map((t) => key(t.city)).filter(Boolean)).size
  return [
    visited.length,
    visited.reduce((n, t) => n + length(t), 0),
    count((city) => cityFor(city).country),
    count((city) => city.toLowerCase()),
  ]
}
export const dateRange = (t) => {
  const shortYear = (d) => fmt(d, { month: 'short', day: 'numeric', year: 'numeric' })
  if (t.start === t.end) return shortYear(t.start)
  if (t.start.slice(0, 4) !== t.end.slice(0, 4)) return shortYear(t.start) + ' – ' + shortYear(t.end)
  return (
    fmt(t.start) +
    ' – ' +
    (t.start.slice(0, 7) === t.end.slice(0, 7)
      ? Number(t.end.slice(-2)) + ', ' + t.end.slice(0, 4)
      : shortYear(t.end))
  )
}
export const thisDay = (t) => (state(t) === 'Ongoing' ? diff(t.start, today) : 0)
export const demoTime = '09:41'
export const nextStop = (t) =>
  state(t) === 'Ongoing' ? itinerary(t, thisDay(t)).find((i) => i.end > demoTime || i.overnight) : null
export const transportLabel = (i) => (i.from && i.to ? i.from + ' → ' + i.to : i.title)
export const cityLabel = (c) => [c.name, c.country].filter(Boolean).join(', ')
