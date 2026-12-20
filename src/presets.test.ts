import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { solve } from './engine/solver'
import { PRESETS, toInput } from './state'

describe('exemplos da tela inicial', () => {
  it.each(PRESETS.map((p) => [p.name, p] as const))('"%s" resolve e o passo a passo é LaTeX válido', (_, preset) => {
    const { input, errors } = toInput(preset.form)
    expect(errors).toEqual({})
    const solution = solve(input!)
    expect(solution.steps.length).toBeGreaterThan(3)
    for (const step of solution.steps) {
      for (const eq of step.equations) {
        expect(() => katex.renderToString(eq, { throwOnError: true }), eq).not.toThrow()
      }
    }
  })
})
