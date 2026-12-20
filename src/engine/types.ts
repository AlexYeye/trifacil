import type { Complex } from './complex'

/** Ligação: estrela (Y) ou triângulo/delta (D). */
export type Connection = 'Y' | 'D'

/** Sequência de fases: positiva (ABC) ou negativa (ACB). */
export type Sequence = 'ABC' | 'ACB'

export type Triple<T> = [T, T, T]

export interface SourceInput {
  connection: Connection
  balanced: boolean
  /** Gerador equilibrado: módulo da tensão de referência (valor eficaz). */
  magnitude: number
  /**
   * Gerador equilibrado: a tensão informada é de fase (Van) ou de linha (Vab).
   * Em Δ a tensão de fase é a própria tensão de linha.
   */
  reference: 'phase' | 'line'
  /** Gerador equilibrado: ângulo da tensão de referência, em graus. */
  angleDeg: number
  sequence: Sequence
  /**
   * Gerador desequilibrado: em Y são [Van, Vbn, Vcn]; em Δ são [Vab, Vbc, Vca].
   */
  phasors: Triple<Complex>
}

export interface LineInput {
  /** Impedância de cada condutor de linha (0 = linha ideal). */
  z: Complex
  /** Fio neutro ligando o centro do gerador ao centro da carga (só em Y-Y). */
  neutral: boolean
  /** Impedância do fio neutro (0 = neutro ideal). */
  zNeutral: Complex
}

export interface LoadInput {
  connection: Connection
  balanced: boolean
  /** Carga equilibrada: impedância de cada fase. */
  z: Complex
  /** Carga desequilibrada: em Y são [ZA, ZB, ZC]; em Δ são [ZAB, ZBC, ZCA]. */
  zs: Triple<Complex>
}

export interface CircuitInput {
  source: SourceInput
  line: LineInput
  load: LoadInput
}

export interface PowerSummary {
  /** Potência complexa S = P + jQ (VA). */
  s: Complex
  /** Potência ativa (W). */
  p: number
  /** Potência reativa (var). */
  q: number
  /** Potência aparente (VA). */
  apparent: number
  /** Fator de potência (0 a 1). */
  pf: number
  /** Indutivo (atrasado), capacitivo (adiantado) ou unitário. */
  pfType: 'indutivo' | 'capacitivo' | 'unitário'
}

export interface Step {
  title: string
  /** Texto explicativo antes das equações. */
  text?: string
  /** Equações em LaTeX, uma por linha. */
  equations: string[]
}

export interface Solution {
  balanced: boolean
  source: {
    /** Tensões de fase do gerador (em Δ: Y equivalente). */
    phase: Triple<Complex>
    /** Tensões de linha Vab, Vbc, Vca. */
    line: Triple<Complex>
    /** true quando as tensões de fase são de um Y equivalente (gerador em Δ). */
    equivalentY: boolean
  }
  load: {
    connection: Connection
    /** Impedâncias de fase da carga como informadas. */
    z: Triple<Complex>
    /** Impedâncias da carga em Y (iguais às informadas se a carga já é Y). */
    zY: Triple<Complex>
    /** Tensões sobre cada impedância da carga (Y: VAN'…; Δ: VAB…). */
    phaseVoltages: Triple<Complex>
    /** Correntes em cada impedância da carga (Y: = correntes de linha; Δ: IAB…). */
    phaseCurrents: Triple<Complex>
    /** Tensões de linha nos terminais da carga VAB, VBC, VCA. */
    lineVoltages: Triple<Complex>
  }
  lineCurrents: Triple<Complex>
  /** Corrente no neutro (do centro da carga para o do gerador), se houver neutro. */
  neutralCurrent: Complex | null
  /** Tensão entre o centro da carga e o do gerador (só carga em Y). */
  neutralDisplacement: Complex | null
  power: {
    loadPhases: Triple<PowerSummary>
    load: PowerSummary
    lineLosses: PowerSummary | null
    neutralLosses: PowerSummary | null
    source: PowerSummary
  }
  steps: Step[]
}
