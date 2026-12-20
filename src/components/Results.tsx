import type { ReactNode } from 'react'
import { Complex } from '../engine/complex'
import { fmt, formatPolar, formatRect } from '../engine/format'
import type { PowerSummary, Solution } from '../engine/types'
import { PhasorDiagram, type PhasorSeries } from './PhasorDiagram'
import { Steps } from './Steps'

const PHASE_COLORS = ['var(--phase-a)', 'var(--phase-b)', 'var(--phase-c)'] as const

function PhasorCell({ z }: { z: Complex }) {
  return (
    <td>
      <span className="polar">{formatPolar(z)}</span>
      <span className="rect">{formatRect(z)}</span>
    </td>
  )
}

function Table({ caption, unit, rows }: { caption: string; unit: string; rows: [string, Complex][] }) {
  return (
    <table className="data-table">
      <caption>
        {caption} <span className="unit-tag">{unit}</span>
      </caption>
      <tbody>
        {rows.map(([label, z]) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            <PhasorCell z={z} />
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Stat({ label, value, unit, note }: { label: string; value: string; unit: string; note?: ReactNode }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <span className="stat-value">
        {value} <small>{unit}</small>
      </span>
      {note && <span className="stat-note">{note}</span>}
    </div>
  )
}

function PowerRow({ label, power }: { label: string; power: PowerSummary }) {
  return (
    <tr>
      <th scope="row">{label}</th>
      <td className="num">{fmt(power.p)}</td>
      <td className="num">{fmt(power.q)}</td>
      <td className="num">{fmt(power.apparent)}</td>
      <td className="num">
        {fmt(power.pf, 3)} <small>{power.pfType}</small>
      </td>
    </tr>
  )
}

export function Results({ solution }: { solution: Solution }) {
  const { source, load, lineCurrents, neutralCurrent, neutralDisplacement, power } = solution
  const isDelta = load.connection === 'D'
  const phaseNames = isDelta ? ['AB', 'BC', 'CA'] : ['AN', 'BN', 'CN']

  const voltagePhasors: PhasorSeries[] = (['an', 'bn', 'cn'] as const).map((n, i) => ({
    label: `V${n}`,
    value: source.phase[i],
    color: PHASE_COLORS[i],
    unit: 'V',
  }))
  if (neutralDisplacement && !neutralDisplacement.isZero(1e-9)) {
    voltagePhasors.push({ label: 'VNn', value: neutralDisplacement, color: 'var(--neutral)', unit: 'V' })
  }
  const currentPhasors: PhasorSeries[] = (['a', 'b', 'c'] as const).map((n, i) => ({
    label: `I${n}`,
    value: lineCurrents[i],
    color: PHASE_COLORS[i],
    unit: 'A',
  }))
  if (neutralCurrent && !neutralCurrent.isZero(1e-9)) {
    currentPhasors.push({ label: 'IN', value: neutralCurrent, color: 'var(--neutral)', unit: 'A' })
  }

  const maxLineCurrent = Math.max(...lineCurrents.map((i) => i.abs()))

  return (
    <div className="results">
      <section className="card">
        <div className="card-head">
          <h2>Resumo</h2>
          <span className={`badge ${solution.balanced ? 'ok' : 'warn'}`}>
            {solution.balanced ? 'Circuito equilibrado' : 'Circuito desequilibrado'}
          </span>
        </div>
        <div className="stats">
          <Stat label={solution.balanced ? 'Corrente de linha' : 'Maior corrente de linha'} value={fmt(maxLineCurrent)} unit="A" />
          <Stat label="Potência ativa (carga)" value={fmt(power.load.p)} unit="W" />
          <Stat label="Potência reativa (carga)" value={fmt(power.load.q)} unit="var" />
          <Stat
            label="Fator de potência"
            value={fmt(power.load.pf, 3)}
            unit=""
            note={power.load.pfType}
          />
        </div>
      </section>

      <section className="card">
        <h2>Diagramas fasoriais</h2>
        <p className="card-note">Passe o mouse sobre um fasor para ver o valor. Cada diagrama tem a própria escala.</p>
        <div className="diagrams">
          <PhasorDiagram
            title={source.equivalentY ? 'Tensões de fase (Y equivalente do gerador)' : 'Tensões de fase do gerador'}
            phasors={voltagePhasors}
          />
          <PhasorDiagram title="Correntes de linha" phasors={currentPhasors} />
        </div>
      </section>

      <section className="card">
        <h2>Tensões e correntes</h2>
        <div className="tables">
          <Table
            caption={source.equivalentY ? 'Gerador: fases do Y equivalente' : 'Gerador: tensões de fase'}
            unit="V"
            rows={[
              ['Van', source.phase[0]],
              ['Vbn', source.phase[1]],
              ['Vcn', source.phase[2]],
            ]}
          />
          <Table
            caption="Gerador: tensões de linha"
            unit="V"
            rows={[
              ['Vab', source.line[0]],
              ['Vbc', source.line[1]],
              ['Vca', source.line[2]],
            ]}
          />
          <Table
            caption="Correntes de linha"
            unit="A"
            rows={[
              ['Ia', lineCurrents[0]],
              ['Ib', lineCurrents[1]],
              ['Ic', lineCurrents[2]],
              ...(neutralCurrent ? ([['IN', neutralCurrent]] as [string, Complex][]) : []),
            ]}
          />
          <Table
            caption={`Carga em ${isDelta ? 'Δ' : 'Y'}: tensões de fase`}
            unit="V"
            rows={phaseNames.map((n, i) => [`V${n}`, load.phaseVoltages[i]] as [string, Complex])}
          />
          <Table
            caption={`Carga em ${isDelta ? 'Δ' : 'Y'}: correntes de fase`}
            unit="A"
            rows={phaseNames.map(
              (n, i) => [isDelta ? `I${n}` : `I${'abc'[i]}`, load.phaseCurrents[i]] as [string, Complex],
            )}
          />
          <Table
            caption="Carga: tensões de linha"
            unit="V"
            rows={[
              ['VAB', load.lineVoltages[0]],
              ['VBC', load.lineVoltages[1]],
              ['VCA', load.lineVoltages[2]],
              ...(neutralDisplacement ? ([['VNn', neutralDisplacement]] as [string, Complex][]) : []),
            ]}
          />
        </div>
      </section>

      <section className="card">
        <h2>Potências</h2>
        <div className="table-scroll">
          <table className="data-table power-table">
            <thead>
              <tr>
                <th scope="col" />
                <th scope="col">P (W)</th>
                <th scope="col">Q (var)</th>
                <th scope="col">|S| (VA)</th>
                <th scope="col">fp</th>
              </tr>
            </thead>
            <tbody>
              {power.loadPhases.map((p, i) => (
                <PowerRow key={i} label={`Carga, fase ${phaseNames[i]}`} power={p} />
              ))}
              <PowerRow label="Carga, total" power={power.load} />
              {power.lineLosses && <PowerRow label="Perdas na linha" power={power.lineLosses} />}
              {power.neutralLosses && <PowerRow label="Perdas no neutro" power={power.neutralLosses} />}
              <PowerRow label="Gerador, total" power={power.source} />
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h2>Resolução passo a passo</h2>
        <Steps steps={solution.steps} />
      </section>
    </div>
  )
}
