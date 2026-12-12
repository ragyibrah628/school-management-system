import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Diagram } from './NotesDiagrams';
import { CodeBlockView, CompilerPanel, CopyButton, Highlighted, CodeEx, ExamplesContext, Lang, langName, START_CODE } from './NotesCode';
import { getDistrictLogo, getSchoolLogo, letterheadOpen, letterheadClose, LETTERHEAD_CSS } from '../utils/letterhead';

// Notes & Slides: student notes, self-test questions and a classroom slideshow for each chapter.
// Content lives in public/notes/ (index.json + one JSON file per chapter) and is loaded only when opened.
// This component does not depend on the database or on the school name, so it can be reused for any school.

type Block =
  | { t: 'p'; text: string }
  | { t: 'list'; items: string[] }
  | { t: 'terms'; items: [string, string][] }
  | { t: 'example'; title: string; text: string }
  | { t: 'tip'; text: string }
  | { t: 'diagram'; id: string; caption?: string }
  | { t: 'table'; head: string[]; rows: string[][] }
  | { t: 'code'; title: string; code: string; input?: string; out?: string; note?: string; lang?: Lang };
interface Slide { layout: string; title: string; bullets: string[]; diagram?: string | null; speaker?: string; code?: string; input?: string; out?: string; lang?: Lang }
interface Section { id: string; title: string; objectives: string[]; blocks: Block[]; slides: Slide[] }
interface Mcq { q: string; opts: string[]; a: number; why: string }
interface Chapter { subject: string; form: number; topicNo: number; title: string; intro: string; sections: Section[]; quiz: Mcq[]; shortQuestions: { q: string; a: string }[] }
interface IndexFile { subjects: { subject: string; forms: { form: number; chapters: { no: number; title: string; file: string }[] }[] }[] }

const BASE = ((import.meta as any).env?.BASE_URL as string) || '/';
// Fast loading: files are kept in memory and in localStorage. A saved copy opens at once, and a fresh copy is
// checked in the background (so changes you push to the site still appear on the next visit).
const NOTES_LS = 'sms_notes_cache_v2:';
const memCache = new Map<string, string>();
const readSaved = (path: string): string | null => {
  if (memCache.has(path)) return memCache.get(path)!;
  try { const t = localStorage.getItem(NOTES_LS + path); if (t) { memCache.set(path, t); return t; } } catch { /* ignore */ }
  return null;
};
const fetchJson = async (path: string, onUpdate?: (d: any) => void): Promise<any> => {
  const saved = readSaved(path);
  const net = fetch(`${BASE}notes/${path}`, { cache: 'no-cache' })
    .then(res => { if (!res.ok) throw new Error(`${res.status}`); return res.text(); })
    .then(txt => {
      const changed = txt !== saved;
      memCache.set(path, txt);
      try { localStorage.setItem(NOTES_LS + path, txt); } catch { /* ignore */ }
      if (saved && changed && onUpdate) onUpdate(JSON.parse(txt));
      return txt;
    });
  if (saved) { net.catch(() => { /* offline: keep saved copy */ }); return JSON.parse(saved); }
  return JSON.parse(await net);
};
const formName = (n: number) => ['', 'Form I', 'Form II', 'Form III', 'Form IV'][n] || `Form ${n}`;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const richHtml = (s: string) => esc(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*]+)\*/g, '<i>$1</i>');
const Rich = ({ text }: { text: string }) => {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).filter(Boolean);
  return <>{parts.map((p, i) => p.startsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : p.startsWith('*') ? <em key={i}>{p.slice(1, -1)}</em> : <React.Fragment key={i}>{p}</React.Fragment>)}</>;
};

// ---------------------------------------------------------------- notes
const BlockView = ({ b }: { b: Block }) => {
  switch (b.t) {
    case 'p': return <p className="text-sm leading-7 text-slate-700"><Rich text={b.text} /></p>;
    case 'list': return <ul className="list-disc pl-6 space-y-1.5 text-sm leading-7 text-slate-700">{b.items.map((x, i) => <li key={i}><Rich text={x} /></li>)}</ul>;
    case 'terms': return (
      <dl className="grid gap-2">{b.items.map(([t, d], i) => (
        <div key={i} className="rounded-xl border border-slate-200 bg-white p-3"><dt className="text-sm font-bold text-indigo-700">{t}</dt><dd className="text-sm text-slate-700 leading-6">{d}</dd></div>
      ))}</dl>);
    case 'example': return <div className="rounded-xl border-l-4 border-emerald-500 bg-emerald-50 p-4"><p className="text-xs font-bold uppercase text-emerald-700">{b.title}</p><p className="text-sm leading-6 text-slate-700 mt-1"><Rich text={b.text} /></p></div>;
    case 'tip': return <div className="rounded-xl border-l-4 border-amber-400 bg-amber-50 p-4"><p className="text-xs font-bold uppercase text-amber-700">Remember</p><p className="text-sm leading-6 text-slate-700 mt-1"><Rich text={b.text} /></p></div>;
    case 'code': return <ExamplesContext.Consumer>{ex => <CodeBlockView b={b} examples={ex} />}</ExamplesContext.Consumer>;
    case 'diagram': return <figure className="rounded-2xl border border-slate-200 bg-white p-3"><Diagram id={b.id} />{b.caption && <figcaption className="mt-2 text-center text-xs text-slate-500">{b.caption}</figcaption>}</figure>;
    case 'table': return (
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white"><table className="w-full text-sm"><thead className="bg-slate-100"><tr>{b.head.map((h, i) => <th key={i} className="px-3 py-2 text-left font-bold text-slate-700">{h}</th>)}</tr></thead>
        <tbody>{b.rows.map((r, i) => <tr key={i} className="border-t border-slate-100">{r.map((c, j) => <td key={j} className="px-3 py-2 align-top text-slate-700"><Rich text={c} /></td>)}</tr>)}</tbody></table></div>);
  }
};

