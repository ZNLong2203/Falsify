import { describe, expect, it } from "vitest";
import { compileSafeExpr, evaluateSafeExpr, SafeExprError } from "../src/lib/engine/safe-expr";

describe("safe-expr parser", () => {
  it("evaluates arithmetic, exponents, unary minus, and functions", () => {
    expect(evaluateSafeExpr("k^2 * A0", { k: 3, A0: 2 })).toBe(18);
    expect(evaluateSafeExpr("y = m*x + b", { m: -2, x: 3, b: 10 })).toBe(4);
    expect(evaluateSafeExpr("abs(m) * x + b", { m: -3, x: 2, b: 1 })).toBe(7);
    expect(evaluateSafeExpr("v0*t + 0.5*(F/m)*t^2", { v0: 2, F: 4, m: 2, t: 3 })).toBe(15);
    expect(evaluateSafeExpr("V * (1/R1 + 1/R2)", { V: 12, R1: 6, R2: 6 })).toBeCloseTo(4, 6);
    expect(evaluateSafeExpr("sqrt(9) + min(4, 2) + max(1, 5)", {})).toBe(10);
  });

  it("handles unicode operators and superscripts", () => {
    expect(evaluateSafeExpr("k² × A0", { k: 2, A0: 5 })).toBe(20);
  });

  it("blocks forbidden identifiers and unknown variables", () => {
    expect(() => compileSafeExpr("constructor(1)", ["k"])).toThrow(SafeExprError);
    expect(() => compileSafeExpr("__proto__ + k", ["k"])).toThrow(SafeExprError);
    expect(() => compileSafeExpr("eval(k)", ["k"])).toThrow(SafeExprError);
    expect(() => compileSafeExpr("unknownVar * 2", ["k"])).toThrow(SafeExprError);
  });

  it("handles division by zero cleanly without crashing", () => {
    expect(Number.isNaN(evaluateSafeExpr("1 / x", { x: 0 }))).toBe(true);
  });
});
