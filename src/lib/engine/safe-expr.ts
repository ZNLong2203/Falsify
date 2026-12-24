/**
 * Safe recursive-descent arithmetic expression parser and evaluator.
 * Strictly avoids eval(), new Function(), and arbitrary property access.
 */

export class SafeExprError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SafeExprError";
  }
}

type TokenType = "number" | "ident" | "op" | "lparen" | "rparen" | "comma" | "eof";

interface Token {
  type: TokenType;
  value: string;
}

type ASTNode =
  | { kind: "num"; value: number }
  | { kind: "var"; name: string }
  | { kind: "unary"; op: "-" | "+"; operand: ASTNode }
  | { kind: "binary"; op: "+" | "-" | "*" | "/" | "^"; left: ASTNode; right: ASTNode }
  | { kind: "call"; fn: AllowedFnName; args: ASTNode[] };

type AllowedFnName = "abs" | "sqrt" | "min" | "max";

const ALLOWED_FUNCTIONS: Record<AllowedFnName, { arity: number; exec: (...args: number[]) => number }> = {
  abs: { arity: 1, exec: (x) => Math.abs(x) },
  sqrt: { arity: 1, exec: (x) => (x < 0 ? Number.NaN : Math.sqrt(x)) },
  min: { arity: 2, exec: (a, b) => Math.min(a, b) },
  max: { arity: 2, exec: (a, b) => Math.max(a, b) },
};

const FORBIDDEN_IDENTIFIERS = new Set([
  "__proto__",
  "prototype",
  "constructor",
  "window",
  "global",
  "globalThis",
  "process",
  "eval",
  "Function",
]);

function normalizeExpr(raw: string): string {
  return raw
    .trim()
    .replaceAll("×", "*")
    .replaceAll("·", "*")
    .replaceAll("÷", "/")
    .replaceAll("−", "-")
    .replaceAll("²", "^2")
    .replaceAll("³", "^3")
    .replaceAll("π", "pi");
}

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    if (ch === " " || ch === "\t" || ch === "\n" || ch === "\r") {
      i++;
      continue;
    }

    if ((ch >= "0" && ch <= "9") || (ch === "." && input[i + 1] >= "0" && input[i + 1] <= "9")) {
      const start = i;
      let dotCount = 0;
      while (i < input.length && ((input[i] >= "0" && input[i] <= "9") || input[i] === ".")) {
        if (input[i] === ".") dotCount++;
        if (dotCount > 1) throw new SafeExprError(`Invalid number literal near "${input.slice(start, i + 1)}"`);
        i++;
      }
      tokens.push({ type: "number", value: input.slice(start, i) });
      continue;
    }

    if ((ch >= "a" && ch <= "z") || (ch >= "A" && ch <= "Z") || ch === "_") {
      const start = i;
      while (
        i < input.length &&
        ((input[i] >= "a" && input[i] <= "z") ||
          (input[i] >= "A" && input[i] <= "Z") ||
          (input[i] >= "0" && input[i] <= "9") ||
          input[i] === "_")
      ) {
        i++;
      }
      const ident = input.slice(start, i);
      if (FORBIDDEN_IDENTIFIERS.has(ident)) {
        throw new SafeExprError(`Forbidden identifier "${ident}"`);
      }
      tokens.push({ type: "ident", value: ident });
      continue;
    }

    if (ch === "+" || ch === "-" || ch === "*" || ch === "/" || ch === "^") {
      tokens.push({ type: "op", value: ch });
      i++;
      continue;
    }
    if (ch === "(") {
      tokens.push({ type: "lparen", value: "(" });
      i++;
      continue;
    }
    if (ch === ")") {
      tokens.push({ type: "rparen", value: ")" });
      i++;
      continue;
    }
    if (ch === ",") {
      tokens.push({ type: "comma", value: "," });
      i++;
      continue;
    }
    throw new SafeExprError(`Unexpected character "${ch}"`);
  }

  tokens.push({ type: "eof", value: "" });
  return tokens;
}

