/**
 * Resolve um circuito trifásico gerador → linha → carga.
 *
 * Método (o mesmo dos livros de Circuitos 2):
 *  1. O gerador é representado pelas tensões de fase de um Y (em Δ, um Y equivalente).
 *  2. Uma carga em Δ é convertida para o Y equivalente.
 *  3. A impedância de linha fica em série com cada fase do Y.
 *  4. A tensão do centro da carga em relação ao do gerador sai do teorema de Millman
 *     (é zero se o circuito é equilibrado ou se há neutro ideal).
 *  5. Com ela saem as correntes de linha e, a partir delas, todo o resto.
 */
import { Complex, DivisionByZeroError } from './complex'
import { latexNumber, latexPolar, latexRect } from './format'
import type {
  CircuitInput,
  LoadInput,
  PowerSummary,
  Solution,
  SourceInput,
  Step,
  Triple,
} from './types'

export class CircuitError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CircuitError'
  }
}

const SQRT3 = Math.sqrt(3)
const PHASES = ['a', 'b', 'c'] as const
const LOAD_NODES = ['A', 'B', 'C'] as const
const PAIRS = ['ab', 'bc', 'ca'] as const
const LOAD_PAIRS = ['AB', 'BC', 'CA'] as const

const P = (z: Complex) => latexPolar(z)
const R = (z: Complex) => latexRect(z)

/** Operador de rotação 1∠θ. */
const rot = (deg: number) => Complex.fromPolar(1, deg)

function map3<T, U>(t: Triple<T>, fn: (v: T, i: number) => U): Triple<U> {
  return [fn(t[0], 0), fn(t[1], 1), fn(t[2], 2)]
}

/** Diferenças cíclicas: [x0 − x1, x1 − x2, x2 − x0]. */
function cyclicDiff(v: Triple<Complex>): Triple<Complex> {
  return [v[0].sub(v[1]), v[1].sub(v[2]), v[2].sub(v[0])]
}

function allEqual(v: Triple<Complex>): boolean {
  const scale = Math.max(1, ...v.map((z) => z.abs()))
  return v[1].equals(v[0], 1e-9 * scale) && v[2].equals(v[0], 1e-9 * scale)
}

/** Verifica se três fasores formam um conjunto equilibrado (qualquer sequência). */
function isBalancedSet(v: Triple<Complex>): boolean {
  const scale = Math.max(1e-12, ...v.map((z) => z.abs()))
  const tol = 1e-9 * scale
  const pos = v[1].equals(v[0].mul(rot(-120)), tol) && v[2].equals(v[0].mul(rot(120)), tol)
  const neg = v[1].equals(v[0].mul(rot(120)), tol) && v[2].equals(v[0].mul(rot(-120)), tol)
  return pos || neg
}

export function powerSummary(s: Complex): PowerSummary {
  const apparent = s.abs()
  const pf = apparent === 0 ? 1 : Math.abs(s.re) / apparent
  const tol = 1e-9 * Math.max(1, apparent)
  const pfType = Math.abs(s.im) <= tol ? 'unitário' : s.im > 0 ? 'indutivo' : 'capacitivo'
  return { s, p: s.re, q: s.im, apparent, pf, pfType }
}

/* ------------------------------------------------------------------ */
/* Gerador                                                             */
/* ------------------------------------------------------------------ */

interface SourceResult {
  phase: Triple<Complex>
  line: Triple<Complex>
  equivalentY: boolean
  steps: Step[]
}

