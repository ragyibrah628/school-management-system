import React from 'react';

// Diagrams for Notes & Slides. Each diagram is plain SVG drawn in code (no copyrighted pictures).
// Add a new diagram by adding an entry to DIAGRAMS with a unique id.

const INK = '#0f172a';
const BLUE = '#2563eb';
const LIGHT = '#dbeafe';
const GREEN = '#16a34a';
const AMBER = '#f59e0b';
const ROSE = '#e11d48';
const SLATE = '#64748b';

const Svg = ({ children, h = 300, label }: { children: React.ReactNode; h?: number; label: string }) => (
  <svg viewBox={`0 0 640 ${h}`} role="img" aria-label={label} style={{ width: '100%', height: 'auto', display: 'block', fontFamily: 'system-ui, Segoe UI, sans-serif' }}>
    {children}
  </svg>
);

const Arrow = ({ x1, y1, x2, y2, color = SLATE, dashed = false }: { x1: number; y1: number; x2: number; y2: number; color?: string; dashed?: boolean }) => {
  const id = `ah-${Math.round(x1)}-${Math.round(y1)}-${Math.round(x2)}-${Math.round(y2)}`;
  return (
    <g>
      <defs><marker id={id} markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto"><path d="M0,0 L12,6 L0,12 z" fill={color} /></marker></defs>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth="2.5" strokeDasharray={dashed ? '6 5' : undefined} markerEnd={`url(#${id})`} />
    </g>
  );
};

const Box = ({ x, y, w, h, text, sub, fill = LIGHT, stroke = BLUE, tc = INK }: { x: number; y: number; w: number; h: number; text: string; sub?: string; fill?: string; stroke?: string; tc?: string }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx="12" fill={fill} stroke={stroke} strokeWidth="2" />
    <text x={x + w / 2} y={y + h / 2 + (sub ? -4 : 5)} textAnchor="middle" fontSize="15" fontWeight="700" fill={tc}>{text}</text>
    {sub && <text x={x + w / 2} y={y + h / 2 + 15} textAnchor="middle" fontSize="11" fill={SLATE}>{sub}</text>}
  </g>
);

const NetworkOfNetworks = () => {
  const nets = [
    { x: 110, y: 70, t: 'Home', c: GREEN },
    { x: 530, y: 70, t: 'School', c: BLUE },
    { x: 110, y: 235, t: 'Business', c: AMBER },
    { x: 530, y: 235, t: 'Mobile network', c: ROSE },
  ];
  return (
    <Svg label="Many networks joined to form the Internet">
      {nets.map(n => <line key={n.t} x1={n.x} y1={n.y} x2={320} y2={150} stroke={n.c} strokeWidth="3" strokeDasharray="7 5" />)}
      <circle cx="320" cy="150" r="62" fill={BLUE} />
      <text x="320" y="146" textAnchor="middle" fontSize="19" fontWeight="800" fill="#fff">INTERNET</text>
      <text x="320" y="166" textAnchor="middle" fontSize="12" fill="#bfdbfe">TCP/IP</text>
      {nets.map(n => (
        <g key={n.t}>
          <ellipse cx={n.x} cy={n.y} rx="78" ry="40" fill="#fff" stroke={n.c} strokeWidth="3" />
          <text x={n.x} y={n.y + 5} textAnchor="middle" fontSize="15" fontWeight="700" fill={INK}>{n.t}</text>
        </g>
      ))}
    </Svg>
  );
};

const Timeline = () => {
  const ev = [
    { x: 70, y: '1969', t: 'ARPANET', s: 'first message' },
    { x: 205, y: '1983', t: 'TCP/IP', s: 'networks join' },
    { x: 340, y: '1989', t: 'World Wide Web', s: 'Tim Berners-Lee' },
    { x: 475, y: '1993', t: 'Mosaic', s: 'browser with pictures' },
    { x: 590, y: '1998', t: 'Google', s: 'search engine' },
  ];
  return (
    <Svg h={230} label="Timeline of the Internet from 1969 to 1998">
      <line x1="30" y1="115" x2="615" y2="115" stroke={BLUE} strokeWidth="5" strokeLinecap="round" />
      {ev.map((e, i) => (
        <g key={e.y}>
          <circle cx={e.x} cy="115" r="11" fill="#fff" stroke={BLUE} strokeWidth="4" />
          <text x={e.x} y={i % 2 === 0 ? 85 : 155} textAnchor="middle" fontSize="19" fontWeight="800" fill={BLUE}>{e.y}</text>
          <text x={e.x} y={i % 2 === 0 ? 55 : 183} textAnchor="middle" fontSize="14" fontWeight="700" fill={INK}>{e.t}</text>
          <text x={e.x} y={i % 2 === 0 ? 38 : 202} textAnchor="middle" fontSize="11.5" fill={SLATE}>{e.s}</text>
        </g>
      ))}
    </Svg>
  );
};

