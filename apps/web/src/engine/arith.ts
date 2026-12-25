/**
 * Safe arithmetic evaluator (no eval): numbers, + - * / ^, parentheses, unary minus,
 * and the functions ln, log10, sqrt. Constants: phi, e, pi.
 */
const FUNCTIONS: Record<string, (x: number) => number> = { ln: Math.log, log10: Math.log10, sqrt: Math.sqrt }
const CONSTANTS: Record<string, number> = { phi: (1 + Math.sqrt(5)) / 2, e: Math.E, pi: Math.PI }

export function evaluate(expr: string): number {
  const tokens = expr.match(/\d+(?:\.\d+)?(?:e[+-]?\d+)?|[a-z]+\d*|[-+*/^()]/gi)
  if (!tokens || tokens.join('') !== expr.replace(/\s+/g, '')) throw new Error(`Invalid expression: ${expr}`)
  let i = 0
  const peek = () => tokens[i]
  const take = (t?: string) => {
    const tok = tokens[i++]
    if (tok === undefined || (t && tok !== t)) throw new Error(`Expected ${t ?? 'a value'} in ${expr}`)
    return tok
  }
  function primary(): number {
    const t = take()
    if (t === '(') {
      const v = sum()
      take(')')
      return v
    }
    if (t === '-') return -power()
    if (/^\d/.test(t)) return Number(t)
    if (t in FUNCTIONS) {
      take('(')
      const v = sum()
      take(')')
      return FUNCTIONS[t](v)
    }
    if (t in CONSTANTS) return CONSTANTS[t]
    throw new Error(`Unknown token ${t} in ${expr}`)
  }
  function power(): number {
    const base = primary()
    if (peek() === '^') {
      take()
      return base ** power()
    }
    return base
  }
  function product(): number {
    let v = power()
    while (peek() === '*' || peek() === '/') v = take() === '*' ? v * power() : v / power()
    return v
  }
  function sum(): number {
    let v = product()
    while (peek() === '+' || peek() === '-') v = take() === '+' ? v + product() : v - product()
    return v
  }
  const result = sum()
  if (i !== tokens.length) throw new Error(`Unexpected ${peek()} in ${expr}`)
  return result
}
