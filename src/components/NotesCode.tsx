import React, { useEffect, useRef, useState } from 'react';
import { runC, highlightC, clearFiles, RunResult } from './cRunner';
import { runPy, highlightPy, clearPyFiles } from './pyRunner';

export type Lang = 'c' | 'python';
const LANG_NAME: Record<Lang, string> = { c: 'C', python: 'Python' };
export const langName = (l?: Lang) => LANG_NAME[l || 'c'];
const runLang = (l: Lang, code: string, inp: string): RunResult => l === 'python' ? runPy(code, inp) : runC(code, inp);
const clearLang = (l: Lang) => { if (l === 'python') clearPyFiles(); else clearFiles(); };
const hlLang = (l: Lang, code: string) => l === 'python' ? highlightPy(code) : highlightC(code);
export const START_CODE: Record<Lang, string> = {
  c: '#include <stdio.h>\n\nint main() {\n    printf("Habari, Tanzania!\\n");\n    return 0;\n}\n',
  python: 'name = input("What is your name? ")\nprint("Habari,", name + "!")\n',
};

// Code examples with Copy / Run buttons and a small C compiler that works inside the page (no Internet needed).
export interface CodeEx { title: string; code: string; input?: string; out?: string; lang?: Lang }
export const ExamplesContext = React.createContext<CodeEx[]>([]);

const COL: Record<string, string> = { c: '#6ee7b7', p: '#f0abfc', s: '#fcd34d', n: '#93c5fd', k: '#7dd3fc', f: '#fde68a', '': '#e2e8f0' };
export const Highlighted = ({ code, size = 13, lang = 'c' }: { code: string; size?: number; lang?: Lang }) => (
  <pre style={{ margin: 0, fontFamily: 'Consolas,"Courier New",monospace', fontSize: size, lineHeight: 1.55, whiteSpace: 'pre', tabSize: 4 }}>
    {hlLang(lang, code).map((t, i) => <span key={i} style={{ color: COL[t.cls], fontStyle: t.cls === 'c' ? 'italic' : undefined, fontWeight: t.cls === 'k' ? 700 : undefined }}>{t.text}</span>)}
  </pre>
);

export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall back */ }
  try {
    const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); document.body.removeChild(ta); return ok;
  } catch { return false; }
}

export const CopyButton = ({ text, className = '' }: { text: string; className?: string }) => {
  const [done, setDone] = useState(false);
  return <button type="button" onClick={async e => { e.stopPropagation(); if (await copyText(text)) { setDone(true); setTimeout(() => setDone(false), 1600); } }} className={className || 'rounded-lg bg-white/15 px-3 py-1 text-xs font-semibold text-white hover:bg-white/25'}>{done ? '✓ Copied' : '📋 Copy'}</button>;
};

const AnswerLine = ({ onAnswer, fs }: { onAnswer: (v: string) => void; fs: number }) => {
  const [v, setV] = useState('');
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  const send = () => { onAnswer(v); setV(''); };
  return (
    <div style={{ marginTop: 6 }}>
      <div style={{ color: '#fbbf24', fontSize: Math.max(11, fs * 0.7) }}>The program is waiting for your input. Type it below and press Enter:</div>
      <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
        <span style={{ color: '#34d399', fontWeight: 700 }}>{'>'}</span>
        <input ref={ref} value={v} onChange={e => setV(e.target.value)} onKeyDown={e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); send(); } }} autoCapitalize="off" autoCorrect="off" spellCheck={false}
          style={{ flex: 1, minWidth: 0, background: '#111c33', color: '#fef08a', border: '2px solid #fbbf24', borderRadius: 8, padding: '4px 10px', outline: 'none', font: 'inherit' }} />
        <button type="button" onClick={send} style={{ background: '#10b981', color: '#fff', fontWeight: 700, borderRadius: 8, padding: '4px 14px' }}>Enter ⏎</button>
      </div>
    </div>
  );
};

