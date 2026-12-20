import { useId } from 'react'
import { parseComplex, formatPolar, formatRect } from '../engine/format'

interface SegmentedProps<T extends string> {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}

/** Grupo de botões em que só um fica selecionado. */
export function Segmented<T extends string>({ label, value, options, onChange }: SegmentedProps<T>) {
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <div className="segmented" role="radiogroup" aria-label={label}>
        {options.map((opt) => (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={value === opt.value}
            className={value === opt.value ? 'active' : ''}
            onClick={() => onChange(opt.value)}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  )
}

interface TextFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  unit?: string
  error?: string
  hint?: string
  inputMode?: 'decimal' | 'text'
}

export function TextField({ label, value, onChange, unit, error, hint, inputMode = 'text' }: TextFieldProps) {
  const id = useId()
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <div className={`input-wrap${error ? ' has-error' : ''}`}>
        <input
          id={id}
          value={value}
          inputMode={inputMode}
          spellCheck={false}
          autoComplete="off"
          aria-invalid={Boolean(error)}
          aria-describedby={`${id}-hint`}
          onChange={(e) => onChange(e.target.value)}
        />
        {unit && <span className="unit">{unit}</span>}
      </div>
      <span id={`${id}-hint`} className={error ? 'field-error' : 'field-hint'}>
        {error ?? hint ?? '\u00a0'}
      </span>
    </div>
  )
}

/** Campo para número complexo: mostra a leitura nas duas formas enquanto o usuário digita. */
export function ComplexField(props: Omit<TextFieldProps, 'hint'>) {
  const z = parseComplex(props.value)
  const hint = z ? `${formatRect(z)}  =  ${formatPolar(z)}` : undefined
  return <TextField {...props} hint={hint} />
}

interface CheckboxProps {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
  note?: string
}

export function Checkbox({ label, checked, onChange, disabled, note }: CheckboxProps) {
  return (
    <label className={`checkbox${disabled ? ' disabled' : ''}`}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>
        {label}
        {note && <small>{note}</small>}
      </span>
    </label>
  )
}