const blockHtml = (b: Block): string => {
  switch (b.t) {
    case 'p': return `<p>${richHtml(b.text)}</p>`;
    case 'list': return `<ul>${b.items.map(x => `<li>${richHtml(x)}</li>`).join('')}</ul>`;
    case 'terms': return `<dl>${b.items.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join('')}</dl>`;
    case 'example': return `<div class="box ex"><b>${esc(b.title)}</b><br>${richHtml(b.text)}</div>`;
    case 'tip': return `<div class="box tip"><b>Remember</b><br>${richHtml(b.text)}</div>`;
    case 'code': return `<div class="codebox"><div class="codehead">${esc(b.title)} <span>${langName(b.lang)}</span></div><pre class="code">${esc(b.code)}</pre>${b.input ? `<div class="codein"><b>Input:</b> ${esc(b.input).replace(/\n/g, ' &crarr; ')}</div>` : ''}${b.out ? `<div class="codeout"><b>Output</b><pre>${esc(b.out)}</pre></div>` : ''}${b.note ? `<div class="codenote">${esc(b.note)}</div>` : ''}</div>`;
    case 'diagram': return `<figure>${renderToStaticMarkup(<Diagram id={b.id} />)}<figcaption>${esc(b.caption || '')}</figcaption></figure>`;
    case 'table': return `<table class="data"><thead><tr>${b.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${b.rows.map(r => `<tr>${r.map(c => `<td>${richHtml(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
};

type PrintInfo = { className: string; teacher: string };

function printChapter(ch: Chapter, schoolName: string, withAnswers: boolean, info: PrintInfo) {
  const letters = ['A', 'B', 'C', 'D', 'E'];
  let council = '';
  try { council = localStorage.getItem('sms_district_name') || ''; } catch { /* ignore */ }
  const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const footer = `${esc(schoolName)} &nbsp;|&nbsp; ${esc(ch.subject)} &nbsp;|&nbsp; ${esc(info.className || formName(ch.form))} &nbsp;|&nbsp; Chapter ${ch.topicNo}: ${esc(ch.title)}`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(ch.subject)} - ${esc(ch.title)}</title><style>
  ${LETTERHEAD_CSS}
  @page{size:A4;margin:0}
  *{box-sizing:border-box}
  html,body{margin:0;padding:0}
  body{font-family:Verdana,'Segoe UI',Tahoma,sans-serif;color:#111827;font-size:10.5pt;line-height:1.6;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  table.page{width:100%;border-collapse:collapse} table.page>thead>tr>td,table.page>tfoot>tr>td{padding:0;border:0}
  .sp-top{height:14mm} .sp-bot{height:18mm}
  .wrap{padding:0 16mm}
  .lh{padding-bottom:8px;border-bottom:3px double #1e3a8a;margin-bottom:10px;text-align:center}
  .lh .council{font-size:10pt;font-weight:bold;letter-spacing:1px;text-transform:uppercase}
  .lh .school{font-family:Georgia,'Times New Roman',serif;font-size:17pt;font-weight:bold;letter-spacing:.5px;color:#1e3a8a;text-transform:uppercase;margin:1px 0}
  .lh .kind{display:inline-block;margin-top:3px;padding:2px 14px;border:1.5px solid #1e3a8a;border-radius:20px;font-size:9pt;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase;color:#1e3a8a}
  .info{width:100%;border-collapse:collapse;margin:8px 0 14px;font-size:10pt} .info td{border:1px solid #94a3b8;padding:5px 9px} .info td.k{background:#e0e7ff;font-weight:bold;width:17%;color:#1e3a8a}
  h1{font-family:Georgia,'Times New Roman',serif;font-size:21pt;line-height:1.2;margin:6px 0 6px;color:#0f172a}
  .intro{font-size:10.5pt;color:#334155;margin:0 0 6px;text-align:justify}
  h2{font-family:Georgia,'Times New Roman',serif;font-size:14pt;margin:20px 0 8px;padding:6px 12px;background:#1e3a8a;color:#fff;border-radius:4px;page-break-after:avoid}
  h3,.sub{font-size:11pt;font-weight:bold;color:#1e3a8a;margin:14px 0 4px;page-break-after:avoid;border-bottom:1px solid #c7d2fe;padding-bottom:2px}
  p{margin:5px 0 7px;text-align:justify} ul{margin:5px 0 8px 22px;padding:0} li{margin:3px 0}
  dl{margin:6px 0} dt{font-weight:bold;color:#1e3a8a;margin-top:7px} dd{margin:1px 0 4px 16px}
  .box{border-left:5px solid #059669;background:#ecfdf5;padding:8px 12px;margin:10px 0;border-radius:4px;page-break-inside:avoid} .tip{border-color:#d97706;background:#fffbeb}
  figure{margin:12px 0;text-align:center;page-break-inside:avoid} figure svg{max-width:100%;height:auto;border:1px solid #cbd5e1;border-radius:8px;padding:6px;background:#fff} figcaption{font-size:9pt;color:#475569;margin-top:3px;font-style:italic}
  table.data{border-collapse:collapse;width:100%;margin:10px 0;page-break-inside:avoid;font-size:10pt} table.data th,table.data td{border:1px solid #94a3b8;padding:5px 8px;text-align:left;vertical-align:top} table.data th{background:#1e3a8a;color:#fff} table.data tr:nth-child(even) td{background:#f1f5f9}
  .codebox{margin:10px 0;border:1px solid #94a3b8;border-radius:6px;overflow:hidden;page-break-inside:avoid} .codehead{background:#1e293b;color:#fcd34d;font-weight:bold;font-size:9pt;padding:4px 10px} .codehead span{float:right;color:#cbd5e1}
  pre.code{margin:0;padding:8px 12px;background:#f1f5f9;font-family:Consolas,'Courier New',monospace;font-size:9pt;line-height:1.45;white-space:pre-wrap;color:#0f172a;border-bottom:1px solid #cbd5e1}
  .codein{padding:4px 12px;background:#fef9c3;font-size:9pt} .codeout{background:#0f172a;color:#e2e8f0;padding:6px 12px} .codeout b{color:#34d399;font-size:8pt;text-transform:uppercase} .codeout pre{margin:2px 0 0;font-family:Consolas,'Courier New',monospace;font-size:9pt;white-space:pre-wrap;color:#e2e8f0} .codenote{padding:5px 12px;background:#fffbeb;font-size:9pt}
  .obj{background:#eef2ff;border:1px solid #c7d2fe;border-radius:6px;padding:7px 12px;margin:6px 0 10px;font-size:10pt;page-break-inside:avoid} .obj ul{margin-top:3px}
  .q{margin:6px 0;page-break-inside:avoid} .opts{display:grid;grid-template-columns:1fr 1fr;gap:2px 16px;margin:3px 0 0 18px}
  .ans{color:#047857;font-weight:bold} .line{border-bottom:1px dotted #64748b;height:20px}
  .foot{position:fixed;left:0;right:0;bottom:0;height:12mm;padding:3mm 16mm 0;border-top:1px solid #94a3b8;background:#fff;font-size:8pt;color:#475569;text-align:center}
  </style></head><body>
  <div class="foot">${footer}</div>
  <table class="page"><thead><tr><td><div class="sp-top"></div></td></tr></thead>
  <tfoot><tr><td><div class="sp-bot"></div></td></tr></tfoot>
  <tbody><tr><td><div class="wrap">
  <div class="lh">${letterheadOpen(getDistrictLogo())}
    ${council ? `<div class="council">${esc(council)}</div>` : ''}
    <div class="school">${esc(schoolName)}</div>
    <div class="kind">${withAnswers ? "Teacher's copy (with answers)" : 'Student notes'}</div>${letterheadClose(getSchoolLogo())}</div>
  <table class="info"><tr><td class="k">Subject</td><td>${esc(ch.subject)}</td><td class="k">Class</td><td>${esc(info.className || formName(ch.form))}</td></tr>
  <tr><td class="k">Teacher</td><td>${esc(info.teacher) || '&nbsp;'}</td><td class="k">Date</td><td>${today}</td></tr></table>
  <h1>Chapter ${ch.topicNo}: ${esc(ch.title)}</h1>
  ${ch.sections.map(s => `<h2>${esc(s.title)}</h2>${s.blocks.map(blockHtml).join('')}`).join('')}
  <h2>Test yourself: choose the correct answer</h2>
  ${ch.quiz.map((q, i) => `<div class="q"><b>${i + 1}. ${esc(q.q)}</b><div class="opts">${q.opts.map((o, j) => `<div>${letters[j]}. ${esc(o)}</div>`).join('')}</div>${withAnswers ? `<div class="ans">Answer: ${letters[q.a]}</div><div style="font-size:9.5pt;color:#334155">${esc(q.why)}</div>` : ''}</div>`).join('')}
  <h2>Short questions</h2>
  ${ch.shortQuestions.map((q, i) => `<div class="q"><b>${i + 1}. ${esc(q.q)}</b>${withAnswers ? `<div><span class="ans">Answer:</span> ${esc(q.a)}</div>` : ''}</div>`).join('')}
  </div></td></tr></tbody></table>
  </body></html>`;
  const w = window.open('', '_blank');
  if (!w) { alert('Please allow pop-ups to print.'); return; }
  w.document.write(html); w.document.close(); w.focus();
  setTimeout(() => w.print(), 500);
}

// ---------------------------------------------------------------- quiz
const QuizView = ({ quiz, short }: { quiz: Mcq[]; short: Chapter['shortQuestions'] }) => {
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [showShort, setShowShort] = useState<Record<number, boolean>>({});
  const answered = Object.keys(picked).length;
  const score = quiz.filter((q, i) => picked[i] === q.a).length;
  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-indigo-50 p-3 text-sm font-semibold text-indigo-800 flex items-center justify-between">
        <span>Choose the correct answer. You get feedback straight away.</span>
        <span>{answered}/{quiz.length} answered | Score {score}</span>
      </div>
      {quiz.map((q, i) => (
        <div key={i} className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-sm font-bold text-slate-800">{i + 1}. {q.q}</p>
          <div className="mt-2 grid gap-2">
            {q.opts.map((o, j) => {
              const chosen = picked[i] === j; const done = picked[i] !== undefined;
              const cls = !done ? 'border-slate-200 hover:bg-slate-50' : j === q.a ? 'border-emerald-500 bg-emerald-50' : chosen ? 'border-rose-400 bg-rose-50' : 'border-slate-200 opacity-70';
              return <button key={j} disabled={done} onClick={() => setPicked(p => ({ ...p, [i]: j }))} className={`text-left rounded-xl border px-3 py-2 text-sm ${cls}`}><b className="mr-2">{'ABCDE'[j]}.</b>{o}</button>;
            })}
          </div>
          {picked[i] !== undefined && <p className={`mt-2 text-xs font-semibold ${picked[i] === q.a ? 'text-emerald-700' : 'text-rose-600'}`}>{picked[i] === q.a ? 'Correct! ' : `Not quite. The answer is ${'ABCDE'[q.a]}. `}<span className="font-normal text-slate-600">{q.why}</span></p>}
        </div>
      ))}
      <div className="flex gap-2"><button onClick={() => setPicked({})} className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold hover:bg-slate-50">Try again</button></div>
      <h3 className="pt-2 text-sm font-bold text-slate-800">Short questions</h3>
      {short.map((q, i) => (
        <div key={i} className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-sm font-bold text-slate-800">{i + 1}. {q.q}</p>
          <button onClick={() => setShowShort(s => ({ ...s, [i]: !s[i] }))} className="mt-2 rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold hover:bg-slate-200">{showShort[i] ? 'Hide model answer' : 'Show model answer'}</button>
          {showShort[i] && <p className="mt-2 rounded-lg bg-emerald-50 p-3 text-sm text-slate-700">{q.a}</p>}
        </div>
      ))}
    </div>
  );
};

// ---------------------------------------------------------------- slideshow
const STYLE = `
@keyframes ns-slide{from{opacity:0;transform:translateX(70px)}to{opacity:1;transform:none}}
@keyframes ns-zoom{from{opacity:0;transform:scale(.88)}to{opacity:1;transform:none}}
@keyframes ns-fade{from{opacity:0}to{opacity:1}}
@keyframes ns-rise{from{opacity:0;transform:translateY(46px)}to{opacity:1;transform:none}}
@keyframes ns-pop{from{opacity:0;transform:translateX(-26px) scale(.96)}to{opacity:1;transform:none}}
@keyframes ns-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-14px)}}
.ns-t0{animation:ns-slide .55s ease both}.ns-t1{animation:ns-zoom .5s ease both}.ns-t2{animation:ns-fade .6s ease both}.ns-t3{animation:ns-rise .55s ease both}
.ns-two{display:grid;gap:2rem;align-items:center}@media(min-width:900px){.ns-two{grid-template-columns:1.05fr 1fr}}
.ns-pop{animation:ns-pop .45s ease both}.ns-float{animation:ns-float 7s ease-in-out infinite}
@media (prefers-reduced-motion: reduce){.ns-t0,.ns-t1,.ns-t2,.ns-t3,.ns-pop,.ns-float{animation:none}}
`;

interface Frame { kind: 'title' | 'bullets' | 'diagram' | 'quiz' | 'end' | 'code'; code?: string; input?: string; out?: string; lang?: Lang; title: string; bullets: string[]; diagram?: string | null; speaker?: string; mcq?: Mcq; sub?: string; sec?: number }

function buildFrames(ch: Chapter, schoolName: string): Frame[] {
  const f: Frame[] = [];
  f.push({ kind: 'title', title: ch.title, bullets: [], sub: `${ch.subject} | ${formName(ch.form)} | Chapter ${ch.topicNo}`, speaker: `${schoolName}. Greet the class and tell them what they will learn today.` });
  if (ch.intro) f.push({ kind: 'bullets', title: 'About this chapter', bullets: [ch.intro], speaker: 'Read the introduction to the class.' });
  f.push({ kind: 'bullets', title: 'What you will learn', bullets: ch.sections.map(s => s.title.replace(/^\d+\.\s*/, '')), speaker: 'Read the topics with the class; the detailed objectives come at the start of each section. Come back to them at the end of the lesson.' });
  ch.sections.forEach((s, si) => {
    if (s.objectives.length) f.push({ kind: 'bullets', title: 'Objectives: ' + s.title.replace(/^\d+\.\s*/, ''), bullets: s.objectives, speaker: 'Read the objectives for this section.', sec: si });
    s.slides.forEach(sl => f.push({
    kind: sl.layout === 'diagram' ? 'diagram' : sl.layout === 'code' ? 'code' : 'bullets', title: sl.title, bullets: sl.bullets || [], diagram: sl.diagram, speaker: sl.speaker, code: sl.code, input: sl.input, out: sl.out, lang: sl.lang, sec: si }));
  });
  ch.quiz.slice(0, 6).forEach((q, i) => f.push({ kind: 'quiz', title: `Quick check ${i + 1}`, bullets: [], mcq: q, speaker: 'Let students answer first (hands up or on paper). Press the next key to reveal the answer.' }));
  f.push({ kind: 'end', title: 'Questions?', bullets: ['Revise your notes', 'Try the self-test questions'], sub: schoolName });
  f.forEach(x => { if (x.sec === undefined) x.sec = x.kind === 'quiz' || x.kind === 'end' ? -2 : -1; });
  return f;
}

const codeExamples = (ch: Chapter): CodeEx[] => ch.sections.flatMap(s => s.blocks.filter((b): b is Extract<Block, { t: 'code' }> => b.t === 'code').map(b => ({ title: b.title, code: b.code, input: b.input, out: b.out, lang: b.lang })));

const BulletLine = ({ text, i, compact }: { text: string; i: number; compact?: boolean }) => {
  const k = text.indexOf(': ');
  const head = k > 0 && k < 32 ? text.slice(0, k) : '';
  return (
    <li className="ns-pop flex items-start gap-4 text-white" style={{ animationDelay: '0ms' }} key={i}>
      <span className="mt-2 h-4 w-4 flex-none rounded-full bg-amber-400" />
      <span className={compact ? 'text-[clamp(1rem,1.9vw,1.6rem)] leading-snug' : 'text-[clamp(1.1rem,2.3vw,2rem)] leading-snug'}>{head ? <><b className="text-amber-300">{head}:</b> {text.slice(k + 2)}</> : text}</span>
    </li>
  );
};

const Slideshow = ({ ch, schoolName, onClose }: { ch: Chapter; schoolName: string; onClose: () => void }) => {
  const frames = useMemo(() => buildFrames(ch, schoolName), [ch, schoolName]);
  const posKey = `sms_slides_pos_${ch.subject}_${ch.form}_${ch.topicNo}`;
  const saved = useMemo(() => { try { const n = Number(localStorage.getItem(posKey)); return Number.isFinite(n) && n > 1 && n < frames.length - 1 ? n : 0; } catch { return 0; } }, [posKey, frames.length]);
  const [idx, setIdx] = useState(0);
  const [step, setStep] = useState(0);
  const [notes, setNotes] = useState(false);
  const [menu, setMenu] = useState(false);
  const [resume, setResume] = useState(saved > 0);
  const [q, setQ] = useState('');
  const [openSec, setOpenSec] = useState<number | null>(null);
  useEffect(() => { if (idx > 0) setResume(false); }, [idx]);
  useEffect(() => { try { if (idx > 0) localStorage.setItem(posKey, String(idx)); } catch { /* ignore */ } }, [idx, posKey]);
  const groups = useMemo(() => {
    const gs: { sec: number; label: string; items: { i: number; title: string; kind: Frame['kind'] }[] }[] = [];
    frames.forEach((f, i) => {
      const sec = f.sec ?? -1;
      let g = gs[gs.length - 1];
      if (!g || g.sec !== sec) { g = { sec, label: sec === -1 ? 'Start of the lesson' : sec === -2 ? 'Quick check and end' : ch.sections[sec].title, items: [] }; gs.push(g); }
      g.items.push({ i, title: f.title, kind: f.kind });
    });
    return gs;
  }, [frames, ch]);
  const goTo = (i: number) => { const t = Math.max(0, Math.min(frames.length - 1, i)); setIdx(t); setStep(frames[t].kind === 'bullets' && frames[t].bullets.length > 0 ? 1 : 0); setMenu(false); setResume(false); };
  const box = useRef<HTMLDivElement>(null);
  const fr = frames[idx];
  const [runner, setRunner] = useState<CodeEx | null>(null);
  const examples = useMemo(() => codeExamples(ch), [ch]);
  const stepsOf = (f: Frame) => f.kind === 'bullets' ? f.bullets.length : f.kind === 'quiz' ? 1 : f.kind === 'code' && f.out ? 1 : 0;
  const maxStep = stepsOf(fr);
  const next = useCallback(() => {
    if (step < maxStep) setStep(step + 1);
    else if (idx < frames.length - 1) { setIdx(idx + 1); setStep(frames[idx + 1].kind === 'bullets' && frames[idx + 1].bullets.length > 0 ? 1 : 0); }
  }, [step, maxStep, idx, frames.length]);
  const prev = useCallback(() => {
    if (step > 0) setStep(step - 1);
    else if (idx > 0) { const p = frames[idx - 1]; const m = stepsOf(p); setIdx(idx - 1); setStep(m); }
  }, [step, idx, frames]);
  const fullscreen = () => { const el = box.current; if (!el) return; if (document.fullscreenElement) document.exitFullscreen?.(); else el.requestFullscreen?.().catch(() => {}); };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (runner) { if (e.key === 'Escape' && !(e.target instanceof HTMLTextAreaElement)) setRunner(null); return; }
      if (menu) { if (e.key === 'Escape' || e.key === 'g' || e.key === 'G') { e.preventDefault(); setMenu(false); } return; }
      if (e.key === 'g' || e.key === 'G') { e.preventDefault(); setMenu(true); setOpenSec(frames[idx].sec ?? null); return; }
      if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(e.key)) { e.preventDefault(); next(); }
      else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); prev(); }
      else if (e.key === 'Escape') { if (!document.fullscreenElement) onClose(); }
      else if (e.key === 'f' || e.key === 'F') fullscreen();
      else if (e.key === 'n' || e.key === 'N') setNotes(v => !v);
      else if (e.key === 'Home') { setIdx(0); setStep(0); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, onClose, runner, menu, idx, frames]);
  // mouse wheel: scroll down = next, scroll up = back (one step per scroll, so a fast wheel does not skip slides)
  const lastWheel = useRef(0);
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (runner || menu) return;
      e.preventDefault();
      const now = Date.now();
      if (Math.abs(e.deltaY) < 4 || now - lastWheel.current < 380) return;
      lastWheel.current = now;
      if (e.deltaY > 0) next(); else prev();
    };
    window.addEventListener('wheel', onWheel, { passive: false });
    return () => window.removeEventListener('wheel', onWheel);
  }, [next, prev, runner, menu]);
  useEffect(() => () => { if (document.fullscreenElement) document.exitFullscreen?.(); }, []);
  const tr = `ns-t${idx % 4}`;
  const pct = ((idx + (maxStep ? step / (maxStep + 1) : 0)) / (frames.length - 1)) * 100;

  return (
    <div ref={box} className="fixed inset-0 z-[100] flex flex-col text-white select-none" style={{ background: 'linear-gradient(135deg,#0b1b4d 0%,#1e3a8a 55%,#3730a3 100%)' }} onClick={next}>
      <style>{STYLE}</style>
      <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-amber-400/20 ns-float" />
      <div className="absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-sky-400/20 ns-float" style={{ animationDelay: '2s' }} />
      <div className="relative z-10 flex items-center justify-between px-6 py-3 text-xs text-blue-100" onClick={e => e.stopPropagation()}>
        <span className="font-semibold tracking-wide">{schoolName} | {ch.subject} {formName(ch.form)}</span>
        <span className="flex items-center gap-2">
          <button onClick={() => { setMenu(true); setOpenSec(fr.sec ?? null); }} className="rounded-lg bg-amber-400 px-3 py-1 font-bold text-slate-900 hover:bg-amber-300">☰ Contents (G)</button>
          {examples.length > 0 && <button onClick={() => setRunner({ title: langName(examples[0].lang) + ' Compiler', code: START_CODE[examples[0].lang || 'c'], lang: examples[0].lang })} className="rounded-lg bg-emerald-500 px-3 py-1 font-semibold hover:bg-emerald-600">{examples[0].lang === 'python' ? '🐍 Python Compiler' : '💻 C Compiler'}</button>}
          <button onClick={() => setNotes(v => !v)} className="rounded-lg bg-white/15 px-3 py-1 font-semibold hover:bg-white/25">Teacher notes (N)</button>
          <button onClick={fullscreen} className="rounded-lg bg-white/15 px-3 py-1 font-semibold hover:bg-white/25">Full screen (F)</button>
          <button onClick={onClose} className="rounded-lg bg-rose-500 px-3 py-1 font-semibold hover:bg-rose-600">Close (Esc)</button>
        </span>
      </div>

      <div key={idx} className={`relative z-10 flex flex-1 flex-col justify-center px-[6vw] pb-6 ${tr}`}>
        {fr.kind === 'title' && (
          <div className="text-center">
            <p className="text-[clamp(1rem,2vw,1.6rem)] font-semibold uppercase tracking-[.3em] text-amber-300">{fr.sub}</p>
            <h1 className="mt-6 text-[clamp(2.6rem,7vw,5.5rem)] font-extrabold leading-tight">{fr.title}</h1>
            <div className="mx-auto mt-8 h-1.5 w-40 rounded-full bg-amber-400" />
            <p className="mt-8 text-lg text-blue-100">{schoolName}</p>
            <p className="mt-10 text-sm text-blue-200">Click, press → or Space to continue</p>
          </div>)}
        {(fr.kind === 'bullets') && (
          <div><h2 className="mb-8 text-[clamp(1.8rem,4.2vw,3.4rem)] font-extrabold">{fr.title}<span className="mt-3 block h-1.5 w-24 rounded-full bg-amber-400" /></h2>
            <div className={fr.diagram ? 'ns-two' : ''}>
              <div>
                <ul style={{ display: 'grid', gap: fr.bullets.length > 6 ? '0.6rem' : '1.25rem' }}>{fr.bullets.slice(0, step).map((b, i) => <BulletLine key={i} text={b} i={i} compact={fr.bullets.length > 6} />)}</ul>
                {step < fr.bullets.length && <p className="mt-8 text-sm text-blue-200">Click or press → to show the next point</p>}
              </div>
              {fr.diagram && <div className="ns-pop rounded-3xl bg-white p-4 shadow-2xl"><Diagram id={fr.diagram} /></div>}
            </div></div>)}
        {fr.kind === 'diagram' && (
          <div className="flex h-full flex-col"><h2 className="mb-4 text-[clamp(1.6rem,3.6vw,3rem)] font-extrabold">{fr.title}<span className="mt-3 block h-1.5 w-24 rounded-full bg-amber-400" /></h2>
            <div className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center rounded-3xl bg-white p-4 shadow-2xl" style={{ maxHeight: '68vh' }}>
              <div className="w-full">{fr.diagram && <Diagram id={fr.diagram} />}</div></div></div>)}
        {fr.kind === 'code' && fr.code !== undefined && (
          <div className="flex h-full flex-col" onClick={e => e.stopPropagation()}>
            <h2 className="mb-3 text-[clamp(1.4rem,3vw,2.4rem)] font-extrabold">{fr.title}<span className="mt-2 block h-1.5 w-24 rounded-full bg-amber-400" /></h2>
            <div className={`grid flex-1 gap-4 ${fr.out ? 'lg:grid-cols-[1.4fr_1fr]' : ''}`} style={{ minHeight: 0 }}>
              <div className="flex min-h-0 flex-col overflow-hidden rounded-2xl bg-[#0f172a] shadow-2xl">
                <div className="flex items-center gap-2 bg-slate-800 px-3 py-1.5 text-xs"><span className="font-bold text-amber-300">{langName(fr.lang)}</span><span className="ml-auto flex gap-2"><CopyButton text={fr.code} /><button onClick={() => setRunner({ title: fr.title, code: fr.code || '', input: fr.input, lang: fr.lang })} className="rounded-lg bg-emerald-500 px-3 py-1 font-bold text-white hover:bg-emerald-600">▶ Run</button></span></div>
                <div className="min-h-0 flex-1 overflow-auto p-4" style={{ maxHeight: '62vh' }}><Highlighted lang={fr.lang} code={fr.code} size={Math.max(12, Math.min(22, Math.round(900 / Math.max(fr.code.split('\n').length, 14) * 1.1)))} /></div>
              </div>
              {fr.out && (
                <div className="flex min-h-0 flex-col gap-2">
                  {fr.input && <div className="rounded-xl bg-white/10 px-3 py-2 text-sm"><b className="text-amber-300">Input: </b><span style={{ fontFamily: 'Consolas,monospace', whiteSpace: 'pre-wrap' }}>{fr.input.replace(/\n/g, '  ⏎  ')}</span></div>}
                  {step >= 1 ? <div className="ns-pop flex-1 overflow-auto rounded-2xl bg-black p-4" style={{ maxHeight: '55vh' }}><p className="mb-1 text-xs font-bold uppercase tracking-widest text-emerald-400">Output</p><pre style={{ margin: 0, color: '#e2e8f0', fontFamily: 'Consolas,"Courier New",monospace', fontSize: 'clamp(13px,1.6vw,20px)', whiteSpace: 'pre-wrap' }}>{fr.out}</pre></div>
                    : <p className="text-sm text-blue-200">Click or press → to see the output, or press ▶ Run to try it live.</p>}
                </div>)}
            </div>
          </div>)}
        {fr.kind === 'quiz' && fr.mcq && (
          <div><p className="text-sm font-bold uppercase tracking-widest text-amber-300">{fr.title}</p>
            <h2 className="mt-3 mb-6 text-[clamp(1.5rem,3.4vw,2.8rem)] font-extrabold leading-snug">{fr.mcq.q}</h2>
            <div className="grid gap-3 md:grid-cols-2">{fr.mcq.opts.map((o, j) => {
              const reveal = step >= 1; const right = j === fr.mcq!.a;
              return <div key={j} className={`ns-pop rounded-2xl border-2 px-5 py-4 text-[clamp(1.1rem,2.2vw,1.8rem)] transition-all ${reveal ? (right ? 'border-emerald-300 bg-emerald-500/90 scale-[1.03]' : 'border-white/20 bg-white/5 opacity-50') : 'border-white/30 bg-white/10'}`}><b className="mr-3 text-amber-300">{'ABCDE'[j]}</b>{o}</div>; })}</div>
            {step >= 1 && <p className="ns-pop mt-6 rounded-2xl bg-white/10 px-5 py-3 text-lg text-blue-50">{fr.mcq.why}</p>}</div>)}
        {fr.kind === 'end' && (
          <div className="text-center"><h1 className="text-[clamp(2.6rem,7vw,5.5rem)] font-extrabold">{fr.title}</h1><div className="mx-auto mt-8 h-1.5 w-40 rounded-full bg-amber-400" />
            <ul className="mt-8 space-y-3 text-2xl text-blue-100">{fr.bullets.map((b, i) => <li key={i}>{b}</li>)}</ul><p className="mt-10 text-blue-200">{fr.sub}</p></div>)}
      </div>

      {resume && saved > 0 && !menu && (
        <div className="absolute left-1/2 top-14 z-20 w-[min(92vw,640px)] -translate-x-1/2 rounded-2xl bg-white p-4 text-slate-800 shadow-2xl" onClick={e => e.stopPropagation()}>
          <p className="font-bold">Welcome back! Last time you stopped at slide {saved + 1} of {frames.length}.</p>
          <p className="mt-1 text-sm text-slate-600">{frames[saved].title}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={() => goTo(saved)} className="rounded-lg bg-emerald-500 px-4 py-1.5 font-bold text-white hover:bg-emerald-600">▶ Continue from slide {saved + 1}</button>
            <button onClick={() => { setMenu(true); setOpenSec(frames[saved].sec ?? null); setResume(false); }} className="rounded-lg bg-slate-200 px-4 py-1.5 font-semibold hover:bg-slate-300">☰ Choose a slide</button>
            <button onClick={() => setResume(false)} className="rounded-lg bg-slate-100 px-4 py-1.5 font-semibold text-slate-600 hover:bg-slate-200">Start from the beginning</button>
          </div>
        </div>)}
      {menu && (
        <div className="absolute inset-0 z-30 flex bg-black/60" onClick={e => { e.stopPropagation(); setMenu(false); }}>
          <div className="flex h-full w-[min(94vw,520px)] flex-col bg-white text-slate-800 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-100 px-4 py-3">
              <b className="text-base">☰ Contents: choose where to teach</b>
              <button onClick={() => setMenu(false)} className="ml-auto rounded-lg bg-rose-500 px-3 py-1 text-sm font-bold text-white hover:bg-rose-600">✕ Close</button>
            </div>
            <div className="space-y-2 border-b border-slate-200 px-4 py-3">
              <input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.stopPropagation()} placeholder="Search a slide title, e.g. loops, function, range…" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500" />
              <form className="flex items-center gap-2 text-sm" onSubmit={e => { e.preventDefault(); const n = Number((e.currentTarget.elements.namedItem('gn') as HTMLInputElement).value); if (n >= 1) goTo(n - 1); }}>
                <label className="text-slate-600">Go to slide number</label>
                <input name="gn" type="number" min={1} max={frames.length} onKeyDown={e => e.stopPropagation()} placeholder={`1-${frames.length}`} className="w-24 rounded-lg border border-slate-300 px-2 py-1 outline-none focus:border-blue-500" />
                <button className="rounded-lg bg-blue-600 px-3 py-1 font-bold text-white hover:bg-blue-700">Go</button>
                <span className="ml-auto text-xs text-slate-500">Now: slide {idx + 1}</span>
              </form>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
              {groups.map((g, gi) => {
                const ql = q.trim().toLowerCase();
                const items = ql ? g.items.filter(it => it.title.toLowerCase().includes(ql)) : g.items;
                if (ql && items.length === 0) return null;
                const isOpen = ql ? true : openSec === g.sec;
                const here = frames[idx].sec === g.sec;
                return (
                  <div key={gi} className="mb-1">
                    <button onClick={() => setOpenSec(isOpen && !ql ? null : g.sec)} className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-bold ${here ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 hover:bg-slate-200'}`}>
                      <span>{isOpen ? '▼' : '▶'}</span><span className="flex-1">{g.label}</span><span className="text-xs font-semibold text-slate-500">slides {g.items[0].i + 1}-{g.items[g.items.length - 1].i + 1}</span>
                    </button>
                    {isOpen && <div className="mt-1 space-y-0.5 pl-2">
                      <button onClick={() => goTo(g.items[0].i)} className="w-full rounded px-3 py-1 text-left text-xs font-bold text-blue-700 hover:bg-blue-50">⏵ Start of this section (slide {g.items[0].i + 1})</button>
                      {items.map(it => (
                        <button key={it.i} onClick={() => goTo(it.i)} className={`flex w-full items-start gap-2 rounded px-3 py-1 text-left text-sm hover:bg-blue-50 ${it.i === idx ? 'bg-blue-100 font-bold' : ''}`}>
                          <span className="w-9 flex-none text-right tabular-nums text-xs text-slate-500">{it.i + 1}</span>
                          <span className="flex-none">{it.kind === 'code' ? '💻' : it.kind === 'diagram' ? '🖼' : it.kind === 'quiz' ? '❓' : '📄'}</span>
                          <span className="flex-1">{it.title}</span>
                        </button>))}
                    </div>}
                  </div>);
              })}
            </div>
          </div>
        </div>)}
      {runner && <div className="absolute inset-0 z-30 bg-black/80 p-2" onClick={e => e.stopPropagation()}><div className="h-full"><CompilerPanel startFull lang={runner.lang} initial={runner.code} input={runner.input || ''} examples={examples} onClose={() => setRunner(null)} /></div></div>}
      {notes && <div className="relative z-10 mx-6 mb-2 rounded-2xl bg-black/55 p-4 text-sm text-blue-50" onClick={e => e.stopPropagation()}><b className="text-amber-300">Teacher notes: </b>{fr.speaker || 'No notes for this slide.'}</div>}
      <div className="relative z-10 flex items-center gap-4 px-6 pb-4 text-xs text-blue-100" onClick={e => e.stopPropagation()}>
        <button onClick={prev} className="rounded-lg bg-white/15 px-4 py-1.5 font-semibold hover:bg-white/25">← Back</button>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-amber-400 transition-all duration-500" style={{ width: `${pct}%` }} /></div>
        <span className="tabular-nums">{idx + 1} / {frames.length}</span>
        <button onClick={next} className="rounded-lg bg-amber-400 px-4 py-1.5 font-bold text-slate-900 hover:bg-amber-300">Next →</button>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- page
export function NotesSlides({ schoolName, teacherName = '' }: { schoolName: string; teacherName?: string }) {
  const [index, setIndex] = useState<IndexFile | null>(null);
  const [error, setError] = useState('');
  const [subject, setSubject] = useState('');
  const [form, setForm] = useState(0);
  const [file, setFile] = useState('');
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<'notes' | 'quiz'>('notes');
  const [show, setShow] = useState(false);
  const [compiler, setCompiler] = useState(false);
  const [printClass, setPrintClass] = useState(() => { try { return localStorage.getItem('sms_notes_print_class') || ''; } catch { return ''; } });
  const [printTeacher, setPrintTeacher] = useState(() => { try { return localStorage.getItem('sms_notes_print_teacher') || ''; } catch { return ''; } });
  const saveInfo = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };
  const printInfo = (): PrintInfo => ({ className: printClass.trim() || (chapter ? formName(chapter.form) : ''), teacher: printTeacher.trim() || teacherName });

  const fileRef = useRef('');
  useEffect(() => { fileRef.current = file; }, [file]);
  useEffect(() => {
    let alive = true;
    fetchJson('index.json', (d: IndexFile) => { if (alive) setIndex(d); }).then((d: IndexFile) => {
      if (!alive) return;
      setIndex(d); const s = d.subjects[0]; if (s) { setSubject(s.subject); setForm(s.forms[0]?.form || 0); }
      // download the chapters quietly in the background so that they open at once
      const files = d.subjects.flatMap(x => x.forms.flatMap(f => f.chapters.map(c => c.file)));
      files.forEach((f, i) => setTimeout(() => { if (alive) fetchJson(f).catch(() => { /* ignore */ }); }, 600 + i * 400));
    }).catch(() => { if (alive) setError('Notes could not be loaded. Check that the folder public/notes is on the site.'); });
    return () => { alive = false; };
  }, []);
  const subj = index?.subjects.find(s => s.subject === subject);
  const chapters = subj?.forms.find(f => f.form === form)?.chapters || [];
  useEffect(() => { setFile(''); setChapter(null); }, [subject, form]);
  const open = async (path: string) => {
    setFile(path); setLoading(true); setChapter(null); setError(''); setTab('notes');
    try { setChapter(await fetchJson(path, (d: Chapter) => { if (fileRef.current === path) setChapter(d); })); } catch { setError('This chapter could not be opened.'); } finally { setLoading(false); }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-gradient-to-r from-indigo-700 to-blue-600 p-5 text-white">
        <h2 className="text-lg font-extrabold">Notes &amp; Slides</h2>
        <p className="text-xs text-blue-100 mt-1">Simple notes with diagrams, self-test questions and a classroom slideshow for each chapter.</p>
      </div>
      {!index && !error && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 animate-pulse" aria-busy="true">
          <p className="text-sm text-slate-500">Loading notes...</p>
          <div className="flex gap-2"><div className="h-9 w-40 rounded-xl bg-slate-200" /><div className="h-9 w-28 rounded-xl bg-slate-200" /></div>
          <div className="grid gap-2 sm:grid-cols-2"><div className="h-14 rounded-xl bg-slate-100" /><div className="h-14 rounded-xl bg-slate-100" /></div>
        </div>)}
      {error && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      {index && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            <select value={subject} onChange={e => { setSubject(e.target.value); setForm(index.subjects.find(s => s.subject === e.target.value)?.forms[0]?.form || 0); }} className="rounded-xl border px-3 py-2 text-sm">
              {index.subjects.map(s => <option key={s.subject}>{s.subject}</option>)}
            </select>
            <select value={form} onChange={e => setForm(Number(e.target.value))} className="rounded-xl border px-3 py-2 text-sm">
              {subj?.forms.map(f => <option key={f.form} value={f.form}>{formName(f.form)}</option>)}
            </select>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {chapters.map(c => (
              <button key={c.file} onClick={() => open(c.file)} className={`rounded-xl border px-4 py-3 text-left text-sm hover:bg-indigo-50 ${file === c.file ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200'}`}>
                <span className="text-xs font-bold text-indigo-600">Chapter {c.no}</span><br /><span className="font-semibold text-slate-800">{c.title}</span>
              </button>))}
            {chapters.length === 0 && <p className="text-sm text-slate-500">No chapters are available for this class yet.</p>}
          </div>
        </div>)}
      {loading && <div className="space-y-2 animate-pulse" aria-busy="true"><p className="text-sm text-slate-500">Opening chapter...</p><div className="h-10 w-48 rounded-xl bg-slate-200" /><div className="h-24 rounded-xl bg-slate-100" /></div>}
      {chapter && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {codeExamples(chapter).length > 0 && <button onClick={() => setCompiler(v => !v)} className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow hover:bg-emerald-700">{codeExamples(chapter)[0].lang === 'python' ? '🐍 Python Compiler' : '💻 C Compiler'}</button>}
            <button onClick={() => setShow(true)} className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow hover:bg-indigo-700">▶ Start slideshow</button>
            <button onClick={() => printChapter(chapter, schoolName, false, printInfo())} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-slate-50">🖨 Print notes (students)</button>
            <button onClick={() => printChapter(chapter, schoolName, true, printInfo())} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-slate-50">🖨 Print with answers (teacher)</button>
          </div>
          {compiler && <CompilerPanel lang={codeExamples(chapter)[0].lang} initial={START_CODE[codeExamples(chapter)[0].lang || 'c']} examples={codeExamples(chapter)} onClose={() => setCompiler(false)} />}
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-600">Class on printed notes
              <input value={printClass} onChange={e => { setPrintClass(e.target.value); saveInfo('sms_notes_print_class', e.target.value); }} placeholder={formName(chapter.form) + ' (e.g. Form II A)'} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal" />
            </label>
            <label className="text-xs font-semibold text-slate-600">Subject teacher name
              <input value={printTeacher} onChange={e => { setPrintTeacher(e.target.value); saveInfo('sms_notes_print_teacher', e.target.value); }} placeholder={teacherName || 'Teacher name'} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal" />
            </label>
          </div>
          <div className="flex gap-2 border-b border-slate-200">
            {(['notes', 'quiz'] as const).map(t => <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 text-sm font-bold ${tab === t ? 'border-b-2 border-indigo-600 text-indigo-700' : 'text-slate-500'}`}>{t === 'notes' ? 'Notes' : 'Test yourself'}</button>)}
          </div>
          {tab === 'notes' ? (
            <ExamplesContext.Provider value={codeExamples(chapter)}><article className="space-y-6">
              <header><h3 className="text-xl font-extrabold text-slate-800">Chapter {chapter.topicNo}: {chapter.title}</h3></header>
              {chapter.sections.map(s => (
                <section key={s.id} className="space-y-3">
                  <h4 className="border-b-2 border-indigo-500 pb-1 text-base font-extrabold text-indigo-800">{s.title}</h4>
                  {s.blocks.map((b, i) => <BlockView key={i} b={b} />)}
                </section>))}
            </article></ExamplesContext.Provider>
          ) : <QuizView quiz={chapter.quiz} short={chapter.shortQuestions} />}
        </div>)}
      {show && chapter && <Slideshow ch={chapter} schoolName={schoolName} onClose={() => setShow(false)} />}
    </div>
  );
}
