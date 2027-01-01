import { createContext, useContext, useRef, useEffect, useLayoutEffect, useState } from 'react'
import { Check, X, ChevronLeft } from 'lucide-react'
import { art, thumbs } from './data'
export const Context = createContext(null)
export const useApp = () => useContext(Context)
export const Art = ({ id, thumb, ...props }) => (
  <img src={thumb ? thumbs[id] || art[id] : art[id]} alt="" draggable="false" {...props} />
)
export function Close({ onClick }) {
  const { back } = useApp()
  return (
    <button className="glass circle" aria-label="Close" onClick={onClick || back}>
      <X />
    </button>
  )
}
export function Bar({ title, children, onBack, cancel = false }) {
  const { back } = useApp()
  return (
    <header className="bar">
      <button className="glass circle" aria-label={cancel ? 'Cancel' : 'Back'} onClick={onBack || back}>
        {cancel ? <X /> : <ChevronLeft />}
      </button>
      <strong>{title}</strong>
      <div>{children}</div>
    </header>
  )
}
export function Sheet({ title, children, done, disabled, action = 'Done', dirty = false, onBack }) {
  const { dismiss, guard } = useApp(),
    start = useRef(),
    box = useRef()
  const [edited, edit] = useState(false)
  const cancel = () => guard(dirty || edited, onBack || dismiss)
  useLayoutEffect(() => {
    box.current.focus({ preventScroll: true })
  }, [])
  useEffect(() => {
    const handle = (e) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        e.preventDefault()
        cancel()
      }
    }
    document.addEventListener('keydown', handle)
    return () => document.removeEventListener('keydown', handle)
  })
  return (
    <div
      className="scrim"
      onClick={(e) => {
        if (e.target === e.currentTarget) cancel()
      }}
    >
      <section className="sheet" role="dialog" aria-modal="true" aria-label={title} ref={box} tabIndex="-1">
        <header
          onPointerDown={(e) => {
            if (!e.target.closest('button')) {
              start.current = e.clientY
              e.currentTarget.setPointerCapture(e.pointerId)
            }
          }}
          onPointerCancel={() => {
            start.current = null
          }}
          onPointerUp={(e) => {
            if (start.current != null && e.clientY - start.current > 55) cancel()
            start.current = null
          }}
        >
          <button aria-label={onBack ? 'Back' : 'Cancel'} className="glass circle" onClick={cancel}>
            {onBack ? <ChevronLeft /> : <X />}
          </button>
          <strong>{title}</strong>
          {done ? (
            <button aria-label={action} disabled={disabled} className="primary circle" onClick={done}>
              <Check />
            </button>
          ) : (
            <span />
          )}
        </header>
        <div className="sheetbody" onChangeCapture={() => edit(true)}>
          {children}
        </div>
      </section>
    </div>
  )
}
export function Segments({ labels, value, change }) {
  return (
    <div className="segments">
      {labels.map((l) => (
        <button key={l} aria-pressed={value === l} onClick={() => change(l)}>
          {l}
        </button>
      ))}
    </div>
  )
}
export function Empty({ children }) {
  return <p className="empty">{children}</p>
}
