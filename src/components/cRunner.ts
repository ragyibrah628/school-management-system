// A small C interpreter for the classroom (runs in the browser, no Internet needed).
// It supports the C used in Form II: variables, operators, if/switch, loops, functions, arrays, strings,
// pointers (basic), printf/scanf, string and math functions, and simple file handling (in a virtual disk).
export interface RunResult { ok: boolean; output: string; errors: string[]; warnings: string[]; exitCode: number; needInput: boolean; cut?: number; files: { name: string; text: string }[]; trace?: string }

class Fp { constructor(public v: number, public f = false) {} }
class Ptr { constructor(public arr: any[], public i: number) {} }
class FileH { pos = 0; eof = false; constructor(public name: string, public mode: string, public std = '') {} }
class CompileError { constructor(public msg: string, public line: number) {} }
class RuntimeErr { constructor(public msg: string) {} }
class ExitSignal { constructor(public code: number) {} }
const UN: any = { uninit: true };

// the virtual disk used by fopen/fprintf/fscanf (it stays while the page is open)
const vfs = new Map<string, string>();
export const clearFiles = () => vfs.clear();

interface Ty { b: string; u?: boolean; p: number; c?: boolean }
const TYPEWORDS = new Set(['const', 'static', 'unsigned', 'signed', 'short', 'long', 'int', 'char', 'float', 'double', 'void', 'bool', '_Bool', 'FILE', 'size_t', 'register', 'volatile', 'extern']);

