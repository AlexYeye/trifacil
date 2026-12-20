import type { FieldErrors, FormState } from '../state'
import type { Triple } from '../engine/types'
import { Checkbox, ComplexField, Segmented, TextField } from './Fields'

interface Props {
  form: FormState
  errors: FieldErrors
  onChange: (patch: Partial<FormState>) => void
}

const CONNECTIONS = [
  { value: 'Y' as const, label: 'Estrela (Y)' },
  { value: 'D' as const, label: 'Triângulo (Δ)' },
]
const BALANCE = [
  { value: 'yes' as const, label: 'Equilibrado' },
  { value: 'no' as const, label: 'Desequilibrado' },
]

function setTriple(t: Triple<string>, i: number, value: string): Triple<string> {
  const copy: Triple<string> = [...t]
  copy[i] = value
  return copy
}

export function CircuitForm({ form, errors, onChange }: Props) {
  const neutralAllowed = form.srcConn === 'Y' && form.loadConn === 'Y'
  const srcLabels = form.srcConn === 'Y' ? ['Van', 'Vbn', 'Vcn'] : ['Vab', 'Vbc', 'Vca']
  const loadLabels = form.loadConn === 'Y' ? ['ZA', 'ZB', 'ZC'] : ['ZAB', 'ZBC', 'ZCA']
  const refName = form.srcConn === 'D' || form.srcRef === 'line' ? 'Vab' : 'Van'

  return (
    <form className="circuit-form" onSubmit={(e) => e.preventDefault()}>
      <fieldset>
        <legend>
          <span className="step-badge">1</span> Gerador
        </legend>
        <Segmented
          label="Ligação"
          value={form.srcConn}
          options={CONNECTIONS}
          onChange={(srcConn) => onChange({ srcConn })}
        />
        <Segmented
          label="Tensões"
          value={form.srcBalanced ? 'yes' : 'no'}
          options={BALANCE}
          onChange={(v) => onChange({ srcBalanced: v === 'yes' })}
        />
        {form.srcBalanced ? (
          <>
            {form.srcConn === 'Y' && (
              <Segmented
                label="O valor informado é a tensão de"
                value={form.srcRef}
                options={[
                  { value: 'phase', label: 'Fase (Van)' },
                  { value: 'line', label: 'Linha (Vab)' },
                ]}
                onChange={(srcRef) => onChange({ srcRef })}
              />
            )}
            <div className="row">
              <TextField
                label={`Módulo de ${refName}`}
                value={form.srcMag}
                unit="V"
                inputMode="decimal"
                error={errors.srcMag}
                onChange={(srcMag) => onChange({ srcMag })}
              />
              <TextField
                label={`Ângulo de ${refName}`}
                value={form.srcAngle}
                unit="°"
                inputMode="decimal"
                error={errors.srcAngle}
                onChange={(srcAngle) => onChange({ srcAngle })}
              />
            </div>
            <Segmented
              label="Sequência de fases"
              value={form.sequence}
              options={[
                { value: 'ABC', label: 'Positiva (ABC)' },
                { value: 'ACB', label: 'Negativa (ACB)' },
              ]}
              onChange={(sequence) => onChange({ sequence })}
            />
          </>
        ) : (
          <>
            <p className="form-note">
              {form.srcConn === 'Y'
                ? 'Digite as três tensões de fase.'
                : 'Digite as três tensões de linha. Elas precisam somar zero.'}
            </p>
            <div className="row three">
              {srcLabels.map((lbl, i) => (
                <ComplexField
                  key={lbl}
                  label={lbl}
                  value={form.srcPhasors[i]}
                  unit="V"
                  error={errors[`srcPhasor${i}`]}
                  onChange={(v) => onChange({ srcPhasors: setTriple(form.srcPhasors, i, v) })}
                />
              ))}
            </div>
          </>
        )}
      </fieldset>

      <fieldset>
        <legend>
          <span className="step-badge">2</span> Linha
        </legend>
        <ComplexField
          label="Impedância de cada condutor (ZL)"
          value={form.zLine}
          unit="Ω"
          error={errors.zLine}
          onChange={(zLine) => onChange({ zLine })}
        />
        <Checkbox
          label="Fio neutro"
          checked={neutralAllowed && form.neutral}
          disabled={!neutralAllowed}
          note={neutralAllowed ? undefined : 'Só existe quando gerador e carga estão em Y.'}
          onChange={(neutral) => onChange({ neutral })}
        />
        {neutralAllowed && form.neutral && (
          <ComplexField
            label="Impedância do neutro (ZN)"
            value={form.zNeutral}
            unit="Ω"
            error={errors.zNeutral}
            onChange={(zNeutral) => onChange({ zNeutral })}
          />
        )}
      </fieldset>

      <fieldset>
        <legend>
          <span className="step-badge">3</span> Carga
        </legend>
        <Segmented
          label="Ligação"
          value={form.loadConn}
          options={CONNECTIONS}
          onChange={(loadConn) => onChange({ loadConn })}
        />
        <Segmented
          label="Impedâncias"
          value={form.loadBalanced ? 'yes' : 'no'}
          options={BALANCE}
          onChange={(v) => onChange({ loadBalanced: v === 'yes' })}
        />
        {form.loadBalanced ? (
          <ComplexField
            label={form.loadConn === 'Y' ? 'Impedância por fase (ZY)' : 'Impedância por fase (ZΔ)'}
            value={form.zLoad}
            unit="Ω"
            error={errors.zLoad}
            onChange={(zLoad) => onChange({ zLoad })}
          />
        ) : (
          <div className="row three">
            {loadLabels.map((lbl, i) => (
              <ComplexField
                key={lbl}
                label={lbl}
                value={form.zLoads[i]}
                unit="Ω"
                error={errors[`zLoad${i}`]}
                onChange={(v) => onChange({ zLoads: setTriple(form.zLoads, i, v) })}
              />
            ))}
          </div>
        )}
      </fieldset>
      <p className="form-note">
        Números complexos: <code>8+6j</code>, <code>3-j4</code>, <code>10∠36.87</code> ou{' '}
        <code>10&lt;36.87</code>. Tensões e correntes em valores eficazes (RMS).
      </p>
    </form>
  )
}
