import React, { useState, useEffect, useLayoutEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { CalendarDays, BriefcaseBusiness, Map as MapIcon } from 'lucide-react'
import { Context, useApp } from './ui'
import { initial } from './data'
import { Home, TripOptions, Invite } from './Home'
import { Create, EditItem, AddMenu } from './Plan'
import { Profile, Setup, Account, Rating, Stats, Preferences } from './Profile'
import { PhotoMap, Gallery } from './Map'
import { Detail } from './Detail'
import { Backdrop } from './Backdrop'
import './style.css'
import './detail.css'
const pages = {
  home: Home,
  trips: Home,
  create: Create,
  detail: Detail,
  profile: Profile,
  map: PhotoMap,
  setup: Setup,
}
const sheets = {
  options: TripOptions,
  invite: Invite,
  item: EditItem,
  add: AddMenu,
  account: Account,
  rating: Rating,
  stats: Stats,
  preferences: Preferences,
  gallery: Gallery,
}
const key = 'roamline.v1'
function Status() {
  return (
    <div className="status" aria-hidden="true">
      <b>9:41</b>
      <span className="island" />
      <svg width="79" height="16" viewBox="0 0 79 16" fill="currentColor">
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={5 * i} y={10 - i * 2.7} width="3.4" height={4 + i * 2.7} rx="1" />
        ))}
        <path
          d="M25 5 Q33 -2 41 5 M28 8 Q33 3.6 38 8 M31 11 Q33 9.2 35 11 L33 13Z"
          stroke="currentColor"
          fill="none"
          strokeWidth="2.4"
        />
        <rect
          x="48"
          y="1.8"
          width="25"
          height="12.4"
          rx="3.6"
          fill="none"
          stroke="currentColor"
          opacity=".44"
        />
        <rect x="49.5" y="3.3" width="22" height="9.4" rx="2.4" />
        <path d="M75 6q3 2 0 4Z" opacity=".55" />
      </svg>
    </div>
  )
}
const tabs = [
  ['home', 'Today', CalendarDays],
  ['trips', 'Trips', BriefcaseBusiness],
  ['map', 'Map', MapIcon],
]
function Tabs({ page }) {
  const { root } = useApp()
  return (
    <nav className="tabs glass" aria-label="Main">
      {tabs.map(([id, label, Icon]) => (
        <button
          key={id}
          aria-current={page === id ? 'page' : undefined}
          onClick={() =>
            page === id ? document.querySelector('.active .scroll')?.scrollTo({ top: 0 }) : root(id)
          }
        >
          <Icon size={24} strokeWidth={page === id ? 2.35 : 1.95} />
          {label}
        </button>
      ))}
    </nav>
  )
}
function App() {
  const [data, setData] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) || initial
    } catch {
      return initial
    }
  })
  const [stack, setStack] = useState(() =>
    location.hash === '#welcome' ? [{ page: 'home' }, { page: 'setup' }] : [{ page: 'home' }],
  )
  const [modal, setModal] = useState(null),
    [notice, setNotice] = useState(''),
    timer = useRef(),
    opener = useRef()
  const [discard, ask] = useState(null),
    previous = useRef(),
    keep = useRef()
  const notify = (msg) => {
    clearTimeout(timer.current)
    setNotice(msg)
    timer.current = setTimeout(() => setNotice(''), 2500)
  }
  const sheet = (m) => {
    if (!modal) opener.current = document.activeElement
    setModal(m)
  }
  const dismiss = () => {
    setModal(null)
    if (modal) requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }))
  }
  const guard = (dirty, fn) => {
    if (!dirty) return fn()
    previous.current = document.activeElement
    ask(() => fn)
  }
  const stay = () => {
    ask(null)
    requestAnimationFrame(() => previous.current?.focus({ preventScroll: true }))
  }
  const back = () => {
    setNotice('')
    if (modal) dismiss()
    else setStack((s) => (s.length === 1 ? s : s.slice(0, -1)))
  }
  const [visited, setVisited] = useState(() => new Set(['home']))
  const root = (page) => {
    setVisited((tabs) => (tabs.has(page) ? tabs : new Set([...tabs, page])))
    setNotice('')
    dismiss()
    setStack([{ page }])
  }
  const push = (page, props = {}, replace = false) => {
    setNotice('')
    dismiss()
    setStack((stack) => {
      const s = replace ? stack.slice(0, -1) : stack
      if (page === 'detail') {
        const i = s.findLastIndex((x) => x.page === 'detail' && x.id === props.id)
        if (i >= 0) return [...s.slice(0, i), { page, ...props, revision: (s[i].revision || 0) + 1 }]
      }
      return [...s, { page, ...props }]
    })
  }
  const save = (patch) => setData((d) => ({ ...d, ...(typeof patch === 'function' ? patch(d) : patch) }))
  const update = (id, patch) =>
    save((d) => ({ trips: d.trips.map((t) => (t.id === id ? { ...t, ...patch } : t)) }))
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(data))
    } catch {
      notify('Changes are available for this session only.')
    }
  }, [data])
  useEffect(() => {
    if (discard) keep.current?.focus()
    const keydown = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      if (discard) {
        e.preventDefault()
        e.stopPropagation()
        stay()
      } else if (!modal) {
        const cancel = document.querySelector(
          '.active button[aria-label="Cancel"],.active button[aria-label="Close"]',
        )
        if (cancel) cancel.click()
        else back()
      }
    }
    window.addEventListener('keydown', keydown, !!discard)
    return () => window.removeEventListener('keydown', keydown, !!discard)
  })
  // Measure the safe area once for the entire phone, including its bezel.
  useLayoutEffect(() => {
    const stage = document.getElementById('root')
    const phone = stage.querySelector('.phone')
    const observer = new ResizeObserver(([{ contentRect }]) => {
      const scale = Math.min(
        contentRect.width / phone.offsetWidth,
        contentRect.height / phone.offsetHeight,
        1,
      )
      stage.style.setProperty('--scale', scale)
    })
    observer.observe(stage)
    return () => observer.disconnect()
  }, [])
  // On phones the software keyboard can shrink only the visual viewport.
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const fit = () => {
      const root = document.documentElement
      const field = document.activeElement
      if (
        viewport.scale === 1 &&
        viewport.height < innerHeight - 90 &&
        field?.matches('input, textarea, select') &&
        (innerWidth <= 610 || innerHeight <= 520)
      ) {
        root.style.setProperty('--visible-height', viewport.height + 'px')
        field.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      } else {
        root.style.removeProperty('--visible-height')
      }
    }
    viewport.addEventListener('resize', fit)
    return () => viewport.removeEventListener('resize', fit)
  }, [])
  const Modal = sheets[modal?.type],
    top = stack.at(-1)
  const views = [...tabs.map(([page]) => ({ page, isTab: true })), ...stack.slice(1)]
  return (
    <Context.Provider value={{ data, save, update, root, push, back, sheet, dismiss, notify, guard }}>
      <Backdrop />
      <main className="phone" aria-label="Roamline">
        <i />
        <i />
        <i />
        <i />
        <div className="screen">
          {views.map(({ page, isTab, ...props }, i) => {
            if (isTab && !visited.has(page)) return null
            const Page = pages[page],
              active = isTab ? stack.length === 1 && top.page === page : i === views.length - 1
            return (
              <div
                key={page + i + (props.id || '') + (props.revision || 0)}
                className={'page ' + page + (active ? ' active' : '')}
                inert={!active || !!modal || !!discard}
              >
                <Page {...props} page={page} isTab={isTab} visible={active} />
              </div>
            )
          })}
          {stack.length === 1 && (
            <div inert={!!modal || !!discard}>
              <Tabs page={top.page} />
            </div>
          )}
          {Modal && (
            <div inert={!!discard}>
              <Modal key={modal.type} {...modal} />
            </div>
          )}
          {discard && (
            <div className="scrim confirm">
              <section className="panel" role="alertdialog" aria-modal="true" aria-label="Discard changes?">
                <h2>Discard changes?</h2>
                <p>Your edits haven’t been saved.</p>
                <button
                  className="danger link"
                  onClick={() => {
                    ask(null)
                    discard()
                  }}
                >
                  Discard changes
                </button>
                <button ref={keep} className="link" onClick={stay}>
                  Keep editing
                </button>
              </section>
            </div>
          )}
          {notice && (
            <div role="status" className="toast">
              {notice}
            </div>
          )}
          <Status />
          <div className="homebar" />
        </div>
      </main>
    </Context.Provider>
  )
}
createRoot(document.getElementById('root')).render(<App />)
