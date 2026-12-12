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
export function Mark() {
  return (
    <svg width="46" height="46" viewBox="-25 -25 50 50" fill="currentColor" aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => (
        <path
          key={i}
          transform={'rotate(' + i * 45 + ')'}
          d="M-6.5 -7.5L-16 -17 Q-2 -29 9 -21L-2.5 -7.5Z"
        />
      ))}
      <circle r="4.6" />
    </svg>
  )
}
const Terrain = React.memo(function Terrain() {
  return (
    <svg className="terrain" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth=".96">
      <defs>
        <g id="waves">
          {Array.from({ length: 43 }, (_, i) => (
            <ellipse
              key={i}
              rx={220 + i * 10}
              ry={330 + i * 8}
              cx={i * 1.5}
              transform={'rotate(' + i * 1.2 + ')'}
            />
          ))}
        </g>
      </defs>
      <svg x="0" y="100%" overflow="visible">
        <use href="#waves" transform="translate(-300 -80) rotate(-18) scale(1.45 1.1)" />
      </svg>
      <svg x="100%" y="0" overflow="visible">
        <use href="#waves" transform="translate(240 70) rotate(145) scale(1.35 1.15)" />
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
        LensPal <span>AR</span>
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
