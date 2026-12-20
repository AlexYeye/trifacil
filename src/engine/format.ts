import { Complex } from './complex'

/**
 * Lê um número complexo digitado pelo usuário. Aceita:
 *   polar:       "10∠30", "10<30", "10 ∠ -36.87°", "10@30"
 *   retangular:  "3+4j", "3 - 4i", "j5", "-4j", "5"
 * Vírgula decimal também é aceita ("2,5+1,2j").
 * Devolve null se o texto não for um número válido.
 */
export function parseComplex(input: string): Complex | null {
  const text = input
    .trim()
    .replace(/,/g, '.')
    .replace(/°|º/g, '')
    .replace(/\s+/g, '')
    .toLowerCase()
  if (text === '') return null

  const polar = text.split(/∠|<|@/)
  if (polar.length === 2) {
    const mag = toNumber(polar[0])
    const ang = toNumber(polar[1])
    if (mag === null || ang === null) return null
    return Complex.fromPolar(mag, ang)
  }
  if (polar.length > 2) return null

  return parseRectangular(text)
}

const NUM = String.raw`(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?`

function parseRectangular(text: string): Complex | null {
  // Número real puro
  const real = toNumber(text)
  if (real !== null) return new Complex(real, 0)

  // Somente imaginário: "4j", "-j4", "j", "-2.5i"
  const imagOnly = new RegExp(`^([+-]?)(?:(${NUM})?[ij]|[ij](${NUM})?)$`).exec(text)
  if (imagOnly) {
    const sign = imagOnly[1] === '-' ? -1 : 1
    const value = Number(imagOnly[2] ?? imagOnly[3] ?? 1)
    return new Complex(0, sign * value)
  }

  // Real + imaginário: "3+4j", "3-j4", "-2+j"
  const full = new RegExp(`^([+-]?${NUM})([+-])(?:(${NUM})?[ij]|[ij](${NUM})?)$`).exec(text)
  if (full) {
    const re = Number(full[1])
    const sign = full[2] === '-' ? -1 : 1
    const im = Number(full[3] ?? full[4] ?? 1)
    return new Complex(re, sign * im)
  }
  return null
}

function toNumber(text: string): number | null {
  if (!new RegExp(`^[+-]?${NUM}$`).test(text)) return null
  const n = Number(text)
  return Number.isFinite(n) ? n : null
}

/** Arredonda e evita "-0" na exibição. */
export function fmt(value: number, decimals = 2): string {
  const rounded = Number(value.toFixed(decimals))
  return (Object.is(rounded, -0) ? 0 : rounded).toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

/** Ângulo exibido; quando o módulo é ~0 o ângulo não tem significado. */
function displayAngle(z: Complex): number {
  return z.abs() < 1e-9 ? 0 : z.angleDeg()
}

export function formatPolar(z: Complex, decimals = 2): string {
  return `${fmt(z.abs(), decimals)} ∠ ${fmt(displayAngle(z), decimals)}°`
}

export function formatRect(z: Complex, decimals = 2): string {
  const sign = z.im < 0 && Math.abs(z.im) >= 0.5 * 10 ** -decimals ? '−' : '+'
  return `${fmt(z.re, decimals)} ${sign} j${fmt(Math.abs(z.im), decimals)}`
}

/* ---------- Versões em LaTeX, para o passo a passo ---------- */

/**
 * Número no formato brasileiro para o KaTeX: vírgula decimal entre chaves
 * (senão ganha espaço extra) e espaço fino no separador de milhar.
 */
export function latexNumber(value: number, decimals = 2): string {
  return fmt(value, decimals).replace(',', '{,}').replace(/\./g, '\\,')
}

export function latexPolar(z: Complex, decimals = 2): string {
  return `${latexNumber(z.abs(), decimals)}\\angle ${latexNumber(displayAngle(z), decimals)}^\\circ`
}

export function latexRect(z: Complex, decimals = 2): string {
  const sign = z.im < 0 && Math.abs(z.im) >= 0.5 * 10 ** -decimals ? '-' : '+'
  return `${latexNumber(z.re, decimals)} ${sign} j${latexNumber(Math.abs(z.im), decimals)}`
}