const Terminal = ({ r, ran, fs = 13, full = false, lang = 'c', onAnswer }: { r: RunResult | null; ran: boolean; fs?: number; full?: boolean; lang?: Lang; onAnswer?: (v: string) => void }) => {
  const waiting = !!(r && r.needInput && onAnswer);
  if (!ran || !r) return <div style={{ background: '#0b1220', color: '#64748b', fontFamily: 'Consolas,monospace', fontSize: fs }} className={'rounded-lg p-3' + (full ? ' h-full' : '')}>Press ▶ Run to see the result here.</div>;
  return (
    <div style={{ background: '#0b1220', fontFamily: 'Consolas,"Courier New",monospace', fontSize: fs, lineHeight: 1.5 }} className={(full ? 'h-full' : 'max-h-72') + ' overflow-auto rounded-lg p-3'}>
      {(waiting && lang === 'c' ? [] : r.warnings).map((w, i) => <div key={'w' + i} style={{ color: '#fbbf24' }}>{w}</div>)}
      {(waiting ? [] : r.errors).map((w, i) => <div key={'e' + i} style={{ color: '#fb7185', fontWeight: 700, whiteSpace: 'pre-wrap' }}>{w}</div>)}
      {!waiting && lang === 'c' && !r.ok && r.errors.length > 0 && !r.errors[0].startsWith('Runtime') && <div style={{ color: '#fb7185' }}>Compilation failed. Fix the error(s) above and run again.</div>}
      {(r.ok || r.output) && <pre style={{ margin: 0, color: '#e2e8f0', whiteSpace: 'pre-wrap', wordBreak: 'break-word', font: 'inherit' }}>{waiting && r.cut !== undefined ? r.output.slice(0, r.cut) : r.output}</pre>}
      {!waiting && r.trace && <div style={{ color: '#fb7185', fontWeight: 700, whiteSpace: 'pre-wrap', marginTop: r.output ? 6 : 0 }}>{r.trace}</div>}
      {!waiting && lang === 'python' && !r.ok && <div style={{ color: '#64748b', marginTop: 6 }}>{'—'} Program stopped because of the error above.</div>}
      {!waiting && r.ok && <div style={{ color: '#64748b', marginTop: 6 }}>{'—'} Program finished with exit code {r.exitCode}</div>}
      {waiting && <AnswerLine key={r.output.length} onAnswer={onAnswer!} fs={fs} />}
      {r.needInput && !onAnswer && <div style={{ color: '#fbbf24', marginTop: 4 }}>The program asked for input. Type the values in the "Input" box (one per line) and run again.</div>}
    </div>
  );
};