function solveSource(src: SourceInput): SourceResult {
  const seqSign = src.sequence === 'ABC' ? 1 : -1
  const seqText =
    src.sequence === 'ABC'
      ? 'Sequência positiva (ABC): a fase b está 120° atrás de a, e a fase c 120° à frente.'
      : 'Sequência negativa (ACB): a fase b está 120° à frente de a, e a fase c 120° atrás.'

  if (src.balanced) {
    if (!(src.magnitude > 0)) throw new CircuitError('Informe um módulo de tensão maior que zero.')
    const ref = Complex.fromPolar(src.magnitude, src.angleDeg)
    // Em Δ a tensão de fase do gerador é a própria tensão de linha
    const refIsLine = src.connection === 'D' || src.reference === 'line'
    // V_ab = √3·V_an∠(±30°): o sinal acompanha a sequência
    const lineFactor = rot(30 * seqSign).scale(SQRT3)
    const va = refIsLine ? ref.div(lineFactor) : ref
    const phase: Triple<Complex> = [va, va.mul(rot(-120 * seqSign)), va.mul(rot(120 * seqSign))]
    const line = cyclicDiff(phase)
    const steps: Step[] = []

    if (src.connection === 'Y') {
      const eqs = refIsLine
        ? [
            `V_{ab} = ${P(ref)}\\ \\text{V}`,
            `V_{an} = \\dfrac{V_{ab}}{\\sqrt{3}\\angle ${30 * seqSign}^\\circ} = ${P(va)}\\ \\text{V}`,
          ]
        : [`V_{an} = ${P(va)}\\ \\text{V}`]
      eqs.push(
        `V_{bn} = V_{an}\\cdot 1\\angle ${-120 * seqSign}^\\circ = ${P(phase[1])}\\ \\text{V}`,
        `V_{cn} = V_{an}\\cdot 1\\angle ${120 * seqSign}^\\circ = ${P(phase[2])}\\ \\text{V}`,
      )
      steps.push({ title: 'Tensões de fase do gerador (Y)', text: seqText, equations: eqs })
      steps.push({
        title: 'Tensões de linha do gerador',
        text: `Em Y equilibrado, a tensão de linha é √3 vezes a de fase, deslocada ${30 * seqSign}°.`,
        equations: PAIRS.map(
          (pq, i) => `V_{${pq}} = V_{${pq[0]}n} - V_{${pq[1]}n} = ${P(line[i])}\\ \\text{V}`,
        ),
      })
    } else {
      steps.push({
        title: 'Tensões do gerador (Δ)',
        text: `${seqText} Em Δ, cada fase do gerador fica entre duas linhas, então a tensão de fase é a de linha.`,
        equations: [
          `V_{ab} = ${P(line[0])}\\ \\text{V}`,
          `V_{bc} = V_{ab}\\cdot 1\\angle ${-120 * seqSign}^\\circ = ${P(line[1])}\\ \\text{V}`,
          `V_{ca} = V_{ab}\\cdot 1\\angle ${120 * seqSign}^\\circ = ${P(line[2])}\\ \\text{V}`,
        ],
      })
      steps.push({
        title: 'Y equivalente do gerador',
        text: 'Para resolver, trocamos o gerador em Δ por um Y que produz as mesmas tensões de linha.',
        equations: [
          `V_{an} = \\dfrac{V_{ab}}{\\sqrt{3}\\angle ${30 * seqSign}^\\circ} = ${P(phase[0])}\\ \\text{V}`,
          `V_{bn} = ${P(phase[1])}\\ \\text{V}`,
          `V_{cn} = ${P(phase[2])}\\ \\text{V}`,
        ],
      })
    }
    return { phase, line, equivalentY: src.connection === 'D', steps }
  }

  // Gerador desequilibrado
  const v = src.phasors
  if (src.connection === 'Y') {
    const line = cyclicDiff(v)
    return {
      phase: v,
      line,
      equivalentY: false,
      steps: [
        {
          title: 'Tensões de fase do gerador (Y)',
          equations: PHASES.map((p, i) => `V_{${p}n} = ${P(v[i])}\\ \\text{V}`),
        },
        {
          title: 'Tensões de linha do gerador',
          equations: PAIRS.map(
            (pq, i) => `V_{${pq}} = V_{${pq[0]}n} - V_{${pq[1]}n} = ${P(line[i])}\\ \\text{V}`,
          ),
        },
      ],
    }
  }

  // Δ desequilibrado: as tensões de linha precisam fechar a malha (somar zero)
  const sum = Complex.sum(v)
  const scale = Math.max(...v.map((z) => z.abs()))
  if (scale === 0) throw new CircuitError('As tensões do gerador não podem ser todas zero.')
  if (sum.abs() > 0.01 * scale) {
    throw new CircuitError(
      `Num gerador em Δ, V_ab + V_bc + V_ca precisa ser zero (deu ${latexPolarPlain(sum)} V). ` +
        'Senão circularia uma corrente infinita dentro do triângulo. Confira os valores.',
    )
  }
  const phase: Triple<Complex> = [
    v[0].sub(v[2]).scale(1 / 3),
    v[1].sub(v[0]).scale(1 / 3),
    v[2].sub(v[1]).scale(1 / 3),
  ]
  return {
    phase,
    line: v,
    equivalentY: true,
    steps: [
      {
        title: 'Tensões do gerador (Δ)',
        equations: PAIRS.map((pq, i) => `V_{${pq}} = ${P(v[i])}\\ \\text{V}`),
      },
      {
        title: 'Y equivalente do gerador',
        text:
          'Trocamos o Δ por um Y com as mesmas tensões de linha. Escolhendo as fases do Y com soma zero, ' +
          'cada uma vale um terço da diferença entre as duas tensões de linha que chegam ao seu terminal.',
        equations: [
          `V_{an} = \\dfrac{V_{ab} - V_{ca}}{3} = ${P(phase[0])}\\ \\text{V}`,
          `V_{bn} = \\dfrac{V_{bc} - V_{ab}}{3} = ${P(phase[1])}\\ \\text{V}`,
          `V_{cn} = \\dfrac{V_{ca} - V_{bc}}{3} = ${P(phase[2])}\\ \\text{V}`,
        ],
      },
    ],
  }
}