// ------------------------------------------------------------------ lexer
interface Tok { k: 'num' | 'fnum' | 'str' | 'chr' | 'id' | 'op' | 'eof'; v: any; line: number; f?: boolean }
const OPS3 = ['<<=', '>>=', '...'];
const OPS2 = ['++', '--', '->', '<<', '>>', '<=', '>=', '==', '!=', '&&', '||', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^='];
const MACROS: Record<string, string> = { NULL: '0', EOF: '(-1)', true: '1', false: '0', INT_MAX: '2147483647', INT_MIN: '(-2147483647-1)', RAND_MAX: '32767', M_PI: '3.14159265358979323846', M_E: '2.71828182845904523536', CLOCKS_PER_SEC: '1000', SEEK_SET: '0', SEEK_END: '2', SEEK_CUR: '1', EXIT_SUCCESS: '0', EXIT_FAILURE: '1', BUFSIZ: '512', FLT_MAX: '3.40282347e+38', DBL_MAX: '1.7976931348623157e+308' };

function lex(src: string, includes: Set<string>): Tok[] {
  const toks: Tok[] = [];
  const macros: Record<string, string> = { ...MACROS };
  let i = 0, line = 1, lineStart = true;
  const esc = (c: string): string => ({ n: '\n', t: '\t', r: '\r', '0': '\0', a: '\x07', b: '\b', f: '\f', v: '\v', '\\': '\\', '\'': '\'', '"': '"', '?': '?' } as any)[c] ?? c;
  function run(s: string, depth: number, baseLine: number) {
    let j = 0;
    const n = s.length;
    while (j < n) {
      const c = s[j];
      if (c === '\n') { line++; j++; lineStart = true; continue; }
      if (c === ' ' || c === '\t' || c === '\r') { j++; continue; }
      if (c === '/' && s[j + 1] === '/') { while (j < n && s[j] !== '\n') j++; continue; }
      if (c === '/' && s[j + 1] === '*') {
        const e = s.indexOf('*/', j + 2);
        if (e < 0) throw new CompileError('unterminated comment', line);
        for (let q = j; q < e; q++) if (s[q] === '\n') line++;
        j = e + 2; continue;
      }
      if (c === '#' && lineStart && depth === 0) {
        let e = s.indexOf('\n', j); if (e < 0) e = n;
        const d = s.slice(j + 1, e).trim();
        const m = /^include\s*[<"]([^>"]+)[>"]/.exec(d);
        if (m) includes.add(m[1]);
        else {
          const dm = /^define\s+([A-Za-z_]\w*)(\(?)\s*(.*)$/.exec(d);
          if (dm) { if (dm[2]) throw new CompileError('function-like macros (#define NAME(x)) are not supported in this compiler', line); macros[dm[1]] = dm[3].replace(/\/\/.*$/, '').replace(/\/\*.*?\*\//g, '').trim(); }
        }
        j = e; continue;
      }
      lineStart = false;
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(s[j + 1] || ''))) {
        let k = j;
        if (c === '0' && /[xX]/.test(s[j + 1] || '')) { k += 2; while (/[0-9a-fA-F]/.test(s[k] || '')) k++; toks.push({ k: 'num', v: parseInt(s.slice(j, k), 16), line }); while (/[uUlL]/.test(s[k] || '')) k++; j = k; continue; }
        while (/[0-9]/.test(s[k] || '')) k++;
        let fl = false;
        if (s[k] === '.') { fl = true; k++; while (/[0-9]/.test(s[k] || '')) k++; }
        if (/[eE]/.test(s[k] || '') && /[-+0-9]/.test(s[k + 1] || '')) { fl = true; k += 2; while (/[0-9]/.test(s[k] || '')) k++; }
        const txt = s.slice(j, k);
        let isF = false;
        if (/[fF]/.test(s[k] || '') && fl) { isF = true; k++; }
        while (/[uUlL]/.test(s[k] || '')) k++;
        if (fl) toks.push({ k: 'fnum', v: parseFloat(txt), line, f: isF });
        else toks.push({ k: 'num', v: txt.length > 1 && txt[0] === '0' ? parseInt(txt, 8) : parseInt(txt, 10), line });
        j = k; continue;
      }
      if (/[A-Za-z_]/.test(c)) {
        let k = j + 1; while (/\w/.test(s[k] || '')) k++;
        const w = s.slice(j, k); j = k;
        if (Object.prototype.hasOwnProperty.call(macros, w) && depth < 8) { run(macros[w], depth + 1, line); continue; }
        toks.push({ k: 'id', v: w, line }); continue;
      }
      if (c === '"') {
        let k = j + 1, str = '';
        while (k < n && s[k] !== '"') { if (s[k] === '\n') throw new CompileError('missing terminating " character', line); if (s[k] === '\\') { k++; str += esc(s[k]); } else str += s[k]; k++; }
        if (k >= n) throw new CompileError('missing terminating " character', line);
        j = k + 1;
        const last = toks[toks.length - 1];
        if (last && last.k === 'str') last.v += str; else toks.push({ k: 'str', v: str, line });
        continue;
      }
      if (c === '\'') {
        let k = j + 1, ch = '';
        if (s[k] === '\\') { k++; ch = esc(s[k]); k++; } else { ch = s[k]; k++; }
        if (s[k] !== '\'') throw new CompileError('missing terminating \' character', line);
        toks.push({ k: 'chr', v: ch.charCodeAt(0), line }); j = k + 1; continue;
      }
      const t3 = s.substr(j, 3), t2 = s.substr(j, 2);
      if (OPS3.includes(t3)) { toks.push({ k: 'op', v: t3, line }); j += 3; continue; }
      if (OPS2.includes(t2)) { toks.push({ k: 'op', v: t2, line }); j += 2; continue; }
      if ('+-*/%=<>!&|^~?:;,.(){}[]'.includes(c)) { toks.push({ k: 'op', v: c, line }); j++; continue; }
      throw new CompileError(`stray '${c}' in program`, line);
    }
  }
  run(src, 0, 1);
  toks.push({ k: 'eof', v: '', line });
  return toks;
}

// ------------------------------------------------------------------ parser
type N = any;
interface FuncDef { name: string; ret: Ty; params: { name: string; ty: Ty; arr: boolean }[]; body: N | null; line: number }

class Parser {
  p = 0;
  funcs = new Map<string, FuncDef>();
  globals: N[] = [];
  constructor(public t: Tok[]) {}
  get cur() { return this.t[this.p]; }
  peek(n = 1) { return this.t[Math.min(this.p + n, this.t.length - 1)]; }
  isOp(v: string) { const c = this.cur; return c.k === 'op' && c.v === v; }
  tokText(c: Tok) { return c.k === 'str' ? '"' + c.v + '"' : String(c.k === 'chr' ? "'" + String.fromCharCode(c.v) + "'" : c.v); }
  fail(msg: string, line?: number): never { throw new CompileError(msg, line ?? this.cur.line); }
  expect(v: string) {
    if (this.isOp(v)) { return this.t[this.p++]; }
    const c = this.cur;
    const prevLine = this.p > 0 ? this.t[this.p - 1].line : c.line;
    if (c.k === 'eof') this.fail(`expected '${v}' at end of input`, c.line);
    const where = (c.k === 'op') ? `'${c.v}' token` : `'${this.tokText(c)}'`;
    this.fail(`expected '${v}' before ${where}`, (v === ';' || v === ')' || v === '}') ? prevLine : c.line);
  }
  accept(v: string) { if (this.isOp(v)) { this.p++; return true; } return false; }
  isTypeStart(t = this.cur) { return t.k === 'id' && TYPEWORDS.has(t.v); }
  parseSpec(): Ty | null {
    if (!this.isTypeStart()) return null;
    let b = '', u = false, c = false, longs = 0, sh = false;
    while (this.isTypeStart()) {
      const w = this.cur.v; this.p++;
      if (w === 'const') c = true; else if (w === 'unsigned') u = true; else if (w === 'long') longs++; else if (w === 'short') sh = true;
      else if (['static', 'signed', 'register', 'volatile', 'extern'].includes(w)) { /* ignored */ }
      else if (w === 'size_t') { b = 'long'; u = true; }
      else if (w === '_Bool') b = 'bool'; else b = w;
    }
    if (longs >= 2) b = 'llong'; else if (longs === 1 && (!b || b === 'int')) b = 'long'; else if (longs === 1 && b === 'double') b = 'double';
    if (sh) b = 'short';
    if (!b) b = 'int';
    return { b, u, p: 0, c };
  }
  parseProgram() {
    while (this.cur.k !== 'eof') {
      const line = this.cur.line;
      const spec = this.parseSpec();
      if (!spec) {
        const c = this.cur;
        if (c.k === 'id') this.fail(`unknown type name '${c.v}'`);
        this.fail(`expected declaration or statement at '${this.tokText(c)}'`);
      }
      let stars = 0; while (this.accept('*')) stars++;
      if (this.cur.k !== 'id') this.fail(`expected identifier before '${this.tokText(this.cur)}'`);
      const name = this.cur.v; this.p++;
      if (this.isOp('(')) {
        this.p++;
        const params: FuncDef['params'] = [];
        if (this.cur.k === 'id' && this.cur.v === 'void' && this.peek().k === 'op' && this.peek().v === ')') this.p++;
        else while (!this.isOp(')')) {
          const ps = this.parseSpec(); if (!ps) this.fail(`unknown type name '${this.tokText(this.cur)}'`);
          let st = 0; while (this.accept('*')) st++;
          let pn = ''; if (this.cur.k === 'id') { pn = this.cur.v; this.p++; }
          let arr = false; while (this.accept('[')) { arr = true; while (!this.isOp(']') && this.cur.k !== 'eof') this.p++; this.expect(']'); }
          params.push({ name: pn, ty: { ...ps, p: st + (arr ? 1 : 0) }, arr });
          if (!this.accept(',')) break;
        }
        this.expect(')');
        let body: N | null = null;
        if (this.isOp('{')) body = this.block(); else this.expect(';');
        const prev = this.funcs.get(name);
        if (prev && prev.body && body) this.fail(`redefinition of '${name}'`, line);
        if (!prev || body) this.funcs.set(name, { name, ret: { ...spec, p: stars }, params, body, line });
      } else {
        this.p--; // back to name
        const decl = this.declList(spec, line);
        this.expect(';');
        this.globals.push(decl);
      }
    }
  }
  declList(spec: Ty, line: number): N {
    const vars: N[] = [];
    do {
      let stars = 0; while (this.accept('*')) stars++;
      if (this.cur.k !== 'id') this.fail(`expected identifier before '${this.tokText(this.cur)}'`);
      const name = this.cur.v, ln = this.cur.line; this.p++;
      const dims: (N | null)[] = [];
      while (this.accept('[')) { if (this.isOp(']')) dims.push(null); else dims.push(this.expr()); this.expect(']'); }
      let init: N = null;
      if (this.accept('=')) init = this.isOp('{') ? this.initList() : this.assign();
      vars.push({ name, ty: { ...spec, p: stars }, dims, init, line: ln });
    } while (this.accept(','));
    return { t: 'decl', vars, line };
  }
  initList(): N {
    this.expect('{'); const items: N[] = [];
    while (!this.isOp('}')) { items.push(this.isOp('{') ? this.initList() : this.assign()); if (!this.accept(',')) break; }
    this.expect('}');
    return { t: 'list', items };
  }
  block(): N {
    const line = this.expect('{').line; const body: N[] = [];
    while (!this.isOp('}')) { if (this.cur.k === 'eof') this.fail("expected '}' at end of input"); body.push(this.stmt()); }
    this.p++;
    return { t: 'block', body, line };
  }
  stmt(): N {
    const c = this.cur, line = c.line;
    if (c.k === 'op') {
      if (c.v === '{') return this.block();
      if (c.v === ';') { this.p++; return { t: 'empty', line }; }
    }
    if (c.k === 'id') {
      switch (c.v) {
        case 'if': { this.p++; this.expect('('); const cond = this.expr(); this.expect(')'); const a = this.stmt(); let b = null; if (this.cur.k === 'id' && this.cur.v === 'else') { this.p++; b = this.stmt(); } return { t: 'if', cond, a, b, line }; }
        case 'while': { this.p++; this.expect('('); const cond = this.expr(); this.expect(')'); return { t: 'while', cond, body: this.stmt(), line }; }
        case 'do': { this.p++; const body = this.stmt(); if (!(this.cur.k === 'id' && this.cur.v === 'while')) this.fail("expected 'while' before '" + this.tokText(this.cur) + "'"); this.p++; this.expect('('); const cond = this.expr(); this.expect(')'); this.expect(';'); return { t: 'do', cond, body, line }; }
        case 'for': {
          this.p++; this.expect('(');
          let init: N = null;
          if (!this.isOp(';')) { const sp = this.parseSpec(); if (sp) init = this.declList(sp, line); else init = { t: 'expr', e: this.expr(), line }; }
          this.expect(';');
          const cond = this.isOp(';') ? null : this.expr(); this.expect(';');
          const step = this.isOp(')') ? null : this.expr(); this.expect(')');
          return { t: 'for', init, cond, step, body: this.stmt(), line };
        }
        case 'switch': {
          this.p++; this.expect('('); const e = this.expr(); this.expect(')'); this.expect('{');
          const cases: { label: N | null; body: N[] }[] = [];
          while (!this.isOp('}')) {
            if (this.cur.k === 'id' && this.cur.v === 'case') { this.p++; const label = this.ternary(); this.expect(':'); cases.push({ label, body: [] }); }
            else if (this.cur.k === 'id' && this.cur.v === 'default') { this.p++; this.expect(':'); cases.push({ label: null, body: [] }); }
            else { if (!cases.length) this.fail('statement before first case label'); if (this.cur.k === 'eof') this.fail("expected '}' at end of input"); cases[cases.length - 1].body.push(this.stmt()); }
          }
          this.p++;
          return { t: 'switch', e, cases, line };
        }
        case 'break': this.p++; this.expect(';'); return { t: 'break', line };
        case 'continue': this.p++; this.expect(';'); return { t: 'continue', line };
        case 'return': { this.p++; let e = null; if (!this.isOp(';')) e = this.expr(); this.expect(';'); return { t: 'return', e, line }; }
        case 'goto': this.fail('goto is not supported in this compiler');
      }
      if (this.isTypeStart()) { const sp = this.parseSpec()!; const d = this.declList(sp, line); this.expect(';'); return d; }
      if (this.peek().k === 'id' && !this.isTypeStart(this.peek()) && !['else'].includes(this.peek().v)) this.fail(`unknown type name '${c.v}'`);
    }
    const e = this.expr(); this.expect(';');
    return { t: 'expr', e, line };
  }
  // ---- expressions
  expr(): N { let l = this.assign(); while (this.isOp(',')) { const line = this.cur.line; this.p++; l = { t: 'comma', l, r: this.assign(), line }; } return l; }
  assign(): N {
    const l = this.ternary();
    const c = this.cur;
    if (c.k === 'op' && ['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>='].includes(c.v)) {
      this.p++;
      if (!['id', 'idx', 'deref'].includes(l.t)) this.fail('lvalue required as left operand of assignment', c.line);
      return { t: 'asg', op: c.v, l, r: this.assign(), line: c.line };
    }
    return l;
  }
  ternary(): N {
    const c = this.bin(0);
    if (this.isOp('?')) { const line = this.cur.line; this.p++; const a = this.expr(); this.expect(':'); const b = this.ternary(); return { t: 'cond', c, a, b, line }; }
    return c;
  }
  bin(lvl: number): N {
    const LV = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
    if (lvl >= LV.length) return this.unary();
    let l = this.bin(lvl + 1);
    while (this.cur.k === 'op' && LV[lvl].includes(this.cur.v)) {
      const op = this.cur.v, line = this.cur.line; this.p++;
      const r = this.bin(lvl + 1);
      l = (op === '&&' || op === '||') ? { t: 'log', op, l, r, line } : { t: 'bin', op, l, r, line };
    }
    return l;
  }
  unary(): N {
    const c = this.cur, line = c.line;
    if (c.k === 'op') {
      if (c.v === '++' || c.v === '--') { this.p++; const e = this.unary(); return { t: 'pre', op: c.v, e, line }; }
      if (c.v === '-' || c.v === '+' || c.v === '!' || c.v === '~') { this.p++; return { t: 'un', op: c.v, e: this.unary(), line }; }
      if (c.v === '*') { this.p++; return { t: 'deref', e: this.unary(), line }; }
      if (c.v === '&') { this.p++; return { t: 'addr', e: this.unary(), line }; }
      if (c.v === '(' && this.isTypeStart(this.peek())) {
        this.p++; const sp = this.parseSpec()!; let st = 0; while (this.accept('*')) st++; this.expect(')');
        return { t: 'cast', ty: { ...sp, p: st }, e: this.unary(), line };
      }
    }
    if (c.k === 'id' && c.v === 'sizeof') {
      this.p++;
      if (this.isOp('(') && this.isTypeStart(this.peek())) { this.p++; const sp = this.parseSpec()!; let st = 0; while (this.accept('*')) st++; this.expect(')'); return { t: 'sizeof', ty: { ...sp, p: st }, line }; }
      return { t: 'sizeof', e: this.unary(), line };
    }
    return this.postfix();
  }
  postfix(): N {
    let e = this.primary();
    for (;;) {
      const c = this.cur;
      if (c.k !== 'op') break;
      if (c.v === '[') { this.p++; const i = this.expr(); this.expect(']'); e = { t: 'idx', a: e, i, line: c.line }; }
      else if (c.v === '(') {
        this.p++; const args: N[] = [];
        while (!this.isOp(')')) { args.push(this.assign()); if (!this.accept(',')) break; }
        this.expect(')');
        if (e.t !== 'id') this.fail('function pointers are not supported in this compiler', c.line);
        e = { t: 'call', name: e.name, args, line: c.line };
      }
      else if (c.v === '++' || c.v === '--') { this.p++; e = { t: 'post', op: c.v, e, line: c.line }; }
      else if (c.v === '.' || c.v === '->') this.fail('struct is not supported in this compiler', c.line);
      else break;
    }
    return e;
  }
  primary(): N {
    const c = this.cur, line = c.line;
    switch (c.k) {
      case 'num': this.p++; return { t: 'num', v: c.v, line };
      case 'chr': this.p++; return { t: 'num', v: c.v, line };
      case 'fnum': this.p++; return { t: 'fnum', v: c.v, f: !!c.f, line };
      case 'str': this.p++; return { t: 'str', v: c.v, line };
      case 'id': this.p++; return { t: 'id', name: c.v, line };
      case 'op':
        if (c.v === '(') { this.p++; const e = this.expr(); this.expect(')'); return e; }
    }
    if (c.k === 'eof') this.fail('expected expression at end of input');
    this.fail(`expected expression before '${this.tokText(c)}'${c.k === 'op' ? ' token' : ''}`);
  }
}

// ------------------------------------------------------------------ helpers
const toNum = (v: any): number => {
  if (typeof v === 'number') return v;
  if (v instanceof Fp) return v.v;
  if (v === UN) return 21845;
  throw new RuntimeErr('invalid use of a pointer or file as a number');
};
const mkF = (v: number, a: any, b: any) => { const f = (a instanceof Fp ? a.f : true) && (b instanceof Fp ? b.f : true); return new Fp(f ? Math.fround(v) : v, f); };
const sizeOfTy = (t: Ty): number => t.p > 0 ? 8 : ({ char: 1, bool: 1, short: 2, int: 4, long: 4, llong: 8, float: 4, double: 8, void: 1, FILE: 8 } as any)[t.b] ?? 4;
const isFloatTy = (t: Ty) => t.p === 0 && (t.b === 'float' || t.b === 'double');
const coerce = (v: any, ty?: Ty): any => {
  if (!ty || v === undefined) return v;
  if (ty.p > 0) { if (v instanceof Fp) return Math.trunc(v.v); return v; }
  switch (ty.b) {
    case 'float': return new Fp(Math.fround(toNum(v)), true);
    case 'double': return new Fp(toNum(v));
    case 'bool': return toNum(v) !== 0 ? 1 : 0;
    case 'void': return v;
  }
  if (!(typeof v === 'number' || v instanceof Fp)) { if (v === UN) return v; throw new RuntimeErr('cannot convert this value to a number'); }
  const n = Math.trunc(toNum(v));
  switch (ty.b) {
    case 'char': return ty.u ? n & 255 : (n << 24) >> 24;
    case 'short': return ty.u ? n & 65535 : (n << 16) >> 16;
    case 'int': return ty.u ? n >>> 0 : n | 0;
    default: return n;
  }
};
const zeroOf = (ty: Ty) => ty.p > 0 ? 0 : isFloatTy(ty) ? new Fp(0, ty.b === 'float') : 0;

class Scope {
  vars = new Map<string, Var>();
  constructor(public parent: Scope | null) {}
  find(n: string): Var | undefined { for (let s: Scope | null = this; s; s = s.parent) { const v = s.vars.get(n); if (v) return v; } return undefined; }
}
interface Var { arr: any[]; isArray: boolean; ty: Ty; c: boolean; name: string }

const HDR: Record<string, string> = {};
['printf', 'scanf', 'puts', 'putchar', 'getchar', 'gets', 'fgets', 'fputs', 'fputc', 'putc', 'fgetc', 'getc', 'fopen', 'fclose', 'fprintf', 'fscanf', 'feof', 'sprintf', 'rewind', 'ftell', 'remove', 'perror'].forEach(n => HDR[n] = 'stdio.h');
['strlen', 'strcpy', 'strncpy', 'strcat', 'strncat', 'strcmp', 'strncmp', 'strchr', 'strstr', 'memset'].forEach(n => HDR[n] = 'string.h');
['sqrt', 'pow', 'fabs', 'floor', 'ceil', 'round', 'sin', 'cos', 'tan', 'log', 'log10', 'exp', 'fmod', 'cbrt', 'trunc'].forEach(n => HDR[n] = 'math.h');
['rand', 'srand', 'atoi', 'atof', 'malloc', 'calloc', 'realloc', 'free', 'exit', 'abs', 'labs', 'system'].forEach(n => HDR[n] = 'stdlib.h');
['toupper', 'tolower', 'isdigit', 'isalpha', 'isalnum', 'isupper', 'islower', 'isspace', 'ispunct'].forEach(n => HDR[n] = 'ctype.h');
['time', 'clock'].forEach(n => HDR[n] = 'time.h');
const EXTRA_BUILTINS = ['getch', 'getche', 'clrscr', 'sleep', 'Sleep', 'fflush', 'fseek', 'setbuf'];
const BUILTIN_NAMES = new Set([...Object.keys(HDR), ...EXTRA_BUILTINS]);
const BUILTIN_VARS = new Set(['stdin', 'stdout', 'stderr']);

// ------------------------------------------------------------------ static checks (compile errors)
function analyze(p: Parser, includes: Set<string>, errors: string[], warnings: string[]) {
  const E = (m: string, l: number) => errors.push(`main.c:${l}: error: ${m}`);
  const W = (m: string, l: number) => warnings.push(`main.c:${l}: warning: ${m}`);
  const warned = new Set<string>();
  type Info = { c: boolean };
  const scopes: Map<string, Info>[] = [new Map()];
  const find = (n: string) => { for (let i = scopes.length - 1; i >= 0; i--) { const v = scopes[i].get(n); if (v) return v; } return undefined; };
  const declare = (n: string, info: Info, line: number) => { const top = scopes[scopes.length - 1]; if (top.has(n)) E(`redeclaration of '${n}'`, line); top.set(n, info); };
  const expr = (e: N): void => {
    if (!e) return;
    switch (e.t) {
      case 'id': if (!find(e.name) && !BUILTIN_VARS.has(e.name)) { if (!(p.funcs.has(e.name) || BUILTIN_NAMES.has(e.name))) E(`'${e.name}' undeclared (first use in this function)`, e.line); } break;
      case 'call': {
        const f = p.funcs.get(e.name);
        if (f) { if (e.args.length < f.params.length) E(`too few arguments to function '${e.name}'`, e.line); else if (e.args.length > f.params.length) E(`too many arguments to function '${e.name}'`, e.line); }
        else if (BUILTIN_NAMES.has(e.name)) { const h = HDR[e.name]; if (h && !includes.has(h) && !warned.has(e.name)) { warned.add(e.name); W(`implicit declaration of function '${e.name}' (add #include <${h}>)`, e.line); } }
        else E(`implicit declaration of function '${e.name}'`, e.line);
        e.args.forEach(expr); break;
      }
      case 'asg': case 'pre': case 'post': {
        const tgt = e.t === 'asg' ? e.l : e.e;
        if (tgt.t === 'id') { const v = find(tgt.name); if (v && v.c) E(`assignment of read-only variable '${tgt.name}'`, e.line); }
        if (e.t === 'asg') { expr(e.l); expr(e.r); } else expr(e.e); break;
      }
      case 'bin': case 'log': case 'comma': expr(e.l); expr(e.r); break;
      case 'un': case 'deref': case 'addr': case 'cast': expr(e.e); break;
      case 'cond': expr(e.c); expr(e.a); expr(e.b); break;
      case 'idx': expr(e.a); expr(e.i); break;
      case 'sizeof': if (e.e) expr(e.e); break;
      case 'list': e.items.forEach(expr); break;
    }
  };
  const decl = (d: N) => { d.vars.forEach((v: N) => { v.dims.forEach((x: N) => x && expr(x)); expr(v.init); declare(v.name, { c: !!v.ty.c && v.ty.p === 0 && v.dims.length === 0 }, v.line); }); };
  const stmt = (s: N, newScope = true): void => {
    if (!s) return;
    switch (s.t) {
      case 'block': if (newScope) scopes.push(new Map()); s.body.forEach((x: N) => stmt(x)); if (newScope) scopes.pop(); break;
      case 'decl': decl(s); break;
      case 'expr': expr(s.e); break;
      case 'if': expr(s.cond); stmt(s.a); stmt(s.b); break;
      case 'while': case 'do': expr(s.cond); stmt(s.body); break;
      case 'for': scopes.push(new Map()); if (s.init) stmt(s.init); expr(s.cond); expr(s.step); stmt(s.body); scopes.pop(); break;
      case 'switch': expr(s.e); scopes.push(new Map()); s.cases.forEach((c: N) => { if (c.label) expr(c.label); c.body.forEach((x: N) => stmt(x)); }); scopes.pop(); break;
      case 'return': expr(s.e); break;
    }
  };
  p.globals.forEach(g => decl(g));
  p.funcs.forEach(f => {
    if (!f.body) return;
    scopes.push(new Map());
    f.params.forEach(pa => { if (pa.name) declare(pa.name, { c: false }, f.line); });
    stmt(f.body, false);
    scopes.pop();
  });
  p.funcs.forEach(f => { if (!f.body && !BUILTIN_NAMES.has(f.name)) { let used = false; const seen = (e: any): void => { if (!e || typeof e !== 'object') return; if (e.t === 'call' && e.name === f.name) used = true; for (const k in e) { const x = e[k]; if (Array.isArray(x)) x.forEach(seen); else if (x && typeof x === 'object') seen(x); } }; p.funcs.forEach(g => seen(g.body)); if (used) errors.push(`undefined reference to '${f.name}' (the function is declared but never written)`); } });
  const m = p.funcs.get('main');
  if (!m || !m.body) errors.push("undefined reference to 'main' (every C program needs a main() function)");
}

// ------------------------------------------------------------------ interpreter
class Interp {
  out = ''; steps = 0; depth = 0; start = Date.now();
  inp: string; ipos = 0; echoed = 0; _ni = false; needAt = -1;
  // Like a real terminal: show the typed line when the program reads it.
  echoTo(v: number) {
    if (v <= this.echoed || v > this.inp.length) return;
    const e = this.inp.indexOf('\n', v - 1); const end = e < 0 ? this.inp.length : e;
    this.out += this.inp.slice(this.echoed, end).replace(/\r/g, '') + '\n'; this.echoed = end + 1;
  }
  get needInput() { return this._ni; }
  set needInput(v: boolean) { if (v && !this._ni) this.needAt = this.out.length; this._ni = v; }
  global = new Scope(null);
  warnings: string[]; warnedU = new Set<string>();
  retVal: any = undefined;
  seed = 12345;
  stdoutH = new FileH('stdout', 'w', 'stdout'); stderrH = new FileH('stderr', 'w', 'stderr'); stdinH = new FileH('stdin', 'r', 'stdin');
  constructor(public p: Parser, stdin: string, warnings: string[]) { this.inp = stdin; this.warnings = warnings; }

  tick() {
    if (++this.steps > 6_000_000) throw new RuntimeErr('Program stopped: it was running for too long (is there an infinite loop?)');
    if ((this.steps & 16383) === 0 && Date.now() - this.start > 4000) throw new RuntimeErr('Program stopped: it was running for too long (is there an infinite loop?)');
  }
  write(s: string) { this.out += s; if (this.out.length > 200000) throw new RuntimeErr('Program stopped: too much output'); }
  rd(arr: any[], i: number, name = '?'): any {
    let v = arr[i];
    if (v === UN) {
      if (!this.warnedU.has(name)) { this.warnedU.add(name); this.warnings.push(`warning: '${name}' is used uninitialized (its value is unpredictable garbage)`); }
      const ty: Ty | undefined = (arr as any).ty;
      v = ty && isFloatTy(ty) ? new Fp(0, ty.b === 'float') : (ty && ty.p > 0 ? 0 : 21845);
      arr[i] = v;
    }
    if (Array.isArray(v)) return new Ptr(v, 0);
    return v;
  }
  strOf(v: any): string {
    if (!(v instanceof Ptr)) { if (v === 0) return '(null)'; throw new RuntimeErr('Segmentation fault: a string was expected'); }
    let s = '';
    for (let k = v.i; k < v.arr.length; k++) { const c = v.arr[k]; if (c === 0 || c === UN) break; s += String.fromCharCode(c & 255); }
    return s;
  }
  newStr(s: string): Ptr { const a: any[] = []; for (let k = 0; k < s.length; k++) a.push(s.charCodeAt(k) & 255); a.push(0); (a as any).ty = { b: 'char', p: 0 }; return new Ptr(a, 0); }
  putStr(dst: any, s: string) {
    if (!(dst instanceof Ptr)) throw new RuntimeErr('Segmentation fault: invalid destination for a string');
    if (dst.i + s.length + 1 > dst.arr.length) throw new RuntimeErr(`Buffer overflow: the text "${s.slice(0, 20)}" does not fit in the array (size ${dst.arr.length}). Make the array bigger.`);
    for (let k = 0; k < s.length; k++) dst.arr[dst.i + k] = s.charCodeAt(k) & 255;
    dst.arr[dst.i + s.length] = 0;
  }
  // ---- formatting
  format(f: string, args: any[]): string {
    let ai = 0, out = '';
    const re = /%([-+ 0#]*)(\d+|\*)?(?:\.(\d+|\*))?(hh|h|ll|l|L|z)?([diuoxXfFeEgGcsp%])/g;
    let last = 0, m: RegExpExecArray | null;
    while ((m = re.exec(f))) {
      out += f.slice(last, m.index); last = re.lastIndex;
      const conv = m[5];
      if (conv === '%') { out += '%'; continue; }
      const flags = m[1] || ''; let width = m[2] === '*' ? toNum(args[ai++]) : m[2] ? parseInt(m[2]) : 0; let prec = m[3] === '*' ? toNum(args[ai++]) : m[3] !== undefined ? parseInt(m[3]) : -1;
      const lng = m[4] === 'l' || m[4] === 'll' || m[4] === 'z';
      if (width < 0) { width = -width; }
      const left = flags.includes('-'); const zero = flags.includes('0') && !left; const plus = flags.includes('+'); const space = flags.includes(' ');
      if (ai >= args.length) { out += '(missing)'; continue; }
      const arg = args[ai++];
      let body = '', sign = '', numeric = true;
      switch (conv) {
        case 'd': case 'i': { let n = Math.trunc(toNum(arg)); if (!lng) n = n | 0; if (n < 0) { sign = '-'; n = -n; } else if (plus) sign = '+'; else if (space) sign = ' '; body = String(n); if (prec >= 0) body = body.padStart(prec, '0'); break; }
        case 'u': { let n = Math.trunc(toNum(arg)); if (!lng) n = n >>> 0; else if (n < 0) n += 2 ** 32; body = String(n); break; }
        case 'x': case 'X': case 'o': { let n = Math.trunc(toNum(arg)); n = n >>> 0; body = n.toString(conv === 'o' ? 8 : 16); if (conv === 'X') body = body.toUpperCase(); if (flags.includes('#') && n) body = (conv === 'o' ? '0' : conv === 'x' ? '0x' : '0X') + body; break; }
        case 'c': numeric = false; body = String.fromCharCode(Math.trunc(toNum(arg)) & 255); break;
        case 's': numeric = false; body = this.strOf(arg); if (prec >= 0) body = body.slice(0, prec); break;
        case 'p': numeric = false; body = arg instanceof Ptr ? '0x' + (0x7ffe0000 + arg.i * 4).toString(16) : '(nil)'; break;
        case 'f': case 'F': case 'e': case 'E': case 'g': case 'G': {
          let n = toNum(arg);
          if (!isFinite(n)) { body = isNaN(n) ? 'nan' : 'inf'; if (n < 0) sign = '-'; numeric = false; break; }
          if (n < 0 || Object.is(n, -0)) { sign = '-'; n = -n; } else if (plus) sign = '+'; else if (space) sign = ' ';
          const fixE = (s: string) => s.replace(/e([+-])(\d)$/, 'e$10$2');
          if (conv === 'f' || conv === 'F') body = n.toFixed(prec < 0 ? 6 : Math.min(prec, 100));
          else if (conv === 'e' || conv === 'E') { body = fixE(n.toExponential(prec < 0 ? 6 : Math.min(prec, 100))); if (conv === 'E') body = body.toUpperCase(); }
          else {
            let P = prec < 0 ? 6 : prec === 0 ? 1 : prec;
            const X = n === 0 ? 0 : Math.floor(Math.log10(n));
            const ex = Number(n.toExponential(P - 1).split('e')[1]);
            if (ex < -4 || ex >= P) { body = fixE(n.toExponential(P - 1)); if (!flags.includes('#')) body = body.replace(/\.?0+e/, 'e'); }
            else { body = n.toFixed(Math.max(0, P - 1 - ex)); if (!flags.includes('#') && body.includes('.')) body = body.replace(/\.?0+$/, ''); }
            void X;
            if (conv === 'G') body = body.toUpperCase();
          }
          break;
        }
      }
      let s = sign + body;
      if (width > s.length) { if (left) s = s.padEnd(width); else if (zero && numeric && !(prec >= 0 && 'diuxXo'.includes(conv))) s = sign + body.padStart(width - sign.length, '0'); else s = s.padStart(width); }
      out += s;
    }
    return out + f.slice(last);
  }
  // ---- scanf engine (reader = stdin or a file)
  scan(fmt: string, args: any[], src: { text: () => string; pos: number; hitEnd: () => void }): number {
    const text = src.text(); let count = 0, ai = 0, i = 0;
    const skipWs = () => { while (src.pos < text.length && /\s/.test(text[src.pos])) src.pos++; };
    while (i < fmt.length) {
      const c = fmt[i];
      if (/\s/.test(c)) { skipWs(); i++; continue; }
      if (c !== '%') { if (text[src.pos] === c) { src.pos++; i++; continue; } return count; }
      i++;
      let star = false; if (fmt[i] === '*') { star = true; i++; }
      let w = ''; while (/\d/.test(fmt[i] || '')) w += fmt[i++];
      let len = ''; while (/[hlLz]/.test(fmt[i] || '')) len += fmt[i++];
      const conv = fmt[i++];
      if (conv === '%') { skipWs(); if (text[src.pos] === '%') src.pos++; continue; }
      if (conv !== 'c') skipWs();
      if (src.pos >= text.length) { src.hitEnd(); return count === 0 ? -1 : count; }
      const rest = text.slice(src.pos); const maxw = w ? parseInt(w) : Infinity;
      let mm: RegExpExecArray | null = null; let val: any;
      const dst = star ? null : args[ai++];
      if (conv === 'd' || conv === 'i' || conv === 'u') { mm = /^[+-]?\d+/.exec(rest); if (!mm) return count; val = parseInt(mm[0].slice(0, maxw)); }
      else if (conv === 'x' || conv === 'X') { mm = /^(0[xX])?[0-9a-fA-F]+/.exec(rest); if (!mm) return count; val = parseInt(mm[0], 16); }
      else if (conv === 'f' || conv === 'e' || conv === 'g' || conv === 'E' || conv === 'G') { mm = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(rest); if (!mm) return count; val = new Fp(parseFloat(mm[0]), len !== 'l' && len !== 'L'); }
      else if (conv === 's') { mm = /^\S+/.exec(rest); val = mm![0].slice(0, maxw); }
      else if (conv === 'c') { val = rest.charCodeAt(0); mm = [rest[0]] as any; }
      else throw new RuntimeErr(`scanf: the format %${conv} is not supported`);
      src.pos += mm![0].length > maxw && conv !== 's' ? maxw : (conv === 's' ? Math.min(mm![0].length, maxw) : mm![0].length);
      if (dst) {
        if (!(dst instanceof Ptr)) throw new RuntimeErr('Segmentation fault: scanf needs the address of a variable. Did you forget the & sign?');
        if (conv === 's') this.putStr(dst, val);
        else dst.arr[dst.i] = coerce(val, (dst.arr as any).ty ?? (val instanceof Fp ? { b: 'double', p: 0 } : { b: 'int', p: 0 }));
        count++;
      }
    }
    return count;
  }
  stdinSrc() { const self = this; return { text: () => self.inp, get pos() { return self.ipos; }, set pos(v: number) { self.ipos = v; self.echoTo(v); }, hitEnd: () => { self.needInput = true; } }; }
  fileSrc(fh: FileH) { return { text: () => vfs.get(fh.name) ?? '', get pos() { return fh.pos; }, set pos(v: number) { fh.pos = v; }, hitEnd: () => { fh.eof = true; } }; }
  readLine(src: { text: () => string; pos: number; hitEnd: () => void }, max: number): string | null {
    const t = src.text();
    if (src.pos >= t.length) { src.hitEnd(); return null; }
    let e = t.indexOf('\n', src.pos); e = e < 0 ? t.length : e + 1;
    if (max > 0 && e - src.pos > max) e = src.pos + max;
    const s = t.slice(src.pos, e); src.pos = e; return s;
  }
  fh(v: any): FileH { if (v instanceof FileH) return v; throw new RuntimeErr('Segmentation fault: invalid file pointer (did fopen fail? check for NULL)'); }
  // ---- builtins
  builtin(name: string, a: any[]): any {
    const num = (k: number) => toNum(a[k]);
    const F = (v: number) => new Fp(v);
    switch (name) {
      case 'printf': this.write(this.format(this.strOf(a[0]), a.slice(1))); return 0;
      case 'sprintf': { const s = this.format(this.strOf(a[1]), a.slice(2)); this.putStr(a[0], s); return s.length; }
      case 'puts': this.write(this.strOf(a[0]) + '\n'); return 1;
      case 'putchar': this.write(String.fromCharCode(num(0) & 255)); return num(0);
      case 'scanf': return this.scan(this.strOf(a[0]), a.slice(1), this.stdinSrc());
      case 'getchar': case 'getch': case 'getche': { if (this.ipos >= this.inp.length) { this.needInput = true; return -1; } { const ch = this.inp.charCodeAt(this.ipos++); this.echoTo(this.ipos); return ch; } }
      case 'gets': { const l = this.readLine(this.stdinSrc(), 0); if (l === null) return 0; this.putStr(a[0], l.replace(/\r?\n$/, '')); return a[0]; }
      case 'fgets': {
        const h = this.fh(a[2]); const src = h.std === 'stdin' ? this.stdinSrc() : this.fileSrc(h);
        const l = this.readLine(src, num(1) - 1); if (l === null) return 0; this.putStr(a[0], l); return a[0];
      }
      case 'fopen': {
        const n = this.strOf(a[0]), m = this.strOf(a[1]);
        if (m[0] === 'r') { if (!vfs.has(n)) return 0; const h = new FileH(n, m); return h; }
        if (m[0] === 'w') { vfs.set(n, ''); return new FileH(n, m); }
        if (m[0] === 'a') { if (!vfs.has(n)) vfs.set(n, ''); const h = new FileH(n, m); h.pos = vfs.get(n)!.length; return h; }
        return 0;
      }
      case 'fclose': this.fh(a[0]); return 0;
      case 'fflush': case 'setbuf': case 'clrscr': case 'sleep': case 'Sleep': return 0;
      case 'fprintf': case 'fputs': case 'fputc': case 'putc': {
        const h = this.fh(a[0]);
        const s = name === 'fprintf' ? this.format(this.strOf(a[1]), a.slice(2)) : name === 'fputs' ? this.strOf(a[1]) : String.fromCharCode(num(1) & 255);
        if (h.std === 'stdout' || h.std === 'stderr') this.write(s);
        else {
          if (h.mode[0] === 'r' && !h.mode.includes('+')) return -1;
          const t = vfs.get(h.name) ?? '';
          if (h.mode[0] === 'a') vfs.set(h.name, t + s);
          else { vfs.set(h.name, t.slice(0, h.pos) + s + t.slice(h.pos + s.length)); }
          h.pos += s.length;
          if (h.mode[0] === 'a') h.pos = (vfs.get(h.name) ?? '').length;
        }
        return name === 'fputc' || name === 'putc' ? num(1) : s.length;
      }
      case 'fscanf': { const h = this.fh(a[0]); return this.scan(this.strOf(a[1]), a.slice(2), h.std === 'stdin' ? this.stdinSrc() : this.fileSrc(h)); }
      case 'fgetc': case 'getc': { const h = this.fh(a[0]); if (h.std === 'stdin') { if (this.ipos >= this.inp.length) { this.needInput = true; return -1; } { const ch = this.inp.charCodeAt(this.ipos++); this.echoTo(this.ipos); return ch; } } const t = vfs.get(h.name) ?? ''; if (h.pos >= t.length) { h.eof = true; return -1; } return t.charCodeAt(h.pos++); }
      case 'feof': return this.fh(a[0]).eof ? 1 : 0;
      case 'rewind': { const h = this.fh(a[0]); h.pos = 0; h.eof = false; return 0; }
      case 'fseek': { const h = this.fh(a[0]); const o = num(1), w = num(2); h.pos = w === 0 ? o : w === 2 ? (vfs.get(h.name) ?? '').length + o : h.pos + o; h.eof = false; return 0; }
      case 'ftell': return this.fh(a[0]).pos;
      case 'remove': return vfs.delete(this.strOf(a[0])) ? 0 : -1;
      case 'strlen': return this.strOf(a[0]).length;
      case 'strcpy': this.putStr(a[0], this.strOf(a[1])); return a[0];
      case 'strncpy': { const s = this.strOf(a[1]).slice(0, num(2)); this.putStr(a[0], s); return a[0]; }
      case 'strcat': this.putStr(new Ptr(a[0].arr, a[0].i + this.strOf(a[0]).length), this.strOf(a[1])); return a[0];
      case 'strncat': this.putStr(new Ptr(a[0].arr, a[0].i + this.strOf(a[0]).length), this.strOf(a[1]).slice(0, num(2))); return a[0];
      case 'strcmp': { const x = this.strOf(a[0]), y = this.strOf(a[1]); return x < y ? -1 : x > y ? 1 : 0; }
      case 'strncmp': { const x = this.strOf(a[0]).slice(0, num(2)), y = this.strOf(a[1]).slice(0, num(2)); return x < y ? -1 : x > y ? 1 : 0; }
      case 'strchr': { const s = this.strOf(a[0]); const k = s.indexOf(String.fromCharCode(num(1))); return k < 0 ? 0 : new Ptr(a[0].arr, a[0].i + k); }
      case 'strstr': { const s = this.strOf(a[0]); const k = s.indexOf(this.strOf(a[1])); return k < 0 ? 0 : new Ptr(a[0].arr, a[0].i + k); }
      case 'memset': { for (let k = 0; k < num(2) && a[0].i + k < a[0].arr.length; k++) a[0].arr[a[0].i + k] = num(1); return a[0]; }
      case 'toupper': { const c = num(0); return c >= 97 && c <= 122 ? c - 32 : c; }
      case 'tolower': { const c = num(0); return c >= 65 && c <= 90 ? c + 32 : c; }
      case 'isdigit': { const c = num(0); return c >= 48 && c <= 57 ? 1 : 0; }
      case 'isalpha': { const c = num(0); return (c >= 65 && c <= 90) || (c >= 97 && c <= 122) ? 1 : 0; }
      case 'isalnum': { const c = num(0); return (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) ? 1 : 0; }
      case 'isupper': { const c = num(0); return c >= 65 && c <= 90 ? 1 : 0; }
      case 'islower': { const c = num(0); return c >= 97 && c <= 122 ? 1 : 0; }
      case 'isspace': { const c = num(0); return c === 32 || (c >= 9 && c <= 13) ? 1 : 0; }
      case 'ispunct': { const c = num(0); return (c >= 33 && c <= 47) || (c >= 58 && c <= 64) || (c >= 91 && c <= 96) || (c >= 123 && c <= 126) ? 1 : 0; }
      case 'sqrt': return F(Math.sqrt(num(0)));
      case 'pow': return F(Math.pow(num(0), num(1)));
      case 'fabs': return F(Math.abs(num(0)));
      case 'floor': return F(Math.floor(num(0)));
      case 'ceil': return F(Math.ceil(num(0)));
      case 'round': return F(Math.sign(num(0)) * Math.round(Math.abs(num(0))));
      case 'trunc': return F(Math.trunc(num(0)));
      case 'sin': return F(Math.sin(num(0)));
      case 'cos': return F(Math.cos(num(0)));
      case 'tan': return F(Math.tan(num(0)));
      case 'log': return F(Math.log(num(0)));
      case 'log10': return F(Math.log10(num(0)));
      case 'exp': return F(Math.exp(num(0)));
      case 'cbrt': return F(Math.cbrt(num(0)));
      case 'fmod': return F(num(0) % num(1));
      case 'abs': case 'labs': return Math.abs(Math.trunc(num(0)));
      case 'rand': { this.seed = (Math.imul(this.seed, 1103515245) + 12345) >>> 0; return (this.seed >>> 16) & 32767; }
      case 'srand': this.seed = num(0) >>> 0; return 0;
      case 'atoi': return parseInt(this.strOf(a[0])) || 0;
      case 'atof': return F(parseFloat(this.strOf(a[0])) || 0);
      case 'malloc': { const n = num(0); const arr: any[] = new Array(n).fill(0); (arr as any).ty = { b: 'int', p: 0 }; return new Ptr(arr, 0); }
      case 'calloc': { const n = num(0) * num(1); const arr: any[] = new Array(n).fill(0); (arr as any).ty = { b: 'int', p: 0 }; return new Ptr(arr, 0); }
      case 'realloc': { const n = num(1); const old: any[] = a[0] instanceof Ptr ? a[0].arr : []; const arr: any[] = new Array(n).fill(0); old.forEach((v, k) => { if (k < n) arr[k] = v; }); (arr as any).ty = (old as any).ty; return new Ptr(arr, 0); }
      case 'free': return 0;
      case 'exit': throw new ExitSignal(num(0));
      case 'system': return 0;
      case 'time': return Math.floor(Date.now() / 1000);
      case 'clock': return Date.now() - this.start;
    }
    throw new RuntimeErr(`function '${name}' is not available in this compiler`);
  }
  // ---- declarations
  sizeOfArr(a: any[]): number { const e = a[0]; return a.length * (Array.isArray(e) ? this.sizeOfArr(e) : sizeOfTy((a as any).ty ?? { b: 'int', p: 0 })); }
  makeArray(dims: number[], ty: Ty, init: N | null, sc: Scope): any[] {
    const n = dims[0];
    const arr: any[] = new Array(n);
    (arr as any).ty = dims.length > 1 ? { b: 'row', p: 0 } : { ...ty, c: false };
    if (dims.length > 1) {
      for (let k = 0; k < n; k++) arr[k] = this.makeArray(dims.slice(1), ty, init && init.t === 'list' && init.items[k] ? init.items[k] : null, sc);
      for (const r of arr) (r as any).ty = { ...ty, c: false };
      return arr;
    }
    const z = zeroOf(ty);
    for (let k = 0; k < n; k++) arr[k] = z instanceof Fp ? new Fp(0, z.f) : z;
    if (init) {
      if (init.t === 'str') { const s: string = init.v; if (s.length + 1 > n + 1 && s.length > n) throw new CompileError2(`initializer-string for array of chars is too long`, init.line); for (let k = 0; k < s.length && k < n; k++) arr[k] = s.charCodeAt(k) & 255; }
      else if (init.t === 'list') { if (init.items.length > n) this.warnings.push(`warning: excess elements in array initializer (array size is ${n})`); init.items.slice(0, n).forEach((it: N, k: number) => { arr[k] = coerce(this.eval(it, sc), ty); }); }
    }
    return arr;
  }
  declare(d: N, sc: Scope, isGlobal: boolean) {
    for (const v of d.vars) {
      const ty: Ty = v.ty;
      if (v.dims.length) {
        const dims: number[] = v.dims.map((x: N, k: number) => {
          if (x) { const n = Math.trunc(toNum(this.eval(x, sc))); if (n <= 0) throw new RuntimeErr(`array size must be greater than zero (size of '${v.name}' is ${n})`); return n; }
          if (k === 0 && v.init) return v.init.t === 'str' ? v.init.v.length + 1 : v.init.items.length;
          throw new CompileError2(`array size missing in '${v.name}'`, v.line);
        });
        const arr = this.makeArray(dims, ty, v.init, sc);
        sc.vars.set(v.name, { arr, isArray: true, ty, c: !!ty.c, name: v.name });
      } else {
        let val: any;
        if (v.init) {
          val = this.eval(v.init, sc);
          if (ty.p === 0 && val instanceof Ptr) throw new RuntimeErr(`cannot store a string or address in the variable '${v.name}' of type ${ty.b}`);
          val = coerce(val, ty);
        } else val = isGlobal || ty.b === 'FILE' ? zeroOf(ty) : (ty.p > 0 || !isFloatTy(ty) || true ? UN : 0);
        const store: any[] = [val]; (store as any).ty = { ...ty, c: false };
        sc.vars.set(v.name, { arr: store, isArray: false, ty, c: !!ty.c, name: v.name });
      }
    }
  }
  // ---- lvalues
  lval(e: N, sc: Scope): { arr: any[]; i: number; ty?: Ty; name: string } {
    switch (e.t) {
      case 'id': { const v = sc.find(e.name); if (!v) throw new RuntimeErr(`'${e.name}' is not declared`); if (v.isArray) throw new RuntimeErr(`you cannot assign to the whole array '${e.name}'; use a loop or strcpy()`); return { arr: v.arr, i: 0, ty: v.ty, name: e.name }; }
      case 'idx': { const p = this.eval(e.a, sc); const k = Math.trunc(toNum(this.eval(e.i, sc))); return this.elem(p, k); }
      case 'deref': { const p = this.eval(e.e, sc); if (!(p instanceof Ptr)) throw new RuntimeErr('Segmentation fault: the pointer does not point to a valid variable'); return { arr: p.arr, i: p.i, ty: (p.arr as any).ty, name: '*ptr' }; }
    }
    throw new RuntimeErr('invalid assignment target');
  }
  elem(p: any, k: number) {
    if (!(p instanceof Ptr)) throw new RuntimeErr('Segmentation fault: you used [ ] on something that is not an array');
    const pos = p.i + k;
    if (pos < 0 || pos >= p.arr.length) throw new RuntimeErr(`Segmentation fault: index ${k} is outside the array (the array has ${p.arr.length} element${p.arr.length === 1 ? '' : 's'}, valid indexes are 0 to ${p.arr.length - 1})`);
    return { arr: p.arr, i: pos, ty: (p.arr as any).ty as Ty | undefined, name: 'array' };
  }
  // ---- expressions
  arith(op: string, a: any, b: any): any {
    if (a === UN) a = 21845; if (b === UN) b = 21845;
    if (a instanceof Ptr || b instanceof Ptr) {
      if (op === '+' && a instanceof Ptr) return new Ptr(a.arr, a.i + Math.trunc(toNum(b)));
      if (op === '+' && b instanceof Ptr) return new Ptr(b.arr, b.i + Math.trunc(toNum(a)));
      if (op === '-' && a instanceof Ptr && b instanceof Ptr) return a.i - b.i;
      if (op === '-' && a instanceof Ptr) return new Ptr(a.arr, a.i - Math.trunc(toNum(b)));
      if (op === '==' || op === '!=') { const eq = a instanceof Ptr && b instanceof Ptr ? a.arr === b.arr && a.i === b.i : false; return (op === '==') === eq ? 1 : 0; }
      if (a instanceof Ptr && b instanceof Ptr && ['<', '>', '<=', '>='].includes(op)) { const x = a.i, y = b.i; return (op === '<' ? x < y : op === '>' ? x > y : op === '<=' ? x <= y : x >= y) ? 1 : 0; }
      throw new RuntimeErr(`invalid operands to '${op}' (pointer arithmetic)`);
    }
    if (a instanceof FileH || b instanceof FileH) { if (op === '==' || op === '!=') { const eq = a === b; return (op === '==') === eq ? 1 : 0; } throw new RuntimeErr('invalid use of a file pointer'); }
    const fl = a instanceof Fp || b instanceof Fp;
    const x = toNum(a), y = toNum(b);
    switch (op) {
      case '+': return fl ? mkF(x + y, a, b) : x + y;
      case '-': return fl ? mkF(x - y, a, b) : x - y;
      case '*': return fl ? mkF(x * y, a, b) : x * y;
      case '/': if (fl) return mkF(x / y, a, b); if (y === 0) throw new RuntimeErr('Floating point exception: division by zero (integer division by 0 crashes a C program)'); return Math.trunc(x / y);
      case '%': if (fl) throw new RuntimeErr("invalid operands to '%': % works only with integers"); if (y === 0) throw new RuntimeErr('Floating point exception: remainder by zero'); return x % y;
      case '<': return x < y ? 1 : 0; case '>': return x > y ? 1 : 0; case '<=': return x <= y ? 1 : 0; case '>=': return x >= y ? 1 : 0;
      case '==': return x === y ? 1 : 0; case '!=': return x !== y ? 1 : 0;
      case '&': return x & y; case '|': return x | y; case '^': return x ^ y; case '<<': return x << y; case '>>': return x >> y;
    }
    throw new RuntimeErr('unknown operator ' + op);
  }
  truthy(v: any): boolean { if (v === UN) return true; if (v instanceof Ptr || v instanceof FileH) return true; return toNum(v) !== 0; }
  eval(e: N, sc: Scope): any {
    this.tick();
    switch (e.t) {
      case 'num': return e.v;
      case 'fnum': return new Fp(e.f ? Math.fround(e.v) : e.v, e.f);
      case 'str': return this.newStr(e.v);
      case 'id': {
        const v = sc.find(e.name);
        if (v) return v.isArray ? new Ptr(v.arr, 0) : this.rd(v.arr, 0, e.name);
        if (e.name === 'stdin') return this.stdinH; if (e.name === 'stdout') return this.stdoutH; if (e.name === 'stderr') return this.stderrH;
        throw new RuntimeErr(`'${e.name}' is not declared`);
      }
      case 'bin': return this.arith(e.op, this.eval(e.l, sc), this.eval(e.r, sc));
      case 'log': { const l = this.truthy(this.eval(e.l, sc)); if (e.op === '&&') return l && this.truthy(this.eval(e.r, sc)) ? 1 : 0; return l || this.truthy(this.eval(e.r, sc)) ? 1 : 0; }
      case 'un': {
        const v = this.eval(e.e, sc);
        if (e.op === '!') return this.truthy(v) ? 0 : 1;
        if (e.op === '~') return ~Math.trunc(toNum(v));
        if (e.op === '-') return v instanceof Fp ? new Fp(-v.v, v.f) : -toNum(v);
        return v;
      }
      case 'cond': return this.truthy(this.eval(e.c, sc)) ? this.eval(e.a, sc) : this.eval(e.b, sc);
      case 'comma': this.eval(e.l, sc); return this.eval(e.r, sc);
      case 'cast': { const v = this.eval(e.e, sc); return e.ty.p > 0 ? v : coerce(v, e.ty); }
      case 'sizeof': {
        if (e.ty) return sizeOfTy(e.ty);
        const x = e.e;
        if (x.t === 'id') { const v = sc.find(x.name); if (v) return v.isArray ? this.sizeOfArr(v.arr) : sizeOfTy(v.ty); }
        if (x.t === 'str') return x.v.length + 1;
        const r = this.eval(x, sc); return r instanceof Fp ? (r.f ? 4 : 8) : r instanceof Ptr ? 8 : 4;
      }
      case 'addr': { const x = e.e; if (x.t === 'id') { const v = sc.find(x.name); if (v && v.isArray) return new Ptr(v.arr, 0); } const lv = this.lval(x, sc); return new Ptr(lv.arr, lv.i); }
      case 'deref': { const p = this.eval(e.e, sc); if (!(p instanceof Ptr)) throw new RuntimeErr('Segmentation fault: the pointer does not point to a valid variable'); return this.rd(p.arr, p.i, '*ptr'); }
      case 'idx': { const p = this.eval(e.a, sc); const k = Math.trunc(toNum(this.eval(e.i, sc))); const l = this.elem(p, k); return this.rd(l.arr, l.i, e.a.t === 'id' ? e.a.name + '[' + k + ']' : 'array'); }
      case 'asg': {
        const lv = this.lval(e.l, sc);
        let v = this.eval(e.r, sc);
        if (e.op !== '=') { const old = this.rd(lv.arr, lv.i, lv.name); v = this.arith(e.op.slice(0, -1), old, v); }
        else if (v instanceof Ptr && lv.ty && lv.ty.p === 0 && lv.ty.b !== 'row' && lv.ty.b !== 'void') throw new RuntimeErr(`cannot assign a string or address to a variable of type ${lv.ty.b}. For text, use a char array with strcpy().`);
        v = coerce(v, lv.ty && lv.ty.b !== 'row' ? lv.ty : undefined);
        lv.arr[lv.i] = v; return v;
      }
      case 'pre': case 'post': {
        const lv = this.lval(e.e, sc); const old = this.rd(lv.arr, lv.i, lv.name);
        const nv = coerce(this.arith(e.op === '++' ? '+' : '-', old, 1), lv.ty);
        lv.arr[lv.i] = nv; return e.t === 'pre' ? nv : old;
      }
      case 'call': return this.call(e, sc);
    }
    throw new RuntimeErr('cannot evaluate expression ' + e.t);
  }
  call(e: N, sc: Scope): any {
    const args = e.args.map((x: N) => this.eval(x, sc));
    const f = this.p.funcs.get(e.name);
    if (!f || !f.body) { return this.builtin(e.name, args); }
    if (++this.depth > 500) throw new RuntimeErr('Segmentation fault: stack overflow (a function keeps calling itself without stopping)');
    const fs = new Scope(this.global);
    f.params.forEach((pa, k) => { const store: any[] = [coerce(args[k], pa.ty)]; (store as any).ty = pa.ty; fs.vars.set(pa.name, { arr: store, isArray: false, ty: pa.ty, c: false, name: pa.name }); });
    this.retVal = undefined;
    const sig = this.execBlockIn(f.body, fs);
    this.depth--;
    let r = sig === 3 ? this.retVal : undefined;
    this.retVal = undefined;
    if (f.ret.b !== 'void' || f.ret.p > 0) { if (r === undefined) r = f.name === 'main' ? 0 : 0; r = coerce(r, f.ret); }
    return r;
  }
  // ---- statements (0 normal, 1 break, 2 continue, 3 return)
  execBlockIn(b: N, sc: Scope): number { for (const s of b.body) { const r = this.exec(s, sc); if (r) return r; } return 0; }
  exec(s: N, sc: Scope): number {
    this.tick();
    switch (s.t) {
      case 'block': return this.execBlockIn(s, new Scope(sc));
      case 'empty': return 0;
      case 'decl': this.declare(s, sc, false); return 0;
      case 'expr': this.eval(s.e, sc); return 0;
      case 'if': if (this.truthy(this.eval(s.cond, sc))) return this.exec(s.a, sc); return s.b ? this.exec(s.b, sc) : 0;
      case 'while': while (this.truthy(this.eval(s.cond, sc))) { const r = this.exec(s.body, sc); if (r === 1) break; if (r === 3) return 3; } return 0;
      case 'do': do { const r = this.exec(s.body, sc); if (r === 1) break; if (r === 3) return 3; } while (this.truthy(this.eval(s.cond, sc))); return 0;
      case 'for': {
        const fs = new Scope(sc);
        if (s.init) this.exec(s.init, fs);
        while (!s.cond || this.truthy(this.eval(s.cond, fs))) {
          const r = this.exec(s.body, fs); if (r === 1) break; if (r === 3) return 3;
          if (s.step) this.eval(s.step, fs);
        }
        return 0;
      }
      case 'switch': {
        const v = Math.trunc(toNum(this.eval(s.e, sc)));
        let start = -1;
        for (let k = 0; k < s.cases.length; k++) if (s.cases[k].label && Math.trunc(toNum(this.eval(s.cases[k].label, sc))) === v) { start = k; break; }
        if (start < 0) start = s.cases.findIndex((c: N) => !c.label);
        if (start < 0) return 0;
        const ss = new Scope(sc);
        for (let k = start; k < s.cases.length; k++) for (const st of s.cases[k].body) { const r = this.exec(st, ss); if (r === 1) return 0; if (r) return r; }
        return 0;
      }
      case 'break': return 1;
      case 'continue': return 2;
      case 'return': this.retVal = s.e ? this.eval(s.e, sc) : undefined; return 3;
    }
    throw new RuntimeErr('cannot run statement ' + s.t);
  }
}
class CompileError2 extends CompileError {}

// ------------------------------------------------------------------ public API
export function runC(code: string, stdin = ''): RunResult {
  const errors: string[] = [], warnings: string[] = [];
  let cutAt: number | undefined;
  const res = (ok: boolean, output = '', exitCode = 0, needInput = false): RunResult => ({ ok, output, errors, warnings, exitCode, needInput, cut: needInput ? cutAt : undefined, files: [...vfs.entries()].map(([name, text]) => ({ name, text })) });
  let parser: Parser, includes = new Set<string>();
  try {
    const toks = lex(code, includes);
    parser = new Parser(toks);
    parser.parseProgram();
  } catch (e) {
    if (e instanceof CompileError) { errors.push(`main.c:${e.line}: error: ${e.msg}`); return res(false); }
    throw e;
  }
  analyze(parser, includes, errors, warnings);
  if (errors.length) { const u = [...new Set(errors)]; errors.length = 0; errors.push(...u); return res(false); }
  const it = new Interp(parser, stdin, warnings);
  let exit = 0;
  try {
    for (const g of parser.globals) it.declare(g, it.global, true);
    const m = parser.funcs.get('main')!;
    const r = it.call({ name: 'main', args: [], line: m.line }, it.global);
    exit = typeof r === 'number' ? r : 0;
  } catch (e) {
    if (e instanceof ExitSignal) exit = e.code;
    else if (e instanceof RuntimeErr) { errors.push('Runtime error: ' + e.msg); cutAt = it.needAt; return res(false, it.out, 1, it.needInput); }
    else if (e instanceof CompileError) { errors.push(`main.c:${e.line}: error: ${e.msg}`); return res(false, it.out); }
    else if (e instanceof RangeError) { errors.push('Runtime error: Segmentation fault: stack overflow (a function keeps calling itself without stopping)'); return res(false, it.out, 1); }
    else throw e;
  }
  cutAt = it.needAt; return res(true, it.out, exit, it.needInput);
}

// ------------------------------------------------------------------ simple syntax colours (for showing code)
const KW = new Set(['int', 'char', 'float', 'double', 'void', 'long', 'short', 'unsigned', 'signed', 'const', 'static', 'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default', 'break', 'continue', 'return', 'sizeof', 'struct', 'typedef', 'FILE', 'bool']);
export function highlightC(code: string): { text: string; cls: string }[] {
  const out: { text: string; cls: string }[] = [];
  const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(#[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])+')|(\b\d+\.?\d*(?:[eE][+-]?\d+)?[fFlLuU]*\b)|([A-Za-z_]\w*)(\s*\()?|([\s\S])/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(code))) {
    if (m[1]) out.push({ text: m[1], cls: 'c' });
    else if (m[2]) out.push({ text: m[2], cls: 'p' });
    else if (m[3]) out.push({ text: m[3], cls: 's' });
    else if (m[4]) out.push({ text: m[4], cls: 'n' });
    else if (m[5]) { if (KW.has(m[5])) out.push({ text: m[5], cls: 'k' }); else if (m[6]) out.push({ text: m[5], cls: 'f' }); else out.push({ text: m[5], cls: '' }); if (m[6]) out.push({ text: m[6], cls: '' }); }
    else out.push({ text: m[7], cls: '' });
  }
  return out;
}
