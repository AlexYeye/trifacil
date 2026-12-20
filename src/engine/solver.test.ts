import { describe, expect, it } from 'vitest'
import { Complex } from './complex'
import { parseComplex } from './format'
import { CircuitError, deltaToWye, solve } from './solver'
import type { CircuitInput, LineInput, LoadInput, SourceInput, Triple } from './types'

const c = (re: number, im = 0) => new Complex(re, im)
const polar = (m: number, a: number) => Complex.fromPolar(m, a)

/** Confere módulo e ângulo de um fasor com tolerância de arredondamento de livro. */
function expectPhasor(z: Complex, mag: number, angle: number, magTol = 0.01, angTol = 0.01) {
  expect(Math.abs(z.abs() - mag)).toBeLessThan(magTol)
  if (mag > 1e-9) {
    let diff = z.angleDeg() - angle
    diff = ((diff + 540) % 360) - 180
    expect(Math.abs(diff)).toBeLessThan(angTol)
  }
}

function expectComplex(z: Complex, expected: Complex, tol = 1e-6) {
  expect(z.sub(expected).abs()).toBeLessThan(tol)
}

const zeroTriple: Triple<Complex> = [c(0), c(0), c(0)]

function balancedY(magnitude: number, angleDeg = 0, reference: 'phase' | 'line' = 'phase'): SourceInput {
  return { connection: 'Y', balanced: true, magnitude, reference, angleDeg, sequence: 'ABC', phasors: zeroTriple }
}

const idealLine: LineInput = { z: c(0), neutral: false, zNeutral: c(0) }

function balancedLoad(connection: 'Y' | 'D', z: Complex): LoadInput {
  return { connection, balanced: true, z, zs: zeroTriple }
}

function unbalancedLoad(connection: 'Y' | 'D', zs: Triple<Complex>): LoadInput {
  return { connection, balanced: false, z: c(0), zs }
}

describe('parseComplex', () => {
  it.each([
    ['5', c(5)],
    ['-2.5', c(-2.5)],
    ['3+4j', c(3, 4)],
    ['3 - 4i', c(3, -4)],
    ['3-j4', c(3, -4)],
    ['j5', c(0, 5)],
    ['-4j', c(0, -4)],
    ['-j', c(0, -1)],
    ['2,5+1,5j', c(2.5, 1.5)],
    ['1e3+2e2j', c(1000, 200)],
  ])('lê "%s" na forma retangular', (text, expected) => {
    expectComplex(parseComplex(text)!, expected)
  })

  it.each([
    ['10∠90', c(0, 10)],
    ['10<90', c(0, 10)],
    ['10 ∠ -90°', c(0, -10)],
    ['10@180', c(-10, 0)],
  ])('lê "%s" na forma polar', (text, expected) => {
    expectComplex(parseComplex(text)!, expected)
  })

  it.each(['', 'abc', '3+', '3++4j', '10∠', '1∠2∠3', 'j j'])('rejeita "%s"', (text) => {
    expect(parseComplex(text)).toBeNull()
  })
})

describe('deltaToWye', () => {
  it('Δ equilibrado vira Y com um terço da impedância', () => {
    const zY = deltaToWye([c(12, 9), c(12, 9), c(12, 9)])
    zY.forEach((z) => expectComplex(z, c(4, 3)))
  })

  it('Δ desequilibrado resistivo', () => {
    // ZAB=10, ZBC=20, ZCA=30 → soma 60; ZA=10·30/60=5, ZB=10·20/60=3,33, ZC=20·30/60=10
    const [za, zb, zc] = deltaToWye([c(10), c(20), c(30)])
    expectComplex(za, c(5))
    expectComplex(zb, c(10 / 3))
    expectComplex(zc, c(10))
  })
})