const InternetVsWeb = () => (
  <Svg h={290} label="The World Wide Web is one part of the Internet">
    <ellipse cx="320" cy="145" rx="290" ry="130" fill={LIGHT} stroke={BLUE} strokeWidth="3" />
    <text x="320" y="38" textAnchor="middle" fontSize="18" fontWeight="800" fill={BLUE}>THE INTERNET (the big network)</text>
    <ellipse cx="230" cy="160" rx="135" ry="78" fill="#fff" stroke={GREEN} strokeWidth="3" />
    <text x="230" y="140" textAnchor="middle" fontSize="16" fontWeight="800" fill={GREEN}>World Wide Web</text>
    <text x="230" y="162" textAnchor="middle" fontSize="12.5" fill={INK}>web pages, websites,</text>
    <text x="230" y="180" textAnchor="middle" fontSize="12.5" fill={INK}>opened with a browser</text>
    {[['Email', 480, 100], ['Video calls', 505, 150], ['Online games', 490, 200], ['File sharing', 420, 240]].map(([t, x, y]) => (
      <g key={t as string}>
        <rect x={(x as number) - 52} y={(y as number) - 17} width="104" height="32" rx="16" fill="#fff" stroke={AMBER} strokeWidth="2" />
        <text x={x as number} y={(y as number) + 4} textAnchor="middle" fontSize="12.5" fontWeight="700" fill={INK}>{t}</text>
      </g>
    ))}
  </Svg>
);

const UrlParts = () => {
  const parts = [
    { t: 'https', x: 40, w: 90, c: GREEN, l: 'Protocol', s: 'how to get the page (s = secure)' },
    { t: '://', x: 130, w: 40, c: SLATE, l: '', s: '' },
    { t: 'www.school.ac.tz', x: 170, w: 215, c: BLUE, l: 'Domain name', s: 'where the website lives' },
    { t: '/notes/internet.html', x: 385, w: 215, c: AMBER, l: 'Path', s: 'which page or file to open' },
  ];
  return (
    <Svg h={250} label="Parts of a URL: protocol, domain name and path">
      <rect x="30" y="40" width="580" height="56" rx="28" fill="#fff" stroke={INK} strokeWidth="2.5" />
      {parts.map(p => (
        <text key={p.t} x={p.x + p.w / 2} y="76" textAnchor="middle" fontSize="19" fontWeight="700" fill={p.c} fontFamily="Consolas, monospace">{p.t}</text>
      ))}
      {parts.filter(p => p.l).map(p => (
        <g key={p.l}>
          <line x1={p.x + p.w / 2} y1="100" x2={p.x + p.w / 2} y2="140" stroke={p.c} strokeWidth="2.5" />
          <rect x={p.x + p.w / 2 - 80} y="140" width="160" height="56" rx="10" fill="#fff" stroke={p.c} strokeWidth="2.5" />
          <text x={p.x + p.w / 2} y="163" textAnchor="middle" fontSize="15" fontWeight="800" fill={p.c}>{p.l}</text>
          <text x={p.x + p.w / 2} y="183" textAnchor="middle" fontSize="11" fill={SLATE}>{p.s.length > 24 ? p.s.slice(0, 24) : p.s}</text>
        </g>
      ))}
    </Svg>
  );
};

const ConnectPath = () => (
  <Svg h={250} label="Request and response between a device and a web server">
    <Box x={10} y={95} w={112} h={64} text="Your device" sub="phone / computer" />
    <Box x={148} y={95} w={104} h={64} text="Router" sub="or phone network" fill="#dcfce7" stroke={GREEN} />
    <Box x={278} y={95} w={104} h={64} text="ISP" sub="Internet provider" fill="#fef3c7" stroke={AMBER} />
    <Box x={408} y={95} w={92} h={64} text="Internet" fill={BLUE} stroke={BLUE} tc="#fff" />
    <Box x={526} y={95} w={104} h={64} text="Web server" sub="the website" fill="#ffe4e6" stroke={ROSE} />
    <Arrow x1={122} y1={116} x2={148} y2={116} color={BLUE} />
    <Arrow x1={252} y1={116} x2={278} y2={116} color={BLUE} />
    <Arrow x1={382} y1={116} x2={408} y2={116} color={BLUE} />
    <Arrow x1={500} y1={116} x2={526} y2={116} color={BLUE} />
    <Arrow x1={526} y1={140} x2={500} y2={140} color={GREEN} dashed />
    <Arrow x1={408} y1={140} x2={382} y2={140} color={GREEN} dashed />
    <Arrow x1={278} y1={140} x2={252} y2={140} color={GREEN} dashed />
    <Arrow x1={148} y1={140} x2={122} y2={140} color={GREEN} dashed />
    <text x="320" y="50" textAnchor="middle" fontSize="14" fontWeight="700" fill={BLUE}>1. Request: "Please show me this page" →</text>
    <text x="320" y="205" textAnchor="middle" fontSize="14" fontWeight="700" fill={GREEN}>← 2. Response: the web page comes back</text>
  </Svg>
);

