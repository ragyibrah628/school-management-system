// A small Python interpreter for the classroom (runs in the browser, no Internet needed).
// It supports the Python of Form II: variables, operators, if/elif/else, for/while, functions, lists, tuples,
// dictionaries, sets, strings and f-strings, input()/print(), try/except, file handling (virtual disk) and the
// math, random and time modules. Classes are not supported.
export interface RunResult { ok: boolean; output: string; errors: string[]; warnings: string[]; exitCode: number; needInput: boolean; files: { name: string; text: string }[]; trace?: string }

// ---------- values ----------
class Tup { constructor(public a: any[]) {} }
class PyDict { m = new Map<string, [any, any]>(); }
class PySet { m = new Map<string, any>(); }
class Range { constructor(public s: bigint, public e: bigint, public st: bigint) {} }
class View { constructor(public kind: string, public d: PyDict) {} }
class Bi { constructor(public name: string, public fn: (a: any[], k: Record<string, any>) => any) {} }
class TypeObj { constructor(public name: string, public fn?: (a: any[], k: Record<string, any>) => any) {} }
class Module { constructor(public name: string, public attrs: Record<string, any>) {} }
class PyExc { constructor(public cls: string, public args: any[]) {} }
class FileObj { pos = 0; closed = false; constructor(public name: string, public mode: string) {} }
class Fn {
  locals = new Set<string>(); gl = new Set<string>(); nl = new Set<string>();
  constructor(public name: string, public params: any[], public body: any, public closure: Scope, public isLambda = false) {}
}
class Scope {
  vars = new Map<string, any>(); fn: Fn | null = null;
  constructor(public parent: Scope | null) {}
}
class PyThrow { constructor(public exc: PyExc) {} }
class Stop { constructor(public msg: string) {} }
class SyntaxErr { constructor(public kind: string, public msg: string, public line: number) {} }

const PARENT: Record<string, string> = {
  Exception: 'BaseException', ArithmeticError: 'Exception', ZeroDivisionError: 'ArithmeticError', OverflowError: 'ArithmeticError',
  LookupError: 'Exception', IndexError: 'LookupError', KeyError: 'LookupError', ValueError: 'Exception', TypeError: 'Exception',
  NameError: 'Exception', UnboundLocalError: 'NameError', AttributeError: 'Exception', RuntimeError: 'Exception', RecursionError: 'RuntimeError',
  OSError: 'Exception', FileNotFoundError: 'OSError', PermissionError: 'OSError', EOFError: 'Exception', StopIteration: 'Exception',
  AssertionError: 'Exception', ImportError: 'Exception', ModuleNotFoundError: 'ImportError', NotImplementedError: 'RuntimeError', KeyboardInterrupt: 'BaseException',
};
const isSub = (c: string, base: string): boolean => { while (c) { if (c === base) return true; c = PARENT[c]; } return false; };
const mkErr = (cls: string, msg: string) => new PyThrow(new PyExc(cls, [msg]));
const keyErr = (k: any) => new PyThrow(new PyExc('KeyError', [k]));

// the virtual disk used by open()
const vfs = new Map<string, string>();
export const clearPyFiles = () => vfs.clear();