describe('gerador', () => {
  it('Y equilibrado em sequência positiva: Vab = √3·Van∠30°', () => {
    const sol = solve({ source: balancedY(120), line: idealLine, load: balancedLoad('Y', c(3, 4)) })
    expectPhasor(sol.source.phase[1], 120, -120)
    expectPhasor(sol.source.phase[2], 120, 120)
    expectPhasor(sol.source.line[0], 120 * Math.sqrt(3), 30)
  })

  it('Y equilibrado em sequência negativa: Vab = √3·Van∠−30°', () => {
    const source: SourceInput = { ...balancedY(120), sequence: 'ACB' }
    const sol = solve({ source, line: idealLine, load: balancedLoad('Y', c(3, 4)) })
    expectPhasor(sol.source.phase[1], 120, 120)
    expectPhasor(sol.source.line[0], 120 * Math.sqrt(3), -30)
  })

  it('aceita a tensão de linha como referência', () => {
    const sol = solve({
      source: balancedY(220, 30, 'line'),
      line: idealLine,
      load: balancedLoad('Y', c(10)),
    })
    expectPhasor(sol.source.phase[0], 220 / Math.sqrt(3), 0)
  })

  it('Δ desequilibrado: o Y equivalente reproduz as tensões de linha', () => {
    const vab = polar(220, 0)
    const vbc = polar(200, -110)
    const vD: Triple<Complex> = [vab, vbc, vab.add(vbc).neg()] // fecha a malha
    const source: SourceInput = {
      connection: 'D',
      balanced: false,
      magnitude: 0,
      reference: 'line',
      angleDeg: 0,
      sequence: 'ABC',
      phasors: vD,
    }
    const sol = solve({ source, line: idealLine, load: balancedLoad('Y', c(10)) })
    const [va, vb, vc] = sol.source.phase
    expectComplex(va.sub(vb), vD[0])
    expectComplex(vb.sub(vc), vD[1])
    expectComplex(vc.sub(va), vD[2])
  })

  it('rejeita Δ cujas tensões de linha não somam zero', () => {
    const source: SourceInput = {
      connection: 'D',
      balanced: false,
      magnitude: 0,
      reference: 'line',
      angleDeg: 0,
      sequence: 'ABC',
      phasors: [polar(220, 0), polar(220, -120), polar(100, 120)],
    }
    expect(() => solve({ source, line: idealLine, load: balancedLoad('Y', c(10)) })).toThrow(CircuitError)
  })
})

describe('Y-Y equilibrado', () => {
  // Van = 120∠0 V, Z = 3 + j4 = 5∠53,13° Ω → I = 24∠−53,13° A
  const sol = solve({ source: balancedY(120), line: idealLine, load: balancedLoad('Y', c(3, 4)) })

  it('correntes de linha', () => {
    expectPhasor(sol.lineCurrents[0], 24, -53.13)
    expectPhasor(sol.lineCurrents[1], 24, -173.13)
    expectPhasor(sol.lineCurrents[2], 24, 66.87)
  })

  it('potências: P = 3·I²R e Q = 3·I²X', () => {
    expect(sol.power.load.p).toBeCloseTo(3 * 24 ** 2 * 3, 6)
    expect(sol.power.load.q).toBeCloseTo(3 * 24 ** 2 * 4, 6)
    expect(sol.power.load.pf).toBeCloseTo(0.6, 6)
    expect(sol.power.load.pfType).toBe('indutivo')
  })

  it('reconhece o circuito como equilibrado e sem deslocamento de neutro', () => {
    expect(sol.balanced).toBe(true)
    expect(sol.neutralDisplacement!.abs()).toBeLessThan(1e-9)
  })
})

describe('Y-Δ equilibrado', () => {
  // ZΔ = 12 + j9 = 15∠36,87° → ZY = 4 + j3 = 5∠36,87°; Ia = 120/5 = 24∠−36,87°
  const sol = solve({ source: balancedY(120), line: idealLine, load: balancedLoad('D', c(12, 9)) })

  it('corrente de linha é √3 vezes a de fase, atrasada 30°', () => {
    expectPhasor(sol.lineCurrents[0], 24, -36.87)
    expectPhasor(sol.load.phaseCurrents[0], 24 / Math.sqrt(3), -6.87)
  })

  it('cada fase do Δ recebe a tensão de linha', () => {
    expectComplex(sol.load.phaseVoltages[0], sol.source.line[0])
  })
})

describe('linha com impedância', () => {
  // Van = 100∠0, ZL = 1 + j1, Z = 9 + j9 → Z' = 10 + j10 = 14,14∠45° → I = 7,071∠−45°
  const sol = solve({
    source: balancedY(100),
    line: { z: c(1, 1), neutral: false, zNeutral: c(0) },
    load: balancedLoad('Y', c(9, 9)),
  })

  it('correntes e tensão na carga', () => {
    expectPhasor(sol.lineCurrents[0], 100 / Math.sqrt(200), -45)
    expectPhasor(sol.load.phaseVoltages[0], 90, 0)
  })

  it('balanço de potência: gerador = carga + perdas', () => {
    const lossP = 3 * (100 / Math.sqrt(200)) ** 2 * 1
    expect(sol.power.lineLosses!.p).toBeCloseTo(lossP, 6)
    expectComplex(sol.power.source.s, sol.power.load.s.add(sol.power.lineLosses!.s), 1e-6)
  })
})