const ConnectionTypes = () => {
  const items = [
    { t: 'Fibre / cable', s: 'wired, fast, stable', c: BLUE, icon: 'wire' },
    { t: 'Wi-Fi', s: 'wireless inside a building', c: GREEN, icon: 'wifi' },
    { t: 'Mobile data', s: '3G / 4G / 5G with SIM', c: AMBER, icon: 'phone' },
    { t: 'Satellite', s: 'remote areas', c: ROSE, icon: 'sat' },
  ];
  return (
    <Svg h={220} label="Four ways to connect to the Internet">
      {items.map((it, i) => {
        const x = 20 + i * 152;
        return (
          <g key={it.t}>
            <rect x={x} y="20" width="140" height="180" rx="14" fill="#fff" stroke={it.c} strokeWidth="3" />
            <g transform={`translate(${x + 70},85)`} stroke={it.c} fill="none" strokeWidth="4" strokeLinecap="round">
              {it.icon === 'wire' && (<g><path d="M-40,10 C-20,-30 20,30 40,-10" /><circle cx="-40" cy="10" r="6" fill={it.c} /><circle cx="40" cy="-10" r="6" fill={it.c} /></g>)}
              {it.icon === 'wifi' && (<g><path d="M-34,-8 A48,48 0 0 1 34,-8" /><path d="M-22,6 A30,30 0 0 1 22,6" /><circle cx="0" cy="20" r="5" fill={it.c} /></g>)}
              {it.icon === 'phone' && (<g><rect x="-20" y="-34" width="40" height="68" rx="8" /><line x1="-8" y1="26" x2="8" y2="26" /></g>)}
              {it.icon === 'sat' && (<g><rect x="-14" y="-14" width="28" height="28" rx="4" transform="rotate(45)" /><path d="M-40,30 Q-10,10 -30,-20" /><path d="M30,-30 L44,-44" /></g>)}
            </g>
            <text x={x + 70} y="150" textAnchor="middle" fontSize="15" fontWeight="800" fill={INK}>{it.t}</text>
            <text x={x + 70} y="172" textAnchor="middle" fontSize="11" fill={SLATE}>{it.s}</text>
          </g>
        );
      })}
    </Svg>
  );
};

const EmailAddress = () => (
  <Svg h={200} label="Parts of an email address">
    <rect x="40" y="40" width="560" height="62" rx="31" fill="#fff" stroke={INK} strokeWidth="2.5" />
    <text x="130" y="81" textAnchor="middle" fontSize="23" fontWeight="700" fill={BLUE} fontFamily="Consolas, monospace">amina.juma</text>
    <text x="236" y="81" textAnchor="middle" fontSize="26" fontWeight="800" fill={ROSE} fontFamily="Consolas, monospace">@</text>
    <text x="390" y="81" textAnchor="middle" fontSize="23" fontWeight="700" fill={GREEN} fontFamily="Consolas, monospace">example.com</text>
    {[{ x: 130, c: BLUE, l: 'User name', s: 'who the mailbox belongs to' }, { x: 236, c: ROSE, l: '@ sign', s: '"at"' }, { x: 440, c: GREEN, l: 'Domain', s: 'the mail service' }].map(p => (
      <g key={p.l}>
        <line x1={p.x} y1="106" x2={p.x} y2="130" stroke={p.c} strokeWidth="2.5" />
        <text x={p.x} y="150" textAnchor="middle" fontSize="15" fontWeight="800" fill={p.c}>{p.l}</text>
        <text x={p.x} y="170" textAnchor="middle" fontSize="11.5" fill={SLATE}>{p.s}</text>
      </g>
    ))}
  </Svg>
);

const EmailFlow = () => (
  <Svg h={230} label="How an email travels from sender to receiver">
    <Box x={10} y={90} w={100} h={60} text="Sender" sub="writes and sends" />
    <Box x={150} y={90} w={110} h={60} text="Sender's mail" sub="server" fill="#fef3c7" stroke={AMBER} />
    <Box x={300} y={90} w={90} h={60} text="Internet" fill={BLUE} stroke={BLUE} tc="#fff" />
    <Box x={430} y={90} w={110} h={60} text="Receiver's mail" sub="server" fill="#fef3c7" stroke={AMBER} />
    <Box x={575} y={90} w={60} h={60} text="Inbox" fill="#dcfce7" stroke={GREEN} />
    <Arrow x1={110} y1={120} x2={150} y2={120} color={BLUE} />
    <Arrow x1={260} y1={120} x2={300} y2={120} color={BLUE} />
    <Arrow x1={390} y1={120} x2={430} y2={120} color={BLUE} />
    <Arrow x1={540} y1={120} x2={575} y2={120} color={BLUE} />
    <text x="320" y="48" textAnchor="middle" fontSize="14" fontWeight="700" fill={INK}>The message takes only a few seconds.</text>
    <text x="320" y="195" textAnchor="middle" fontSize="12.5" fill={SLATE}>1 send → 2 stored on mail server → 3 travels over the Internet → 4 receiver opens it</text>
  </Svg>
);


