import { Complex } from './engine/complex'
import { parseComplex } from './engine/format'
import type { CircuitInput, Connection, Sequence, Triple } from './engine/types'

/** Estado do formulário: tudo como texto, do jeito que o usuário digita. */
export interface FormState {
  srcConn: Connection
  srcBalanced: boolean
  srcMag: string
  srcRef: 'phase' | 'line'
  srcAngle: string
  sequence: Sequence
  srcPhasors: Triple<string>
  zLine: string
  neutral: boolean
  zNeutral: string
  loadConn: Connection
  loadBalanced: boolean
  zLoad: string
  zLoads: Triple<string>
}

export const DEFAULT_FORM: FormState = {
  srcConn: 'Y',
  srcBalanced: true,
  srcMag: '127',
  srcRef: 'phase',
  srcAngle: '0',
  sequence: 'ABC',
  srcPhasors: ['127∠0', '127∠-120', '127∠120'],
  zLine: '0',
  neutral: false,
  zNeutral: '0',
  loadConn: 'Y',
  loadBalanced: true,
  zLoad: '8+6j',
  zLoads: ['10+5j', '8-6j', '15'],
}

export interface Preset {
  name: string
  description: string
  form: FormState
}

export const PRESETS: Preset[] = [
  {
    name: 'Y-Y equilibrado',
    description: '127 V de fase, carga 8 + j6 Ω',
    form: DEFAULT_FORM,
  },
  {
    name: 'Y-Δ com linha',
    description: '220 V de linha, linha 1 + j2 Ω, carga Δ 30 + j15 Ω',
    form: {
      ...DEFAULT_FORM,
      srcRef: 'line',
      srcMag: '220',
      srcAngle: '30',
      zLine: '1+2j',
      loadConn: 'D',
      zLoad: '30+15j',
    },
  },
  {
    name: 'Y-Y desequilibrado sem neutro',
    description: 'Deslocamento do neutro por Millman',
    form: { ...DEFAULT_FORM, loadBalanced: false, zLoads: ['10', '20', '20'], srcMag: '100' },
  },
  {
    name: 'Y-Y desequilibrado com neutro',
    description: 'Neutro com impedância 0,5 + j0,5 Ω',
    form: {
      ...DEFAULT_FORM,
      loadBalanced: false,
      neutral: true,
      zNeutral: '0.5+0.5j',
      zLoads: ['10+5j', '8-6j', '15'],
    },
  },
  {
    name: 'Δ-Δ desequilibrado',
    description: 'Gerador Δ 380 V, carga com R, L e C',
    form: {
      ...DEFAULT_FORM,
      srcConn: 'D',
      srcMag: '380',
      srcAngle: '0',
      loadConn: 'D',
      loadBalanced: false,
      zLoads: ['40+30j', '50', '25-20j'],
    },
  },
]

export type FieldErrors = Partial<Record<string, string>>

const INVALID = 'Valor inválido. Exemplos: 8+6j, 10∠36.87, -j5'

/** Converte o formulário em entrada do motor, ou devolve os campos com erro. */
export function toInput(form: FormState): { input: CircuitInput | null; errors: FieldErrors } {
  const errors: FieldErrors = {}

  const complexField = (key: string, text: string): Complex => {
    const z = parseComplex(text)
    if (!z) errors[key] = INVALID
    return z ?? Complex.ZERO
  }
  const realField = (key: string, text: string): number => {
    const n = Number(text.replace(',', '.').replace('°', '').trim())
    if (text.trim() === '' || !Number.isFinite(n)) {
      errors[key] = 'Digite um número.'
      return 0
    }
    return n
  }

  let magnitude = 0
  let angleDeg = 0
  let phasors: Triple<Complex> = [Complex.ZERO, Complex.ZERO, Complex.ZERO]
  if (form.srcBalanced) {
    magnitude = realField('srcMag', form.srcMag)
    if (!errors.srcMag && magnitude <= 0) errors.srcMag = 'O módulo precisa ser maior que zero.'
    angleDeg = realField('srcAngle', form.srcAngle)
  } else {
    phasors = form.srcPhasors.map((t, i) => complexField(`srcPhasor${i}`, t)) as Triple<Complex>
  }

  const zLine = complexField('zLine', form.zLine)
  const neutralAllowed = form.srcConn === 'Y' && form.loadConn === 'Y'
  const zNeutral =
    neutralAllowed && form.neutral ? complexField('zNeutral', form.zNeutral) : Complex.ZERO

  let z = Complex.ZERO
  let zs: Triple<Complex> = [Complex.ZERO, Complex.ZERO, Complex.ZERO]
  if (form.loadBalanced) {
    z = complexField('zLoad', form.zLoad)
  } else {
    zs = form.zLoads.map((t, i) => complexField(`zLoad${i}`, t)) as Triple<Complex>
  }

  if (Object.keys(errors).length > 0) return { input: null, errors }

  return {
    errors,
    input: {
      source: {
        connection: form.srcConn,
        balanced: form.srcBalanced,
        magnitude,
        reference: form.srcRef,
        angleDeg,
        sequence: form.sequence,
        phasors,
      },
      line: { z: zLine, neutral: neutralAllowed && form.neutral, zNeutral },
      load: { connection: form.loadConn, balanced: form.loadBalanced, z, zs },
    },
  }
}