// The compiler: editable code, an Input box (for scanf) and an Output screen.
export const CompilerPanel = ({ initial, input = '', examples, onClose, compact, startFull, lang = 'c' }: { initial: string; input?: string; examples?: CodeEx[]; onClose?: () => void; compact?: boolean; startFull?: boolean; lang?: Lang }) => {
  const [full, setFull] = useState(!!startFull);
  const [fs, setFs] = useState(startFull ? 24 : 13);
  const [code, setCode] = useState(initial);
  const [inp, setInp] = useState('');
  const [sugg, setSugg] = useState(input);
  const [res, setRes] = useState<RunResult | null>(null);
  const [ran, setRan] = useState(false);
  const [files, setFiles] = useState(false);
  const ta = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { setCode(initial); setInp(''); setSugg(input); setRes(null); setRan(false); }, [initial, input]);
  const run = () => { setRes(runLang(lang, code, inp)); setRan(true); };
  const answer = (v: string) => { const ni = inp === '' ? v : inp.replace(/\n*$/, '') + '\n' + v; setInp(ni); setRes(runLang(lang, code, ni)); setRan(true); };
  const exs = (examples || []).filter(x => (x.lang || 'c') === lang);
  const wantsInput = lang === 'python' ? /\binput\s*\(/.test(code) : /\b(scanf|gets|fgets|getchar|fscanf)\s*\(/.test(code) && /stdin|scanf|gets|getchar/.test(code);
  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    e.stopPropagation();
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); return; }
    if (e.key === 'Tab') {
      e.preventDefault(); const t = e.currentTarget; const s = t.selectionStart, en = t.selectionEnd;
      const v = code.slice(0, s) + '    ' + code.slice(en); setCode(v);
      requestAnimationFrame(() => { if (ta.current) ta.current.selectionStart = ta.current.selectionEnd = s + 4; });
    }
  };
  const lines = code.split('\n').length;
  const toggleFull = () => { const f = !full; setFull(f); setFs(f ? 24 : 13); };
  const mono = 'Consolas,"Courier New",monospace';
  return (
    <div className={(full ? 'fixed inset-0 z-[70] flex flex-col rounded-none ' : 'rounded-2xl ') + 'border border-slate-700 bg-slate-900 p-3 text-slate-100 shadow-xl'} onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}>
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
        <span className="font-bold text-amber-300">{lang === 'python' ? '🐍 Python Compiler' : '💻 C Compiler'}</span>
        <span className="text-slate-400">edit the code, then press Run (Ctrl+Enter)</span>
        <span className="ml-auto flex flex-wrap items-center gap-2">
          {exs.length > 0 && (
            <select onChange={e => { const ex = exs[Number(e.target.value)]; if (ex) { setCode(ex.code); setInp(''); setSugg(ex.input || ''); setRes(null); setRan(false); } }} defaultValue="" className="max-w-[220px] rounded-lg bg-slate-700 px-2 py-1 text-xs text-white">
              <option value="" disabled>Load an example…</option>
              {exs.map((ex, i) => <option key={i} value={i}>{ex.title}</option>)}
            </select>)}
          <span className="flex items-center gap-1 rounded-lg bg-white/10 px-1" title="Text size">
            <button type="button" onClick={() => setFs(v => Math.max(10, v - 2))} className="px-2 py-1 text-base font-bold hover:text-amber-300">A−</button>
            <span className="w-8 text-center text-slate-300">{fs}</span>
            <button type="button" onClick={() => setFs(v => Math.min(64, v + 2))} className="px-2 py-1 text-base font-bold hover:text-amber-300">A+</button>
          </span>
          <button type="button" onClick={toggleFull} className="rounded-lg bg-indigo-500 px-3 py-1 font-bold text-white hover:bg-indigo-600">{full ? '⤡ Exit full screen' : '⛶ Full screen'}</button>
          <CopyButton text={code} />
          <button type="button" onClick={() => { setCode(initial); setInp(''); setSugg(input); setRes(null); setRan(false); }} className="rounded-lg bg-white/15 px-3 py-1 font-semibold hover:bg-white/25">↺ Reset</button>
          <button type="button" onClick={run} className="rounded-lg bg-emerald-500 px-4 py-1 font-bold text-white hover:bg-emerald-600">▶ Run</button>
          {onClose && <button type="button" onClick={onClose} className="rounded-lg bg-rose-500 px-3 py-1 font-bold text-white hover:bg-rose-600">✕ Close</button>}
        </span>
      </div>
      <div className={full ? 'grid min-h-0 flex-1 grid-cols-2 gap-3' : compact ? '' : 'grid gap-3 lg:grid-cols-2'}>
        <div className={full ? 'flex min-h-0 flex-col' : ''}>
          <div className={'flex rounded-lg bg-[#0b1220] ' + (full ? 'min-h-0 flex-1 overflow-auto' : '')}>
            <div aria-hidden className="select-none py-3 pl-2 pr-2 text-right text-slate-600" style={{ fontFamily: 'Consolas,monospace', fontSize: fs, lineHeight: 1.55 }}>{Array.from({ length: Math.min(lines, 200) }, (_, i) => <div key={i}>{i + 1}</div>)}</div>
            <textarea ref={ta} value={code} onChange={e => setCode(e.target.value)} onKeyDown={onKey} spellCheck={false} autoCapitalize="off" autoCorrect="off" rows={full ? Math.max(lines, 6) : Math.min(Math.max(lines, 6), 26)}
              className="w-full resize-y rounded-r-lg bg-transparent py-3 pr-3 text-slate-100 outline-none" style={{ fontFamily: mono, fontSize: fs, lineHeight: 1.55, whiteSpace: 'pre', overflowX: 'auto', tabSize: 4 }} />
          </div>
          {sugg && wantsInput && <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg bg-white/10 px-3 py-1.5 text-xs text-slate-200"><span className="font-bold text-amber-300">Example input:</span><span style={{ fontFamily: 'Consolas,monospace', whiteSpace: 'pre-wrap' }}>{sugg.replace(/\n/g, '  ⏎  ')}</span><button type="button" onClick={() => { setInp(sugg); setRes(runLang(lang, code, sugg)); setRan(true); }} className="ml-auto rounded-lg bg-amber-400 px-3 py-1 font-bold text-slate-900 hover:bg-amber-300">Use example &amp; run</button></div>}
          <label className="mt-2 block text-xs font-semibold text-slate-300">{lang === 'python' ? 'Input for input()' : 'Input for scanf / fgets'} {wantsInput && <span className="text-amber-300">(optional: you can also type all values here, one per line. Or just press Run and type when the program asks.)</span>}
            <textarea value={inp} onChange={e => setInp(e.target.value)} onKeyDown={e => e.stopPropagation()} rows={2} placeholder={'e.g.\n25\nRajabu'} className={`mt-1 w-full rounded-lg bg-[#0b1220] p-2 text-slate-100 outline-none ${wantsInput && !inp ? 'ring-2 ring-amber-400' : ''}`} style={{ fontFamily: 'Consolas,monospace', fontSize: Math.max(13, Math.round(fs * 0.8)) }} />
          </label>
        </div>
        <div className={full ? 'flex min-h-0 flex-col' : ''}>
          <p className="mb-1 text-xs font-semibold text-slate-300">Output</p>
          <div className={full ? 'min-h-0 flex-1' : ''}><Terminal r={res} ran={ran} fs={fs} full={full} lang={lang} onAnswer={answer} /></div>
          <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
            <button type="button" onClick={() => setFiles(v => !v)} className="rounded-lg bg-white/10 px-2 py-1 hover:bg-white/20">📁 Files created by programs {files ? '▲' : '▼'}</button>
            <button type="button" onClick={() => { clearLang(lang); setRes(res ? { ...res, files: [] } : res); }} className="rounded-lg bg-white/10 px-2 py-1 hover:bg-white/20">Delete all files</button>
          </div>
          {files && (
            <div className="mt-1 max-h-32 overflow-auto rounded-lg bg-[#0b1220] p-2 text-xs" style={{ fontFamily: 'Consolas,monospace' }}>
              {(res?.files.length ? res.files : []).map((f, i) => <div key={i} className="mb-1"><b className="text-amber-300">{f.name}</b><pre style={{ margin: 0, whiteSpace: 'pre-wrap', color: '#e2e8f0' }}>{f.text}</pre></div>)}
              {!res?.files.length && <span className="text-slate-500">No files yet. Programs that use fopen() save files here.</span>}
            </div>)}
        </div>
      </div>
    </div>
  );
};

