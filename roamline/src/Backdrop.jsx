import { memo } from 'react'
import mark from './icon.svg?inline'

// The two contour fields share a ridge but fan out at different angles.
export const Backdrop = memo(function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <svg
        className="terrain"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        fill="none"
        stroke="currentColor"
      >
        <defs>
          <g id="roam-ridge">
            {Array.from({ length: 44 }, (_, i) => (
              <path
                key={i}
                vectorEffect="non-scaling-stroke"
                transform={`translate(${-i * 12} ${i * 10}) rotate(${-i * 0.46} 250 530)`}
                d="M-165 162 C-40 195 105 157 158 275 S115 466 286 496 S407 710 557 722 S750 800 755 1085"
              />
            ))}
          </g>
        </defs>
        <use href="#roam-ridge" />
        <use
          href="#roam-ridge"
          transform="translate(1440 900) rotate(180) translate(-36 -60) scale(1.08 1.12)"
        />
      </svg>
      <div className="brand">
        <img src={mark} alt="" width="44" height="44" />
        <span>Roamline</span>
      </div>
    </div>
  )
})
