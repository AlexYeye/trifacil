import { useState } from 'react'
import type { Complex } from '../engine/complex'
import { formatPolar } from '../engine/format'

export interface PhasorSeries {
  label: string
  value: Complex
  /** Variável CSS da cor (ex.: var(--phase-a)). */
  color: string
  unit: string
}

interface Props {
  title: string
  phasors: PhasorSeries[]
}

const SIZE = 280
const C = SIZE / 2
const R = SIZE / 2 - 34

/**
 * Diagrama fasorial em SVG. Tensões e correntes ficam em diagramas separados,
 * cada um com a própria escala (o maior fasor ocupa o raio todo).
 */
export function PhasorDiagram({ title, phasors }: Props) {
  const [hover, setHover] = useState<number | null>(null)
  const max = Math.max(...phasors.map((p) => p.value.abs()), 1e-12)

  const tip = (z: Complex, scale = 1) => ({
    x: C + (z.re / max) * R * scale,
    y: C - (z.im / max) * R * scale,
  })

  return (
    <figure className="phasor-diagram">
      <figcaption>{title}</figcaption>
      <div className="phasor-canvas">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={title}>
          <circle cx={C} cy={C} r={R} className="grid" />
          <circle cx={C} cy={C} r={R / 2} className="grid" />
          <line x1={C - R - 8} y1={C} x2={C + R + 8} y2={C} className="axis" />
          <line x1={C} y1={C - R - 8} x2={C} y2={C + R + 8} className="axis" />
          <text x={C + R + 8} y={C + 14} className="axis-label" textAnchor="end">Re</text>
          <text x={C - 6} y={C - R - 2} className="axis-label" textAnchor="end">Im</text>

          {phasors.map((p, i) => {
            const end = tip(p.value)
            const len = Math.hypot(end.x - C, end.y - C)
            const dimmed = hover !== null && hover !== i
            if (len < 1) {
              return null
            }
            const ux = (end.x - C) / len
            const uy = (end.y - C) / len
            const head = 9
            const base = { x: end.x - ux * head, y: end.y - uy * head }
            // fasores extras (neutro) costumam ficar alinhados a uma fase: rótulo deslocado para o lado
            const along = tip(p.value, 1 + 22 / Math.max(len, 1))
            const side = i >= 3 ? 14 : 0
            const label = { x: along.x + uy * side, y: along.y - ux * side }
            return (
              <g
                key={p.label}
                className={`phasor${dimmed ? ' dimmed' : ''}`}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
              >
                <line
                  x1={C}
                  y1={C}
                  x2={base.x}
                  y2={base.y}
                  stroke={p.color}
                  strokeWidth={2.5}
                  strokeLinecap="round"
                />
                <polygon
                  points={`${end.x},${end.y} ${base.x - uy * 4.5},${base.y + ux * 4.5} ${base.x + uy * 4.5},${base.y - ux * 4.5}`}
                  fill={p.color}
                />
                <text x={label.x} y={label.y} className="phasor-label" textAnchor="middle" dominantBaseline="middle">
                  {p.label}
                </text>
                {/* área de toque maior que o traço */}
                <line x1={C} y1={C} x2={end.x} y2={end.y} className="hit" />
              </g>
            )
          })}
        </svg>
        {hover !== null && (
          <div className="phasor-tooltip" role="status">
            <span className="swatch" style={{ background: phasors[hover].color }} />
            <strong>{phasors[hover].label}</strong> = {formatPolar(phasors[hover].value)} {phasors[hover].unit}
          </div>
        )}
      </div>
      <ul className="legend">
        {phasors.map((p) => (
          <li key={p.label}>
            <span className="swatch" style={{ background: p.color }} />
            {p.label} = {formatPolar(p.value)} {p.unit}
          </li>
        ))}
      </ul>
    </figure>
  )
}