function latexPolarPlain(z: Complex): string {
  return `${z.abs().toFixed(2)}∠${z.angleDeg().toFixed(2)}°`
}

/* ------------------------------------------------------------------ */
/* Carga                                                               */
/* ------------------------------------------------------------------ */

function loadImpedances(load: LoadInput): Triple<Complex> {
  const z: Triple<Complex> = load.balanced ? [load.z, load.z, load.z] : load.zs
  z.forEach((zi) => {
    if (zi.isZero()) {
      throw new CircuitError(
        'Uma impedância de carga igual a zero é um curto-circuito. Use um valor diferente de zero.',
      )
    }
  })
  return z
}

/** Converte Δ → Y. zD = [ZAB, ZBC, ZCA]; devolve [ZA, ZB, ZC]. */
export function deltaToWye(zD: Triple<Complex>): Triple<Complex> {
  const sum = Complex.sum(zD)
  if (sum.isZero(1e-12 * Math.max(...zD.map((z) => z.abs())))) {
    throw new CircuitError(
      'A soma Z_AB + Z_BC + Z_CA deu zero (ressonância entre indutores e capacitores). ' +
        'Esse Δ não tem Y equivalente finito.',
    )
  }
  const [ab, bc, ca] = zD
  return [ab.mul(ca).div(sum), ab.mul(bc).div(sum), bc.mul(ca).div(sum)]
}

/* ------------------------------------------------------------------ */
/* Solução completa                                                    */
/* ------------------------------------------------------------------ */

export function solve(input: CircuitInput): Solution {
  try {
    return solveUnchecked(input)
  } catch (err) {
    if (err instanceof DivisionByZeroError) {
      throw new CircuitError(
        'O cálculo caiu numa divisão por zero. Confira se alguma combinação de impedâncias se anula.',
      )
    }
    throw err
  }
}