const SearchFlow = () => (
  <Svg h={250} label="Steps of searching: type keywords, read results, check the source">
    <rect x="30" y="24" width="580" height="46" rx="23" fill="#fff" stroke={BLUE} strokeWidth="3" />
    <text x="60" y="54" fontSize="16" fill={INK} fontFamily="Consolas, monospace">causes of malaria</text>
    <circle cx="570" cy="47" r="14" fill="none" stroke={BLUE} strokeWidth="4" /><line x1="580" y1="58" x2="592" y2="68" stroke={BLUE} strokeWidth="4" strokeLinecap="round" />
    <Arrow x1={320} y1={74} x2={320} y2={100} color={BLUE} />
    {[0, 1, 2].map(i => (
      <g key={i}>
        <rect x="70" y={104 + i * 42} width="500" height="36" rx="8" fill={i === 0 ? '#dcfce7' : '#fff'} stroke={i === 0 ? GREEN : SLATE} strokeWidth="2" />
        <text x="90" y={127 + i * 42} fontSize="14" fontWeight="700" fill={i === 0 ? GREEN : INK}>{['Health ministry page', 'School science notes', 'Unknown blog'][i]}</text>
        <text x="550" y={127 + i * 42} textAnchor="end" fontSize="13" fontWeight="700" fill={i === 2 ? ROSE : GREEN}>{['trusted', 'trusted', 'check first'][i]}</text>
      </g>))}
  </Svg>
);

const ServicesHub = () => {
  const s = [['Email', 120, 60, BLUE], ['Social media', 320, 40, GREEN], ['Video calls', 520, 60, ROSE], ['E-learning', 100, 200, AMBER], ['Mobile money', 320, 235, BLUE], ['Cloud storage', 540, 200, GREEN]] as [string, number, number, string][];
  return (
    <Svg h={280} label="Services that use the Internet">
      {s.map(([t, x, y, c]) => <line key={t} x1={x} y1={y} x2={320} y2={140} stroke={c} strokeWidth="2.5" strokeDasharray="6 5" />)}
      <circle cx="320" cy="140" r="52" fill={BLUE} /><text x="320" y="146" textAnchor="middle" fontSize="16" fontWeight="800" fill="#fff">INTERNET</text>
      {s.map(([t, x, y, c]) => (
        <g key={t}><rect x={x - 66} y={y - 18} width="132" height="36" rx="18" fill="#fff" stroke={c} strokeWidth="3" /><text x={x} y={y + 5} textAnchor="middle" fontSize="14" fontWeight="700" fill={INK}>{t}</text></g>))}
    </Svg>
  );
};

const ResponsibleUse = () => (
  <Svg h={260} label="Four questions to ask before you post online">
    {[['Is it true?', GREEN], ['Is it kind?', BLUE], ['Can it harm someone?', ROSE], ['Would my teacher or parent be happy to see it?', AMBER]].map(([t, c], i) => (
      <g key={t}>
        <circle cx="50" cy={45 + i * 62} r="22" fill={c} /><text x="50" y={52 + i * 62} textAnchor="middle" fontSize="20" fontWeight="800" fill="#fff">{i + 1}</text>
        <rect x="90" y={22 + i * 62} width="520" height="46" rx="12" fill="#fff" stroke={c} strokeWidth="2.5" />
        <text x="110" y={51 + i * 62} fontSize="16" fontWeight="700" fill={INK}>{t}</text>
      </g>))}
  </Svg>
);

export const DIAGRAMS: Record<string, React.FC> = {
  'network-of-networks': NetworkOfNetworks,
  'timeline': Timeline,
  'internet-vs-web': InternetVsWeb,
  'url-parts': UrlParts,
  'connect-path': ConnectPath,
  'connection-types': ConnectionTypes,
  'email-address': EmailAddress,
  'email-flow': EmailFlow,
  'search-flow': SearchFlow,
  'services-hub': ServicesHub,
  'responsible-use': ResponsibleUse,
};

export const Diagram = ({ id }: { id: string }) => {
  const C = DIAGRAMS[id];
  return C ? <C /> : null;
};