// A code example inside the notes.
export const CodeBlockView = ({ b, examples }: { b: { title: string; code: string; input?: string; out?: string; note?: string; lang?: Lang }; examples?: CodeEx[] }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-xl border border-slate-300 bg-white">
      <div className="flex flex-wrap items-center gap-2 bg-slate-800 px-3 py-2">
        <span className="text-xs font-bold text-amber-300">{b.title}</span>
        <span className="rounded bg-white/10 px-1.5 text-[10px] font-bold uppercase text-slate-300">{langName(b.lang)}</span>
        <span className="ml-auto flex gap-2">
          <CopyButton text={b.code} />
          <button type="button" onClick={() => setOpen(v => !v)} className="rounded-lg bg-emerald-500 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-600">{open ? '✕ Close compiler' : '▶ Run'}</button>
        </span>
      </div>
      <div className="overflow-x-auto bg-[#0f172a] p-3"><Highlighted code={b.code} lang={b.lang} /></div>
      {b.input && <div className="border-t border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-300"><b className="text-amber-300">Input to type:</b> <span style={{ fontFamily: 'Consolas,monospace', whiteSpace: 'pre-wrap' }}>{b.input.replace(/\n/g, '  ⏎  ')}</span></div>}
      {b.out !== undefined && b.out !== '' && <div className="border-t border-slate-700 bg-black px-3 py-2"><p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">Output</p><pre style={{ margin: 0, color: '#e2e8f0', fontFamily: 'Consolas,"Courier New",monospace', fontSize: 13, whiteSpace: 'pre-wrap' }}>{b.out}</pre></div>}
      {b.note && <p className="border-t border-slate-200 bg-amber-50 px-3 py-2 text-sm text-slate-700">{b.note}</p>}
      {open && <div className="bg-slate-100 p-2"><CompilerPanel initial={b.code} input={b.input || ''} examples={examples} compact lang={b.lang} /></div>}
    </div>
  );
};