describe('Y-Y desequilibrado', () => {
  const zs: Triple<Complex> = [c(10), c(20), c(20)]

  it('sem neutro (resolvido à mão por Millman)', () => {
    // VN = (100/10 + Vb/20 + Vc/20) / (1/10 + 1/20 + 1/20); como Vb + Vc = −Va, VN = 5/0,2 = 25∠0
    const sol = solve({ source: balancedY(100), line: idealLine, load: unbalancedLoad('Y', zs) })
    expect(sol.balanced).toBe(false)
    expectComplex(sol.neutralDisplacement!, c(25))
    expectComplex(sol.lineCurrents[0], c(7.5))
    expectComplex(Complex.sum(sol.lineCurrents), c(0))
    expect(sol.neutralCurrent).toBeNull()
  })

  it('com neutro ideal, cada fase é independente', () => {
    const sol = solve({
      source: balancedY(100),
      line: { z: c(0), neutral: true, zNeutral: c(0) },
      load: unbalancedLoad('Y', zs),
    })
    expectComplex(sol.lineCurrents[0], c(10))
    expectPhasor(sol.lineCurrents[1], 5, -120)
    expectPhasor(sol.lineCurrents[2], 5, 120)
    // In = 10 + 5∠−120 + 5∠120 = 10 − 5 = 5∠0
    expectComplex(sol.neutralCurrent!, c(5))
  })

  it('com neutro de impedância Zn: VNn = Zn·In e balanço de potência', () => {
    const sol = solve({
      source: balancedY(127),
      line: { z: c(0.5, 0.3), neutral: true, zNeutral: c(2, 1) },
      load: unbalancedLoad('Y', [c(10, 5), c(8, -6), c(15)]),
    })
    expectComplex(sol.neutralDisplacement!, sol.neutralCurrent!.mul(c(2, 1)), 1e-9)
    const losses = sol.power.load.s.add(sol.power.lineLosses!.s).add(sol.power.neutralLosses!.s)
    expectComplex(sol.power.source.s, losses, 1e-6)
  })
})

describe('Δ desequilibrado', () => {
  const zD: Triple<Complex> = [c(10, 5), c(8, -6), c(20)]

  it('sem impedância de linha: bate com o cálculo direto IAB = VAB/ZAB', () => {
    const sol = solve({ source: balancedY(127), line: idealLine, load: unbalancedLoad('D', zD) })
    const vLine = sol.source.line
    const iD = vLine.map((v, i) => v.div(zD[i]))
    expectComplex(sol.load.phaseCurrents[0], iD[0], 1e-9)
    // KCL no terminal A: Ia = IAB − ICA (confirma o método Δ→Y + Millman)
    expectComplex(sol.lineCurrents[0], iD[0].sub(iD[2]), 1e-9)
    expectComplex(sol.lineCurrents[1], iD[1].sub(iD[0]), 1e-9)
    expectComplex(sol.lineCurrents[2], iD[2].sub(iD[1]), 1e-9)
  })

  it('com impedância de linha: KCL nos terminais e balanço de potência', () => {
    const sol = solve({
      source: balancedY(127),
      line: { z: c(1, 2), neutral: false, zNeutral: c(0) },
      load: unbalancedLoad('D', zD),
    })
    const iD = sol.load.phaseCurrents
    expectComplex(sol.lineCurrents[0], iD[0].sub(iD[2]), 1e-9)
    expectComplex(Complex.sum(sol.lineCurrents), c(0), 1e-9)
    expectComplex(sol.power.source.s, sol.power.load.s.add(sol.power.lineLosses!.s), 1e-6)
  })
})

describe('validação', () => {
  it('recusa impedância de carga zero', () => {
    const input: CircuitInput = {
      source: balancedY(100),
      line: idealLine,
      load: unbalancedLoad('Y', [c(10), c(0), c(10)]),
    }
    expect(() => solve(input)).toThrow(CircuitError)
  })

  it('recusa Δ ressonante sem Y equivalente', () => {
    // j10 + (−j5) + (−j5) = 0
    const input: CircuitInput = {
      source: balancedY(100),
      line: idealLine,
      load: unbalancedLoad('D', [c(0, 10), c(0, -5), c(0, -5)]),
    }
    expect(() => solve(input)).toThrow(CircuitError)
  })

  it('ignora o neutro quando uma das ligações é Δ', () => {
    const sol = solve({
      source: balancedY(100),
      line: { z: c(0), neutral: true, zNeutral: c(0) },
      load: unbalancedLoad('D', [c(10), c(20), c(30)]),
    })
    expect(sol.neutralCurrent).toBeNull()
  })
})
