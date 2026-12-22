/**
 * Safe restricted recursive-descent mathematical expression parser.
 * Evaluates user-proposed formulas in the Scientific Notebook without
 * ever executing eval() or new Function().
 */

type TokenType = 'NUMBER' | 'IDENT' | 'OP' | 'LPAREN' | 'RPAREN' | 'COMMA' | 'EOF';

interface Token {
  type: TokenType;
  value: string;
}

const ALLOWED_FUNCTIONS: Record<string, (...args: number[]) => number> = {
  sin: (x) => Math.sin(x),
  cos: (x) => Math.cos(x),
  tan: (x) => Math.tan(x),
  exp: (x) => Math.exp(x),
  log: (x) => Math.log(Math.max(1e-12, x)),
  log2: (x) => Math.log2(Math.max(1e-12, x)),
  sqrt: (x) => Math.sqrt(Math.max(0, x)),
  abs: (x) => Math.abs(x),
  min: (...xs) => Math.min(...xs),
  max: (...xs) => Math.max(...xs),
  pow: (a, b) => Math.pow(a, b),
};

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
};

function tokenize(expression: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < expression.length) {
    const ch = expression[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let num = '';
      while (i < expression.length && /[0-9.]/.test(expression[i])) {
        num += expression[i];
        i += 1;
      }
      tokens.push({ type: 'NUMBER', value: num });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let ident = '';
      while (i < expression.length && /[a-zA-Z0-9_]/.test(expression[i])) {
        ident += expression[i];
        i += 1;
      }
      tokens.push({ type: 'IDENT', value: ident });
      continue;
    }
    if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'OP', value: ch });
      i += 1;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'LPAREN', value: ch });
      i += 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'RPAREN', value: ch });
      i += 1;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'COMMA', value: ch });
      i += 1;
      continue;
    }
    throw new Error(`Unsupported character "${ch}" in mathematical expression.`);
  }
  tokens.push({ type: 'EOF', value: '' });
  return tokens;
}

class Parser {
  private pos = 0;

  constructor(
    private tokens: Token[],
    private variables: Record<string, number>
  ) {}

  private peek(): Token {
    return this.tokens[this.pos] ?? { type: 'EOF', value: '' };
  }

  private consume(): Token {
    const token = this.peek();
    this.pos += 1;
    return token;
  }

  parseExpression(): number {
    let left = this.parseTerm();
    while (this.peek().type === 'OP' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.consume().value;
      const right = this.parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  private parseTerm(): number {
    let left = this.parsePower();
    while (this.peek().type === 'OP' && (this.peek().value === '*' || this.peek().value === '/')) {
      const op = this.consume().value;
      const right = this.parsePower();
      if (op === '/') {
        if (Math.abs(right) < 1e-12) return 0;
        left /= right;
      } else {
        left *= right;
      }
    }
    return left;
  }

  private parsePower(): number {
    const base = this.parseUnary();
    if (this.peek().type === 'OP' && this.peek().value === '^') {
      this.consume();
      const exponent = this.parsePower();
      return Math.pow(base, exponent);
    }
    return base;
  }

  private parseUnary(): number {
    if (this.peek().type === 'OP' && this.peek().value === '-') {
      this.consume();
      return -this.parseUnary();
    }
    if (this.peek().type === 'OP' && this.peek().value === '+') {
      this.consume();
      return this.parseUnary();
    }
    return this.parsePrimary();
  }

  private parsePrimary(): number {
    const token = this.peek();
    if (token.type === 'NUMBER') {
      this.consume();
      const val = Number(token.value);
      if (!Number.isFinite(val)) throw new Error(`Invalid number "${token.value}".`);
      return val;
    }
    if (token.type === 'IDENT') {
      this.consume();
      const name = token.value;
      if (this.peek().type === 'LPAREN') {
        const fn = ALLOWED_FUNCTIONS[name];
        if (!fn) throw new Error(`Function "${name}" is not permitted.`);
        this.consume(); // (
        const args: number[] = [];
        if (this.peek().type !== 'RPAREN') {
          args.push(this.parseExpression());
          while (this.peek().type === 'COMMA') {
            this.consume();
            args.push(this.parseExpression());
          }
        }
        if (this.peek().type !== 'RPAREN') throw new Error('Expected closing parenthesis.');
        this.consume();
        return fn(...args);
      }
      if (name in this.variables) return this.variables[name];
      if (name in CONSTANTS) return CONSTANTS[name];
      throw new Error(`Unknown variable "${name}".`);
    }
    if (token.type === 'LPAREN') {
      this.consume();
      const val = this.parseExpression();
      if (this.peek().type !== 'RPAREN') throw new Error('Expected closing parenthesis.');
      this.consume();
      return val;
    }
    throw new Error(`Unexpected token "${token.value || 'EOF'}".`);
  }

  assertEnd(): void {
    if (this.peek().type !== 'EOF') {
      throw new Error(`Unexpected trailing token "${this.peek().value}".`);
    }
  }
}

export function evaluateSafeFormula(
  expression: string,
  variables: Record<string, number>
): { valid: boolean; value?: number; error?: string } {
  const trimmed = expression.trim();
  if (!trimmed) return { valid: false, error: 'Expression is empty.' };
  if (trimmed.length > 200) return { valid: false, error: 'Expression exceeds 200 characters.' };
  try {
    const tokens = tokenize(trimmed);
    const parser = new Parser(tokens, variables);
    const value = parser.parseExpression();
    parser.assertEnd();
    if (!Number.isFinite(value)) {
      return { valid: false, error: 'Expression evaluated to a non-finite result.' };
    }
    return { valid: true, value };
  } catch (err) {
    return { valid: false, error: err instanceof Error ? err.message : 'Invalid syntax.' };
  }
}

/**
 * Evaluates a user formula against a dataset of recorded observation points
 * and returns goodness-of-fit (R² and mean absolute residual).
 */
export function fitFormulaToData(
  expression: string,
  samples: Array<{ vars: Record<string, number>; observed: number }>
): { valid: boolean; rSquared?: number; residual?: number; error?: string } {
  if (samples.length === 0) {
    return { valid: false, error: 'No recorded experimental samples available yet.' };
  }

  const predictions: number[] = [];
  const actuals: number[] = [];
  for (const sample of samples) {
    const res = evaluateSafeFormula(expression, sample.vars);
    if (!res.valid || res.value === undefined) {
      return { valid: false, error: res.error };
    }
    predictions.push(res.value);
    actuals.push(sample.observed);
  }

  const mean = actuals.reduce((a, b) => a + b, 0) / actuals.length;
  let ssRes = 0;
  let ssTot = 0;
  let absErr = 0;
  for (let i = 0; i < actuals.length; i++) {
    const diff = actuals[i] - predictions[i];
    ssRes += diff * diff;
    ssTot += (actuals[i] - mean) * (actuals[i] - mean);
    absErr += Math.abs(diff);
  }
  const rSquared = ssTot < 1e-12 ? (ssRes < 1e-6 ? 1 : 0) : Math.max(-1, 1 - ssRes / ssTot);
  return {
    valid: true,
    rSquared: Number(rSquared.toFixed(4)),
    residual: Number((absErr / actuals.length).toFixed(4)),
  };
}