function parse(tokens: Token[], allowedVarSet: Map<string, string>): ASTNode {
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseExpression(): ASTNode {
    let left = parseTerm();
    while (peek().type === "op" && (peek().value === "+" || peek().value === "-")) {
      const op = consume().value as "+" | "-";
      const right = parseTerm();
      left = { kind: "binary", op, left, right };
    }
    return left;
  }

  function parseTerm(): ASTNode {
    let left = parseUnary();
    while (peek().type === "op" && (peek().value === "*" || peek().value === "/")) {
      const op = consume().value as "*" | "/";
      const right = parseUnary();
      left = { kind: "binary", op, left, right };
    }
    return left;
  }

  function parseUnary(): ASTNode {
    if (peek().type === "op" && (peek().value === "+" || peek().value === "-")) {
      const op = consume().value as "+" | "-";
      const operand = parseUnary();
      return { kind: "unary", op, operand };
    }
    return parsePower();
  }

  function parsePower(): ASTNode {
    const base = parsePrimary();
    if (peek().type === "op" && peek().value === "^") {
      consume();
      const exponent = parseUnary();
      return { kind: "binary", op: "^", left: base, right: exponent };
    }
    return base;
  }

  function parsePrimary(): ASTNode {
    const token = peek();

    if (token.type === "number") {
      consume();
      const num = Number(token.value);
      if (!Number.isFinite(num)) throw new SafeExprError(`Invalid numeric value "${token.value}"`);
      return { kind: "num", value: num };
    }

    if (token.type === "ident") {
      consume();
      const lower = token.value.toLowerCase();

      if (lower === "pi") {
        return { kind: "num", value: Math.PI };
      }

      if (peek().type === "lparen") {
        if (!Object.prototype.hasOwnProperty.call(ALLOWED_FUNCTIONS, lower)) {
          throw new SafeExprError(`Unsupported function "${token.value}". Allowed: abs, sqrt, min, max.`);
        }
        const fnName = lower as AllowedFnName;
        consume(); // (
        const args: ASTNode[] = [];
        if (peek().type !== "rparen") {
          args.push(parseExpression());
          while (peek().type === "comma") {
            consume();
            args.push(parseExpression());
          }
        }
        if (peek().type !== "rparen") {
          throw new SafeExprError(`Missing closing parenthesis in ${fnName}(...)`);
        }
        consume(); // )
        const expectedArity = ALLOWED_FUNCTIONS[fnName].arity;
        if (args.length !== expectedArity) {
          throw new SafeExprError(`Function ${fnName} expects ${expectedArity} argument(s), got ${args.length}`);
        }
        return { kind: "call", fn: fnName, args };
      }

      const canonical = allowedVarSet.get(lower);
      if (!canonical) {
        const available = Array.from(allowedVarSet.values()).join(", ");
        throw new SafeExprError(`Unknown variable "${token.value}". Allowed variables: ${available}`);
      }
      return { kind: "var", name: canonical };
    }

    if (token.type === "lparen") {
      consume();
      const expr = parseExpression();
      if (peek().type !== "rparen") {
        throw new SafeExprError("Missing closing parenthesis");
      }
      consume();
      return expr;
    }

    throw new SafeExprError(`Unexpected token "${token.value || "end of expression"}"`);
  }

  const root = parseExpression();
  if (peek().type !== "eof") {
    throw new SafeExprError(`Unexpected trailing token "${peek().value}"`);
  }
  return root;
}

function evalNode(node: ASTNode, vars: Record<string, number>): number {
  switch (node.kind) {
    case "num":
      return node.value;
    case "var": {
      if (!Object.prototype.hasOwnProperty.call(vars, node.name)) {
        throw new SafeExprError(`Missing runtime value for variable "${node.name}"`);
      }
      return vars[node.name];
    }
    case "unary": {
      const val = evalNode(node.operand, vars);
      return node.op === "-" ? -val : val;
    }
    case "binary": {
      const left = evalNode(node.left, vars);
      const right = evalNode(node.right, vars);
      switch (node.op) {
        case "+":
          return left + right;
        case "-":
          return left - right;
        case "*":
          return left * right;
        case "/":
          return right === 0 ? Number.NaN : left / right;
        case "^":
          return Math.pow(left, right);
      }
    }
    case "call": {
      const fn = ALLOWED_FUNCTIONS[node.fn];
      const evaluated = node.args.map((arg) => evalNode(arg, vars));
      return fn.exec(...evaluated);
    }
  }
}

/**
 * Compiles an arithmetic expression into a reusable safe evaluator function.
 * Supports optional leading equation assignment such as `y = m*x + b` or `Req = R1 + R2`.
 */
export function compileSafeExpr(
  rawExpression: string,
  allowedVars: string[]
): { normalized: string; evaluate: (vars: Record<string, number>) => number } {
  const trimmed = normalizeExpr(rawExpression);
  if (!trimmed) {
    throw new SafeExprError("Expression cannot be empty");
  }
  if (trimmed.length > 160) {
    throw new SafeExprError("Expression is too long (max 160 characters)");
  }

  // Strip optional LHS like "A =" or "y =" or "R_eq ="
  const eqIndex = trimmed.indexOf("=");
  const rhs = eqIndex >= 0 ? trimmed.slice(eqIndex + 1).trim() : trimmed;
  if (!rhs) {
    throw new SafeExprError("Missing right-hand side after '='");
  }

  const allowedVarMap = new Map<string, string>();
  for (const v of allowedVars) {
    allowedVarMap.set(v.toLowerCase(), v);
  }

  const tokens = tokenize(rhs);
  const ast = parse(tokens, allowedVarMap);

  return {
    normalized: rhs,
    evaluate: (vars: Record<string, number>) => evalNode(ast, vars),
  };
}

export function evaluateSafeExpr(rawExpression: string, vars: Record<string, number>): number {
  const compiled = compileSafeExpr(rawExpression, Object.keys(vars));
  return compiled.evaluate(vars);
}