function solveUnchecked(input: CircuitInput): Solution {
  const { source: srcIn, line: lineIn, load: loadIn } = input
  const steps: Step[] = []

  // 1. Gerador
  const src = solveSource(srcIn)
  steps.push(...src.steps)

  // 2. Carga (e Y equivalente, se for Δ)
  const zLoad = loadImpedances(loadIn)
  const isDeltaLoad = loadIn.connection === 'D'
  const zY = isDeltaLoad ? deltaToWye(zLoad) : zLoad
  if (isDeltaLoad) {
    steps.push(
      loadIn.balanced
        ? {
            title: 'Y equivalente da carga',
            text: 'Uma carga equilibrada em Δ equivale a um Y com um terço da impedância.',
            equations: [`Z_Y = \\dfrac{Z_\\Delta}{3} = \\dfrac{${P(zLoad[0])}}{3} = ${P(zY[0])}\\ \\Omega`],
          }
        : {
            title: 'Y equivalente da carga (Δ → Y)',
            text: 'Cada impedância do Y é o produto das duas impedâncias do Δ ligadas àquele terminal, dividido pela soma das três.',
            equations: [
              `\\Sigma Z = Z_{AB} + Z_{BC} + Z_{CA} = ${P(Complex.sum(zLoad))}\\ \\Omega`,
              `Z_A = \\dfrac{Z_{AB}\\,Z_{CA}}{\\Sigma Z} = ${P(zY[0])}\\ \\Omega`,
              `Z_B = \\dfrac{Z_{AB}\\,Z_{BC}}{\\Sigma Z} = ${P(zY[1])}\\ \\Omega`,
              `Z_C = \\dfrac{Z_{BC}\\,Z_{CA}}{\\Sigma Z} = ${P(zY[2])}\\ \\Omega`,
            ],
          },
    )
  }

  // 3. Linha em série com cada fase
  const hasLineZ = !lineIn.z.isZero()
  const zTotal = map3(zY, (z) => z.add(lineIn.z))
  if (hasLineZ) {
    steps.push({
      title: 'Impedância total de cada fase',
      text: 'A impedância da linha fica em série com cada fase da carga em Y.',
      equations: LOAD_NODES.map(
        (n, i) => `Z'_{${n}} = Z_L + Z_{${n}} = (${R(lineIn.z)}) + (${R(zY[i])}) = ${P(zTotal[i])}\\ \\Omega`,
      ),
    })
  }
  const zSym = (i: number) => (hasLineZ ? `Z'_{${LOAD_NODES[i]}}` : `Z_{${LOAD_NODES[i]}}`)
  zTotal.forEach((z) => {
    if (z.isZero()) {
      throw new CircuitError('A impedância total de uma fase deu zero (curto-circuito). Confira os valores.')
    }
  })

  // 4. Neutro
  const neutralAllowed = srcIn.connection === 'Y' && loadIn.connection === 'Y'
  const hasNeutral = neutralAllowed && lineIn.neutral
  const idealNeutral = hasNeutral && lineIn.zNeutral.isZero()
  const balanced = isBalancedSet(src.phase) && allEqual(zTotal)

  let vN: Complex
  if (idealNeutral) {
    vN = Complex.ZERO
    steps.push({
      title: 'Centro da carga',
      text: 'O neutro ideal liga o centro da carga ao do gerador, então as três fases ficam independentes.',
      equations: [`V_{Nn} = 0`],
    })
  } else if (balanced) {
    vN = Complex.ZERO
    steps.push({
      title: 'Centro da carga',
      text:
        'Gerador e impedâncias equilibrados: o centro da carga fica no mesmo potencial do centro do gerador. ' +
        'Basta resolver uma fase (monofásico equivalente) e girar o resultado em ±120°.',
      equations: [`V_{Nn} = 0`],
    })
  } else {
    const yTotal = map3(zTotal, (z) => z.inverse())
    const yNeutral = hasNeutral ? lineIn.zNeutral.inverse() : Complex.ZERO
    const num = Complex.sum(map3(src.phase, (v, i) => v.mul(yTotal[i])))
    const den = Complex.sum(yTotal).add(yNeutral)
    if (den.isZero(1e-12 * Math.max(...yTotal.map((y) => y.abs())))) {
      throw new CircuitError(
        'A soma das admitâncias deu zero (ressonância). O circuito não tem solução finita.',
      )
    }
    vN = num.div(den)
    const nTerm = hasNeutral ? ` + \\dfrac{1}{Z_N}` : ''
    steps.push({
      title: 'Deslocamento do neutro (Millman)',
      text: hasNeutral
        ? 'Circuito desequilibrado com neutro de impedância Z_N: o centro da carga sai do teorema de Millman.'
        : 'Circuito desequilibrado sem neutro: o centro da carga sai do teorema de Millman (as três correntes somam zero).',
      equations: [
        `V_{Nn} = \\dfrac{\\dfrac{V_{an}}{${zSym(0)}} + \\dfrac{V_{bn}}{${zSym(1)}} + \\dfrac{V_{cn}}{${zSym(2)}}}{\\dfrac{1}{${zSym(0)}} + \\dfrac{1}{${zSym(1)}} + \\dfrac{1}{${zSym(2)}}${nTerm}}`,
        `V_{Nn} = \\dfrac{${P(num)}}{${P(den)}} = ${P(vN)}\\ \\text{V}`,
      ],
    })
  }

  // 5. Correntes de linha
  const lineCurrents = map3(src.phase, (v, i) => v.sub(vN).div(zTotal[i]))
  steps.push({
    title: 'Correntes de linha',
    equations: PHASES.map((p, i) => {
      const num = vN.isZero() ? `V_{${p}n}` : `V_{${p}n} - V_{Nn}`
      return `I_${p} = \\dfrac{${num}}{${zSym(i)}} = ${P(lineCurrents[i])}\\ \\text{A}`
    }),
  })

  let neutralCurrent: Complex | null = null
  if (hasNeutral) {
    neutralCurrent = Complex.sum(lineCurrents)
    steps.push({
      title: 'Corrente no neutro',
      equations: [`I_N = I_a + I_b + I_c = ${P(neutralCurrent)}\\ \\text{A}`],
    })
  }

  // 6. Grandezas na carga
  // Potenciais dos terminais da carga em relação ao centro do gerador
  const loadNodes = map3(src.phase, (v, i) => v.sub(lineIn.z.mul(lineCurrents[i])))
  const loadLineVoltages = cyclicDiff(loadNodes)
  let phaseVoltages: Triple<Complex>
  let phaseCurrents: Triple<Complex>

  if (isDeltaLoad) {
    phaseVoltages = loadLineVoltages
    phaseCurrents = map3(phaseVoltages, (v, i) => v.div(zLoad[i]))
    const eqs: string[] = []
    if (hasLineZ) {
      eqs.push(
        ...LOAD_NODES.map(
          (n, i) => `V_{${n}n} = V_{${PHASES[i]}n} - Z_L I_${PHASES[i]} = ${P(loadNodes[i])}\\ \\text{V}`,
        ),
      )
    }
    eqs.push(
      ...LOAD_PAIRS.map((pq, i) =>
        hasLineZ
          ? `V_{${pq}} = V_{${pq[0]}n} - V_{${pq[1]}n} = ${P(phaseVoltages[i])}\\ \\text{V}`
          : `V_{${pq}} = V_{${PAIRS[i]}} = ${P(phaseVoltages[i])}\\ \\text{V}`,
      ),
    )
    steps.push({
      title: 'Tensões na carga em Δ',
      text: hasLineZ
        ? 'Descontamos a queda na linha para achar a tensão em cada terminal da carga; a tensão de cada fase do Δ é a diferença entre dois terminais.'
        : 'Sem impedância de linha, cada fase do Δ recebe diretamente a tensão de linha do gerador.',
      equations: eqs,
    })
    steps.push({
      title: 'Correntes de fase na carga em Δ',
      equations: [
        ...LOAD_PAIRS.map(
          (pq, i) => `I_{${pq}} = \\dfrac{V_{${pq}}}{Z_{${pq}}} = ${P(phaseCurrents[i])}\\ \\text{A}`,
        ),
        `\\text{Conferência: } I_a = I_{AB} - I_{CA} = ${P(phaseCurrents[0].sub(phaseCurrents[2]))}\\ \\text{A}\\ \\checkmark`,
      ],
    })
  } else {
    phaseCurrents = lineCurrents
    phaseVoltages = map3(zLoad, (z, i) => z.mul(lineCurrents[i]))
    steps.push({
      title: 'Tensões na carga em Y',
      text: 'Na carga em Y, a corrente de cada fase é a própria corrente de linha.',
      equations: [
        ...LOAD_NODES.map(
          (n, i) => `V_{${n}N} = Z_${n}\\, I_${PHASES[i]} = ${P(phaseVoltages[i])}\\ \\text{V}`,
        ),
        ...LOAD_PAIRS.map(
          (pq, i) => `V_{${pq}} = V_{${pq[0]}N} - V_{${pq[1]}N} = ${P(loadLineVoltages[i])}\\ \\text{V}`,
        ),
      ],
    })
  }

  // 7. Potências
  const loadPhasePowers = map3(phaseVoltages, (v, i) => v.mul(phaseCurrents[i].conj()))
  const loadS = Complex.sum(loadPhasePowers)
  const phaseLabel = isDeltaLoad ? LOAD_PAIRS : LOAD_NODES.map((n) => `${n}N`)
  const iLabel = isDeltaLoad ? LOAD_PAIRS.map((p) => `I_{${p}}`) : PHASES.map((p) => `I_${p}`)
  const loadPower = powerSummary(loadS)
  steps.push({
    title: 'Potência na carga',
    text: 'Potência complexa de cada fase: S = V·I*, com valores eficazes. P é a parte real e Q a imaginária.',
    equations: [
      ...phaseLabel.map(
        (lbl, i) => `S_{${i + 1}} = V_{${lbl}}\\, ${iLabel[i]}^{*} = ${R(loadPhasePowers[i])}\\ \\text{VA}`,
      ),
      `S_{\\text{carga}} = S_1 + S_2 + S_3 = ${R(loadS)}\\ \\text{VA}`,
      `|S| = ${latexNumber(loadPower.apparent)}\\ \\text{VA},\\quad \\text{fp} = \\dfrac{P}{|S|} = ${latexNumber(loadPower.pf, 4)}\\ \\text{(${loadPower.pfType})}`,
    ],
  })

  let lineLosses: PowerSummary | null = null
  if (hasLineZ) {
    const s = Complex.sum(map3(lineCurrents, (i) => lineIn.z.scale(i.abs() ** 2)))
    lineLosses = powerSummary(s)
    steps.push({
      title: 'Perdas na linha',
      equations: [
        `S_{\\text{linha}} = Z_L\\left(|I_a|^2 + |I_b|^2 + |I_c|^2\\right) = ${R(s)}\\ \\text{VA}`,
      ],
    })
  }

  let neutralLosses: PowerSummary | null = null
  if (neutralCurrent && !idealNeutral) {
    neutralLosses = powerSummary(lineIn.zNeutral.scale(neutralCurrent.abs() ** 2))
    steps.push({
      title: 'Perdas no neutro',
      equations: [`S_{\\text{neutro}} = Z_N\\,|I_N|^2 = ${R(neutralLosses.s)}\\ \\text{VA}`],
    })
  }

  const sourceS = Complex.sum(map3(src.phase, (v, i) => v.mul(lineCurrents[i].conj())))
  const sourcePower = powerSummary(sourceS)
  if (hasLineZ || neutralLosses) {
    steps.push({
      title: 'Potência fornecida pelo gerador',
      text: 'Balanço de potência: o gerador entrega o que a carga consome mais as perdas nos condutores.',
      equations: [`S_{\\text{gerador}} = \\sum V_{\\text{fase}}\\, I_{\\text{linha}}^{*} = ${R(sourceS)}\\ \\text{VA}`],
    })
  }

  return {
    balanced,
    source: { phase: src.phase, line: src.line, equivalentY: src.equivalentY },
    load: {
      connection: loadIn.connection,
      z: zLoad,
      zY,
      phaseVoltages,
      phaseCurrents,
      lineVoltages: loadLineVoltages,
    },
    lineCurrents,
    neutralCurrent,
    neutralDisplacement: isDeltaLoad ? null : vN,
    power: {
      loadPhases: map3(loadPhasePowers, powerSummary),
      load: loadPower,
      lineLosses,
      neutralLosses,
      source: sourcePower,
    },
    steps,
  }
}
