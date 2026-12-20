/**
 * Número complexo imutável, usado para representar fasores e impedâncias.
 * Todas as operações devolvem um novo número; nada é alterado no lugar.
 */
export class Complex {
  readonly re: number
  readonly im: number

  constructor(re: number, im = 0) {
    this.re = re
    this.im = im
  }

  static readonly ZERO = new Complex(0, 0)
  static readonly ONE = new Complex(1, 0)

  /** Cria um complexo a partir do módulo e do ângulo em graus. */
  static fromPolar(magnitude: number, angleDeg: number): Complex {
    const rad = (angleDeg * Math.PI) / 180
    return new Complex(magnitude * Math.cos(rad), magnitude * Math.sin(rad))
  }

  add(other: Complex): Complex {
    return new Complex(this.re + other.re, this.im + other.im)
  }

  sub(other: Complex): Complex {
    return new Complex(this.re - other.re, this.im - other.im)
  }

  mul(other: Complex): Complex {
    return new Complex(
      this.re * other.re - this.im * other.im,
      this.re * other.im + this.im * other.re,
    )
  }

  div(other: Complex): Complex {
    const den = other.re * other.re + other.im * other.im
    if (den === 0) throw new DivisionByZeroError()
    return new Complex(
      (this.re * other.re + this.im * other.im) / den,
      (this.im * other.re - this.re * other.im) / den,
    )
  }

  scale(factor: number): Complex {
    return new Complex(this.re * factor, this.im * factor)
  }

  conj(): Complex {
    return new Complex(this.re, -this.im)
  }

  inverse(): Complex {
    return Complex.ONE.div(this)
  }

  neg(): Complex {
    return new Complex(-this.re, -this.im)
  }

  abs(): number {
    return Math.hypot(this.re, this.im)
  }

  /** Ângulo em graus, no intervalo (-180, 180]. */
  angleDeg(): number {
    return (Math.atan2(this.im, this.re) * 180) / Math.PI
  }

  isZero(tolerance = 1e-12): boolean {
    return this.abs() <= tolerance
  }

  equals(other: Complex, tolerance = 1e-9): boolean {
    return this.sub(other).abs() <= tolerance
  }

  static sum(values: Complex[]): Complex {
    return values.reduce((acc, v) => acc.add(v), Complex.ZERO)
  }
}

export class DivisionByZeroError extends Error {
  constructor() {
    super('Divisão por zero')
    this.name = 'DivisionByZeroError'
  }
}
