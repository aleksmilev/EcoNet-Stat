export type AstNode =
  | { op: "add" | "subtract" | "multiply" | "divide" | "negate"; args: AstNode[] }
  | { var: string }
  | { const: number };

const MAX_DEPTH = 12;
const MAX_NODES = 64;
const OPS = new Set(["add", "subtract", "multiply", "divide", "negate"]);

export class FormulaValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FormulaValidationError";
  }
}

export class FormulaEvaluationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FormulaEvaluationError";
  }
}

function countNodes(node: AstNode): number {
  if (!("op" in node)) return 1;
  return 1 + node.args.reduce((acc, arg) => acc + countNodes(arg), 0);
}

function depth(node: AstNode, current = 1): number {
  if (!("op" in node)) return current;
  if (!node.args.length) return current;
  return Math.max(...node.args.map((a) => depth(a, current + 1)));
}

function walk(node: AstNode, allowedVars: Set<string>): void {
  if ("const" in node) {
    if (!Number.isFinite(node.const)) {
      throw new FormulaValidationError("non-finite constant");
    }
    return;
  }
  if ("var" in node) {
    if (!allowedVars.has(node.var)) {
      throw new FormulaValidationError(`unknown variable ${node.var}`);
    }
    return;
  }
  if (!OPS.has(node.op)) {
    throw new FormulaValidationError(`unknown operator ${node.op}`);
  }
  if (node.op === "negate" && node.args.length !== 1) {
    throw new FormulaValidationError("negate requires one arg");
  }
  if (node.op !== "negate" && node.args.length < 2) {
    throw new FormulaValidationError(`${node.op} requires at least two args`);
  }
  for (const arg of node.args) {
    walk(arg, allowedVars);
  }
}

export function validateAst(expression: AstNode, allowedVars: Set<string>): void {
  if (countNodes(expression) > MAX_NODES) {
    throw new FormulaValidationError(`AST exceeds node limit ${MAX_NODES}`);
  }
  if (depth(expression) > MAX_DEPTH) {
    throw new FormulaValidationError(`AST exceeds depth limit ${MAX_DEPTH}`);
  }
  walk(expression, allowedVars);
}

function evalNode(node: AstNode, bindings: Record<string, number>): number {
  if ("const" in node) return node.const;
  if ("var" in node) {
    const val = bindings[node.var];
    if (val === undefined || !Number.isFinite(val)) {
      throw new FormulaEvaluationError(`missing or non-finite binding ${node.var}`);
    }
    return val;
  }
  const { op, args } = node;
  if (op === "negate") return -evalNode(args[0], bindings);
  const values = args.map((a) => evalNode(a, bindings));
  if (op === "add") return values.reduce((a, b) => a + b, 0);
  if (op === "subtract") return values.slice(1).reduce((a, b) => a - b, values[0]);
  if (op === "multiply") return values.reduce((a, b) => a * b, 1);
  if (op === "divide") {
    let acc = values[0];
    for (let i = 1; i < values.length; i++) {
      if (values[i] === 0) throw new FormulaEvaluationError("division by zero");
      acc /= values[i];
    }
    if (!Number.isFinite(acc)) throw new FormulaEvaluationError("non-finite divide result");
    return acc;
  }
  throw new FormulaEvaluationError(`unsupported op ${op}`);
}

export function evaluateAst(expression: AstNode, bindings: Record<string, number>): number {
  validateAst(expression, new Set(Object.keys(bindings)));
  return evalNode(expression, bindings);
}

export function approxEqual(a: number, b: number, rtol = 1e-9): boolean {
  const scale = Math.max(1, Math.abs(a), Math.abs(b));
  return Math.abs(a - b) <= rtol * scale;
}