import React from 'react'
export const Icon = ({ name, fill = false }) => (
  <i className={'mi' + (fill ? ' fill' : '')} aria-hidden="true">
    {name}
  </i>
)
export const Circle = ({ name, title, click, cls = '' }) => (
  <button type="button" className={'circle ' + cls} aria-label={title} title={title} onClick={click}>
    <Icon name={name} />
  </button>
)
function Mark() {
  return (
    <svg viewBox="0 0 44 44" width="42" height="42" fill="none" aria-hidden="true">
      <path d="M17 10V8c0-5 10-5 10 0v2" stroke="currentColor" strokeWidth="3.6" />
      <path d="M5 22Q5 9 18 9h8q13 0 13 13v13q0 6-6 6H11q-6 0-6-6Z" fill="currentColor" />
      <path d="M10 19h24" stroke="#c6f3ae" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="22" cy="27" r="10" stroke="currentColor" strokeWidth="2" fill="#c6f3ae" />
      <g stroke="currentColor" strokeWidth="1.55">
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <path key={a} d="M19.9 17l6 10" transform={'rotate(' + a + ' 22 27)'} />
        ))}
      </g>
    </svg>
  )
}
const contours = Array.from({ length: 39 }, (_, i) => {
  let d = ''
  for (let j = 0; j <= 320; j++) {
    const a = (j / 320) * Math.PI * 2
    const r =
      (120 + i * 15) *
      (1 +
        0.114 * Math.cos(a * 3 + 0.55 + i * 0.025) +
        0.089 * Math.sin(a * 5 + 1 + i * 0.05) +
        0.029 * Math.cos(a * 8 + i * 0.082))
    const x = Math.cos(a) * r,
      y = Math.sin(a) * r * 0.8
    d +=
      (j ? 'L' : 'M') +
      (x + 0.36 * y + Math.sin(y / 67) * 29 + i * 1.9).toFixed(1) +
      ' ' +
      (y + Math.sin(x / 112) * 36).toFixed(1)
  }
  return <path key={i} d={d + 'Z'} />
})
const Terrain = React.memo(function Terrain() {
  return (
    <svg className="terrain" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth=".93">
      <defs>
        <g id="contours">{contours}</g>
      </defs>
      <svg x="0" y="100%" overflow="visible">
        <use href="#contours" transform="translate(-60 -140) rotate(-26) scale(1.2 1.15)" />
      </svg>
      <svg x="100%" y="0" overflow="visible">
        <use href="#contours" transform="translate(160 170) rotate(135) scale(1.25 1.02)" />
      </svg>
    </svg>
  )
})
export function Stage({ children, cn, language, help, reset }) {
  const shell = React.useRef(null)
  React.useLayoutEffect(() => {
    if (CSS.supports('zoom', 'calc(1px / 1px)')) return
    const watcher = new ResizeObserver(([entry]) =>
      shell.current?.style.setProperty('--scale', entry.contentRect.width / 410),
    )
    watcher.observe(shell.current)
    return () => watcher.disconnect()
  }, [])
  return (
    <main>
      <Terrain />
      <div className="brand">
        <Mark />
        Pocket Pack
      </div>
      <aside>
        <button onClick={language} className="lang">
          <Icon name="language" />
          {cn ? 'English' : '中文'}
        </button>
        <Circle title={cn ? '重置演示' : 'Reset demo'} name="restart_alt" click={reset} />
        <Circle title={cn ? '使用帮助' : 'Help'} name="help" click={help} />
      </aside>
      <div className="device" ref={shell}>
        <div className="screen">
          <div className="status">
            <span>9:41</span>
            <div className="hole" />
            <div>
              <Icon name="wifi" />
              <Icon name="signal_cellular_4_bar" />
              <Icon name="battery_full" />
            </div>
          </div>
          {children}
          <div className="gesture" />
        </div>
      </div>
    </main>
  )
}