// ---------- lexer ----------
interface Tok { t: string; v: any; line: number; raw?: boolean; f?: boolean }
const OPS3 = ['**=', '//=', '>>=', '<<=', '...'];
const OPS2 = ['==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '**', '//', '<<', '>>', '->', ':='];
function unescape(s: string): string {
  return s.replace(/\\(n|t|r|0|\\|'|"|a|b|f|v|x[0-9a-fA-F]{2}|u[0-9a-fA-F]{4}|\n)/g, (_m, c: string) => {
    switch (c[0]) {
      case 'n': return '\n'; case 't': return '\t'; case 'r': return '\r'; case '0': return '\0'; case '\\': return '\\'; case "'": return "'"; case '"': return '"';
      case 'a': return '\x07'; case 'b': return '\b'; case 'f': return '\f'; case 'v': return '\v';
      case 'x': case 'u': return String.fromCharCode(parseInt(c.slice(1), 16));
      default: return '';
    }
  });
}
function lex(src: string): Tok[] {
  const toks: Tok[] = [];
  const lines = src.replace(/\r\n?/g, '\n').split('\n');
  const indents = [0];
  let depth = 0; let i = 0; let line = 1;
  const text = lines.join('\n');
  let atStart = true;
  const push = (t: string, v: any, extra: Partial<Tok> = {}) => toks.push({ t, v, line, ...extra });
  while (i < text.length) {
    if (atStart && depth === 0) {
      let col = 0; let j = i;
      while (j < text.length && (text[j] === ' ' || text[j] === '\t')) { col += text[j] === '\t' ? 8 - (col % 8) : 1; j++; }
      if (j >= text.length) { i = j; break; }
      if (text[j] === '\n') { i = j + 1; line++; continue; }
      if (text[j] === '#') { while (j < text.length && text[j] !== '\n') j++; i = j; continue; }
      if (col > indents[indents.length - 1]) { indents.push(col); push('IND', col); }
      else {
        while (col < indents[indents.length - 1]) { indents.pop(); push('DED', col); }
        if (col !== indents[indents.length - 1]) throw new SyntaxErr('IndentationError', 'unindent does not match any outer indentation level', line);
      }
      i = j; atStart = false;
    }
    const c = text[i];
    if (c === '\n') { if (depth === 0) { push('NL', '\n'); atStart = true; } i++; line++; continue; }
    if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
    if (c === '#') { while (i < text.length && text[i] !== '\n') i++; continue; }
    if (c === '\\' && text[i + 1] === '\n') { i += 2; line++; continue; }
    // strings (with optional prefix)
    const pm = /^([rRbBuUfF]{0,2})('''|"""|'|")/.exec(text.slice(i, i + 5));
    if (pm && (pm[1] === '' || /^(r|b|u|f|rb|br|fr|rf)$/i.test(pm[1]))) {
      const pre = pm[1].toLowerCase(); const q = pm[2]; let j = i + pm[0].length; let body = '';
      const startLine = line;
      for (;;) {
        if (j >= text.length) throw new SyntaxErr('SyntaxError', q.length === 3 ? 'unterminated triple-quoted string literal' : 'unterminated string literal', startLine);
        if (text.startsWith(q, j)) { j += q.length; break; }
        if (text[j] === '\n' && q.length === 1) throw new SyntaxErr('SyntaxError', 'unterminated string literal', startLine);
        if (text[j] === '\\' && j + 1 < text.length) { body += text[j] + text[j + 1]; if (text[j + 1] === '\n') line++; j += 2; continue; }
        if (text[j] === '\n') line++;
        body += text[j]; j++;
      }
      toks.push({ t: 'STR', v: body, line: startLine, raw: pre.includes('r'), f: pre.includes('f') });
      i = j; continue;
    }
    const nm = /^(\d[\d_]*\.?[\d_]*(?:[eE][+-]?\d+)?|\.\d[\d_]*(?:[eE][+-]?\d+)?|0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+)/.exec(text.slice(i, i + 60));
    if (nm && /[\d]/.test(c) || (c === '.' && /\d/.test(text[i + 1] || ''))) {
      const s = nm![0].replace(/_/g, '');
      if (/^0[xXbBoO]/.test(s)) push('NUM', BigInt(s));
      else if (/[.eE]/.test(s)) push('NUM', parseFloat(s));
      else push('NUM', BigInt(s));
      i += nm![0].length; continue;
    }
    const idm = /^[A-Za-z_\u00C0-\uFFEE][\w\u00C0-\uFFEE]*/.exec(text.slice(i, i + 80));
    if (idm) { push('NAME', idm[0]); i += idm[0].length; continue; }
    const o3 = text.substr(i, 3); const o2 = text.substr(i, 2);
    if (OPS3.includes(o3)) { push('OP', o3); i += 3; continue; }
    if (OPS2.includes(o2)) { push('OP', o2); i += 2; continue; }
    if ('+-*/%<>=()[]{},:.;&|^~@'.includes(c)) {
      if ('([{'.includes(c)) depth++; else if (')]}'.includes(c)) depth = Math.max(0, depth - 1);
      push('OP', c); i++; continue;
    }
    if (c === '$' || c === '?' || c === '!' || c === '`') throw new SyntaxErr('SyntaxError', 'invalid syntax', line);
    throw new SyntaxErr('SyntaxError', `invalid character '${c}'`, line);
  }
  if (toks.length && toks[toks.length - 1].t !== 'NL') push('NL', '\n');
  while (indents.length > 1) { indents.pop(); push('DED', 0); }
  push('END', null);
  return toks;
}

// ---------- parser ----------
const KEYWORDS = new Set(['False', 'None', 'True', 'and', 'as', 'assert', 'break', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield']);
class Parser {
  p = 0;
  constructor(public toks: Tok[]) {}
  get cur() { return this.toks[this.p]; }
  isOp(v: string) { const t = this.cur; return t.t === 'OP' && t.v === v; }
  isKw(v: string) { const t = this.cur; return t.t === 'NAME' && t.v === v; }
  eatOp(v: string) { if (this.isOp(v)) { this.p++; return true; } return false; }
  eatKw(v: string) { if (this.isKw(v)) { this.p++; return true; } return false; }
  fail(msg = 'invalid syntax', tok?: Tok): never { const t = tok || this.cur; throw new SyntaxErr(msg.startsWith('Indent') ? 'IndentationError' : 'SyntaxError', msg.replace(/^Indent:/, ''), t.t === 'NL' || t.t === 'END' ? this.prevLine() : t.line); }
  prevLine() { return this.p > 0 ? this.toks[this.p - 1].line : 1; }
  expectOp(v: string) { if (!this.eatOp(v)) { if (v === ')' || v === ']' || v === '}') this.fail(`'${this.cur.t === 'NL' || this.cur.t === 'END' ? v === ')' ? '(' : v === ']' ? '[' : '{' : '('}' was never closed`); this.fail(); } }
  expectKw(v: string) { if (!this.eatKw(v)) this.fail(); }
  name(): string { const t = this.cur; if (t.t !== 'NAME' || KEYWORDS.has(t.v)) this.fail(); this.p++; return t.v; }

  program() { const body: any[] = []; while (this.cur.t !== 'END') { if (this.cur.t === 'NL') { this.p++; continue; } if (this.cur.t === 'IND') this.fail('Indent:unexpected indent'); body.push(...this.statement()); } return body; }
  block(): any[] {
    if (!this.eatOp(':')) this.fail('expected \':\'');
    if (this.cur.t !== 'NL') return this.simpleLine();
    this.p++;
    if ((this.cur as Tok).t !== 'IND') this.fail('Indent:expected an indented block', this.cur);
    this.p++;
    const body: any[] = [];
    while ((this.cur as Tok).t !== 'DED' && (this.cur as Tok).t !== 'END') { if ((this.cur as Tok).t === 'NL') { this.p++; continue; } body.push(...this.statement()); }
    if ((this.cur as Tok).t === 'DED') this.p++;
    return body;
  }
  simpleLine(): any[] {
    const out: any[] = [this.simple()];
    while (this.eatOp(';')) { if (this.cur.t === 'NL') break; out.push(this.simple()); }
    if (this.cur.t !== 'NL' && this.cur.t !== 'END') this.fail();
    if (this.cur.t === 'NL') this.p++;
    return out;
  }
  statement(): any[] {
    const t = this.cur; const line = t.line;
    if (t.t === 'NAME') {
      switch (t.v) {
        case 'if': return [this.ifStmt()];
        case 'while': { this.p++; const test = this.test(); const body = this.block(); let orelse: any[] = []; if (this.isKw('else')) { this.p++; orelse = this.block(); } return [{ t: 'while', test, body, orelse, line }]; }
        case 'for': { this.p++; const target = this.targetList(); this.expectKw('in'); const iter = this.exprList(); const body = this.block(); let orelse: any[] = []; if (this.isKw('else')) { this.p++; orelse = this.block(); } return [{ t: 'for', target, iter, body, orelse, line }]; }
        case 'def': return [this.defStmt()];
        case 'try': return [this.tryStmt()];
        case 'with': {
          this.p++; const items: any[] = [];
          do { const ctx = this.test(); let target = null; if (this.eatKw('as')) target = this.postfix(); items.push({ ctx, target }); } while (this.eatOp(','));
          return [{ t: 'with', items, body: this.block(), line }];
        }
        case 'class': this.fail('classes are not supported in this compiler'); break;
      }
    }
    return this.simpleLine();
  }
  ifStmt(): any {
    const line = this.cur.line; this.p++;
    const test = this.test(); const body = this.block(); let orelse: any[] = [];
    if (this.isKw('elif')) { orelse = [this.ifStmt()]; }
    else if (this.isKw('else')) { this.p++; orelse = this.block(); }
    return { t: 'if', test, body, orelse, line };
  }
  defStmt(): any {
    const line = this.cur.line; this.p++;
    const name = this.name(); this.expectOp('(');
    const params = this.params(')'); this.expectOp(')');
    if (this.eatOp('->')) this.test();
    const body = this.block();
    return { t: 'def', name, params, body, line };
  }
  params(end: string): any[] {
    const ps: any[] = [];
    while (!this.isOp(end)) {
      if (this.eatOp('**')) { ps.push({ name: this.name(), kw: true }); }
      else if (this.eatOp('*')) { if (this.isOp(',')) { /* bare * */ } else ps.push({ name: this.name(), star: true }); }
      else {
        const name = this.name(); let def: any = undefined;
        if (end === ')' && this.eatOp(':')) this.test();
        if (this.eatOp('=')) def = this.test();
        ps.push({ name, def });
      }
      if (!this.eatOp(',')) break;
    }
    return ps;
  }
  tryStmt(): any {
    const line = this.cur.line; this.p++;
    const body = this.block(); const handlers: any[] = []; let orelse: any[] = []; let fin: any[] = [];
    while (this.isKw('except')) {
      const hl = this.cur.line; this.p++; let type: any = null; let name: string | null = null;
      if (!this.isOp(':')) { type = this.test(); if (this.eatKw('as')) name = this.name(); }
      handlers.push({ type, name, body: this.block(), line: hl });
    }
    if (this.isKw('else')) { this.p++; orelse = this.block(); }
    if (this.isKw('finally')) { this.p++; fin = this.block(); }
    if (!handlers.length && !fin.length) this.fail("expected 'except' or 'finally' block");
    return { t: 'try', body, handlers, orelse, fin, line };
  }
  simple(): any {
    const t = this.cur; const line = t.line;
    if (t.t === 'NAME') {
      switch (t.v) {
        case 'pass': this.p++; return { t: 'pass', line };
        case 'break': this.p++; return { t: 'break', line };
        case 'continue': this.p++; return { t: 'continue', line };
        case 'return': { this.p++; let v = null; if (this.cur.t !== 'NL' && !this.isOp(';') && this.cur.t !== 'END') v = this.exprList(); return { t: 'return', v, line }; }
        case 'raise': { this.p++; let v = null; if (this.cur.t !== 'NL' && this.cur.t !== 'END') { v = this.test(); if (this.eatKw('from')) this.test(); } return { t: 'raise', v, line }; }
        case 'global': case 'nonlocal': { this.p++; const names = [this.name()]; while (this.eatOp(',')) names.push(this.name()); return { t: t.v, names, line }; }
        case 'del': { this.p++; const targets = [this.postfix()]; while (this.eatOp(',')) targets.push(this.postfix()); return { t: 'del', targets, line }; }
        case 'assert': { this.p++; const test = this.test(); let msg = null; if (this.eatOp(',')) msg = this.test(); return { t: 'assert', test, msg, line }; }
        case 'import': { this.p++; const items: any[] = []; do { let n = this.name(); while (this.eatOp('.')) n += '.' + this.name(); let as = null; if (this.eatKw('as')) as = this.name(); items.push({ name: n, as }); } while (this.eatOp(',')); return { t: 'import', items, line }; }
        case 'from': {
          this.p++; let mod = this.name(); while (this.eatOp('.')) mod += '.' + this.name();
          this.expectKw('import'); const names: any[] = [];
          if (this.eatOp('*')) names.push({ name: '*', as: null });
          else { const par = this.eatOp('('); do { if (par && this.isOp(')')) break; const n = this.name(); let as = null; if (this.eatKw('as')) as = this.name(); names.push({ name: n, as }); } while (this.eatOp(',')); if (par) this.expectOp(')'); }
          return { t: 'from', mod, names, line };
        }
        case 'yield': case 'class': case 'async': case 'await': this.fail('this feature is not supported in this compiler'); break;
      }
    }
    const first = this.exprList();
    if (this.isOp('=')) {
      const targets = [first]; let value: any = null;
      while (this.eatOp('=')) { value = this.exprList(); if (this.isOp('=')) targets.push(value); }
      for (const tg of targets) this.checkTarget(tg, line);
      return { t: 'assign', targets, value, line };
    }
    const at = this.cur;
    if (at.t === 'OP' && /^(\+|-|\*|\/|\/\/|%|\*\*|&|\||\^|<<|>>)=$/.test(at.v)) {
      this.p++; const value = this.exprList(); this.checkTarget(first, line, true);
      return { t: 'aug', op: at.v.slice(0, -1), target: first, value, line };
    }
    return { t: 'expr', e: first, line };
  }
  checkTarget(n: any, line: number, aug = false) {
    if (n.t === 'name' || n.t === 'attr' || n.t === 'index') return;
    if (!aug && (n.t === 'tuple' || n.t === 'list')) { n.items.forEach((x: any) => this.checkTarget(x, line)); return; }
    throw new SyntaxErr('SyntaxError', n.t === 'call' ? "cannot assign to function call here. Maybe you meant '==' instead of '='?" : n.t === 'const' ? 'cannot assign to literal here. Maybe you meant \'==\' instead of \'=\'?' : "cannot assign to expression here. Maybe you meant '==' instead of '='?", line);
  }
  targetList(): any {
    const line = this.cur.line; const items = [this.postfix()];
    let comma = false;
    while (this.eatOp(',')) { comma = true; if (this.isKw('in')) break; items.push(this.postfix()); }
    return comma ? { t: 'tuple', items, line } : items[0];
  }
  exprList(): any {
    const line = this.cur.line; const first = this.test();
    if (!this.isOp(',')) return first;
    const items = [first];
    while (this.eatOp(',')) { if (this.endOfExpr()) break; items.push(this.test()); }
    return { t: 'tuple', items, line };
  }
  endOfExpr() { const c = this.cur; return c.t === 'NL' || c.t === 'END' || (c.t === 'OP' && (c.v === '=' || c.v === ')' || c.v === ']' || c.v === '}' || c.v === ':' || c.v === ';')); }
  test(): any {
    const line = this.cur.line;
    if (this.isKw('lambda')) {
      this.p++; const params = this.params(':'); this.expectOp(':'); const body = this.test();
      return { t: 'lambda', params, body, line };
    }
    const e = this.orTest();
    if (this.isKw('if')) {
      this.p++; const cond = this.orTest(); this.expectKw('else'); const other = this.test();
      return { t: 'ifexp', test: cond, a: e, b: other, line };
    }
    return e;
  }
  orTest(): any { let l = this.andTest(); while (this.isKw('or')) { const line = this.cur.line; this.p++; l = { t: 'bool', op: 'or', a: l, b: this.andTest(), line }; } return l; }
  andTest(): any { let l = this.notTest(); while (this.isKw('and')) { const line = this.cur.line; this.p++; l = { t: 'bool', op: 'and', a: l, b: this.notTest(), line }; } return l; }
  notTest(): any { if (this.isKw('not')) { const line = this.cur.line; this.p++; return { t: 'not', e: this.notTest(), line }; } return this.comparison(); }
  comparison(): any {
    const line = this.cur.line; const first = this.bin(0); const ops: string[] = []; const rest: any[] = [];
    for (;;) {
      const c = this.cur; let op: string | null = null;
      if (c.t === 'OP' && ['==', '!=', '<', '>', '<=', '>='].includes(c.v)) { op = c.v; this.p++; }
      else if (c.t === 'NAME' && c.v === 'in') { op = 'in'; this.p++; }
      else if (c.t === 'NAME' && c.v === 'not' && this.toks[this.p + 1].t === 'NAME' && this.toks[this.p + 1].v === 'in') { op = 'not in'; this.p += 2; }
      else if (c.t === 'NAME' && c.v === 'is') { this.p++; op = this.eatKw('not') ? 'is not' : 'is'; }
      if (!op) break;
      ops.push(op); rest.push(this.bin(0));
    }
    return ops.length ? { t: 'cmp', first, ops, rest, line } : first;
  }
  bin(level: number): any {
    const LEVELS = [['|'], ['^'], ['&'], ['<<', '>>'], ['+', '-'], ['*', '/', '//', '%', '@']];
    if (level >= LEVELS.length) return this.unary();
    let l = this.bin(level + 1);
    for (;;) {
      const c = this.cur;
      if (c.t === 'OP' && LEVELS[level].includes(c.v)) { this.p++; l = { t: 'bin', op: c.v, a: l, b: this.bin(level + 1), line: c.line }; } else break;
    }
    return l;
  }
  unary(): any {
    const c = this.cur;
    if (c.t === 'OP' && (c.v === '-' || c.v === '+' || c.v === '~')) { this.p++; return { t: 'unary', op: c.v, e: this.unary(), line: c.line }; }
    return this.power();
  }
  power(): any {
    const base = this.postfix();
    if (this.isOp('**')) { const line = this.cur.line; this.p++; return { t: 'bin', op: '**', a: base, b: this.unary(), line }; }
    return base;
  }
  postfix(): any {
    let e = this.atom();
    for (;;) {
      const c = this.cur; const line = c.line;
      if (c.t === 'OP' && c.v === '(') { this.p++; const { args, kws } = this.callArgs(); e = { t: 'call', f: e, args, kws, line }; }
      else if (c.t === 'OP' && c.v === '[') {
        this.p++; const idx = this.subscript(); this.expectOp(']'); e = { t: 'index', e, idx, line };
      } else if (c.t === 'OP' && c.v === '.') { this.p++; const name = this.cur.t === 'NAME' ? this.cur.v : this.fail(); this.p++; e = { t: 'attr', e, name, line }; }
      else break;
    }
    return e;
  }
  subscript(): any {
    const line = this.cur.line;
    const one = (): any => {
      let lo: any = null, hi: any = null, st: any = null;
      if (!this.isOp(':')) { lo = this.test(); if (!this.isOp(':')) return lo; }
      this.expectOp(':');
      if (!this.isOp(']') && !this.isOp(',') && !this.isOp(':')) hi = this.test();
      if (this.eatOp(':')) { if (!this.isOp(']') && !this.isOp(',')) st = this.test(); }
      return { t: 'slice', lo, hi, st, line };
    };
    const first = one();
    if (!this.isOp(',')) return first;
    const items = [first]; while (this.eatOp(',')) { if (this.isOp(']')) break; items.push(one()); }
    return { t: 'tuple', items, line };
  }
  callArgs(): { args: any[]; kws: any[] } {
    const args: any[] = []; const kws: any[] = [];
    while (!this.isOp(')')) {
      const line = this.cur.line;
      if (this.eatOp('**')) kws.push({ name: null, v: this.test() });
      else if (this.eatOp('*')) args.push({ t: 'star', e: this.test(), line });
      else if (this.cur.t === 'NAME' && this.toks[this.p + 1].t === 'OP' && this.toks[this.p + 1].v === '=' && !KEYWORDS.has(this.cur.v)) { const name = this.cur.v; this.p += 2; kws.push({ name, v: this.test() }); }
      else {
        const e = this.test();
        if (this.isKw('for')) args.push(this.comp('gen', e, null, line)); else args.push(e);
      }
      if (!this.eatOp(',')) break;
    }
    this.expectOp(')');
    return { args, kws };
  }
  comp(kind: string, e: any, val: any, line: number): any {
    const gens: any[] = [];
    while (this.isKw('for')) {
      this.p++; const target = this.targetList(); this.expectKw('in'); const iter = this.orTest(); const conds: any[] = [];
      while (this.isKw('if')) { this.p++; conds.push(this.orTest()); }
      gens.push({ target, iter, conds });
    }
    return { t: 'comp', kind, e, val, gens, line };
  }
  atom(): any {
    const c = this.cur; const line = c.line;
    if (c.t === 'NUM') { this.p++; return { t: 'const', v: c.v, line }; }
    if (c.t === 'STR') {
      const parts: any[] = [];
      while (this.cur.t === 'STR') {
        const s = this.cur; this.p++;
        if (s.f) parts.push(...this.fparts(s.v, !!s.raw, s.line)); else parts.push(s.raw ? s.v : unescape(s.v));
      }
      if (parts.every(x => typeof x === 'string')) return { t: 'const', v: parts.join(''), line };
      return { t: 'fstr', parts, line };
    }
    if (c.t === 'NAME') {
      if (c.v === 'True') { this.p++; return { t: 'const', v: true, line }; }
      if (c.v === 'False') { this.p++; return { t: 'const', v: false, line }; }
      if (c.v === 'None') { this.p++; return { t: 'const', v: null, line }; }
      if (c.v === 'lambda') return this.test();
      if (KEYWORDS.has(c.v)) this.fail();
      this.p++; return { t: 'name', n: c.v, line };
    }
    if (c.t === 'OP') {
      if (c.v === '(') {
        this.p++;
        if (this.eatOp(')')) return { t: 'tuple', items: [], line };
        const first = this.test();
        if (this.isKw('for')) { const g = this.comp('gen', first, null, line); this.expectOp(')'); return g; }
        if (this.isOp(',')) { const items = [first]; while (this.eatOp(',')) { if (this.isOp(')')) break; items.push(this.test()); } this.expectOp(')'); return { t: 'tuple', items, line }; }
        this.expectOp(')'); return first.t === 'tuple' ? first : { ...first, paren: true };
      }
      if (c.v === '[') {
        this.p++;
        if (this.eatOp(']')) return { t: 'list', items: [], line };
        const first = this.test();
        if (this.isKw('for')) { const g = this.comp('list', first, null, line); this.expectOp(']'); return g; }
        const items = [first]; while (this.eatOp(',')) { if (this.isOp(']')) break; items.push(this.test()); }
        this.expectOp(']'); return { t: 'list', items, line };
      }
      if (c.v === '{') {
        this.p++;
        if (this.eatOp('}')) return { t: 'dict', keys: [], vals: [], line };
        const first = this.test();
        if (this.eatOp(':')) {
          const v = this.test();
          if (this.isKw('for')) { const g = this.comp('dict', first, v, line); this.expectOp('}'); return g; }
          const keys = [first], vals = [v];
          while (this.eatOp(',')) { if (this.isOp('}')) break; keys.push(this.test()); this.expectOp(':'); vals.push(this.test()); }
          this.expectOp('}'); return { t: 'dict', keys, vals, line };
        }
        if (this.isKw('for')) { const g = this.comp('set', first, null, line); this.expectOp('}'); return g; }
        const items = [first]; while (this.eatOp(',')) { if (this.isOp('}')) break; items.push(this.test()); }
        this.expectOp('}'); return { t: 'setlit', items, line };
      }
      if (c.v === '...') { this.p++; return { t: 'const', v: null, line }; }
    }
    this.fail();
  }
  // split an f-string body into literal text and expression parts
  fparts(body: string, raw: boolean, line: number): any[] {
    const parts: any[] = []; let lit = ''; let i = 0;
    const flush = () => { if (lit) { parts.push(raw ? lit : unescape(lit)); lit = ''; } };
    while (i < body.length) {
      const ch = body[i];
      if (ch === '{' && body[i + 1] === '{') { lit += '{'; i += 2; continue; }
      if (ch === '}' && body[i + 1] === '}') { lit += '}'; i += 2; continue; }
      if (ch === '}') throw new SyntaxErr('SyntaxError', "f-string: single '}' is not allowed", line);
      if (ch !== '{') { lit += ch; i++; continue; }
      flush();
      let j = i + 1; let d = 0; let quote = ''; let exprEnd = -1; let specStart = -1; let conv = '';
      for (; j < body.length; j++) {
        const x = body[j];
        if (quote) { if (x === quote) quote = ''; continue; }
        if (x === '"' || x === "'") { quote = x; continue; }
        if ('([{'.includes(x)) d++;
        else if (')]'.includes(x)) d--;
        else if (x === '}') { if (d === 0) { if (exprEnd < 0) exprEnd = j; break; } d--; }
        else if (d === 0 && exprEnd < 0 && x === '!' && body[j + 1] !== '=' && /[rsa]/.test(body[j + 1] || '')) { exprEnd = j; conv = body[j + 1]; j++; }
        else if (d === 0 && exprEnd < 0 && x === ':') { exprEnd = j; specStart = j + 1; }
      }
      if (j >= body.length) throw new SyntaxErr('SyntaxError', "f-string: expecting '}'", line);
      let exprSrc = body.slice(i + 1, exprEnd);
      let spec: any[] | null = null;
      if (specStart >= 0 || conv) {
        const ss = body.indexOf(':', exprEnd); // spec begins after first ':' at depth 0
        if (specStart < 0 && ss > exprEnd && ss < j) specStart = ss + 1;
        if (specStart >= 0) spec = this.fparts(body.slice(specStart, j), raw, line);
      }
      let selfDoc = false;
      if (/=\s*$/.test(exprSrc) && !/[=!<>]=\s*$/.test(exprSrc)) { selfDoc = true; parts.push(exprSrc); exprSrc = exprSrc.replace(/=\s*$/, ''); if (!conv && !spec) conv = 'r'; }
      const sub = new Parser(lex(exprSrc.trim()));
      const e = sub.exprList();
      if (sub.cur.t !== 'NL' && sub.cur.t !== 'END') throw new SyntaxErr('SyntaxError', 'f-string: invalid syntax', line);
      const node = { t: 'fexpr', e, spec, conv, line };
      if (selfDoc) { /* the text before was pushed as a literal */ }
      parts.push(node);
      i = j + 1;
    }
    flush();
    return parts;
  }
}

// ---------- formatting helpers ----------
const isInt = (v: any) => typeof v === 'bigint';
const typeName = (v: any): string => {
  if (v === null) return 'NoneType'; if (typeof v === 'bigint') return 'int'; if (typeof v === 'number') return 'float'; if (typeof v === 'string') return 'str';
  if (typeof v === 'boolean') return 'bool'; if (Array.isArray(v)) return 'list'; if (v instanceof Tup) return 'tuple'; if (v instanceof PyDict) return 'dict';
  if (v instanceof PySet) return 'set'; if (v instanceof Fn) return 'function'; if (v instanceof Bi) return 'builtin_function_or_method'; if (v instanceof Range) return 'range';
  if (v instanceof Module) return 'module'; if (v instanceof PyExc) return v.cls; if (v instanceof FileObj) return '_io.TextIOWrapper'; if (v instanceof TypeObj) return 'type';
  if (v instanceof View) return 'dict_' + v.kind; return 'object';
};
function fmtFloat(v: number): string {
  if (Number.isNaN(v)) return 'nan'; if (!Number.isFinite(v)) return v > 0 ? 'inf' : '-inf';
  if (v === 0) return Object.is(v, -0) ? '-0.0' : '0.0';
  const a = Math.abs(v);
  if (a >= 1e16 || a < 1e-4) { let s = v.toExponential(); s = s.replace(/e([+-])(\d)$/, 'e$10$2'); return s.replace(/^(-?\d)e/, '$1e'); }
  let s = String(v); if (/e/.test(s)) s = v.toFixed(20).replace(/0+$/, '');
  return /[.]/.test(s) ? s : s + '.0';
}
function reprStr(s: string): string {
  const q = s.includes("'") && !s.includes('"') ? '"' : "'";
  let out = q;
  for (const ch of s) {
    if (ch === '\\') out += '\\\\'; else if (ch === '\n') out += '\\n'; else if (ch === '\t') out += '\\t'; else if (ch === '\r') out += '\\r';
    else if (ch === q) out += '\\' + q; else if (ch < ' ') out += '\\x' + ch.charCodeAt(0).toString(16).padStart(2, '0'); else out += ch;
  }
  return out + q;
}
function repr(v: any, seen: any[] = []): string {
  if (v === null) return 'None'; if (typeof v === 'boolean') return v ? 'True' : 'False'; if (typeof v === 'bigint') return v.toString();
  if (typeof v === 'number') return fmtFloat(v); if (typeof v === 'string') return reprStr(v);
  if (seen.includes(v)) return Array.isArray(v) ? '[...]' : '{...}';
  const s2 = [...seen, v];
  if (Array.isArray(v)) return '[' + v.map(x => repr(x, s2)).join(', ') + ']';
  if (v instanceof Tup) return '(' + v.a.map(x => repr(x, s2)).join(', ') + (v.a.length === 1 ? ',' : '') + ')';
  if (v instanceof PyDict) return '{' + [...v.m.values()].map(([k, x]) => repr(k, s2) + ': ' + repr(x, s2)).join(', ') + '}';
  if (v instanceof PySet) return v.m.size ? '{' + [...v.m.values()].map(x => repr(x, s2)).join(', ') + '}' : 'set()';
  if (v instanceof Range) return v.st === 1n ? `range(${v.s}, ${v.e})` : `range(${v.s}, ${v.e}, ${v.st})`;
  if (v instanceof View) return `dict_${v.kind}([` + viewItems(v).map(x => repr(x, s2)).join(', ') + '])';
  if (v instanceof Fn) return `<function ${v.name} at 0x7f3a2c1b>`;
  if (v instanceof Bi) return `<built-in function ${v.name}>`;
  if (v instanceof TypeObj) return `<class '${v.name}'>`;
  if (v instanceof Module) return `<module '${v.name}'>`;
  if (v instanceof PyExc) return `${v.cls}(${v.args.map(x => repr(x)).join(', ')})`;
  if (v instanceof FileObj) return `<_io.TextIOWrapper name=${reprStr(v.name)} mode=${reprStr(v.mode)}>`;
  return '<object>';
}
function str(v: any): string {
  if (typeof v === 'string') return v;
  if (v instanceof PyExc) return v.args.length === 0 ? '' : v.args.length === 1 ? (v.cls === 'KeyError' ? repr(v.args[0]) : str(v.args[0])) : repr(new Tup(v.args));
  return repr(v);
}
function viewItems(v: View): any[] { return [...v.d.m.values()].map(([k, x]) => v.kind === 'keys' ? k : v.kind === 'values' ? x : new Tup([k, x])); }
function keyOf(v: any): string {
  if (typeof v === 'string') return 's' + v;
  if (typeof v === 'bigint') return 'n' + v;
  if (typeof v === 'boolean') return 'n' + (v ? 1 : 0);
  if (typeof v === 'number') return Number.isInteger(v) ? 'n' + BigInt(v) : 'f' + v;
  if (v === null) return 'N';
  if (v instanceof Tup) return 't(' + v.a.map(keyOf).join(',') + ')';
  if (v instanceof Fn || v instanceof Bi || v instanceof TypeObj) return 'o' + (v as any).name;
  throw mkErr('TypeError', `unhashable type: '${typeName(v)}'`);
}
const toBig = (v: any): bigint => typeof v === 'boolean' ? (v ? 1n : 0n) : v;
const isNumV = (v: any) => typeof v === 'bigint' || typeof v === 'number' || typeof v === 'boolean';
const toF = (v: any): number => typeof v === 'bigint' ? Number(v) : typeof v === 'boolean' ? (v ? 1 : 0) : v;
function eq(a: any, b: any): boolean {
  if (isNumV(a) && isNumV(b)) { if (isInt(toBigOrNum(a)) && isInt(toBigOrNum(b))) return toBig(a) === toBig(b); return toF(a) === toF(b); }
  if (typeof a === 'string' || typeof b === 'string') return a === b;
  if (a === null || b === null) return a === b;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => eq(x, b[i]));
  if (a instanceof Tup && b instanceof Tup) return a.a.length === b.a.length && a.a.every((x, i) => eq(x, b.a[i]));
  if (a instanceof PyDict && b instanceof PyDict) { if (a.m.size !== b.m.size) return false; for (const [k, [, x]] of a.m) { const o = b.m.get(k); if (!o || !eq(x, o[1])) return false; } return true; }
  if (a instanceof PySet && b instanceof PySet) { if (a.m.size !== b.m.size) return false; for (const k of a.m.keys()) if (!b.m.has(k)) return false; return true; }
  if (a instanceof Range && b instanceof Range) return a.s === b.s && a.e === b.e && a.st === b.st;
  return a === b;
}
const toBigOrNum = (v: any) => typeof v === 'boolean' ? (v ? 1n : 0n) : v;
function cmpv(a: any, b: any, op: string): boolean {
  let c: number;
  if (isNumV(a) && isNumV(b)) { const x = toBigOrNum(a), y = toBigOrNum(b); c = x < y ? -1 : x > y ? 1 : 0; if (typeof x === 'number' && Number.isNaN(x) || typeof y === 'number' && Number.isNaN(y)) return false; }
  else if (typeof a === 'string' && typeof b === 'string') c = a < b ? -1 : a > b ? 1 : 0;
  else if ((Array.isArray(a) && Array.isArray(b)) || (a instanceof Tup && b instanceof Tup)) {
    const x: any[] = Array.isArray(a) ? a : a.a, y: any[] = Array.isArray(b) ? b : b.a; c = 0;
    for (let i = 0; i < Math.min(x.length, y.length) && c === 0; i++) { if (!eq(x[i], y[i])) c = cmpv(x[i], y[i], '<') ? -1 : 1; }
    if (c === 0) c = x.length < y.length ? -1 : x.length > y.length ? 1 : 0;
  } else throw mkErr('TypeError', `'${op}' not supported between instances of '${typeName(a)}' and '${typeName(b)}'`);
  return op === '<' ? c < 0 : op === '>' ? c > 0 : op === '<=' ? c <= 0 : c >= 0;
}
function truthy(v: any): boolean {
  if (v === null || v === false) return false; if (v === true) return true;
  if (typeof v === 'bigint') return v !== 0n; if (typeof v === 'number') return v !== 0; if (typeof v === 'string') return v.length > 0;
  if (Array.isArray(v)) return v.length > 0; if (v instanceof Tup) return v.a.length > 0; if (v instanceof PyDict || v instanceof PySet) return v.m.size > 0;
  if (v instanceof Range) return rangeLen(v) > 0n; if (v instanceof View) return v.d.m.size > 0;
  return true;
}
const rangeLen = (r: Range): bigint => { if (r.st > 0n) return r.e > r.s ? (r.e - r.s + r.st - 1n) / r.st : 0n; return r.s > r.e ? (r.s - r.e + (-r.st) - 1n) / (-r.st) : 0n; };
function* iterate(v: any): Generator<any> {
  if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) yield v[i]; return; }
  if (typeof v === 'string') { for (const ch of v) yield ch; return; }
  if (v instanceof Tup) { yield* v.a; return; }
  if (v instanceof Range) { if (v.st > 0n) for (let i = v.s; i < v.e; i += v.st) yield i; else for (let i = v.s; i > v.e; i += v.st) yield i; return; }
  if (v instanceof PyDict) { for (const [k] of [...v.m.values()]) yield k; return; }
  if (v instanceof PySet) { yield* [...v.m.values()]; return; }
  if (v instanceof View) { yield* viewItems(v); return; }
  if (v instanceof FileObj) { const t = vfs.get(v.name) ?? ''; const ls = t.split(/(?<=\n)/).filter(x => x !== ''); for (const l of ls) yield l; return; }
  throw mkErr('TypeError', `'${typeName(v)}' object is not iterable`);
}
const toList = (v: any): any[] => Array.isArray(v) ? v : [...iterate(v)];

// format spec mini-language
function fmtSpec(v: any, spec: string): string {
  if (!spec) return str(v);
  const m = /^(?:(.)?([<>=^]))?([+\- ])?(#)?(0)?(\d+)?([,_])?(?:\.(\d+))?([bcdeEfFgGnosxX%])?$/.exec(spec);
  if (!m) throw mkErr('ValueError', 'Invalid format specifier');
  let fill = m[1] ?? ' '; let align = m[2] ?? ''; const sign = m[3] ?? '-'; const zero = !!m[5]; const width = m[6] ? parseInt(m[6]) : 0;
  const grp = m[7]; const prec = m[8] !== undefined ? parseInt(m[8]) : -1; let type = m[9] ?? '';
  if (zero && !m[2]) { fill = '0'; align = '='; }
  let body: string; let neg = false;
  const numeric = isNumV(v);
  if (type === 's' || (!numeric && !type)) {
    if (type === 's' && numeric) throw mkErr('ValueError', `Unknown format code 's' for object of type '${typeName(v)}'`);
    body = str(v); if (prec >= 0) body = body.slice(0, prec); if (!align) align = '<';
  } else {
    if (!numeric) throw mkErr('ValueError', `Unknown format code '${type}' for object of type '${typeName(v)}'`);
    let x: any = typeof v === 'boolean' ? (v ? 1n : 0n) : v;
    if (!type) type = typeof x === 'bigint' ? 'd' : '';
    if (type === 'd' || type === 'n') { if (typeof x === 'number') throw mkErr('ValueError', "Unknown format code 'd' for object of type 'float'"); }
    if ('bcoxX'.includes(type) && type) { if (typeof x === 'number') throw mkErr('ValueError', `Unknown format code '${type}' for object of type 'float'`); }
    if (typeof x === 'bigint') { neg = x < 0n; const ab = neg ? -x : x;
      if (type === 'd' || type === 'n') body = ab.toString(); else if (type === 'x') body = (m[4] ? '0x' : '') + ab.toString(16); else if (type === 'X') body = (m[4] ? '0X' : '') + ab.toString(16).toUpperCase();
      else if (type === 'o') body = (m[4] ? '0o' : '') + ab.toString(8); else if (type === 'b') body = (m[4] ? '0b' : '') + ab.toString(2); else if (type === 'c') body = String.fromCharCode(Number(ab));
      else { x = Number(x); neg = x < 0; body = fmtFloatType(Math.abs(x), type, prec); }
    } else {
      neg = x < 0 || Object.is(x, -0); const ab = Math.abs(x);
      body = !type && prec < 0 ? fmtFloat(ab) : fmtFloatType(ab, type || 'g', prec, !type);
    }
    if (grp) { const parts = body.split('.'); parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, grp); body = parts.join('.'); }
    const sg = neg ? '-' : sign === '+' ? '+' : sign === ' ' ? ' ' : '';
    if (!align) align = '>';
    if (align === '=') { const padn = Math.max(0, width - sg.length - body.length); return sg + fill.repeat(padn) + body; }
    body = sg + body;
  }
  const padn = Math.max(0, width - [...body].length);
  if (align === '<') return body + fill.repeat(padn);
  if (align === '>') return fill.repeat(padn) + body;
  if (align === '^') { const l = Math.floor(padn / 2); return fill.repeat(l) + body + fill.repeat(padn - l); }
  return body;
}
function fmtFloatType(a: number, type: string, prec: number, noType = false): string {
  if (!Number.isFinite(a)) return Number.isNaN(a) ? 'nan' : 'inf';
  const p = prec < 0 ? 6 : prec;
  switch (type) {
    case 'f': case 'F': return a.toFixed(p);
    case 'e': case 'E': { const s = a.toExponential(p).replace(/e([+-])(\d)$/, 'e$10$2'); return type === 'E' ? s.toUpperCase() : s; }
    case '%': return (a * 100).toFixed(p) + '%';
    default: { // g
      if (noType && prec < 0) return fmtFloat(a);
      const P = prec < 0 ? 6 : prec === 0 ? 1 : prec; if (a === 0) return '0';
      const ex = Math.floor(Math.log10(a));
      if (ex < -4 || ex >= P) return a.toExponential(P - 1).replace(/\.?0+e/, 'e').replace(/e([+-])(\d)$/, 'e$10$2');
      let s = a.toFixed(Math.max(0, P - 1 - ex)); if (s.includes('.')) s = s.replace(/\.?0+$/, ''); return noType && !s.includes('.') ? s + '.0' : s;
    }
  }
}
function percentFormat(fmt: string, arg: any): string {
  const args = arg instanceof Tup ? arg.a : [arg]; let ai = 0;
  const out = fmt.replace(/%(?:\(([^)]*)\))?([-+ 0#]*)(\*|\d+)?(?:\.(\d+))?([diouxXeEfFgGcrsa%])/g, (_m, key: string, flags: string, w: string, p: string, t: string) => {
    if (t === '%') return '%';
    let v: any;
    if (key !== undefined) { const d = arg as PyDict; const e = d.m.get('s' + key); if (!e) throw keyErr(key); v = e[1]; }
    else { if (ai >= args.length) throw mkErr('TypeError', 'not enough arguments for format string'); v = args[ai++]; }
    let spec = '';
    if (flags.includes('-')) spec += '<'; else if (flags.includes('0') && t !== 's') spec += '0';
    if (flags.includes('+')) spec = (spec === '<' ? '<' : '') + '+' + (spec === '0' ? '0' : '');
    if (w) spec += w; if (p !== undefined) spec += '.' + p;
    if (t === 's') return fmtSpec(str(v), spec.replace(/[+0]/g, m2 => m2 === '0' && /\d/.test(spec[spec.indexOf('0') - 1] || '') ? '0' : ''));
    if (t === 'r') return fmtSpec(repr(v), spec);
    if (t === 'c') return typeof v === 'string' ? v : String.fromCharCode(Number(toBig(v)));
    if ('di'.includes(t)) { if (!isNumV(v)) throw mkErr('TypeError', `%d format: a real number is required, not ${typeName(v)}`); return fmtSpec(typeof v === 'number' ? BigInt(Math.trunc(v)) : toBig(v), spec); }
    if ('fFeEgG'.includes(t)) { if (!isNumV(v)) throw mkErr('TypeError', `must be real number, not ${typeName(v)}`); return fmtSpec(toF(v), spec + t); }
    return fmtSpec(toBig(v), spec + t);
  });
  if (ai < args.length && !(arg instanceof PyDict)) throw mkErr('TypeError', 'not all arguments converted during string formatting');
  return out;
}
function strFormat(fmt: string, args: any[], kw: Record<string, any>): string {
  let auto = 0;
  return fmt.replace(/\{\{|\}\}|\{([^{}]*)\}/g, (m, field: string | undefined) => {
    if (m === '{{') return '{'; if (m === '}}') return '}';
    let name = field!; let spec = ''; let conv = '';
    const ci = name.indexOf(':'); if (ci >= 0) { spec = name.slice(ci + 1); name = name.slice(0, ci); }
    const bi = name.indexOf('!'); if (bi >= 0) { conv = name.slice(bi + 1); name = name.slice(0, bi); }
    const base = name.split(/[.[]/)[0]; let v: any;
    if (base === '') { if (auto >= args.length) throw mkErr('IndexError', 'Replacement index ' + auto + ' out of range for positional args tuple'); v = args[auto++]; }
    else if (/^\d+$/.test(base)) { const k = parseInt(base); if (k >= args.length) throw mkErr('IndexError', 'Replacement index ' + k + ' out of range for positional args tuple'); v = args[k]; }
    else { if (!(base in kw)) throw keyErr(base); v = kw[base]; }
    if (conv === 'r') v = repr(v); else if (conv === 's') v = str(v);
    return fmtSpec(v, spec);
  });
}

// ---------- interpreter ----------
const BRK = { k: 'break' }; const CNT = { k: 'continue' };
class Ret { constructor(public v: any) {} }
type Sig = undefined | typeof BRK | typeof CNT | Ret;

class Interp {
  out: string[] = []; outLen = 0; steps = 0; depth = 0; start = Date.now();
  needInput = false; stdinLines: string[]; sinPos = 0; global = new Scope(null); builtins = new Map<string, any>();
  curLine = 0; excStack: PyExc[] = []; clock = 0; seed: number | null = null; src: string[];
  constructor(stdin: string, src: string) {
    this.stdinLines = stdin === '' ? [] : stdin.replace(/\r\n?/g, '\n').split('\n'); if (stdin.endsWith('\n')) this.stdinLines.pop();
    this.src = src.split('\n');
    this.setupBuiltins();
  }
  write(s: string) { this.outLen += s.length; if (this.outLen > 200000) throw new Stop('Output limit reached (the program printed too much).'); this.out.push(s); }
  tick() { if (++this.steps > 4000000 || ((this.steps & 8191) === 0 && Date.now() - this.start > 4500)) throw new Stop('The program ran for too long and was stopped (is there an infinite loop?).'); }
  rnd(): number { if (this.seed === null) return Math.random(); this.seed = (this.seed * 1103515245 + 12345) % 2147483648; return this.seed / 2147483648; }

  // ----- builtins -----
  setupBuiltins() {
    const B = this.builtins; const self = this;
    const def = (name: string, fn: (a: any[], k: Record<string, any>) => any) => B.set(name, new Bi(name, fn));
    const need = (name: string, a: any[], lo: number, hi = lo) => { if (a.length < lo || a.length > hi) throw mkErr('TypeError', hi === lo ? `${name}() takes exactly ${lo} argument${lo === 1 ? '' : 's'} (${a.length} given)` : `${name} expected ${lo === hi ? lo : 'at most ' + hi} argument${hi === 1 ? '' : 's'}, got ${a.length}`); };
    def('print', (a, k) => { const sep = k.sep === undefined || k.sep === null ? ' ' : str(k.sep); const end = k.end === undefined || k.end === null ? '\n' : str(k.end); self.write(a.map(str).join(sep) + end); return null; });
    def('input', (a) => {
      if (a.length) self.write(str(a[0]));
      if (self.sinPos >= self.stdinLines.length) { self.needInput = true; throw mkErr('EOFError', 'EOF when reading a line'); }
      const line = self.stdinLines[self.sinPos++]; self.write(line + '\n'); return line;
    });
    const mkInt = (a: any[], k: Record<string, any>): any => {
      const v = a[0]; const base = a.length > 1 ? Number(a[1]) : k.base !== undefined ? Number(k.base) : 10;
      if (a.length === 0) return 0n;
      if (typeof v === 'bigint') return v; if (typeof v === 'boolean') return v ? 1n : 0n;
      if (typeof v === 'number') { if (!Number.isFinite(v)) throw mkErr(Number.isNaN(v) ? 'ValueError' : 'OverflowError', Number.isNaN(v) ? 'cannot convert float NaN to integer' : 'cannot convert float infinity to integer'); return BigInt(Math.trunc(v)); }
      if (typeof v === 'string') {
        const s = v.trim().replace(/_/g, '');
        const ok = base === 10 ? /^[+-]?\d+$/.test(s) : base === 16 ? /^[+-]?(0[xX])?[0-9a-fA-F]+$/.test(s) : base === 2 ? /^[+-]?(0[bB])?[01]+$/.test(s) : base === 8 ? /^[+-]?(0[oO])?[0-7]+$/.test(s) : false;
        if (!ok) throw mkErr('ValueError', `invalid literal for int() with base ${base}: ${repr(v)}`);
        if (base === 10) return BigInt(s);
        const neg = s.startsWith('-'); const body = s.replace(/^[+-]/, '').replace(/^0[xXbBoO]/, ''); const r = BigInt(parseInt(body, base)); return neg ? -r : r;
      }
      throw mkErr('TypeError', `int() argument must be a string, a bytes-like object or a real number, not '${typeName(v)}'`);
    };
    const mkFloat = (a: any[]): any => {
      if (!a.length) return 0.0; const v = a[0];
      if (typeof v === 'number') return v; if (typeof v === 'bigint') return Number(v); if (typeof v === 'boolean') return v ? 1 : 0;
      if (typeof v === 'string') {
        const s = v.trim().replace(/_/g, '').toLowerCase();
        if (/^[+-]?(inf|infinity)$/.test(s)) return s.startsWith('-') ? -Infinity : Infinity; if (/^[+-]?nan$/.test(s)) return NaN;
        if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/.test(s)) throw mkErr('ValueError', `could not convert string to float: ${repr(v)}`);
        return parseFloat(s);
      }
      throw mkErr('TypeError', `float() argument must be a string or a real number, not '${typeName(v)}'`);
    };
    const T = (name: string, fn: (a: any[], k: Record<string, any>) => any) => B.set(name, new TypeObj(name, fn));
    T('int', mkInt); T('float', (a) => mkFloat(a)); T('str', (a) => a.length ? str(a[0]) : '');
    T('bool', (a) => a.length ? truthy(a[0]) : false);
    T('list', (a) => a.length ? [...iterate(a[0])] : []); T('tuple', (a) => new Tup(a.length ? [...iterate(a[0])] : []));
    T('set', (a) => { const s = new PySet(); if (a.length) for (const x of iterate(a[0])) s.m.set(keyOf(x), x); return s; });
    T('dict', (a, k) => { const d = new PyDict(); if (a.length) { const src = a[0]; if (src instanceof PyDict) for (const [kk, v] of src.m) d.m.set(kk, v); else for (const it of iterate(src)) { const p = toList(it); if (p.length !== 2) throw mkErr('ValueError', 'dictionary update sequence element has wrong length'); d.m.set(keyOf(p[0]), [p[0], p[1]]); } } for (const key of Object.keys(k)) d.m.set('s' + key, [key, k[key]]); return d; });
    T('range', (a) => {
      need('range', a, 1, 3); const n = a.map(x => { if (!isInt(toBigOrNum(x))) throw mkErr('TypeError', `'${typeName(x)}' object cannot be interpreted as an integer`); return toBig(x); });
      const r = n.length === 1 ? new Range(0n, n[0], 1n) : new Range(n[0], n[1], n.length === 3 ? n[2] : 1n);
      if (r.st === 0n) throw mkErr('ValueError', 'range() arg 3 must not be zero'); return r;
    });
    def('len', (a) => { need('len', a, 1); const v = a[0];
      if (typeof v === 'string') return BigInt([...v].length); if (Array.isArray(v)) return BigInt(v.length); if (v instanceof Tup) return BigInt(v.a.length);
      if (v instanceof PyDict || v instanceof PySet) return BigInt(v.m.size); if (v instanceof Range) return rangeLen(v); if (v instanceof View) return BigInt(v.d.m.size);
      throw mkErr('TypeError', `object of type '${typeName(v)}' has no len()`); });
    def('abs', (a) => { need('abs', a, 1); const v = a[0]; if (typeof v === 'bigint') return v < 0n ? -v : v; if (typeof v === 'number') return Math.abs(v); if (typeof v === 'boolean') return v ? 1n : 0n; throw mkErr('TypeError', `bad operand type for abs(): '${typeName(v)}'`); });
    const numCheck = (name: string, v: any) => { if (!isNumV(v)) throw mkErr('TypeError', `unsupported operand type(s) for +: 'int' and '${typeName(v)}'`); void name; };
    def('sum', (a) => { let t: any = a.length > 1 ? a[1] : 0n; for (const x of iterate(a[0])) { numCheck('sum', x); t = self.binop('+', t, x); } return t; });
    const pick = (name: string, sign: number) => (a: any[], k: Record<string, any>) => {
      const items = a.length === 1 ? [...iterate(a[0])] : a;
      if (!items.length) { if (k.default !== undefined) return k.default; throw mkErr('ValueError', `${name}() arg is an empty sequence`); }
      let best = items[0]; let bk = k.key ? self.call(k.key, [best]) : best;
      for (let i = 1; i < items.length; i++) { const kk = k.key ? self.call(k.key, [items[i]]) : items[i]; if (sign > 0 ? cmpv(kk, bk, '>') : cmpv(kk, bk, '<')) { best = items[i]; bk = kk; } }
      return best;
    };
    def('max', pick('max', 1)); def('min', pick('min', -1));
    def('round', (a, k) => {
      const v = a[0]; const nd = a.length > 1 ? a[1] : k.ndigits;
      if (typeof v === 'bigint' || typeof v === 'boolean') return toBig(v);
      if (typeof v !== 'number') throw mkErr('TypeError', `type ${typeName(v)} doesn't define __round__ method`);
      if (nd === undefined || nd === null) { const f = Math.floor(v); const d = v - f; const r = d < 0.5 ? f : d > 0.5 ? f + 1 : (f % 2 === 0 ? f : f + 1); return BigInt(r); }
      const n = Number(nd); const m = Math.pow(10, n); const sc = v * m; const fl = Math.floor(sc);
      const r = Math.abs(sc - fl - 0.5) < 1e-9 && Math.abs(sc) < 1e15 ? (fl % 2 === 0 ? fl : fl + 1) / m : Number(v.toFixed(Math.max(0, n)));
      return n < 0 ? Math.round(v / m) * m : r;
    });
    def('sorted', (a, k) => { const l = [...iterate(a[0])]; return self.sortList(l, k.key, !!k.reverse && truthy(k.reverse)); });
    def('reversed', (a) => [...iterate(a[0])].reverse());
    def('enumerate', (a, k) => { let i = BigInt(a.length > 1 ? a[1] : k.start ?? 0); return [...iterate(a[0])].map(x => new Tup([i++, x])); });
    def('zip', (a) => { const ls = a.map(x => [...iterate(x)]); const n = ls.length ? Math.min(...ls.map(l => l.length)) : 0; const r: any[] = []; for (let i = 0; i < n; i++) r.push(new Tup(ls.map(l => l[i]))); return r; });
    def('map', (a) => { const ls = a.slice(1).map(x => [...iterate(x)]); const n = Math.min(...ls.map(l => l.length)); const r: any[] = []; for (let i = 0; i < n; i++) r.push(self.call(a[0], ls.map(l => l[i]))); return r; });
    def('filter', (a) => [...iterate(a[1])].filter(x => a[0] === null ? truthy(x) : truthy(self.call(a[0], [x]))));
    def('any', (a) => { for (const x of iterate(a[0])) if (truthy(x)) return true; return false; });
    def('all', (a) => { for (const x of iterate(a[0])) if (!truthy(x)) return false; return true; });
    def('repr', (a) => repr(a[0]));
    def('type', (a) => { need('type', a, 1); const n = typeName(a[0]); return B.get(n) instanceof TypeObj ? B.get(n) : new TypeObj(n); });
    def('isinstance', (a) => { need('isinstance', a, 2); const ts = a[1] instanceof Tup ? a[1].a : [a[1]]; const tn = typeName(a[0]);
      return ts.some((t: any) => { if (!(t instanceof TypeObj)) throw mkErr('TypeError', 'isinstance() arg 2 must be a type, a tuple of types, or a union'); return t.name === tn || (t.name === 'int' && tn === 'bool') || (a[0] instanceof PyExc && isSub(a[0].cls, t.name)); }); });
    def('callable', (a) => a[0] instanceof Fn || a[0] instanceof Bi || a[0] instanceof TypeObj);
    def('ord', (a) => { if (typeof a[0] !== 'string' || [...a[0]].length !== 1) throw mkErr('TypeError', `ord() expected a character, but string of length ${typeof a[0] === 'string' ? a[0].length : 0} found`); return BigInt((a[0] as string).codePointAt(0) as number); });
    def('chr', (a) => String.fromCodePoint(Number(toBig(a[0]))));
    def('bin', (a) => { const v = toBig(a[0]); return (v < 0n ? '-0b' : '0b') + (v < 0n ? -v : v).toString(2); });
    def('hex', (a) => { const v = toBig(a[0]); return (v < 0n ? '-0x' : '0x') + (v < 0n ? -v : v).toString(16); });
    def('oct', (a) => { const v = toBig(a[0]); return (v < 0n ? '-0o' : '0o') + (v < 0n ? -v : v).toString(8); });
    def('divmod', (a) => new Tup([self.binop('//', a[0], a[1]), self.binop('%', a[0], a[1])]));
    def('pow', (a) => self.binop('**', a[0], a[1]));
    def('id', (a) => BigInt(140000000 + (typeof a[0] === 'bigint' ? Number(a[0]) % 1000 : 12345)));
    def('format', (a) => fmtSpec(a[0], a.length > 1 ? a[1] : ''));
    def('open', (a, k) => {
      const name = str(a[0]); const mode = a.length > 1 ? str(a[1]) : k.mode !== undefined ? str(k.mode) : 'r';
      if (mode.startsWith('r')) { if (!vfs.has(name)) throw mkErr('FileNotFoundError', `[Errno 2] No such file or directory: ${repr(name)}`); }
      else if (mode.startsWith('w')) vfs.set(name, ''); else if (mode.startsWith('a')) { if (!vfs.has(name)) vfs.set(name, ''); }
      else throw mkErr('ValueError', `invalid mode: ${repr(mode)}`);
      const f = new FileObj(name, mode); if (mode.startsWith('a')) f.pos = (vfs.get(name) ?? '').length; return f;
    });
    def('exit', () => { throw new Stop('__exit__'); }); B.set('quit', B.get('exit'));
    def('help', () => { self.write('Help is not available in this compiler.\n'); return null; });
    def('dir', () => []);
    def('globals', () => { const d = new PyDict(); for (const [kk, v] of self.global.vars) d.m.set('s' + kk, [kk, v]); return d; });
    // exceptions
    for (const name of Object.keys(PARENT).concat(['BaseException'])) B.set(name, new TypeObj(name, (a) => new PyExc(name, a)));
    // modules
    const math: Record<string, any> = { pi: Math.PI, e: Math.E, tau: 2 * Math.PI, inf: Infinity, nan: NaN };
    const m1 = (name: string, f: (x: number) => number, dom?: (x: number) => boolean) => { math[name] = new Bi(name, (a) => { need(name, a, 1); if (!isNumV(a[0])) throw mkErr('TypeError', `must be real number, not ${typeName(a[0])}`); const x = toF(a[0]); if (dom && !dom(x)) throw mkErr('ValueError', 'math domain error'); return f(x); }); };
    m1('sqrt', Math.sqrt, x => x >= 0); m1('sin', Math.sin); m1('cos', Math.cos); m1('tan', Math.tan); m1('asin', Math.asin, x => Math.abs(x) <= 1); m1('acos', Math.acos, x => Math.abs(x) <= 1); m1('atan', Math.atan);
    m1('exp', Math.exp); m1('fabs', Math.abs); m1('radians', x => x * Math.PI / 180); m1('degrees', x => x * 180 / Math.PI); m1('log2', Math.log2, x => x > 0); m1('log10', Math.log10, x => x > 0);
    math.floor = new Bi('floor', (a) => typeof a[0] === 'bigint' ? a[0] : BigInt(Math.floor(toF(a[0]))));
    math.ceil = new Bi('ceil', (a) => typeof a[0] === 'bigint' ? a[0] : BigInt(Math.ceil(toF(a[0]))));
    math.trunc = new Bi('trunc', (a) => typeof a[0] === 'bigint' ? a[0] : BigInt(Math.trunc(toF(a[0]))));
    math.pow = new Bi('pow', (a) => Math.pow(toF(a[0]), toF(a[1])));
    math.log = new Bi('log', (a) => { const x = toF(a[0]); if (x <= 0) throw mkErr('ValueError', 'math domain error'); return a.length > 1 ? Math.log(x) / Math.log(toF(a[1])) : Math.log(x); });
    math.hypot = new Bi('hypot', (a) => Math.hypot(...a.map(toF)));
    math.atan2 = new Bi('atan2', (a) => Math.atan2(toF(a[0]), toF(a[1])));
    math.factorial = new Bi('factorial', (a) => { if (!isInt(toBigOrNum(a[0]))) throw mkErr('TypeError', "'float' object cannot be interpreted as an integer"); let n = toBig(a[0]); if (n < 0n) throw mkErr('ValueError', 'factorial() not defined for negative values'); let r = 1n; while (n > 1n) { r *= n; n--; } return r; });
    math.gcd = new Bi('gcd', (a) => { let x = toBig(a[0]), y = toBig(a[1]); if (x < 0n) x = -x; if (y < 0n) y = -y; while (y) { [x, y] = [y, x % y]; } return x; });
    math.isqrt = new Bi('isqrt', (a) => BigInt(Math.floor(Math.sqrt(Number(toBig(a[0]))))));
    math.isnan = new Bi('isnan', (a) => Number.isNaN(toF(a[0])));
    const rand: Record<string, any> = {};
    const randrange = (lo: bigint, hi: bigint, st = 1n): bigint => { const n = Number(rangeLen(new Range(lo, hi, st))); if (n <= 0) throw mkErr('ValueError', 'empty range in randrange()'); return lo + BigInt(Math.floor(self.rnd() * n)) * st; };
    rand.randint = new Bi('randint', (a) => { need('randint', a, 2); const lo = toBig(a[0]), hi = toBig(a[1]); if (hi < lo) throw mkErr('ValueError', `empty range in randrange(${lo}, ${hi + 1n})`); return randrange(lo, hi + 1n); });
    rand.randrange = new Bi('randrange', (a) => a.length === 1 ? randrange(0n, toBig(a[0])) : randrange(toBig(a[0]), toBig(a[1]), a.length > 2 ? toBig(a[2]) : 1n));
    rand.random = new Bi('random', () => self.rnd());
    rand.uniform = new Bi('uniform', (a) => toF(a[0]) + (toF(a[1]) - toF(a[0])) * self.rnd());
    rand.choice = new Bi('choice', (a) => { const l = [...iterate(a[0])]; if (!l.length) throw mkErr('IndexError', 'Cannot choose from an empty sequence'); return l[Math.floor(self.rnd() * l.length)]; });
    rand.shuffle = new Bi('shuffle', (a) => { const l = a[0] as any[]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(self.rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return null; });
    rand.sample = new Bi('sample', (a) => { const l = [...iterate(a[0])]; const n = Number(toBig(a[1])); if (n > l.length) throw mkErr('ValueError', 'Sample larger than population or is negative'); const r: any[] = []; while (r.length < n) r.push(l.splice(Math.floor(self.rnd() * l.length), 1)[0]); return r; });
    rand.seed = new Bi('seed', (a) => { self.seed = a.length && a[0] !== null ? Math.abs(Number(typeof a[0] === 'string' ? a[0].length : toBig(a[0]))) % 2147483648 : null; return null; });
    const time: Record<string, any> = {};
    time.sleep = new Bi('sleep', (a) => { self.clock += toF(a[0]); self.write(''); return null; });
    time.time = new Bi('time', () => Date.now() / 1000 + self.clock);
    time.perf_counter = time.time;
    time.ctime = new Bi('ctime', () => new Date().toString().slice(0, 24));
    const string: Record<string, any> = { ascii_lowercase: 'abcdefghijklmnopqrstuvwxyz', ascii_uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', digits: '0123456789', ascii_letters: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', punctuation: '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~' };
    this.modules = { math: new Module('math', math), random: new Module('random', rand), time: new Module('time', time), string: new Module('string', string) };
  }
  modules: Record<string, Module> = {};

  sortList(l: any[], key: any, rev: boolean): any[] {
    const keyed = l.map((x, i) => ({ x, k: key ? this.call(key, [x]) : x, i }));
    keyed.sort((p, q) => { if (cmpv(p.k, q.k, '<')) return -1; if (cmpv(q.k, p.k, '<')) return 1; return p.i - q.i; });
    if (rev) { keyed.reverse(); /* keep stability for equal keys */ const out: typeof keyed = []; let i = 0; while (i < keyed.length) { let j = i; while (j + 1 < keyed.length && eq(keyed[j + 1].k, keyed[i].k)) j++; for (let t = j; t >= i; t--) out.push(keyed[t]); i = j + 1; } return out.map(o => o.x); }
    return keyed.map(o => o.x);
  }

  // ----- operators -----
  binop(op: string, a: any, b: any): any {
    const an = isNumV(a), bn = isNumV(b);
    if (an && bn) {
      const x = toBigOrNum(a), y = toBigOrNum(b);
      if (typeof x === 'bigint' && typeof y === 'bigint') {
        switch (op) {
          case '+': return x + y; case '-': return x - y; case '*': return x * y;
          case '/': if (y === 0n) throw mkErr('ZeroDivisionError', 'division by zero'); return Number(x) / Number(y);
          case '//': { if (y === 0n) throw mkErr('ZeroDivisionError', 'integer division or modulo by zero'); let q = x / y; if ((x % y !== 0n) && ((x < 0n) !== (y < 0n))) q -= 1n; return q; }
          case '%': { if (y === 0n) throw mkErr('ZeroDivisionError', 'integer modulo by zero'); const r = x % y; return r !== 0n && ((r < 0n) !== (y < 0n)) ? r + y : r; }
          case '**': if (y < 0n) return Math.pow(Number(x), Number(y)); if (y > 100000n) throw mkErr('OverflowError', 'exponent too large'); return x ** y;
          case '&': return a === true && b === true ? true : (typeof a === 'boolean' && typeof b === 'boolean') ? (x & y) !== 0n : x & y;
          case '|': return (typeof a === 'boolean' && typeof b === 'boolean') ? (x | y) !== 0n : x | y;
          case '^': return (typeof a === 'boolean' && typeof b === 'boolean') ? (x ^ y) !== 0n : x ^ y;
          case '<<': if (y < 0n) throw mkErr('ValueError', 'negative shift count'); return x << y; case '>>': if (y < 0n) throw mkErr('ValueError', 'negative shift count'); return x >> y;
        }
      } else {
        const p = toF(x), q = toF(y);
        switch (op) {
          case '+': return p + q; case '-': return p - q; case '*': return p * q;
          case '/': if (q === 0) throw mkErr('ZeroDivisionError', 'float division by zero'); return p / q;
          case '//': if (q === 0) throw mkErr('ZeroDivisionError', 'float floor division by zero'); return Math.floor(p / q);
          case '%': { if (q === 0) throw mkErr('ZeroDivisionError', 'float modulo by zero'); const r = p % q; return r !== 0 && ((r < 0) !== (q < 0)) ? r + q : r; }
          case '**': return Math.pow(p, q);
        }
      }
    }
    if (op === '+') {
      if (typeof a === 'string' && typeof b === 'string') return a + b;
      if (Array.isArray(a) && Array.isArray(b)) return a.concat(b);
      if (a instanceof Tup && b instanceof Tup) return new Tup(a.a.concat(b.a));
      if (typeof a === 'string' || Array.isArray(a) || a instanceof Tup) throw mkErr('TypeError', `can only concatenate ${typeName(a)} (not "${typeName(b)}") to ${typeName(a)}`);
    }
    if (op === '*') {
      const rep = (s: any, n: any): any => { const k = Number(toBig(n)); const c = k < 0 ? 0 : k; if (typeof s === 'string') { if (s.length * c > 5000000) throw mkErr('MemoryError', 'out of memory'); return s.repeat(c); } if (Array.isArray(s)) { const r: any[] = []; for (let i = 0; i < c; i++) r.push(...s); return r; } const r: any[] = []; for (let i = 0; i < c; i++) r.push(...(s as Tup).a); return new Tup(r); };
      if ((typeof a === 'string' || Array.isArray(a) || a instanceof Tup) && isInt(toBigOrNum(b))) return rep(a, b);
      if ((typeof b === 'string' || Array.isArray(b) || b instanceof Tup) && isInt(toBigOrNum(a))) return rep(b, a);
      if (typeof a === 'string' || typeof b === 'string' || Array.isArray(a) || Array.isArray(b)) throw mkErr('TypeError', `can't multiply sequence by non-int of type '${typeName(typeof a === 'string' || Array.isArray(a) ? b : a)}'`);
    }
    if (op === '%' && typeof a === 'string') return percentFormat(a, b);
    if ((op === '-' || op === '&' || op === '|' || op === '^') && a instanceof PySet && b instanceof PySet) {
      const r = new PySet();
      if (op === '|') { for (const [k, v] of a.m) r.m.set(k, v); for (const [k, v] of b.m) r.m.set(k, v); }
      else if (op === '&') { for (const [k, v] of a.m) if (b.m.has(k)) r.m.set(k, v); }
      else if (op === '-') { for (const [k, v] of a.m) if (!b.m.has(k)) r.m.set(k, v); }
      else { for (const [k, v] of a.m) if (!b.m.has(k)) r.m.set(k, v); for (const [k, v] of b.m) if (!a.m.has(k)) r.m.set(k, v); }
      return r;
    }
    throw mkErr('TypeError', `unsupported operand type(s) for ${op === '**' ? '** or pow()' : op}: '${typeName(a)}' and '${typeName(b)}'`);
  }
  contains(c: any, x: any): boolean {
    if (typeof c === 'string') { if (typeof x !== 'string') throw mkErr('TypeError', `'in <string>' requires string as left operand, not ${typeName(x)}`); return c.includes(x); }
    if (c instanceof PyDict) return c.m.has(keyOf(x)); if (c instanceof PySet) return c.m.has(keyOf(x));
    if (c instanceof Range) { for (const v of iterate(c)) if (eq(v, x)) return true; return false; }
    for (const v of iterate(c)) if (eq(v, x)) return true; return false;
  }

  // ----- name handling -----
  lookup(name: string, sc: Scope, line: number): any {
    if (sc.fn && sc.fn.locals.has(name) && !sc.vars.has(name) && !sc.fn.gl.has(name) && !sc.fn.nl.has(name)) throw mkErr('UnboundLocalError', `cannot access local variable '${name}' where it is not associated with a value`);
    for (let s: Scope | null = sc; s; s = s.parent) { if (s.vars.has(name)) return s.vars.get(name); }
    const b = this.builtins.get(name); if (b !== undefined) return b;
    this.curLine = line; throw mkErr('NameError', `name '${name}' is not defined`);
  }
  assignName(name: string, v: any, sc: Scope) {
    if (sc.fn && sc.fn.gl.has(name)) { this.global.vars.set(name, v); return; }
    if (sc.fn && sc.fn.nl.has(name)) { for (let s = sc.parent; s; s = s.parent) if (s.vars.has(name) && s !== this.global) { s.vars.set(name, v); return; } }
    sc.vars.set(name, v);
  }
  prescan(stmts: any[], fn: Fn) {
    const addT = (t: any) => { if (t.t === 'name') fn.locals.add(t.n); else if (t.t === 'tuple' || t.t === 'list') t.items.forEach(addT); };
    const walk = (list: any[]) => {
      for (const s of list) {
        switch (s.t) {
          case 'assign': s.targets.forEach(addT); break; case 'aug': addT(s.target); break;
          case 'for': addT(s.target); walk(s.body); walk(s.orelse); break;
          case 'while': case 'if': walk(s.body); walk(s.orelse); break;
          case 'try': walk(s.body); s.handlers.forEach((h: any) => { if (h.name) fn.locals.add(h.name); walk(h.body); }); walk(s.orelse); walk(s.fin); break;
          case 'with': s.items.forEach((i: any) => i.target && addT(i.target)); walk(s.body); break;
          case 'def': fn.locals.add(s.name); break;
          case 'import': s.items.forEach((i: any) => fn.locals.add(i.as || i.name.split('.')[0])); break;
          case 'from': s.names.forEach((i: any) => fn.locals.add(i.as || i.name)); break;
          case 'global': s.names.forEach((n: string) => fn.gl.add(n)); break; case 'nonlocal': s.names.forEach((n: string) => fn.nl.add(n)); break;
        }
      }
    };
    walk(stmts);
  }

  // ----- calls -----
  call(f: any, args: any[], kw: Record<string, any> = {}): any {
    if (f instanceof Bi) return f.fn(args, kw);
    if (f instanceof TypeObj) { if (!f.fn) throw mkErr('TypeError', `cannot create '${f.name}' instances`); return f.fn(args, kw); }
    if (f instanceof Fn) {
      if (++this.depth > 280) { this.depth--; throw mkErr('RecursionError', 'maximum recursion depth exceeded'); }
      try {
        const sc = new Scope(f.closure); sc.fn = f; const ps = f.params; let ai = 0; const used = new Set<string>();
        let extra: any[] | null = null; let kwRest: PyDict | null = null;
        const nPos = ps.filter(p => !p.star && !p.kw).length;
        for (const p of ps) {
          if (p.star) { extra = args.slice(Math.min(ai, args.length)); ai = args.length; sc.vars.set(p.name, new Tup(extra)); used.add(p.name); }
          else if (p.kw) { kwRest = new PyDict(); sc.vars.set(p.name, kwRest); used.add(p.name); }
        }
        for (const p of ps) {
          if (p.star || p.kw) continue;
          if (ai < args.length) { sc.vars.set(p.name, args[ai++]); used.add(p.name); }
          else if (p.name in kw) { sc.vars.set(p.name, kw[p.name]); used.add(p.name); }
          else if (p.def !== undefined) { sc.vars.set(p.name, p.defVal !== undefined ? p.defVal : (p.defVal = this.eval(p.def, f.closure))); used.add(p.name); }
        }
        if (ai < args.length) throw mkErr('TypeError', `${f.name}() takes ${nPos} positional argument${nPos === 1 ? '' : 's'} but ${args.length} ${args.length === 1 ? 'was' : 'were'} given`);
        const missing = ps.filter(p => !p.star && !p.kw && !used.has(p.name)).map(p => `'${p.name}'`);
        if (missing.length) throw mkErr('TypeError', `${f.name}() missing ${missing.length} required positional argument${missing.length === 1 ? '' : 's'}: ${missing.length === 1 ? missing[0] : missing.length === 2 ? missing.join(' and ') : missing.slice(0, -1).join(', ') + ', and ' + missing[missing.length - 1]}`);
        for (const key of Object.keys(kw)) { if (!used.has(key)) { if (kwRest) kwRest.m.set('s' + key, [key, kw[key]]); else throw mkErr('TypeError', `${f.name}() got an unexpected keyword argument '${key}'`); } }
        if (f.isLambda) return this.eval(f.body, sc);
        const r = this.execBlock(f.body, sc);
        return r instanceof Ret ? r.v : null;
      } finally { this.depth--; }
    }
    throw mkErr('TypeError', `'${typeName(f)}' object is not callable`);
  }

  // ----- attribute access / methods -----
  getAttr(o: any, name: string, line: number): any {
    this.curLine = line;
    const bad = (): never => { throw mkErr('AttributeError', o instanceof Module ? `module '${o.name}' has no attribute '${name}'` : `'${typeName(o)}' object has no attribute '${name}'`); };
    if (o instanceof Module) { if (name in o.attrs) return o.attrs[name]; return bad(); }
    if (o instanceof TypeObj && name === '__name__') return o.name;
    if (o instanceof Fn && name === '__name__') return o.name;
    if (o instanceof PyExc && name === 'args') return new Tup(o.args);
    if (typeof o === 'string') return this.strMethod(o, name) ?? bad();
    if (Array.isArray(o)) return this.listMethod(o, name) ?? bad();
    if (o instanceof PyDict) return this.dictMethod(o, name) ?? bad();
    if (o instanceof PySet) return this.setMethod(o, name) ?? bad();
    if (o instanceof Tup) { if (name === 'count') return new Bi(name, (a) => BigInt(o.a.filter(x => eq(x, a[0])).length)); if (name === 'index') return new Bi(name, (a) => { const i = o.a.findIndex(x => eq(x, a[0])); if (i < 0) throw mkErr('ValueError', 'tuple.index(x): x not in tuple'); return BigInt(i); }); return bad(); }
    if (o instanceof FileObj) return this.fileMethod(o, name) ?? bad();
    if ((typeof o === 'bigint' || typeof o === 'number') && name === 'is_integer') return new Bi(name, () => Number.isInteger(o));
    return bad();
  }
  strMethod(s: string, name: string): Bi | undefined {
    const m = (fn: (a: any[], k: Record<string, any>) => any) => new Bi(name, fn);
    const strArg = (a: any[], i = 0) => { if (typeof a[i] !== 'string') throw mkErr('TypeError', `must be str, not ${typeName(a[i])}`); return a[i] as string; };
    switch (name) {
      case 'upper': return m(() => s.toUpperCase()); case 'lower': return m(() => s.toLowerCase());
      case 'capitalize': return m(() => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase());
      case 'title': return m(() => s.toLowerCase().replace(/(^|[^A-Za-z])([a-z])/g, (_x, p, c) => p + c.toUpperCase()));
      case 'swapcase': return m(() => [...s].map(c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()).join(''));
      case 'strip': case 'lstrip': case 'rstrip': return m((a) => { const chars = a.length && a[0] !== null ? strArg(a) : null; const inSet = (c: string) => chars === null ? /\s/.test(c) : chars.includes(c); let i = 0, j = s.length; if (name !== 'rstrip') while (i < j && inSet(s[i])) i++; if (name !== 'lstrip') while (j > i && inSet(s[j - 1])) j--; return s.slice(i, j); });
      case 'split': return m((a, k) => { const sep = a.length ? a[0] : k.sep ?? null; const mx = a.length > 1 ? Number(a[1]) : k.maxsplit !== undefined ? Number(k.maxsplit) : -1;
        if (sep === null) { const parts = s.trim().split(/\s+/).filter(x => x !== ''); if (mx >= 0 && parts.length > mx + 1) { const head = parts.slice(0, mx); let rest = s.trim(); for (const h of head) rest = rest.slice(rest.indexOf(h) + h.length).trimStart(); return [...head, rest]; } return parts; }
        if (sep === '') throw mkErr('ValueError', 'empty separator'); const all = s.split(sep); if (mx >= 0 && all.length > mx + 1) return [...all.slice(0, mx), all.slice(mx).join(sep)]; return all; });
      case 'join': return m((a) => { const items = [...iterate(a[0])]; for (const x of items) if (typeof x !== 'string') throw mkErr('TypeError', `sequence item ${items.indexOf(x)}: expected str instance, ${typeName(x)} found`); return items.join(s); });
      case 'replace': return m((a) => { const old = strArg(a, 0), nw = strArg(a, 1); const cnt = a.length > 2 ? Number(a[2]) : -1; if (cnt < 0) return old === '' ? s : s.split(old).join(nw); let r = s; let out = ''; let n = 0; let i = 0; while (n < cnt) { const k = r.indexOf(old, i); if (k < 0 || old === '') break; out += r.slice(i, k) + nw; i = k + old.length; n++; } return out + r.slice(i); });
      case 'find': return m((a) => BigInt(s.indexOf(strArg(a), a.length > 1 ? Number(a[1]) : 0)));
      case 'rfind': return m((a) => BigInt(s.lastIndexOf(strArg(a))));
      case 'index': return m((a) => { const i = s.indexOf(strArg(a)); if (i < 0) throw mkErr('ValueError', 'substring not found'); return BigInt(i); });
      case 'count': return m((a) => { const sub = strArg(a); if (sub === '') return BigInt(s.length + 1); return BigInt(s.split(sub).length - 1); });
      case 'startswith': return m((a) => (a[0] instanceof Tup ? a[0].a : [a[0]]).some((p: string) => s.startsWith(p)));
      case 'endswith': return m((a) => (a[0] instanceof Tup ? a[0].a : [a[0]]).some((p: string) => s.endsWith(p)));
      case 'isdigit': case 'isnumeric': case 'isdecimal': return m(() => /^\d+$/.test(s)); case 'isalpha': return m(() => /^[A-Za-z\u00C0-\uFFEE]+$/.test(s));
      case 'isalnum': return m(() => /^[A-Za-z0-9\u00C0-\uFFEE]+$/.test(s)); case 'isspace': return m(() => /^\s+$/.test(s));
      case 'isupper': return m(() => /[A-Z]/.test(s) && s === s.toUpperCase()); case 'islower': return m(() => /[a-z]/.test(s) && s === s.toLowerCase());
      case 'format': return m((a, k) => strFormat(s, a, k));
      case 'center': return m((a) => { const w = Number(a[0]); const f = a.length > 1 ? a[1] : ' '; const tot = Math.max(0, w - s.length); const l = Math.floor(tot / 2) + (tot % 2 && w % 2 ? 1 : 0); return f.repeat(tot - l) .slice(0, 0) + f.repeat(l) + s + f.repeat(tot - l); });
      case 'ljust': return m((a) => s + (a.length > 1 ? a[1] : ' ').repeat(Math.max(0, Number(a[0]) - s.length)));
      case 'rjust': return m((a) => (a.length > 1 ? a[1] : ' ').repeat(Math.max(0, Number(a[0]) - s.length)) + s);
      case 'zfill': return m((a) => { const w = Number(a[0]); const sg = /^[+-]/.test(s) ? s[0] : ''; const body = sg ? s.slice(1) : s; return sg + body.padStart(w - sg.length, '0'); });
      case 'splitlines': return m(() => s.split(/\r?\n/).filter((x, i, arr) => !(i === arr.length - 1 && x === '')));
      case 'partition': return m((a) => { const i = s.indexOf(a[0]); return i < 0 ? new Tup([s, '', '']) : new Tup([s.slice(0, i), a[0], s.slice(i + a[0].length)]); });
      case 'encode': return m(() => s);
    }
    return undefined;
  }
  listMethod(l: any[], name: string): Bi | undefined {
    const m = (fn: (a: any[], k: Record<string, any>) => any) => new Bi(name, fn);
    switch (name) {
      case 'append': return m((a) => { if (a.length !== 1) throw mkErr('TypeError', `list.append() takes exactly one argument (${a.length} given)`); l.push(a[0]); return null; });
      case 'extend': return m((a) => { l.push(...iterate(a[0])); return null; });
      case 'insert': return m((a) => { let i = Number(toBig(a[0])); if (i < 0) i = Math.max(0, l.length + i); if (i > l.length) i = l.length; l.splice(i, 0, a[1]); return null; });
      case 'remove': return m((a) => { const i = l.findIndex(x => eq(x, a[0])); if (i < 0) throw mkErr('ValueError', 'list.remove(x): x not in list'); l.splice(i, 1); return null; });
      case 'pop': return m((a) => { if (!l.length) throw mkErr('IndexError', 'pop from empty list'); let i = a.length ? Number(toBig(a[0])) : l.length - 1; if (i < 0) i += l.length; if (i < 0 || i >= l.length) throw mkErr('IndexError', 'pop index out of range'); return l.splice(i, 1)[0]; });
      case 'index': return m((a) => { const i = l.findIndex(x => eq(x, a[0])); if (i < 0) throw mkErr('ValueError', `${repr(a[0])} is not in list`); return BigInt(i); });
      case 'count': return m((a) => BigInt(l.filter(x => eq(x, a[0])).length));
      case 'sort': return m((_a, k) => { const r = this.sortList(l, k.key, !!k.reverse && truthy(k.reverse)); l.splice(0, l.length, ...r); return null; });
      case 'reverse': return m(() => { l.reverse(); return null; });
      case 'copy': return m(() => l.slice());
      case 'clear': return m(() => { l.length = 0; return null; });
    }
    return undefined;
  }
  dictMethod(d: PyDict, name: string): Bi | undefined {
    const m = (fn: (a: any[], k: Record<string, any>) => any) => new Bi(name, fn);
    switch (name) {
      case 'keys': return m(() => new View('keys', d)); case 'values': return m(() => new View('values', d)); case 'items': return m(() => new View('items', d));
      case 'get': return m((a) => { const e = d.m.get(keyOf(a[0])); return e ? e[1] : a.length > 1 ? a[1] : null; });
      case 'pop': return m((a) => { const kk = keyOf(a[0]); const e = d.m.get(kk); if (!e) { if (a.length > 1) return a[1]; throw keyErr(a[0]); } d.m.delete(kk); return e[1]; });
      case 'update': return m((a, k) => { if (a.length) { const s = a[0]; if (s instanceof PyDict) for (const [kk, v] of s.m) d.m.set(kk, v); else for (const it of iterate(s)) { const p = toList(it); d.m.set(keyOf(p[0]), [p[0], p[1]]); } } for (const key of Object.keys(k)) d.m.set('s' + key, [key, k[key]]); return null; });
      case 'setdefault': return m((a) => { const kk = keyOf(a[0]); const e = d.m.get(kk); if (e) return e[1]; const v = a.length > 1 ? a[1] : null; d.m.set(kk, [a[0], v]); return v; });
      case 'clear': return m(() => { d.m.clear(); return null; });
      case 'copy': return m(() => { const n = new PyDict(); for (const [kk, v] of d.m) n.m.set(kk, [v[0], v[1]]); return n; });
    }
    return undefined;
  }
  setMethod(s: PySet, name: string): Bi | undefined {
    const m = (fn: (a: any[], k: Record<string, any>) => any) => new Bi(name, fn);
    switch (name) {
      case 'add': return m((a) => { s.m.set(keyOf(a[0]), a[0]); return null; });
      case 'remove': return m((a) => { if (!s.m.delete(keyOf(a[0]))) throw keyErr(a[0]); return null; });
      case 'discard': return m((a) => { s.m.delete(keyOf(a[0])); return null; });
      case 'pop': return m(() => { const k = s.m.keys().next(); if (k.done) throw keyErr('pop from an empty set'); const v = s.m.get(k.value); s.m.delete(k.value); return v; });
      case 'clear': return m(() => { s.m.clear(); return null; });
      case 'copy': return m(() => { const n = new PySet(); for (const [k, v] of s.m) n.m.set(k, v); return n; });
      case 'union': case 'intersection': case 'difference': return m((a) => { const o = new PySet(); for (const x of iterate(a[0])) o.m.set(keyOf(x), x); return this.binop(name === 'union' ? '|' : name === 'intersection' ? '&' : '-', s, o); });
      case 'update': return m((a) => { for (const x of iterate(a[0])) s.m.set(keyOf(x), x); return null; });
      case 'issubset': return m((a) => { const o = new Set([...iterate(a[0])].map(keyOf)); for (const k of s.m.keys()) if (!o.has(k)) return false; return true; });
    }
    return undefined;
  }
  fileMethod(f: FileObj, name: string): Bi | undefined {
    const m = (fn: (a: any[], k: Record<string, any>) => any) => new Bi(name, fn);
    const chk = () => { if (f.closed) throw mkErr('ValueError', 'I/O operation on closed file.'); };
    const readable = () => { if (!/^r/.test(f.mode) && !f.mode.includes('+')) throw mkErr('OSError', 'not readable'); };
    const writable = () => { if (/^r$/.test(f.mode)) throw mkErr('OSError', 'not writable'); };
    switch (name) {
      case 'read': return m((a) => { chk(); readable(); const t = vfs.get(f.name) ?? ''; const n = a.length && a[0] !== null ? Number(toBig(a[0])) : -1; const r = n < 0 ? t.slice(f.pos) : t.slice(f.pos, f.pos + n); f.pos += r.length; return r; });
      case 'readline': return m(() => { chk(); readable(); const t = vfs.get(f.name) ?? ''; if (f.pos >= t.length) return ''; let e = t.indexOf('\n', f.pos); e = e < 0 ? t.length : e + 1; const r = t.slice(f.pos, e); f.pos = e; return r; });
      case 'readlines': return m(() => { chk(); readable(); const t = (vfs.get(f.name) ?? '').slice(f.pos); f.pos += t.length; return t.split(/(?<=\n)/).filter(x => x !== ''); });
      case 'write': return m((a) => { chk(); writable(); if (typeof a[0] !== 'string') throw mkErr('TypeError', `write() argument must be str, not ${typeName(a[0])}`); const t = vfs.get(f.name) ?? ''; if (f.mode.startsWith('a')) { vfs.set(f.name, t + a[0]); } else { vfs.set(f.name, t.slice(0, f.pos) + a[0] + t.slice(f.pos + a[0].length)); f.pos += a[0].length; } return BigInt(a[0].length); });
      case 'writelines': return m((a) => { chk(); writable(); const t = vfs.get(f.name) ?? ''; vfs.set(f.name, t + [...iterate(a[0])].join('')); return null; });
      case 'close': return m(() => { f.closed = true; return null; });
      case '__enter__': return m(() => f);
    }
    return undefined;
  }

  // ----- indexing -----
  idxVal(o: any, i: any, line: number): any {
    this.curLine = line;
    if (i && i.__slice) return this.sliceOf(o, i);
    if (o instanceof PyDict) { const e = o.m.get(keyOf(i)); if (!e) throw keyErr(i); return e[1]; }
    if (typeof o === 'string' || Array.isArray(o) || o instanceof Tup || o instanceof Range) {
      if (!isInt(toBigOrNum(i))) throw mkErr('TypeError', `${typeof o === 'string' ? 'string' : typeName(o)} indices must be integers or slices, not ${typeName(i)}`);
      let k = Number(toBig(i));
      if (typeof o === 'string') { const cs = [...o]; if (k < 0) k += cs.length; if (k < 0 || k >= cs.length) throw mkErr('IndexError', 'string index out of range'); return cs[k]; }
      const arr = o instanceof Tup ? o.a : o instanceof Range ? [...iterate(o)] : o as any[]; if (k < 0) k += arr.length;
      if (k < 0 || k >= arr.length) throw mkErr('IndexError', `${typeName(o)} index out of range`); return arr[k];
    }
    throw mkErr('TypeError', `'${typeName(o)}' object is not subscriptable`);
  }
  sliceOf(o: any, sl: any): any {
    const isStr = typeof o === 'string'; const arr: any[] = isStr ? [...o] : o instanceof Tup ? o.a : o instanceof Range ? [...iterate(o)] : o;
    if (!Array.isArray(arr)) throw mkErr('TypeError', `'${typeName(o)}' object is not subscriptable`);
    const n = arr.length; const st = sl.st === null ? 1 : Number(toBig(sl.st)); if (st === 0) throw mkErr('ValueError', 'slice step cannot be zero');
    const norm = (v: any, dflt: number, lo: number, hi: number) => { if (v === null) return dflt; let x = Number(toBig(v)); if (x < 0) x += n; return Math.min(Math.max(x, lo), hi); };
    const out: any[] = [];
    if (st > 0) { const a = norm(sl.lo, 0, 0, n), b = norm(sl.hi, n, 0, n); for (let i = a; i < b; i += st) out.push(arr[i]); }
    else { const a = norm(sl.lo, n - 1, -1, n - 1), b = norm(sl.hi, -1, -1, n - 1); for (let i = a; i > b; i += st) out.push(arr[i]); }
    return isStr ? out.join('') : o instanceof Tup ? new Tup(out) : out;
  }
  setIndex(o: any, i: any, v: any, line: number) {
    this.curLine = line;
    if (o instanceof PyDict) { o.m.set(keyOf(i), [i, v]); return; }
    if (Array.isArray(o)) {
      if (i && i.__slice) { const n = o.length; const lo = i.lo === null ? 0 : Math.min(Math.max(Number(toBig(i.lo)) + (Number(toBig(i.lo)) < 0 ? n : 0), 0), n); const hi = i.hi === null ? n : Math.min(Math.max(Number(toBig(i.hi)) + (Number(toBig(i.hi)) < 0 ? n : 0), 0), n); o.splice(lo, Math.max(0, hi - lo), ...iterate(v)); return; }
      if (!isInt(toBigOrNum(i))) throw mkErr('TypeError', `list indices must be integers or slices, not ${typeName(i)}`);
      let k = Number(toBig(i)); if (k < 0) k += o.length; if (k < 0 || k >= o.length) throw mkErr('IndexError', 'list assignment index out of range'); o[k] = v; return;
    }
    if (typeof o === 'string') throw mkErr('TypeError', "'str' object does not support item assignment");
    if (o instanceof Tup) throw mkErr('TypeError', "'tuple' object does not support item assignment");
    throw mkErr('TypeError', `'${typeName(o)}' object does not support item assignment`);
  }

  // ----- expressions -----
  eval(n: any, sc: Scope): any {
    switch (n.t) {
      case 'const': return n.v;
      case 'name': return this.lookup(n.n, sc, n.line);
      case 'fstr': { let s = ''; for (const p of n.parts) s += typeof p === 'string' ? p : this.fexpr(p, sc); return s; }
      case 'tuple': return new Tup(n.items.map((x: any) => this.eval(x, sc)));
      case 'list': return n.items.map((x: any) => this.eval(x, sc));
      case 'dict': { const d = new PyDict(); for (let i = 0; i < n.keys.length; i++) { const k = this.eval(n.keys[i], sc); this.curLine = n.line; d.m.set(keyOf(k), [k, this.eval(n.vals[i], sc)]); } return d; }
      case 'setlit': { const s = new PySet(); for (const x of n.items) { const v = this.eval(x, sc); this.curLine = n.line; s.m.set(keyOf(v), v); } return s; }
      case 'bin': { const a = this.eval(n.a, sc); const b = this.eval(n.b, sc); this.curLine = n.line; return this.binop(n.op, a, b); }
      case 'unary': {
        const v = this.eval(n.e, sc); this.curLine = n.line;
        if (!isNumV(v)) throw mkErr('TypeError', `bad operand type for unary ${n.op}: '${typeName(v)}'`);
        if (n.op === '-') return typeof v === 'number' ? -v : -toBig(v); if (n.op === '+') return typeof v === 'number' ? v : toBig(v);
        if (typeof v === 'number') throw mkErr('TypeError', "bad operand type for unary ~: 'float'"); return ~toBig(v);
      }
      case 'not': return !truthy(this.eval(n.e, sc));
      case 'bool': { const a = this.eval(n.a, sc); if (n.op === 'and') return truthy(a) ? this.eval(n.b, sc) : a; return truthy(a) ? a : this.eval(n.b, sc); }
      case 'ifexp': return truthy(this.eval(n.test, sc)) ? this.eval(n.a, sc) : this.eval(n.b, sc);
      case 'cmp': {
        let left = this.eval(n.first, sc);
        for (let i = 0; i < n.ops.length; i++) {
          const right = this.eval(n.rest[i], sc); this.curLine = n.line; const op = n.ops[i]; let r: boolean;
          switch (op) {
            case '==': r = eq(left, right); break; case '!=': r = !eq(left, right); break;
            case '<': case '>': case '<=': case '>=': r = cmpv(left, right, op); break;
            case 'in': r = this.contains(right, left); break; case 'not in': r = !this.contains(right, left); break;
            case 'is': r = left === right || (isNumV(left) && isNumV(right) && typeof left === typeof right && eq(left, right)); break;
            default: r = !(left === right || (isNumV(left) && isNumV(right) && typeof left === typeof right && eq(left, right)));
          }
          if (!r) return false; left = right;
        }
        return true;
      }
      case 'call': return this.evalCall(n, sc);
      case 'attr': { const o = this.eval(n.e, sc); return this.getAttr(o, n.name, n.line); }
      case 'index': { const o = this.eval(n.e, sc); const i = this.eval(n.idx, sc); return this.idxVal(o, i, n.line); }
      case 'slice': return { __slice: true, lo: n.lo ? this.eval(n.lo, sc) : null, hi: n.hi ? this.eval(n.hi, sc) : null, st: n.st ? this.eval(n.st, sc) : null };
      case 'lambda': { const f = new Fn('<lambda>', n.params, n.body, sc, true); return f; }
      case 'comp': return this.evalComp(n, sc);
      case 'star': return this.eval(n.e, sc);
    }
    throw mkErr('RuntimeError', 'unsupported expression: ' + n.t);
  }
  fexpr(p: any, sc: Scope): string {
    let v = this.eval(p.e, sc); this.curLine = p.line;
    if (p.conv === 'r') v = repr(v); else if (p.conv === 's') v = str(v);
    if (p.spec) { const spec = p.spec.map((x: any) => typeof x === 'string' ? x : this.fexpr(x, sc)).join(''); return fmtSpec(v, spec); }
    return str(v);
  }
  evalCall(n: any, sc: Scope): any {
    let f: any;
    if (n.f.t === 'attr') { const o = this.eval(n.f.e, sc); f = this.getAttr(o, n.f.name, n.f.line); } else f = this.eval(n.f, sc);
    const args: any[] = [];
    for (const a of n.args) { if (a.t === 'star') args.push(...iterate(this.eval(a.e, sc))); else args.push(this.eval(a, sc)); }
    const kw: Record<string, any> = {};
    for (const k of n.kws) { const v = this.eval(k.v, sc); if (k.name === null) { if (v instanceof PyDict) for (const [kk, x] of v.m.values()) kw[str(kk)] = x; } else kw[k.name] = v; }
    this.curLine = n.line; this.tick();
    return this.call(f, args, kw);
  }
  evalComp(n: any, sc: Scope): any {
    const inner = new Scope(sc); inner.fn = sc.fn; const res: any[] = []; const d = new PyDict(); const st = new PySet();
    const rec = (gi: number) => {
      if (gi === n.gens.length) {
        if (n.kind === 'dict') { const k = this.eval(n.e, inner); d.m.set(keyOf(k), [k, this.eval(n.val, inner)]); }
        else if (n.kind === 'set') { const v = this.eval(n.e, inner); st.m.set(keyOf(v), v); }
        else res.push(this.eval(n.e, inner));
        return;
      }
      const g = n.gens[gi]; const it = this.eval(g.iter, gi === 0 ? sc : inner); this.curLine = n.line;
      for (const x of iterate(it)) {
        this.tick(); this.destructure(g.target, x, inner);
        if (g.conds.every((c: any) => truthy(this.eval(c, inner)))) rec(gi + 1);
      }
    };
    rec(0);
    return n.kind === 'dict' ? d : n.kind === 'set' ? st : res;
  }

  // ----- statements -----
  destructure(t: any, v: any, sc: Scope) {
    if (t.t === 'name') { this.assignName(t.n, v, sc); return; }
    if (t.t === 'tuple' || t.t === 'list') {
      let vals: any[]; try { vals = [...iterate(v)]; } catch { throw mkErr('TypeError', `cannot unpack non-iterable ${typeName(v)} object`); }
      if (vals.length !== t.items.length) { this.curLine = t.line; throw mkErr('ValueError', vals.length > t.items.length ? `too many values to unpack (expected ${t.items.length})` : `not enough values to unpack (expected ${t.items.length}, got ${vals.length})`); }
      t.items.forEach((x: any, i: number) => this.destructure(x, vals[i], sc)); return;
    }
    if (t.t === 'index') { const o = this.eval(t.e, sc); const i = this.eval(t.idx, sc); this.setIndex(o, i, v, t.line); return; }
    if (t.t === 'attr') { this.curLine = t.line; throw mkErr('AttributeError', `'${typeName(this.eval(t.e, sc))}' object has no attribute '${t.name}' and no __dict__ for setting new attributes`); }
  }
  execBlock(stmts: any[], sc: Scope): Sig {
    for (const s of stmts) { const r = this.exec(s, sc); if (r !== undefined) return r; }
    return undefined;
  }
  exec(s: any, sc: Scope): Sig {
    this.tick(); this.curLine = s.line;
    switch (s.t) {
      case 'expr': this.eval(s.e, sc); return;
      case 'pass': return;
      case 'assign': { const v = this.eval(s.value, sc); for (const t of s.targets) { this.curLine = s.line; this.destructure(t, v, sc); } return; }
      case 'aug': {
        const t = s.target;
        if (t.t === 'name') { const cur = this.lookup(t.n, sc, s.line); const r = this.eval(s.value, sc); this.curLine = s.line; this.assignName(t.n, this.augOp(s.op, cur, r), sc); return; }
        if (t.t === 'index') { const o = this.eval(t.e, sc); const i = this.eval(t.idx, sc); const cur = this.idxVal(o, i, s.line); const r = this.eval(s.value, sc); this.curLine = s.line; this.setIndex(o, i, this.augOp(s.op, cur, r), s.line); return; }
        throw mkErr('AttributeError', 'cannot assign to attribute');
      }
      case 'if': { const body = truthy(this.eval(s.test, sc)) ? s.body : s.orelse; return this.execBlock(body, sc); }
      case 'while': {
        while (truthy(this.eval(s.test, sc))) {
          this.tick(); const r = this.execBlock(s.body, sc);
          if (r === BRK) return; if (r instanceof Ret) return r;
        }
        return this.execBlock(s.orelse, sc);
      }
      case 'for': {
        const it = this.eval(s.iter, sc); this.curLine = s.line; let broke = false;
        for (const x of iterate(it)) {
          this.tick(); this.destructure(s.target, x, sc);
          const r = this.execBlock(s.body, sc);
          if (r === BRK) { broke = true; break; } if (r instanceof Ret) return r;
        }
        return broke ? undefined : this.execBlock(s.orelse, sc);
      }
      case 'break': return BRK; case 'continue': return CNT;
      case 'return': return new Ret(s.v ? this.eval(s.v, sc) : null);
      case 'def': {
        const f = new Fn(s.name, s.params, s.body, sc); this.prescan(s.body, f); s.params.forEach((p: any) => f.locals.add(p.name));
        this.assignName(s.name, f, sc); return;
      }
      case 'global': case 'nonlocal': return;
      case 'del': { for (const t of s.targets) { if (t.t === 'name') { if (!sc.vars.delete(t.n)) throw mkErr('NameError', `name '${t.n}' is not defined`); } else if (t.t === 'index') { const o = this.eval(t.e, sc); const i = this.eval(t.idx, sc); if (o instanceof PyDict) { if (!o.m.delete(keyOf(i))) throw keyErr(i); } else if (Array.isArray(o)) { let k = Number(toBig(i)); if (k < 0) k += o.length; if (k < 0 || k >= o.length) throw mkErr('IndexError', 'list assignment index out of range'); o.splice(k, 1); } } } return; }
      case 'assert': if (!truthy(this.eval(s.test, sc))) throw new PyThrow(new PyExc('AssertionError', s.msg ? [this.eval(s.msg, sc)] : [])); return;
      case 'raise': {
        if (!s.v) { const e = this.excStack[this.excStack.length - 1]; if (!e) throw mkErr('RuntimeError', 'No active exception to reraise'); throw new PyThrow(e); }
        const v = this.eval(s.v, sc);
        if (v instanceof PyExc) throw new PyThrow(v);
        if (v instanceof TypeObj && PARENT[v.name] !== undefined || (v instanceof TypeObj && v.name === 'BaseException')) throw new PyThrow(new PyExc(v.name, []));
        throw mkErr('TypeError', 'exceptions must derive from BaseException');
      }
      case 'import': {
        for (const it of s.items) { const m = this.modules[it.name]; if (!m) throw mkErr('ModuleNotFoundError', `No module named '${it.name}'`); this.assignName(it.as || it.name, m, sc); } return;
      }
      case 'from': {
        const m = this.modules[s.mod]; if (!m) throw mkErr('ModuleNotFoundError', `No module named '${s.mod}'`);
        for (const it of s.names) {
          if (it.name === '*') { for (const k of Object.keys(m.attrs)) this.assignName(k, m.attrs[k], sc); continue; }
          if (!(it.name in m.attrs)) throw mkErr('ImportError', `cannot import name '${it.name}' from '${s.mod}'`);
          this.assignName(it.as || it.name, m.attrs[it.name], sc);
        }
        return;
      }
      case 'with': {
        const opened: any[] = [];
        try {
          for (const it of s.items) { const v = this.eval(it.ctx, sc); opened.push(v); if (it.target) this.destructure(it.target, v, sc); }
          return this.execBlock(s.body, sc);
        } finally { for (const o of opened) if (o instanceof FileObj) o.closed = true; }
      }
      case 'try': return this.execTry(s, sc);
    }
    throw mkErr('RuntimeError', 'unsupported statement: ' + s.t);
  }
  augOp(op: string, cur: any, r: any): any {
    if (Array.isArray(cur) && op === '+') { cur.push(...iterate(r)); return cur; }
    return this.binop(op, cur, r);
  }
  execTry(s: any, sc: Scope): Sig {
    let result: Sig = undefined; let pending: any = null; let handled = false;
    try {
      try { result = this.execBlock(s.body, sc); }
      catch (e) {
        if (!(e instanceof PyThrow)) throw e;
        const exc = e.exc; let matched = false;
        for (const h of s.handlers) {
          let ok = h.type === null;
          if (!ok) { const t = this.eval(h.type, sc); const list = t instanceof Tup ? t.a : [t]; ok = list.some((c: any) => c instanceof TypeObj && (c.name === 'BaseException' || isSub(exc.cls, c.name))); }
          if (ok) {
            matched = true; handled = true; if (h.name) this.assignName(h.name, exc, sc);
            this.excStack.push(exc);
            try { result = this.execBlock(h.body, sc); } finally { this.excStack.pop(); }
            break;
          }
        }
        if (!matched) throw e;
      }
      if (!handled && s.orelse.length && !(result instanceof Ret) && result !== BRK && result !== CNT) { const r2 = this.execBlock(s.orelse, sc); if (r2 !== undefined) result = r2; }
    } catch (e) { pending = e; }
    if (s.fin.length) { const r = this.execBlock(s.fin, sc); if (r !== undefined) return r; }
    if (pending) throw pending;
    return result;
  }
}

// ---------- public API ----------
export function runPy(code: string, stdin = ''): RunResult {
  const res: RunResult = { ok: true, output: '', errors: [], warnings: [], exitCode: 0, needInput: false, files: [] };
  const srcLines = code.replace(/\r\n?/g, '\n').split('\n');
  let ast: any[];
  try { ast = new Parser(lex(code)).program(); }
  catch (e) {
    if (e instanceof SyntaxErr) {
      res.ok = false; res.exitCode = 1;
      const srcLine = (srcLines[e.line - 1] ?? '').trim();
      res.errors.push(`  File "main.py", line ${e.line}` + (srcLine ? `\n    ${srcLine}` : '') + `\n${e.kind}: ${e.msg}`);
      return res;
    }
    throw e;
  }
  const it = new Interp(stdin, code);
  try { it.execBlock(ast, it.global); }
  catch (e) {
    res.ok = false; res.exitCode = 1;
    if (e instanceof PyThrow) {
      const ln = it.curLine; const srcLine = (srcLines[ln - 1] ?? '').trim();
      res.trace = `Traceback (most recent call last):\n  File "main.py", line ${ln}, in <module>` + (srcLine ? `\n    ${srcLine}` : '') + `\n${e.exc.cls}${str(e.exc) ? ': ' + str(e.exc) : ''}`;
      if (e.exc.cls === 'EOFError') res.needInput = true;
    } else if (e instanceof Stop) {
      if (e.msg === '__exit__') { res.ok = true; res.exitCode = 0; } else res.trace = `Stopped: ${e.msg}`;
    } else if (e instanceof RangeError) { res.trace = 'RecursionError: maximum recursion depth exceeded'; }
    else throw e;
  }
  res.needInput = res.needInput || it.needInput;
  res.output = it.out.join('');
  res.files = [...vfs.entries()].map(([name, text]) => ({ name, text }));
  return res;
}

const PYKW = new Set(['False', 'None', 'True', 'and', 'as', 'assert', 'break', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield']);
export function highlightPy(code: string): { text: string; cls: string }[] {
  const out: { text: string; cls: string }[] = [];
  const re = /(#[^\n]*)|([rRbBuUfF]{0,2}(?:'''[\s\S]*?(?:'''|$)|"""[\s\S]*?(?:"""|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?))|(\b\d[\d_]*\.?\d*(?:[eE][+-]?\d+)?\b)|([A-Za-z_]\w*)(\s*\()?|([\s\S])/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(code))) {
    if (m[1]) out.push({ text: m[1], cls: 'c' });
    else if (m[2]) out.push({ text: m[2], cls: 's' });
    else if (m[3]) out.push({ text: m[3], cls: 'n' });
    else if (m[4]) { if (PYKW.has(m[4])) out.push({ text: m[4], cls: 'k' }); else if (m[5]) out.push({ text: m[4], cls: 'f' }); else out.push({ text: m[4], cls: '' }); if (m[5]) out.push({ text: m[5], cls: '' }); }
    else out.push({ text: m[6], cls: '' });
  }
  return out;
}
