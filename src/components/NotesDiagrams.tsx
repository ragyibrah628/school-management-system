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
    { x: 50, y: '1969', t: 'ARPANET', s: 'first network' },
    { x: 145, y: '1970s', t: 'TCP/IP', s: 'common rules' },
    { x: 240, y: '1980s', t: 'Email + DNS', s: 'names for sites' },
    { x: 335, y: '1990s', t: 'WWW', s: 'web pages, dot-com' },
    { x: 430, y: '2000s', t: 'Broadband', s: 'mobile + social media' },
    { x: 525, y: '2010s', t: 'Cloud', s: 'streaming, apps' },
    { x: 605, y: '2020s', t: '5G + IoT', s: 'smart devices' },
  ];
  return (
    <Svg h={230} label="Timeline of the Internet from 1969 to the 2020s">
      <line x1="30" y1="115" x2="615" y2="115" stroke={BLUE} strokeWidth="5" strokeLinecap="round" />
      {ev.map((e, i) => (
        <g key={e.y}>
          <circle cx={e.x} cy="115" r="11" fill="#fff" stroke={BLUE} strokeWidth="4" />
          <text x={e.x} y={i % 2 === 0 ? 85 : 155} textAnchor="middle" fontSize="17" fontWeight="800" fill={BLUE}>{e.y}</text>
          <text x={e.x} y={i % 2 === 0 ? 55 : 183} textAnchor="middle" fontSize="13.5" fontWeight="700" fill={INK}>{e.t}</text>
          <text x={e.x} y={i % 2 === 0 ? 38 : 202} textAnchor="middle" fontSize="10.5" fill={SLATE}>{e.s}</text>
        </g>
      ))}
    </Svg>
  );
};

const InternetVsWeb = () => (
  <Svg h={290} label="The World Wide Web is one part of the Internet">
    <ellipse cx="320" cy="158" rx="290" ry="122" fill={LIGHT} stroke={BLUE} strokeWidth="3" />
    <text x="320" y="22" textAnchor="middle" fontSize="17" fontWeight="800" fill={BLUE}>THE INTERNET (the big network)</text>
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
    { t: 'https', c: GREEN, l: 'Protocol', s: 'how to get the page' },
    { t: '://', c: SLATE, l: '', s: '' },
    { t: 'www.tie.go.tz', c: BLUE, l: 'Domain name', s: 'computer where it is' },
    { t: '/publications/', c: AMBER, l: 'Path', s: 'folder on that computer' },
    { t: 'ICS.pdf', c: ROSE, l: 'File name', s: 'the exact file' },
  ];
  const cw = 10.4; let x = 320 - (parts.reduce((a, p) => a + p.t.length, 0) * cw) / 2;
  const pos = parts.map(p => { const w = p.t.length * cw; const r = { ...p, x, w }; x += w; return r; });
  const named = pos.filter(p => p.l);
  return (
    <Svg h={250} label="Parts of a URL: protocol, domain name, path and file name">
      <rect x="40" y="30" width="560" height="52" rx="26" fill="#fff" stroke={INK} strokeWidth="2.5" />
      {pos.map(p => (
        <text key={p.t} x={p.x} y="64" fontSize="17.5" fontWeight="700" fill={p.c} fontFamily="Consolas, monospace" xmlSpace="preserve">{p.t}</text>
      ))}
      {named.map((p, i) => {
        const bx = 15 + i * 155; const cx = bx + 70;
        return (
          <g key={p.l}>
            <line x1={p.x + p.w / 2} y1="86" x2={cx} y2="130" stroke={p.c} strokeWidth="2.5" />
            <rect x={bx} y="130" width="140" height="62" rx="10" fill="#fff" stroke={p.c} strokeWidth="2.5" />
            <text x={cx} y="156" textAnchor="middle" fontSize="15" fontWeight="800" fill={p.c}>{p.l}</text>
            <text x={cx} y="177" textAnchor="middle" fontSize="11" fill={SLATE}>{p.s}</text>
          </g>
        );
      })}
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

const DnsFlow = () => (
  <Svg h={290} label="How DNS turns a website name into an IP address">
    <Box x={20} y={30} w={110} h={64} text="You" sub="types google.com" />
    <Box x={265} y={30} w={110} h={64} text="Browser" sub="sends request" fill="#fef3c7" stroke={AMBER} />
    <Box x={510} y={30} w={110} h={64} text="Web server" sub="holds the website" fill="#dcfce7" stroke={GREEN} />
    <Box x={265} y={200} w={110} h={64} text="DNS server" sub="the phone book" fill="#fce7f3" stroke={ROSE} />
    <Arrow x1={130} y1={62} x2={265} y2={62} color={BLUE} />
    <Arrow x1={295} y1={94} x2={295} y2={200} color={ROSE} />
    <Arrow x1={345} y1={200} x2={345} y2={94} color={GREEN} dashed />
    <Arrow x1={375} y1={62} x2={510} y2={62} color={GREEN} />
    <text x="285" y="150" textAnchor="end" fontSize="12.5" fontWeight="700" fill={ROSE}>1. Where is</text>
    <text x="285" y="166" textAnchor="end" fontSize="12.5" fontWeight="700" fill={ROSE}>google.com?</text>
    <text x="355" y="150" fontSize="12.5" fontWeight="700" fill={GREEN}>2. It is at</text>
    <text x="355" y="166" fontSize="12.5" fontWeight="700" fill={GREEN}>74.125.68.102</text>
    <text x="320" y="282" textAnchor="middle" fontSize="12.5" fill={SLATE}>3. The browser then goes to that IP address and the website opens.</text>
  </Svg>
);

const ClientServer = () => (
  <Svg h={270} label="Clients send requests and the server sends responses">
    <Box x={20} y={95} w={130} h={80} text="SERVER" sub="stores and serves" fill="#fef3c7" stroke={AMBER} />
    <ellipse cx="320" cy="135" rx="70" ry="38" fill="#e2e8f0" stroke={SLATE} strokeWidth="2" />
    <text x="320" y="140" textAnchor="middle" fontSize="15" fontWeight="700" fill={INK}>Network</text>
    {[['Phone', 30], ['Computer', 110], ['Laptop', 190]].map(([t, y]) => (
      <g key={t as string}><Box x={490} y={y as number} w={130} h={46} text={t as string} fill="#dbeafe" stroke={BLUE} /><line x1="390" y1="135" x2="490" y2={(y as number) + 23} stroke={SLATE} strokeWidth="2" /></g>
    ))}
    <line x1="150" y1="135" x2="250" y2="135" stroke={SLATE} strokeWidth="2" />
    <text x="555" y="22" textAnchor="middle" fontSize="13" fontWeight="800" fill={BLUE}>CLIENTS</text>
    <Arrow x1={440} y1={252} x2={200} y2={252} color={BLUE} />
    <text x="320" y="244" textAnchor="middle" fontSize="12.5" fontWeight="700" fill={BLUE}>Request: "send me this page"</text>
    <Arrow x1={200} y1={214} x2={440} y2={214} color={GREEN} />
    <text x="320" y="206" textAnchor="middle" fontSize="12.5" fontWeight="700" fill={GREEN}>Response: the page</text>
  </Svg>
);

const BrowserParts = () => (
  <Svg h={290} label="Main parts of a web browser window">
    <rect x="120" y="20" width="400" height="250" rx="12" fill="#fff" stroke={INK} strokeWidth="2.5" />
    <rect x="120" y="20" width="400" height="34" rx="12" fill="#e2e8f0" stroke={INK} strokeWidth="2.5" />
    <rect x="132" y="28" width="90" height="26" rx="6" fill="#fff" stroke={SLATE} /><text x="177" y="46" textAnchor="middle" fontSize="12" fill={INK}>New Tab  ✕</text>
    <rect x="228" y="28" width="80" height="26" rx="6" fill="#f1f5f9" stroke={SLATE} /><text x="268" y="46" textAnchor="middle" fontSize="12" fill={INK}>Tab 2  ✕</text>
    <text x="140" y="80" fontSize="18" fill={INK}>←  →  ⟳</text>
    <rect x="215" y="62" width="230" height="26" rx="13" fill="#f8fafc" stroke={BLUE} strokeWidth="2" /><text x="230" y="80" fontSize="12.5" fill={INK} fontFamily="Consolas, monospace">https://www.tie.go.tz</text>
    <text x="460" y="80" fontSize="18" fill={AMBER}>★</text><text x="490" y="80" fontSize="18" fill={INK}>⋮</text>
    <rect x="140" y="106" width="360" height="144" rx="8" fill="#f1f5f9" /><text x="320" y="182" textAnchor="middle" fontSize="14" fill={SLATE}>Web page is shown here</text>
    <g fontSize="12.5" fontWeight="700">
      <text x="10" y="50" fill={BLUE}>Tabs</text><line x1="48" y1="46" x2="132" y2="42" stroke={BLUE} strokeWidth="2" />
      <text x="10" y="110" fill={ROSE}>Back / Forward</text><line x1="40" y1="96" x2="150" y2="82" stroke={ROSE} strokeWidth="2" />
      <text x="10" y="150" fill={GREEN}>Refresh</text><line x1="50" y1="140" x2="190" y2="86" stroke={GREEN} strokeWidth="2" />
      <text x="530" y="60" fill={AMBER}>Address bar</text><line x1="528" y1="62" x2="446" y2="74" stroke={AMBER} strokeWidth="2" />
      <text x="530" y="110" fill={AMBER}>Bookmark</text><line x1="528" y1="104" x2="468" y2="82" stroke={AMBER} strokeWidth="2" />
      <text x="530" y="160" fill={INK}>Menu:</text><text x="530" y="176" fill={INK}>history,</text><text x="530" y="192" fill={INK}>downloads,</text><text x="530" y="208" fill={INK}>settings,</text><text x="530" y="224" fill={INK}>incognito</text><line x1="528" y1="150" x2="498" y2="88" stroke={INK} strokeWidth="2" />
    </g>
  </Svg>
);

const SearchEngineWork = () => (
  <Svg h={250} label="Crawling, indexing and ranking in a search engine">
    {[['1. Crawling', 'Bots (spiders) visit pages and follow links', 20, BLUE], ['2. Indexing', 'Information is sorted and stored in a huge index', 230, AMBER], ['3. Ranking', 'The best matches are shown first', 440, GREEN]].map(([t, s, x, c]) => (
      <g key={t as string}>
        <rect x={x as number} y="40" width="180" height="130" rx="14" fill="#fff" stroke={c as string} strokeWidth="3" />
        <text x={(x as number) + 90} y="72" textAnchor="middle" fontSize="17" fontWeight="800" fill={c as string}>{t as string}</text>
        <foreignObject x={(x as number) + 10} y="84" width="160" height="80"><div style={{ fontSize: 13, color: INK, textAlign: 'center', lineHeight: 1.35 }}>{s as string}</div></foreignObject>
      </g>
    ))}
    <Arrow x1={200} y1={105} x2={228} y2={105} color={SLATE} />
    <Arrow x1={410} y1={105} x2={438} y2={105} color={SLATE} />
    <text x="320" y="215" textAnchor="middle" fontSize="13" fill={SLATE}>This happens before you search, so results appear in less than a second.</text>
  </Svg>
);

const ProsCons = () => (
  <Svg h={300} label="Advantages and disadvantages of the Internet">
    <rect x="15" y="15" width="300" height="270" rx="14" fill="#f0fdf4" stroke={GREEN} strokeWidth="2.5" />
    <rect x="325" y="15" width="300" height="270" rx="14" fill="#fff1f2" stroke={ROSE} strokeWidth="2.5" />
    <text x="165" y="45" textAnchor="middle" fontSize="18" fontWeight="800" fill={GREEN}>👍 Advantages</text>
    <text x="475" y="45" textAnchor="middle" fontSize="18" fontWeight="800" fill={ROSE}>👎 Disadvantages</text>
    {['Fast communication', 'Learning at any time', 'Shopping and money online', 'Jobs and business', 'Entertainment', 'News and health information'].map((t, i) => <text key={t} x="35" y={80 + i * 36} fontSize="15" fill={INK}>✔ {t}</text>)}
    {['Wrong or fake information', 'Cyberbullying', 'Viruses and scams', 'Addiction, wasted time', 'Loss of privacy', 'Costs of data and devices'].map((t, i) => <text key={t} x="345" y={80 + i * 36} fontSize="15" fill={INK}>✘ {t}</text>)}
  </Svg>
);

const IpMac = () => (
  <Svg h={270} label="IP address and MAC address compared with a house address and a name">
    <Box x={20} y={30} w={270} h={60} text="MAC address" sub="Fixed at the factory, like a school ID number" fill="#ede9fe" stroke="#7c3aed" />
    <text x="155" y="125" textAnchor="middle" fontSize="16" fontWeight="700" fill="#7c3aed" fontFamily="Consolas, monospace">00:1A:2B:3C:4D:5E</text>
    <text x="155" y="150" textAnchor="middle" fontSize="12.5" fill={SLATE}>6 pairs of characters</text>
    <Box x={350} y={30} w={270} h={60} text="IP address" sub="Given by the network, like a house address" fill="#dbeafe" stroke={BLUE} />
    <text x="485" y="125" textAnchor="middle" fontSize="16" fontWeight="700" fill={BLUE} fontFamily="Consolas, monospace">192.168.1.10</text>
    <text x="485" y="150" textAnchor="middle" fontSize="12.5" fill={SLATE}>4 numbers, each from 0 to 255</text>
    <rect x="60" y="180" width="520" height="70" rx="12" fill="#fff" stroke={SLATE} strokeWidth="2" />
    <text x="320" y="205" textAnchor="middle" fontSize="14" fill={INK}>MAC = who the device is (does not change).</text>
    <text x="320" y="230" textAnchor="middle" fontSize="14" fill={INK}>IP = where the device is on the network (can change).</text>
  </Svg>
);

const SatelliteNet = () => (
  <Svg h={290} label="Internet connection through a satellite">
    <circle cx="320" cy="48" r="34" fill="#fef3c7" stroke={AMBER} strokeWidth="3" /><text x="320" y="53" textAnchor="middle" fontSize="13" fontWeight="800" fill={INK}>Satellite</text>
    <Box x={30} y={150} w={130} h={56} text="Ground station" sub="linked to Internet" fill="#dcfce7" stroke={GREEN} />
    <Box x={480} y={150} w={130} h={56} text="Dish at home" sub="user terminal" fill="#dbeafe" stroke={BLUE} />
    <Arrow x1={110} y1={150} x2={290} y2={68} color={AMBER} dashed />
    <Arrow x1={350} y1={68} x2={530} y2={150} color={AMBER} dashed />
    <Arrow x1={545} y1={206} x2={545} y2={236} color={SLATE} />
    <Box x={480} y={236} w={130} h={44} text="Modem/Router" fill="#fff" stroke={SLATE} />
    <Arrow x1={480} y1={258} x2={440} y2={258} color={SLATE} />
    <text x="330" y="262" textAnchor="middle" fontSize="13" fontWeight="700" fill={INK}>Laptop / phone</text>
    <text x="95" y="236" textAnchor="middle" fontSize="13" fill={SLATE}>Internet cloud</text>
    <Arrow x1={95} y1={226} x2={95} y2={208} color={SLATE} />
  </Svg>
);

const CcBcc = () => (
  <Svg h={260} label="Difference between Cc and Bcc">
    <Box x={20} y={100} w={110} h={56} text="Sender" fill="#dbeafe" stroke={BLUE} />
    {[['To: Amina', 'main receiver', 30, GREEN], ['Cc: Head teacher', 'seen by everyone', 100, AMBER], ['Bcc: Parent', 'hidden from others', 170, ROSE]].map(([t, s, y, c]) => (
      <g key={t as string}><Arrow x1={130} y1={128} x2={330} y2={(y as number) + 24} color={c as string} /><Box x={330} y={y as number} w={290} h={50} text={t as string} sub={s as string} fill="#fff" stroke={c as string} /></g>
    ))}
  </Svg>
);

const CloudStorage = () => (
  <Svg h={260} label="Cloud storage keeps files online so many devices can reach them">
    <ellipse cx="320" cy="100" rx="120" ry="58" fill="#dbeafe" stroke={BLUE} strokeWidth="3" />
    <text x="320" y="96" textAnchor="middle" fontSize="20" fontWeight="800" fill={BLUE}>CLOUD</text>
    <text x="320" y="118" textAnchor="middle" fontSize="12.5" fill={SLATE}>Google Drive · OneDrive · Dropbox</text>
    {[['Phone', 40], ['Laptop', 265], ['School PC', 490]].map(([t, x]) => (
      <g key={t as string}><Arrow x1={(x as number) + 55} y1={190} x2={(x as number) < 200 ? 240 : (x as number) > 400 ? 400 : 320} y2={150} color={BLUE} dashed /><Box x={x as number} y={190} w={110} h={50} text={t as string} fill="#fff" stroke={BLUE} /></g>
    ))}
  </Svg>
);

const IotHub = () => {
  const s = [['Smart bulb', 90, 60], ['CCTV camera', 320, 40], ['Smart door lock', 550, 60], ['Smart TV', 90, 215], ['Smart fridge', 320, 240], ['Car / tracker', 550, 215]] as [string, number, number][];
  return (
    <Svg h={285} label="Internet of Things devices connected through the cloud">
      {s.map(([t, x, y]) => <line key={t} x1={x} y1={y} x2={320} y2={140} stroke={GREEN} strokeWidth="2.5" strokeDasharray="6 5" />)}
      <ellipse cx="320" cy="140" rx="64" ry="38" fill={BLUE} /><text x="320" y="145" textAnchor="middle" fontSize="15" fontWeight="800" fill="#fff">Cloud + Wi-Fi</text>
      {s.map(([t, x, y]) => <g key={t}><rect x={x - 62} y={y - 18} width="124" height="36" rx="18" fill="#fff" stroke={GREEN} strokeWidth="3" /><text x={x} y={y + 5} textAnchor="middle" fontSize="13" fontWeight="700" fill={INK}>{t}</text></g>)}
    </Svg>
  );
};

const EthicsMap = () => {
  const s = [['Protect privacy', 320, 30, BLUE], ['Be respectful', 540, 90, ROSE], ['Use reliable sources', 500, 230, GREEN], ['Respect copyright', 140, 230, AMBER], ['Think before you post', 100, 90, '#7c3aed']] as [string, number, number, string][];
  return (
    <Svg h={270} label="Key principles of ethical Internet use">
      {s.map(([t, x, y, c]) => <line key={t} x1={x} y1={y} x2={320} y2={140} stroke={c} strokeWidth="3" />)}
      <ellipse cx="320" cy="140" rx="82" ry="40" fill="#fff" stroke={INK} strokeWidth="3" /><text x="320" y="136" textAnchor="middle" fontSize="15" fontWeight="800" fill={INK}>ETHICAL USE</text><text x="320" y="154" textAnchor="middle" fontSize="13" fill={INK}>of the Internet</text>
      {s.map(([t, x, y, c]) => <g key={t}><rect x={x - 82} y={y - 18} width="164" height="36" rx="18" fill={c} /><text x={x} y={y + 5} textAnchor="middle" fontSize="13.5" fontWeight="700" fill="#fff">{t}</text></g>)}
    </Svg>
  );
};

const ModemFlow = () => (
  <Svg h={230} label="A modem changes digital signals to analogue signals and back">
    <Box x={10} y={80} w={120} h={60} text="Computer" sub="digital data" />
    <Box x={260} y={80} w={120} h={60} text="MODEM" sub="Mo + Dem" fill="#fef3c7" stroke={AMBER} />
    <Box x={510} y={80} w={120} h={60} text="Phone line" sub="analogue waves" fill="#fce7f3" stroke={ROSE} />
    <Arrow x1={130} y1={100} x2={260} y2={100} color={BLUE} /><Arrow x1={380} y1={100} x2={510} y2={100} color={BLUE} />
    <Arrow x1={510} y1={125} x2={380} y2={125} color={GREEN} /><Arrow x1={260} y1={125} x2={130} y2={125} color={GREEN} />
    <text x="195" y="75" textAnchor="middle" fontSize="12" fontWeight="700" fill={BLUE}>digital</text><text x="445" y="75" textAnchor="middle" fontSize="12" fontWeight="700" fill={BLUE}>modulation →</text>
    <text x="445" y="160" textAnchor="middle" fontSize="12" fontWeight="700" fill={GREEN}>← demodulation</text>
    <text x="320" y="205" textAnchor="middle" fontSize="13" fill={SLATE}>Modem = MOdulator + DEModulator</text>
  </Svg>
);

// ---------------------------------------------------------------- Chapter 2: Cybersecurity
const T = ({ x, y, s = 13, w = 600, c = INK, a = 'middle', children }: { x: number; y: number; s?: number; w?: number; c?: string; a?: 'middle' | 'start' | 'end'; children: React.ReactNode }) => (
  <text x={x} y={y} textAnchor={a} fontSize={s} fontWeight={w} fill={c}>{children}</text>
);
const Tile = ({ x, y, w, h, lines, fill = LIGHT, stroke = BLUE, s = 13, tc = INK }: { x: number; y: number; w: number; h: number; lines: string[]; fill?: string; stroke?: string; s?: number; tc?: string }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx="12" fill={fill} stroke={stroke} strokeWidth="2" />
    {lines.map((l, i) => <text key={i} x={x + w / 2} y={y + h / 2 + (i - (lines.length - 1) / 2) * (s + 4) + s / 3} textAnchor="middle" fontSize={i === 0 ? s : s - 1} fontWeight={i === 0 ? 700 : 500} fill={i === 0 ? tc : SLATE}>{l}</text>)}
  </g>
);

const CiaTriad = () => (
  <Svg h={320} label="Confidentiality, integrity and availability">
    {[[320, 62], [150, 225], [490, 225]].map(([x, y], i) => <line key={i} x1={320} y1={165} x2={x} y2={y} stroke={SLATE} strokeWidth="3" strokeDasharray="6 5" />)}
    <circle cx="320" cy="165" r="42" fill={BLUE} />
    <T x={320} y={161} s={14} w={800} c="#fff">SAFE</T><T x={320} y={179} s={14} w={800} c="#fff">DATA</T>
    <circle cx="320" cy="62" r="46" fill="#ede9fe" stroke="#7c3aed" strokeWidth="3" /><T x={320} y={58} s={12} w={800}>Confiden-</T><T x={320} y={73} s={12} w={800}>tiality</T>
    <T x={378} y={52} s={12} w={500} c={SLATE} a="start">Only authorised</T><T x={378} y={68} s={12} w={500} c={SLATE} a="start">people can see it</T>
    <circle cx="150" cy="225" r="46" fill="#dcfce7" stroke={GREEN} strokeWidth="3" /><T x={150} y={230} s={14} w={800}>Integrity</T>
    <T x={150} y={288} s={12} w={500} c={SLATE}>Data is correct and not changed</T>
    <circle cx="490" cy="225" r="46" fill="#fef3c7" stroke={AMBER} strokeWidth="3" /><T x={490} y={222} s={12} w={800}>Availa-</T><T x={490} y={237} s={12} w={800}>bility</T>
    <T x={490} y={288} s={12} w={500} c={SLATE}>Ready to use when needed</T>
  </Svg>
);

const CyberWords = () => (
  <Svg h={190} label="From cyber to cybersecurity">
    <Tile x={5} y={45} w={130} h={80} lines={['Cyber', 'computers and', 'the Internet']} />
    <Tile x={170} y={45} w={130} h={80} lines={['Cyberspace', 'the online', 'virtual world']} fill="#dcfce7" stroke={GREEN} />
    <Tile x={335} y={45} w={130} h={80} lines={['Cybercrime', 'crime done', 'online']} fill="#ffe4e6" stroke={ROSE} />
    <Tile x={500} y={45} w={135} h={80} lines={['Cybersecurity', 'keeping data', 'and systems safe']} fill="#fef3c7" stroke={AMBER} />
    <Arrow x1={137} y1={85} x2={168} y2={85} /><Arrow x1={302} y1={85} x2={333} y2={85} /><Arrow x1={467} y1={85} x2={498} y2={85} />
    <T x={320} y={165} s={12} w={500} c={SLATE}>Cyberspace has risks (cybercrime), so we need cybersecurity.</T>
  </Svg>
);

const ThreatTypes = () => (
  <Svg h={310} label="Natural and manmade cyber threats">
    <Box x={220} y={8} w={200} h={40} text="Cyber threats" />
    <Arrow x1={290} y1={50} x2={170} y2={88} /><Arrow x1={350} y1={50} x2={470} y2={88} />
    <rect x={20} y={90} width={290} height={210} rx="12" fill="#ecfdf5" stroke={GREEN} strokeWidth="2" />
    <T x={165} y={116} s={15} w={800} c={GREEN}>Natural threats</T>
    {['Floods, fires, earthquakes', 'Lightning strikes', 'Dust and humidity', 'Extreme temperature', 'Solar flares (magnetic storms)'].map((t, i) => <T key={t} x={40} y={150 + i * 30} s={13} w={500} a="start">• {t}</T>)}
    <rect x={330} y={90} width={290} height={210} rx="12" fill="#fff1f2" stroke={ROSE} strokeWidth="2" />
    <T x={475} y={116} s={15} w={800} c={ROSE}>Manmade threats</T>
    {['Theft of computers or data', 'Viruses, worms, trojans', 'Spyware', 'Social engineering', 'Accidental deleting of data', 'Accidental damage to hardware'].map((t, i) => <T key={t} x={350} y={146 + i * 25} s={13} w={500} a="start">• {t}</T>)}
  </Svg>
);

const ThreatVsAttack = () => (
  <Svg h={230} label="Threat, attack and impact">
    <Tile x={10} y={30} w={170} h={80} lines={['THREAT', 'a possible danger', 'not yet happened']} fill="#fef3c7" stroke={AMBER} />
    <Tile x={235} y={30} w={170} h={80} lines={['ATTACK', 'the harmful action', 'is carried out']} fill="#ffe4e6" stroke={ROSE} />
    <Tile x={460} y={30} w={170} h={80} lines={['IMPACT', 'damage, loss of', 'data or money']} fill="#e2e8f0" stroke={SLATE} />
    <Arrow x1={182} y1={70} x2={233} y2={70} /><Arrow x1={407} y1={70} x2={458} y2={70} />
    <T x={95} y={140} s={12} c={SLATE} w={500}>Example:</T><T x={95} y={158} s={12} w={600}>outdated software</T>
    <T x={320} y={140} s={12} c={SLATE} w={500}>Example:</T><T x={320} y={158} s={12} w={600}>ransomware locks files</T>
    <T x={545} y={140} s={12} c={SLATE} w={500}>Example:</T><T x={545} y={158} s={12} w={600}>school records lost</T>
    <T x={320} y={205} s={13} w={500} c={SLATE}>A threat is a risk. An attack is the risk becoming real.</T>
  </Svg>
);

const HackerHats = () => (
  <Svg h={240} label="Black, white and grey hat hackers">
    {[{ x: 110, f: '#1e293b', s: '#0f172a', t: 'Black hat', l: ['Breaks in to steal', 'data or cause harm', 'Illegal'], tc: '#fff' }, { x: 320, f: '#ffffff', s: '#64748b', t: 'White hat', l: ['Ethical hacker', 'Finds and fixes', 'weak points. Legal'], tc: INK }, { x: 530, f: '#94a3b8', s: '#475569', t: 'Grey hat', l: ['Hacks without permission', 'but no bad intent;', 'reports the weakness'], tc: INK }].map(h => (
      <g key={h.t}>
        <circle cx={h.x} cy={65} r={42} fill={h.f} stroke={h.s} strokeWidth="3" />
        <path d={`M${h.x - 28},62 q28,-34 56,0 z`} fill={h.t === 'White hat' ? '#e2e8f0' : h.t === 'Grey hat' ? '#64748b' : '#000'} stroke={h.s} strokeWidth="1.5" />
        <T x={h.x} y={86} s={22}>🙂</T>
        <T x={h.x} y={140} s={15} w={800}>{h.t}</T>
        {h.l.map((l, i) => <T key={i} x={h.x} y={162 + i * 18} s={12} w={500} c={SLATE}>{l}</T>)}
      </g>))}
  </Svg>
);

const PhishingFlow = () => (
  <Svg h={250} label="How phishing works">
    <Tile x={5} y={30} w={135} h={80} lines={['1. Attacker', 'sends a fake', 'email or SMS']} fill="#ffe4e6" stroke={ROSE} />
    <Tile x={170} y={30} w={135} h={80} lines={['2. Victim', 'believes it and', 'clicks the link']} />
    <Tile x={335} y={30} w={135} h={80} lines={['3. Fake website', 'asks for password', 'or PIN']} fill="#fef3c7" stroke={AMBER} />
    <Tile x={500} y={30} w={135} h={80} lines={['4. Attacker', 'steals money', 'or identity']} fill="#ffe4e6" stroke={ROSE} />
    <Arrow x1={142} y1={70} x2={168} y2={70} /><Arrow x1={307} y1={70} x2={333} y2={70} /><Arrow x1={472} y1={70} x2={498} y2={70} />
    <rect x={10} y={140} width={620} height={90} rx="12" fill="#fffbeb" stroke={AMBER} strokeWidth="2" />
    <T x={320} y={164} s={14} w={800} c="#b45309">Warning signs of phishing</T>
    <T x={180} y={190} s={12} w={500}>• Unknown sender</T><T x={320} y={190} s={12} w={500}>• Urgent or scary message</T><T x={470} y={190} s={12} w={500}>• Strange link</T>
    <T x={180} y={212} s={12} w={500}>• Asks for password / PIN</T><T x={320} y={212} s={12} w={500}>• Promises a prize</T><T x={470} y={212} s={12} w={500}>• Spelling mistakes</T>
  </Svg>
);

const RansomwareFlow = () => (
  <Svg h={230} label="How ransomware works">
    <Tile x={10} y={25} w={180} h={80} lines={['1. Infection', 'bad email attachment', 'or fake download']} fill="#fef3c7" stroke={AMBER} />
    <Tile x={230} y={25} w={180} h={80} lines={['2. Files locked', 'data is encrypted', 'and unreadable']} fill="#ffe4e6" stroke={ROSE} />
    <Tile x={450} y={25} w={180} h={80} lines={['3. Demand', 'pay money to', 'get the key']} fill="#e2e8f0" stroke={SLATE} />
    <Arrow x1={192} y1={65} x2={228} y2={65} /><Arrow x1={412} y1={65} x2={448} y2={65} />
    <rect x={10} y={135} width={620} height={80} rx="12" fill="#dcfce7" stroke={GREEN} strokeWidth="2" />
    <T x={320} y={160} s={14} w={800} c="#166534">Best defence</T>
    <T x={320} y={185} s={13} w={500}>Back up files • update software • do not open unknown attachments • use antivirus</T>
    <T x={320} y={204} s={12} w={500} c={SLATE}>Paying does not guarantee that you will get your files back.</T>
  </Svg>
);

const DdosAttack = () => (
  <Svg h={260} label="Denial of service attack">
    {[40, 85, 130, 175, 220].map((y, i) => (
      <g key={y}><rect x={30} y={y - 14} width={46} height={30} rx="4" fill="#ffe4e6" stroke={ROSE} strokeWidth="2" /><T x={53} y={y + 6} s={11}>bot</T><Arrow x1={80} y1={y} x2={380} y2={130} color={ROSE} /></g>))}
    <T x={190} y={20} s={12} c={ROSE} w={700}>Thousands of fake requests</T>
    <rect x={385} y={85} width={130} height={90} rx="10" fill="#e2e8f0" stroke={SLATE} strokeWidth="2" />
    <T x={450} y={124} s={14} w={800}>Web server</T><T x={450} y={146} s={12} c={ROSE} w={700}>overloaded!</T>
    <rect x={545} y={95} width={80} height={36} rx="8" fill="#dcfce7" stroke={GREEN} strokeWidth="2" /><T x={585} y={118} s={12}>Real user</T>
    <Arrow x1={545} y1={113} x2={520} y2={113} color={GREEN} dashed />
    <T x={585} y={152} s={12} c={ROSE} w={700}>✗ blocked</T>
    <T x={320} y={248} s={12} c={SLATE} w={500}>DoS = one source. DDoS = many computers attacking at the same time.</T>
  </Svg>
);

const MitmAttack = () => (
  <Svg h={210} label="Man in the middle attack">
    <Tile x={5} y={70} w={120} h={70} lines={['You', 'phone / laptop']} />
    <Tile x={260} y={70} w={120} h={70} lines={['Hacker', 'in the middle']} fill="#ffe4e6" stroke={ROSE} />
    <Tile x={515} y={70} w={120} h={70} lines={['Website', 'or friend']} fill="#dcfce7" stroke={GREEN} />
    <Arrow x1={127} y1={95} x2={258} y2={95} dashed /><Arrow x1={382} y1={95} x2={513} y2={95} dashed />
    <Arrow x1={513} y1={120} x2={382} y2={120} dashed /><Arrow x1={258} y1={120} x2={127} y2={120} dashed />
    <T x={320} y={40} s={14} w={700} c={ROSE}>Unsafe public Wi-Fi</T>
    <T x={320} y={180} s={12} c={SLATE} w={500}>The hacker reads and may change your messages. Use a VPN and https.</T>
  </Svg>
);

const CybercrimeClasses = () => (
  <Svg h={350} label="Classification of cybercrime">
    {[[105, 38], [535, 38], [105, 178], [535, 178], [320, 300]].map(([x, y], i) => <line key={i} x1={320} y1={175} x2={x} y2={y} stroke={SLATE} strokeWidth="2.5" strokeDasharray="6 5" />)}
    <circle cx="320" cy="175" r="52" fill={ROSE} /><T x={320} y={171} s={15} w={800} c="#fff">Cyber-</T><T x={320} y={189} s={15} w={800} c="#fff">crime</T>
    <Tile x={10} y={10} w={190} h={56} lines={['Against individuals', 'identity theft, phishing']} />
    <Tile x={440} y={10} w={190} h={56} lines={['Against organisations', 'data breach, ransomware']} fill="#dcfce7" stroke={GREEN} />
    <Tile x={10} y={150} w={190} h={56} lines={['Against government', 'cyberterrorism, warfare']} fill="#fef3c7" stroke={AMBER} />
    <Tile x={440} y={150} w={190} h={56} lines={['Against property', 'card fraud, IP theft']} fill="#ede9fe" stroke="#7c3aed" />
    <Tile x={225} y={274} w={190} h={56} lines={['Against society', 'child abuse, false news']} fill="#e2e8f0" stroke={SLATE} />
  </Svg>
);

const PasswordRules = () => {
  const tiles: [string, string, string, string][] = [
    ['1', 'Make it 12', 'characters or longer', BLUE], ['2', 'Mix letters,', 'numbers, symbols', GREEN], ['3', 'No personal data', '(name, birthday)', ROSE], ['4', 'Combine', 'unrelated words', '#7c3aed'],
    ['5', 'Avoid words', 'found in a dictionary', AMBER], ['6', 'Change it', 'regularly', '#0891b2'], ['7', 'Use a', 'password manager', '#334155']];
  return (
    <Svg h={300} label="Seven rules for a strong password">
      {tiles.map(([n, a, b, c], i) => {
        const row = i < 4 ? 0 : 1; const col = i < 4 ? i : i - 4; const x = (row === 0 ? 10 : 85) + col * 155; const y = 10 + row * 112;
        return (<g key={n}><rect x={x} y={y} width={145} height={100} rx="12" fill={c} /><circle cx={x + 24} cy={y + 24} r={15} fill="#fff" /><T x={x + 24} y={y + 30} s={16} w={800} c={c}>{n}</T><T x={x + 72} y={y + 62} s={13} w={700} c="#fff">{a}</T><T x={x + 72} y={y + 80} s={12} w={600} c="#fff">{b}</T></g>);
      })}
      <rect x={10} y={236} width={620} height={54} rx="10" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="2" />
      <T x={30} y={258} s={13} w={700} c={ROSE} a="start">Weak: 1234 • password • amina2008</T>
      <T x={30} y={278} s={13} w={700} c={GREEN} a="start">Strong: Mv!7-Bamboo$Kite#42</T>
    </Svg>
  );
};

const AuthFactors = () => (
  <Svg h={220} label="Ways of proving who you are">
    <Tile x={5} y={30} w={148} h={110} lines={['Something', 'you KNOW', 'password, PIN']} />
    <Tile x={170} y={30} w={148} h={110} lines={['Something', 'you HAVE', 'phone, SIM, token']} fill="#dcfce7" stroke={GREEN} />
    <Tile x={335} y={30} w={148} h={110} lines={['Something', 'you ARE', 'fingerprint, face']} fill="#fef3c7" stroke={AMBER} />
    <Tile x={500} y={30} w={135} h={110} lines={['How you', 'BEHAVE', 'typing, swiping']} fill="#ede9fe" stroke="#7c3aed" />
    <T x={320} y={175} s={13} w={700} c={SLATE}>Two or more of these together make strong security.</T>
    <T x={320} y={196} s={12} w={500} c={SLATE}>Example: password (know) + code sent to your phone (have) = 2FA</T>
  </Svg>
);

const TwoFaFlow = () => (
  <Svg h={240} label="Two-factor authentication">
    <Tile x={5} y={30} w={170} h={80} lines={['1. Password', 'something you know']} />
    <Tile x={235} y={30} w={170} h={80} lines={['2. Code to phone', 'something you have']} fill="#fef3c7" stroke={AMBER} />
    <Tile x={465} y={30} w={170} h={80} lines={['3. Access ✓', 'you are logged in']} fill="#dcfce7" stroke={GREEN} />
    <Arrow x1={177} y1={70} x2={233} y2={70} /><Arrow x1={407} y1={70} x2={463} y2={70} />
    <rect x={150} y={150} width={340} height={70} rx="12" fill="#ffe4e6" stroke={ROSE} strokeWidth="2" />
    <T x={320} y={176} s={13} w={700} c={ROSE}>Hacker knows your password only</T>
    <T x={320} y={198} s={13} w={600}>✗ has no code from your phone: blocked</T>
    <Arrow x1={320} y1={148} x2={320} y2={112} color={ROSE} dashed />
  </Svg>
);

const EncryptionFlow = () => (
  <Svg h={240} label="Encryption and decryption">
    <Tile x={10} y={55} w={120} h={70} lines={['FALU', 'plain message']} />
    <Tile x={260} y={55} w={120} h={70} lines={['7214', 'secret code']} fill="#ffe4e6" stroke={ROSE} />
    <Tile x={510} y={55} w={120} h={70} lines={['FALU', 'read again']} fill="#dcfce7" stroke={GREEN} />
    <Arrow x1={132} y1={90} x2={258} y2={90} /><Arrow x1={382} y1={90} x2={508} y2={90} />
    <T x={195} y={72} s={13} w={700} c={BLUE}>🔑 Encrypt</T><T x={445} y={72} s={13} w={700} c={BLUE}>🔑 Decrypt</T>
    <T x={70} y={150} s={12} c={SLATE} w={500}>Sender</T><T x={320} y={150} s={12} c={SLATE} w={500}>Sent over the Internet</T><T x={570} y={150} s={12} c={SLATE} w={500}>Receiver</T>
    <rect x={110} y={175} width={420} height={50} rx="10" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="2" />
    <T x={320} y={197} s={13} w={600}>A hacker who catches the message sees only 7214.</T>
    <T x={320} y={215} s={12} w={500} c={SLATE}>Without the key it cannot be read.</T>
  </Svg>
);

const DigitalSignature = () => (
  <Svg h={220} label="Digital signature">
    <Tile x={5} y={35} w={180} h={90} lines={['1. Sender signs', 'a unique code is', 'attached to the file']} />
    <Tile x={230} y={35} w={180} h={90} lines={['2. Sent', 'by email or', 'online transaction']} fill="#fef3c7" stroke={AMBER} />
    <Tile x={455} y={35} w={180} h={90} lines={['3. Receiver checks', 'genuine and not', 'changed ✓']} fill="#dcfce7" stroke={GREEN} />
    <Arrow x1={187} y1={80} x2={228} y2={80} /><Arrow x1={412} y1={80} x2={453} y2={80} />
    <T x={320} y={165} s={13} w={600}>Works like a handwritten signature, but in digital form.</T>
    <T x={320} y={188} s={12} c={SLATE} w={500}>It stops fraud and protects the integrity of information.</T>
  </Svg>
);

const FirewallDiagram = () => (
  <Svg h={270} label="A firewall protects a network">
    <rect x={10} y={60} width={170} height={150} rx="12" fill="#dbeafe" stroke={BLUE} strokeWidth="2" />
    <T x={95} y={82} s={13} w={800} c={BLUE}>Your network (LAN)</T>
    {[0, 1, 2].map(i => <g key={i}><rect x={30 + i * 50} y={110} width={38} height={28} rx="3" fill="#fff" stroke={BLUE} strokeWidth="2" /><rect x={42 + i * 50} y={140} width={14} height={6} fill={BLUE} /></g>)}
    <T x={95} y={180} s={12} w={500} c={SLATE}>School computers</T>
    <rect x={265} y={30} width={60} height={210} rx="4" fill="#e11d48" />
    {[0, 1, 2, 3, 4, 5, 6].map(i => <line key={i} x1={265} y1={30 + i * 30} x2={325} y2={30 + i * 30} stroke="#fecdd3" strokeWidth="2" />)}
    <line x1={295} y1={30} x2={295} y2={240} stroke="#fecdd3" strokeWidth="2" />
    <T x={295} y={260} s={14} w={800} c={ROSE}>FIREWALL</T>
    <ellipse cx="545" cy="135" rx="90" ry="90" fill="#f1f5f9" stroke={SLATE} strokeWidth="2" />
    <T x={545} y={135} s={15} w={800}>INTERNET</T><T x={545} y={155} s={12} w={500} c={SLATE}>(WAN)</T>
    <Arrow x1={455} y1={95} x2={330} y2={95} color={ROSE} /><T x={392} y={84} s={12} w={700} c={ROSE}>✗ hackers</T>
    <Arrow x1={455} y1={175} x2={185} y2={175} color={GREEN} /><T x={392} y={196} s={12} w={700} c={GREEN}>✓ safe traffic</T>
  </Svg>
);

const BackupRule = () => (
  <Svg h={210} label="The 3-2-1 backup rule">
    {([['3', 'copies of your', 'important data', LIGHT, BLUE, 10], ['2', 'different devices', '(PC + flash disk)', '#dcfce7', GREEN, 222], ['1', 'copy in another place', 'or in the cloud', '#fef3c7', AMBER, 435]] as [string, string, string, string, string, number][]).map(([n, a, b, f, st, x]) => (
      <g key={n}><rect x={x} y={25} width={195} height={110} rx="12" fill={f} stroke={st} strokeWidth="2" /><T x={x + 97} y={72} s={38} w={800} c={st}>{n}</T><T x={x + 97} y={97} s={13} w={700}>{a}</T><T x={x + 97} y={116} s={12} w={500} c={SLATE}>{b}</T></g>))}
    <T x={320} y={172} s={13} w={600}>If a flood, fire or ransomware destroys one copy, the others are safe.</T>
    <T x={320} y={193} s={12} c={SLATE} w={500}>Back up regularly, not only once.</T>
  </Svg>
);

const HttpsCheck = () => (
  <Svg h={250} label="How to recognise a secure website">
    <rect x={10} y={15} width={620} height={46} rx="23" fill="#f0fdf4" stroke={GREEN} strokeWidth="3" />
    <T x={42} y={44} s={18}>🔒</T><T x={75} y={44} s={16} w={700} a="start" c={GREEN}>https://</T><T x={150} y={44} s={16} w={500} a="start">www.mybank.co.tz</T><T x={600} y={44} s={18} c={GREEN}>✓</T>
    <rect x={10} y={72} width={620} height={46} rx="23" fill="#fff1f2" stroke={ROSE} strokeWidth="3" />
    <T x={42} y={101} s={16}>⚠</T><T x={75} y={101} s={16} w={700} a="start" c={ROSE}>http://</T><T x={142} y={101} s={16} w={500} a="start">www.my-b4nk-login.xyz</T><T x={600} y={101} s={18} c={ROSE}>✗</T>
    <Tile x={10} y={135} w={148} h={95} lines={['https', 'the s means', 'secure (SSL)']} s={13} fill="#dcfce7" stroke={GREEN} />
    <Tile x={170} y={135} w={148} h={95} lines={['Padlock', 'click it to see', 'security details']} s={13} />
    <Tile x={330} y={135} w={148} h={95} lines={['Spelling', 'domain name is', 'correct and normal']} s={13} fill="#fef3c7" stroke={AMBER} />
    <Tile x={490} y={135} w={140} h={95} lines={['Who is', 'search to see', 'who owns it']} s={13} fill="#ede9fe" stroke="#7c3aed" />
  </Svg>
);

const ForensicsSteps = () => {
  const st = ['Identification', 'Preservation', 'Collection', 'Examination', 'Analysis', 'Documentation', 'Presentation', 'Response and prevention'];
  const sub = ['find the devices', 'make forensic copies', 'gather the evidence', 'look for clues', 'how it happened', 'write the report', 'show in court', 'stop it happening again'];
  return (
    <Svg h={250} label="Steps of computer forensics">
      {st.map((s, i) => {
        const x = 10 + (i % 4) * 158; const y = 20 + Math.floor(i / 4) * 110; const col = i < 4 ? BLUE : GREEN;
        return (<g key={s}><rect x={x} y={y} width={148} height={84} rx="12" fill={i < 4 ? LIGHT : '#dcfce7'} stroke={col} strokeWidth="2" /><circle cx={x + 18} cy={y + 18} r={12} fill={col} /><T x={x + 18} y={y + 23} s={13} w={800} c="#fff">{i + 1}</T><T x={x + 74} y={y + 48} s={12} w={800}>{s.length > 16 ? 'Response and' : s}</T><T x={x + 74} y={y + (s.length > 16 ? 64 : 66)} s={11} w={500} c={SLATE}>{s.length > 16 ? 'prevention' : sub[i]}</T></g>);
      })}
      {[0, 1, 2].map(i => <Arrow key={i} x1={160 + i * 158} y1={62} x2={168 + i * 158} y2={62} />)}
      {[4, 5, 6].map((_, i) => <Arrow key={i} x1={160 + i * 158} y1={172} x2={168 + i * 158} y2={172} />)}
      <T x={320} y={242} s={12} w={500} c={SLATE}>Computer forensics = investigating digital devices to find evidence of cybercrime.</T>
    </Svg>
  );
};

const CloudThreats = () => (
  <Svg h={340} label="Security challenges in the cloud">
    {[[100, 40], [100, 170], [100, 300], [540, 40], [540, 170], [540, 300]].map(([x, y], i) => <line key={i} x1={320} y1={170} x2={x} y2={y} stroke={SLATE} strokeWidth="2.5" strokeDasharray="6 5" />)}
    <ellipse cx="320" cy="170" rx="85" ry="55" fill={BLUE} /><T x={320} y={166} s={17} w={800} c="#fff">CLOUD</T><T x={320} y={186} s={12} w={500} c="#bfdbfe">remote servers</T>
    <Tile x={5} y={12} w={190} h={56} lines={['Data breaches', 'and data loss']} fill="#ffe4e6" stroke={ROSE} />
    <Tile x={5} y={142} w={190} h={56} lines={['Unauthorised access', 'stolen logins']} fill="#fef3c7" stroke={AMBER} />
    <Tile x={5} y={272} w={190} h={56} lines={['Insider threats', 'careless or angry staff']} fill="#ede9fe" stroke="#7c3aed" />
    <Tile x={445} y={12} w={190} h={56} lines={['Insecure APIs', 'weak interfaces']} fill="#dcfce7" stroke={GREEN} />
    <Tile x={445} y={142} w={190} h={56} lines={['Compliance and', 'legal issues']} />
    <Tile x={445} y={272} w={190} h={56} lines={['Denial of Service', 'too much traffic']} fill="#e2e8f0" stroke={SLATE} />
  </Svg>
);

const CaseTimeline = () => {
  const ev = [['2010', 'Stuxnet', 'cyber warfare worm'], ['2013-14', 'Yahoo', '3 billion accounts'], ['2017', 'WannaCry', 'ransomware'], ['2017', 'Equifax', '147 million people'], ['2020-21', 'SolarWinds', 'supply chain'], ['2021', 'Colonial Pipeline', 'ransomware']];
  return (
    <Svg h={250} label="Major cyber attacks timeline">
      <line x1={20} y1={125} x2={620} y2={125} stroke={SLATE} strokeWidth="4" />
      {ev.map(([y, n, t], i) => {
        const x = 55 + i * 106; const up = i % 2 === 0;
        return (<g key={n}><circle cx={x} cy={125} r={9} fill={ROSE} stroke="#fff" strokeWidth="3" /><line x1={x} y1={up ? 116 : 134} x2={x} y2={up ? 85 : 165} stroke={ROSE} strokeWidth="2" /><T x={x} y={up ? 40 : 190} s={13} w={800} c={ROSE}>{y}</T><T x={x} y={up ? 60 : 210} s={13} w={700}>{n}</T><T x={x} y={up ? 77 : 227} s={11} w={500} c={SLATE}>{t}</T></g>);
      })}
    </Svg>
  );
};

// ---------------------------------------------------------------- Chapter 3: Introduction to computer programming
const UgaliSteps = () => (
  <Svg h={230} label="Making ugali is like writing a program">
    <Tile x={5} y={25} w={135} h={80} lines={['Step 1', 'Boil water', 'in a pot']} />
    <Tile x={170} y={25} w={135} h={80} lines={['Step 2', 'Add maize flour', 'slowly, stirring']} fill="#dcfce7" stroke={GREEN} />
    <Tile x={335} y={25} w={135} h={80} lines={['Step 3', 'Keep stirring', 'until thick']} fill="#fef3c7" stroke={AMBER} />
    <Tile x={500} y={25} w={135} h={80} lines={['Step 4', 'Cook until firm', 'and not sticky']} fill="#ffe4e6" stroke={ROSE} />
    <Arrow x1={142} y1={65} x2={168} y2={65} /><Arrow x1={307} y1={65} x2={333} y2={65} /><Arrow x1={472} y1={65} x2={498} y2={65} />
    <rect x={10} y={130} width={620} height={85} rx="12" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="2" />
    <T x={320} y={157} s={14} w={800}>A program is also a list of clear steps in the correct order.</T>
    <T x={320} y={181} s={13} w={500} c={SLATE}>Skip a step or change the order and you get a wrong result (watery or burnt ugali).</T>
    <T x={320} y={201} s={13} w={500} c={SLATE}>In a program, this gives errors or wrong answers.</T>
  </Svg>
);

const HwSw = () => (
  <Svg h={290} label="Hardware and software">
    <rect x={10} y={10} width={300} height={270} rx="14" fill="#eff6ff" stroke={BLUE} strokeWidth="2" />
    <T x={160} y={38} s={17} w={800} c={BLUE}>HARDWARE</T><T x={160} y={56} s={12} w={500} c={SLATE}>the part you can see and touch</T>
    {[['CPU', 'the brain; follows instructions'], ['RAM (main memory)', 'fast, temporary storage'], ['Storage (HDD / SSD)', 'keeps data for later'], ['Input devices', 'keyboard, mouse'], ['Output devices', 'monitor, printer']].map(([a, b], i) => (
      <g key={a}><circle cx={32} cy={88 + i * 38} r={5} fill={BLUE} /><T x={46} y={92 + i * 38} s={13} w={700} a="start">{a}</T><T x={46} y={107 + i * 38} s={11} w={500} c={SLATE} a="start">{b}</T></g>))}
    <rect x={330} y={10} width={300} height={270} rx="14" fill="#f0fdf4" stroke={GREEN} strokeWidth="2" />
    <T x={480} y={38} s={17} w={800} c={GREEN}>SOFTWARE</T><T x={480} y={56} s={12} w={500} c={SLATE}>the invisible part: instructions</T>
    {[['System software', 'helps the computer run: Windows, macOS'], ['Application software', 'typing, drawing, browsing'], ['Utility tools', 'virus scanners, backup programs']].map(([a, b], i) => (
      <g key={a}><circle cx={352} cy={92 + i * 52} r={5} fill={GREEN} /><T x={366} y={96 + i * 52} s={13} w={700} a="start">{a}</T><T x={366} y={112 + i * 52} s={11} w={500} c={SLATE} a="start">{b}</T></g>))}
    <T x={480} y={265} s={12} w={600} c={INK}>Software tells hardware what to do.</T>
  </Svg>
);

const BinaryBits = () => {
  const cell = (x: number, y: number, d: string, k: string) => (<g key={k}><rect x={x} y={y} width={34} height={36} rx="5" fill={d === '1' ? '#dbeafe' : '#fff'} stroke={BLUE} strokeWidth="2" /><T x={x + 17} y={y + 24} s={18} w={800} c={d === '1' ? BLUE : SLATE}>{d}</T></g>);
  return (
    <Svg h={250} label="Bits and bytes">
      <Tile x={10} y={10} w={190} h={60} lines={['1 bit', 'a single 0 or 1']} />
      <Tile x={220} y={10} w={410} h={60} lines={['1 byte = 8 bits', 'can store one small piece of information, like a letter']} fill="#dcfce7" stroke={GREEN} />
      <T x={10} y={118} s={14} w={700} a="start">Letter "A"</T>
      {'01000001'.split('').map((d, i) => cell(250 + i * 42, 95, d, 'a' + i))}
      <T x={10} y={178} s={14} w={700} a="start">Number 157</T>
      {'10011101'.split('').map((d, i) => cell(250 + i * 42, 155, d, 'n' + i))}
      <T x={320} y={228} s={12} w={500} c={SLATE}>Computers use only 0s and 1s (binary) to store words, pictures and sound.</T>
    </Svg>
  );
};

const ProgramRun = () => (
  <Svg h={230} label="How a program runs">
    <Tile x={5} y={25} w={135} h={85} lines={['1. Write', 'a list of', 'instructions']} />
    <Tile x={170} y={25} w={135} h={85} lines={['2. Save', 'on the hard', 'drive or SSD']} fill="#fef3c7" stroke={AMBER} />
    <Tile x={335} y={25} w={135} h={85} lines={['3. Run', 'program is copied', 'into RAM']} fill="#dcfce7" stroke={GREEN} />
    <Tile x={500} y={25} w={135} h={85} lines={['4. CPU', 'reads and follows', 'the instructions']} fill="#ede9fe" stroke="#7c3aed" />
    <Arrow x1={142} y1={67} x2={168} y2={67} /><Arrow x1={307} y1={67} x2={333} y2={67} /><Arrow x1={472} y1={67} x2={498} y2={67} />
    <rect x={10} y={135} width={620} height={80} rx="12" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="2" />
    <T x={320} y={162} s={14} w={800}>What the CPU does very fast</T>
    <T x={320} y={190} s={13} w={500}>read from memory • calculate • move data • compare numbers</T>
  </Svg>
);

const Translators = () => {
  const row = (y: number, a: string, mid: string, b: string, c: string, f: string, s: string) => (
    <g key={mid}>
      <Tile x={10} y={y} w={190} h={64} lines={a.split('|')} />
      <Tile x={245} y={y} w={150} h={64} lines={[mid, c]} fill={f} stroke={s} />
      <Tile x={440} y={y} w={190} h={64} lines={b.split('|')} fill="#dcfce7" stroke={GREEN} />
      <Arrow x1={202} y1={y + 32} x2={243} y2={y + 32} /><Arrow x1={397} y1={y + 32} x2={438} y2={y + 32} />
    </g>);
  return (
    <Svg h={290} label="Assembler, compiler and interpreter">
      {row(15, 'Assembly language|program', 'Assembler', 'Machine language|(0s and 1s)', 'assembly to machine', '#fef3c7', AMBER)}
      {row(105, 'High-level source code|(C, Java, C++)', 'Compiler', 'Executable file|(whole program at once)', 'whole program', '#ede9fe', '#7c3aed')}
      {row(195, 'High-level source code|(Python, PHP, Ruby)', 'Interpreter', 'Runs one line|at a time', 'line by line', '#ffe4e6', ROSE)}
    </Svg>
  );
};

const IdeParts = () => (
  <Svg h={270} label="Parts of an IDE">
    <rect x={10} y={10} width={620} height={200} rx="14" fill="#f8fafc" stroke={BLUE} strokeWidth="2.5" />
    <T x={320} y={40} s={16} w={800} c={BLUE}>IDE = Integrated Development Environment (all tools in one place)</T>
    {[['Code editor', 'write code; colours and hints'], ['Compiler or', 'interpreter: runs code'], ['Debugger', 'find and fix mistakes'], ['Build tools', 'automate checking and testing'], ['Other tools', 'projects, files, teamwork']].map(([a, b], i) => (
      <Tile key={a} x={22 + i * 120} y={65} w={112} h={120} lines={[a, ...(b.length > 20 ? [b.slice(0, b.lastIndexOf(' ', 20)), b.slice(b.lastIndexOf(' ', 20) + 1)] : [b])]} fill={['#dbeafe', '#dcfce7', '#fef3c7', '#ede9fe', '#ffe4e6'][i]} stroke={[BLUE, GREEN, AMBER, '#7c3aed', ROSE][i]} s={12} />))}
    <T x={320} y={240} s={13} w={600}>Examples: Visual Studio, PyCharm, Eclipse</T>
    <T x={320} y={258} s={12} w={500} c={SLATE}>Like a super-helpful toolbox for building programs.</T>
  </Svg>
);

const LangClassification = () => (
  <Svg h={300} label="Classification of programming languages">
    <Box x={220} y={8} w={200} h={38} text="Programming languages" />
    <Arrow x1={290} y1={48} x2={120} y2={78} /><Arrow x1={350} y1={48} x2={445} y2={78} />
    <Box x={20} y={80} w={200} h={36} text="Low-level" fill="#fef3c7" stroke={AMBER} />
    <Box x={250} y={80} w={380} h={36} text="High-level" fill="#dcfce7" stroke={GREEN} />
    <Tile x={20} y={130} w={200} h={52} lines={['Machine language', 'binary 0s and 1s']} fill="#fffbeb" stroke={AMBER} s={13} />
    <Tile x={20} y={192} w={200} h={52} lines={['Assembly language', 'ADD, MOV, SUB']} fill="#fffbeb" stroke={AMBER} s={13} />
    {[['Procedural', 'C, Pascal, Fortran'], ['Object-oriented', 'Java, C++, Python'], ['Functional', 'Haskell, Lisp, F#'], ['Scripting', 'Python, JavaScript, Perl'], ['Logic-based', 'Prolog'], ['Domain-specific', 'HTML, SQL']].map(([a, b], i) => (
      <Tile key={a} x={250 + (i % 2) * 195} y={130 + Math.floor(i / 2) * 55} w={185} h={48} lines={[a, b]} fill="#f0fdf4" stroke={GREEN} s={13} />))}
  </Svg>
);

const Generations = () => {
  const names = ['5GL', '4GL', '3GL', '2GL', '1GL'];
  const cols = ['#c4b5fd', '#93c5fd', '#7dd3fc', '#86efac', '#fde68a'];
  const labels = [['5th: natural language, AI', 'Prolog, Mercury, OPS5'], ['4th: very high-level', 'SQL, Python, PHP, JavaScript'], ['3rd: high-level', 'C, C++, Java, Pascal, COBOL'], ['2nd: assembly language', 'mnemonics such as ADD, MOV'], ['1st: machine language', 'binary 0s and 1s']];
  const w = (y: number) => ((y - 10) / 270) * 140;
  return (
    <Svg h={295} label="Generations of programming languages">
      {names.map((n, i) => {
        const y1 = 10 + i * 54; const y2 = y1 + 54;
        return (<g key={n}>
          <polygon points={`${150 - w(y1)},${y1} ${150 + w(y1)},${y1} ${150 + w(y2)},${y2} ${150 - w(y2)},${y2}`} fill={cols[i]} stroke="#fff" strokeWidth="3" />
          <T x={150} y={y1 + 33} s={i === 0 ? 11 : 14} w={800}>{n}</T>
          <line x1={150 + w(y1 + 27)} y1={y1 + 27} x2={300} y2={y1 + 27} stroke={SLATE} strokeWidth="1.5" strokeDasharray="4 4" />
          <T x={310} y={y1 + 24} s={13} w={700} a="start">{labels[i][0]}</T><T x={310} y={y1 + 42} s={12} w={500} c={SLATE} a="start">{labels[i][1]}</T>
        </g>);
      })}
    </Svg>
  );
};

const AlgorithmParts = () => (
  <Svg h={250} label="An algorithm turns input into output">
    <Tile x={10} y={25} w={170} h={80} lines={['INPUT', 'data given', 'e.g. 8, 3, 5, 2, 7']} />
    <Tile x={235} y={25} w={170} h={80} lines={['PROCESS', 'the algorithm:', 'compare one by one']} fill="#fef3c7" stroke={AMBER} />
    <Tile x={460} y={25} w={170} h={80} lines={['OUTPUT', 'the result', 'largest number = 8']} fill="#dcfce7" stroke={GREEN} />
    <Arrow x1={182} y1={65} x2={233} y2={65} /><Arrow x1={407} y1={65} x2={458} y2={65} />
    <T x={320} y={140} s={14} w={800}>Four characteristics of a good algorithm</T>
    {[['Has input', 10], ['Gives output', 170], ['Finite: it must stop', 330], ['Definite: clear steps', 490]].map(([t, x]) => (
      <g key={t as string}><rect x={x as number} y={155} width={140} height={44} rx="22" fill="#eff6ff" stroke={BLUE} strokeWidth="2" /><T x={(x as number) + 70} y={182} s={12} w={700}>{t}</T></g>))}
    <T x={320} y={232} s={12} w={500} c={SLATE}>An algorithm is a step-by-step procedure to solve a specific problem.</T>
  </Svg>
);

const FlowchartSymbols = () => (
  <Svg h={290} label="Flowchart symbols and pseudocode">
    <rect x={10} y={20} width={110} height={44} rx="22" fill="#dcfce7" stroke={GREEN} strokeWidth="2.5" /><T x={65} y={47} s={13} w={700}>Start / End</T>
    <polygon points="165,64 280,64 265,20 150,20" transform="translate(0,0)" fill="#dbeafe" stroke={BLUE} strokeWidth="2.5" /><T x={215} y={47} s={13} w={700}>Input / Output</T>
    <rect x={300} y={20} width={110} height={44} fill="#fef3c7" stroke={AMBER} strokeWidth="2.5" /><T x={355} y={47} s={13} w={700}>Process</T>
    <polygon points="480,15 540,42 480,69 420,42" fill="#ede9fe" stroke="#7c3aed" strokeWidth="2.5" /><T x={480} y={47} s={13} w={700}>Decision</T>
    <Arrow x1={560} y1={42} x2={625} y2={42} /><T x={592} y={34} s={11} w={600} c={SLATE}>Flow</T>
    <rect x={10} y={95} width={300} height={185} rx="12" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
    <T x={160} y={120} s={14} w={800} c={BLUE}>Pseudocode (words)</T>
    {['Start', 'Read mark', 'If mark is 50 or more', '   Display "Pass"', 'Else', '   Display "Fail"', 'End'].map((l, i) => <text key={i} x={28} y={145 + i * 19} fontSize="13" fontFamily="monospace" fill={INK} xmlSpace="preserve">{l.replace(/ /g, ' ')}</text>)}
    <rect x={330} y={95} width={300} height={185} rx="12" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
    <T x={480} y={120} s={14} w={800} c={BLUE}>Flowchart (picture)</T>
    <rect x={425} y={130} width={110} height={26} rx="13" fill="#dcfce7" stroke={GREEN} strokeWidth="2" /><T x={480} y={148} s={12}>Start</T>
    <Arrow x1={480} y1={157} x2={480} y2={167} />
    <polygon points="440,168 520,168 530,190 450,190" fill="#dbeafe" stroke={BLUE} strokeWidth="2" /><T x={485} y={184} s={12}>Read mark</T>
    <Arrow x1={485} y1={191} x2={485} y2={203} />
    <polygon points="485,203 545,224 485,245 425,224" fill="#ede9fe" stroke="#7c3aed" strokeWidth="2" /><T x={485} y={228} s={11}>mark ≥ 50?</T>
    <Arrow x1={425} y1={224} x2={372} y2={224} /><T x={398} y={217} s={11} c={GREEN} w={700}>Yes</T>
    <T x={350} y={246} s={11} w={600}>Print Pass</T>
    <Arrow x1={545} y1={224} x2={575} y2={224} /><T x={560} y={217} s={11} c={ROSE} w={700}>No</T>
    <T x={600} y={246} s={11} w={600}>Print Fail</T>
  </Svg>
);

const ControlFlow = () => {
  const x0s = [10, 225, 440];
  return (
    <Svg h={310} label="Sequence, selection and iteration">
      {x0s.map((x0, i) => <rect key={i} x={x0} y={8} width={190} height={296} rx="12" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />)}
      {/* sequence */}
      {['Gather ingredients', 'Prepare utensils', 'Make chapati'].map((t, i) => (<g key={t}><rect x={x0s[0] + 20} y={25 + i * 58} width={150} height={36} rx="6" fill="#dbeafe" stroke={BLUE} strokeWidth="2" /><T x={x0s[0] + 95} y={48 + i * 58} s={12} w={600}>{t}</T>{i < 2 && <Arrow x1={x0s[0] + 95} y1={62 + i * 58} x2={x0s[0] + 95} y2={82 + i * 58} />}</g>))}
      <T x={x0s[0] + 95} y={222} s={15} w={800} c={BLUE}>1. Sequence</T>
      <T x={x0s[0] + 95} y={243} s={12} w={500} c={SLATE}>one step after another,</T><T x={x0s[0] + 95} y={260} s={12} w={500} c={SLATE}>top to bottom</T>
      {/* selection */}
      <polygon points={`${x0s[1] + 95},25 ${x0s[1] + 150},65 ${x0s[1] + 95},105 ${x0s[1] + 40},65`} fill="#ede9fe" stroke="#7c3aed" strokeWidth="2" /><T x={x0s[1] + 95} y={69} s={12} w={700}>Sunny?</T>
      <Arrow x1={x0s[1] + 52} y1={80} x2={x0s[1] + 47} y2={142} /><T x={x0s[1] + 28} y={115} s={12} w={800} c={GREEN}>T</T>
      <Arrow x1={x0s[1] + 138} y1={80} x2={x0s[1] + 143} y2={142} /><T x={x0s[1] + 162} y={115} s={12} w={800} c={ROSE}>F</T>
      <rect x={x0s[1] + 8} y={144} width={84} height={40} rx="6" fill="#dcfce7" stroke={GREEN} strokeWidth="2" /><T x={x0s[1] + 50} y={168} s={12} w={600}>Go outside</T>
      <rect x={x0s[1] + 100} y={144} width={84} height={40} rx="6" fill="#ffe4e6" stroke={ROSE} strokeWidth="2" /><T x={x0s[1] + 142} y={168} s={12} w={600}>Stay indoors</T>
      <T x={x0s[1] + 95} y={222} s={15} w={800} c="#7c3aed">2. Selection</T>
      <T x={x0s[1] + 95} y={243} s={12} w={500} c={SLATE}>choose a path using</T><T x={x0s[1] + 95} y={260} s={12} w={500} c={SLATE}>a condition (if-else)</T>
      {/* iteration */}
      <polygon points={`${x0s[2] + 95},25 ${x0s[2] + 150},65 ${x0s[2] + 95},105 ${x0s[2] + 40},65`} fill="#fef3c7" stroke={AMBER} strokeWidth="2" /><T x={x0s[2] + 95} y={69} s={12} w={700}>i ≤ 5 ?</T>
      <Arrow x1={x0s[2] + 95} y1={106} x2={x0s[2] + 95} y2={132} /><T x={x0s[2] + 108} y={122} s={12} w={800} c={GREEN}>T</T>
      <rect x={x0s[2] + 45} y={134} width={100} height={36} rx="6" fill="#dcfce7" stroke={GREEN} strokeWidth="2" /><T x={x0s[2] + 95} y={157} s={12} w={600}>Print "Hello"</T>
      <line x1={x0s[2] + 45} y1={152} x2={x0s[2] + 14} y2={152} stroke={SLATE} strokeWidth="2.5" /><line x1={x0s[2] + 14} y1={152} x2={x0s[2] + 14} y2={65} stroke={SLATE} strokeWidth="2.5" /><Arrow x1={x0s[2] + 14} y1={65} x2={x0s[2] + 40} y2={65} />
      <Arrow x1={x0s[2] + 150} y1={65} x2={x0s[2] + 184} y2={65} color={ROSE} /><T x={x0s[2] + 168} y={55} s={12} w={800} c={ROSE}>F</T>
      <T x={x0s[2] + 95} y={222} s={15} w={800} c={AMBER}>3. Iteration (loop)</T>
      <T x={x0s[2] + 95} y={243} s={12} w={500} c={SLATE}>repeat while the</T><T x={x0s[2] + 95} y={260} s={12} w={500} c={SLATE}>condition is true</T>
      <T x={x0s[2] + 95} y={286} s={11} w={500} c={SLATE}>for loop • while loop</T>
    </Svg>
  );
};

const DataTypes = () => (
  <Svg h={260} label="Common data types">
    {[['String', '"Hello, World!"', 'words, phrases, sentences', '#dbeafe', BLUE], ['Boolean', 'true / false', 'yes or no, on or off', '#dcfce7', GREEN], ['Integer', '1, -3, 42', 'whole numbers', '#fef3c7', AMBER], ['Float', '3.14, -0.001', 'numbers with a decimal point', '#ede9fe', '#7c3aed'], ['Character', "'a', '7', '$'", 'one letter, digit or symbol', '#ffe4e6', ROSE], ['Array', '[1, 2, 3, 4]', 'many values of the same type', '#e2e8f0', SLATE]].map(([t, e, d, f, s], i) => {
      const x = 10 + (i % 3) * 210; const y = 12 + Math.floor(i / 3) * 122;
      return (<g key={t}><rect x={x} y={y} width={200} height={110} rx="12" fill={f} stroke={s} strokeWidth="2" /><T x={x + 100} y={y + 30} s={16} w={800} c={s}>{t}</T><T x={x + 100} y={y + 62} s={15} w={700}>{e}</T><T x={x + 100} y={y + 88} s={12} w={500} c={SLATE}>{d}</T></g>);
    })}
  </Svg>
);

const PdlcCycle = () => {
  const st = ['1. Problem definition', '2. Designing', '3. Coding', '4. Debugging', '5. Testing', '6. Documentation', '7. Maintenance'];
  const cols = [BLUE, '#7c3aed', GREEN, ROSE, AMBER, '#0891b2', SLATE];
  const pts = st.map((_, i) => { const a = (-90 + i * (360 / 7)) * Math.PI / 180; return [320 + 215 * Math.cos(a), 168 + 118 * Math.sin(a)]; });
  return (
    <Svg h={340} label="Program development life cycle">
      <T x={320} y={165} s={26} w={800} c={BLUE}>PDLC</T><T x={320} y={186} s={12} w={500} c={SLATE}>repeats when changes are needed</T>
      {pts.map((p, i) => { const q = pts[(i + 1) % 7]; const t1 = 0.4, t2 = 0.62; return <Arrow key={i} x1={p[0] + (q[0] - p[0]) * t1} y1={p[1] + (q[1] - p[1]) * t1} x2={p[0] + (q[0] - p[0]) * t2} y2={p[1] + (q[1] - p[1]) * t2} color={cols[i]} />; })}
      {pts.map((p, i) => (<g key={i}><rect x={p[0] - 68} y={p[1] - 22} width={136} height={44} rx="22" fill="#fff" stroke={cols[i]} strokeWidth="3" /><T x={p[0]} y={p[1] + 5} s={13} w={700}>{st[i]}</T></g>))}
    </Svg>
  );
};

const ScratchAreas = () => (
  <Svg h={310} label="Key areas of the Scratch screen">
    <T x={75} y={20} s={12} w={700} c={ROSE}>Block palette</T><T x={265} y={20} s={12} w={700} c={BLUE}>Script (coding) area</T><T x={510} y={20} s={12} w={700} c={AMBER}>Stage</T>
    <rect x={10} y={28} width={130} height={262} rx="10" fill="#fff" stroke={ROSE} strokeWidth="3" />
    {[['Motion', '#4c97ff'], ['Looks', '#9966ff'], ['Sound', '#cf63cf'], ['Events', '#ffbf00'], ['Control', '#ffab19'], ['Sensing', '#5cb1d6'], ['Operators', '#59c059'], ['Variables', '#ff8c1a']].map(([n, c], i) => (<g key={n}><circle cx={30} cy={52 + i * 29} r={8} fill={c} /><T x={46} y={57 + i * 29} s={12} w={600} a="start">{n}</T></g>))}
    <rect x={150} y={28} width={240} height={262} rx="10" fill="#fff" stroke={BLUE} strokeWidth="3" />
    <rect x={175} y={60} width={150} height={32} rx="8" fill="#ffbf00" /><T x={250} y={81} s={12} w={700}>when 🏁 clicked</T>
    <rect x={175} y={94} width={150} height={32} rx="8" fill="#4c97ff" /><T x={250} y={115} s={12} w={700} c="#fff">move 10 steps</T>
    <T x={270} y={190} s={12} w={500} c={SLATE}>Drag blocks here and snap</T><T x={270} y={207} s={12} w={500} c={SLATE}>them together</T>
    <rect x={400} y={28} width={230} height={150} rx="10" fill="#f0f9ff" stroke={AMBER} strokeWidth="3" />
    <circle cx={515} cy={105} r={26} fill="#fb923c" /><T x={515} y={112} s={20}>🐱</T><T x={515} y={160} s={12} w={700} c={AMBER}>Sprite on the stage</T>
    <rect x={400} y={188} width={150} height={102} rx="10" fill="#fff" stroke="#7c3aed" strokeWidth="3" /><T x={475} y={225} s={12} w={700} c="#7c3aed">Sprite pane</T><T x={475} y={245} s={11} w={500} c={SLATE}>all your sprites</T>
    <rect x={560} y={188} width={70} height={102} rx="10" fill="#fff" stroke={GREEN} strokeWidth="3" /><T x={595} y={235} s={12} w={700} c={GREEN}>Backdrop</T>
  </Svg>
);

const ScratchBlocks = () => {
  const B = (x: number, y: number, w: number, c: string, t: string, tc = '#fff') => (<g key={t + x + y}><rect x={x} y={y} width={w} height={30} rx="7" fill={c} /><T x={x + w / 2} y={y + 20} s={12} w={700} c={tc}>{t}</T></g>);
  return (
    <Svg h={290} label="Examples of Scratch scripts">
      <T x={110} y={22} s={13} w={800}>Make a sprite move</T>
      {B(20, 35, 180, '#ffbf00', 'when 🏁 clicked', INK)}{B(20, 66, 180, '#4c97ff', 'move 10 steps')}
      <T x={320} y={22} s={13} w={800}>Talking character</T>
      {B(230, 35, 180, '#ffbf00', 'when 🏁 clicked', INK)}{B(230, 66, 180, '#9966ff', 'say Hello! for 2 seconds')}
      <T x={535} y={22} s={13} w={800}>Simple animation</T>
      {B(440, 35, 190, '#ffbf00', 'when 🏁 clicked', INK)}{B(440, 66, 190, '#ffab19', 'repeat 10')}{B(460, 97, 170, '#9966ff', 'next costume')}{B(460, 128, 170, '#ffab19', 'wait 0.5 seconds')}
      <T x={320} y={188} s={13} w={800}>Block colours show the category</T>
      {[['Motion', '#4c97ff'], ['Looks', '#9966ff'], ['Sound', '#cf63cf'], ['Events', '#ffbf00'], ['Control', '#ffab19'], ['Sensing', '#5cb1d6'], ['Operators', '#59c059'], ['Variables', '#ff8c1a']].map(([n, c], i) => (<g key={n}><rect x={10 + (i % 4) * 155} y={202 + Math.floor(i / 4) * 40} width={145} height={32} rx="16" fill={c} /><T x={82 + (i % 4) * 155} y={223 + Math.floor(i / 4) * 40} s={12} w={700} c={n === 'Events' ? INK : '#fff'}>{n}</T></g>))}
    </Svg>
  );
};

const ErrorTypes = () => (
  <Svg h={240} label="Types of programming errors">
    <Tile x={10} y={15} w={200} h={150} lines={['Syntax error', 'breaks the rules', 'of the language', 'missing bracket,', 'misspelt word']} fill="#ffe4e6" stroke={ROSE} />
    <Tile x={220} y={15} w={200} h={150} lines={['Runtime error', 'happens while the', 'program is running', 'division by zero,', 'file not found']} fill="#fef3c7" stroke={AMBER} />
    <Tile x={430} y={15} w={200} h={150} lines={['Logic error', 'no crash but the', 'answer is wrong', 'wrong formula,', 'faulty condition']} fill="#ede9fe" stroke="#7c3aed" />
    <T x={110} y={195} s={12} w={600} c={ROSE}>program will not start</T><T x={320} y={195} s={12} w={600} c={AMBER}>program stops suddenly</T><T x={530} y={195} s={12} w={600} c="#7c3aed">hardest to find</T>
    <T x={320} y={226} s={12} w={500} c={SLATE}>Debugging = finding and fixing these errors (bugs).</T>
  </Svg>
);

const TryExcept = () => (
  <Svg h={260} label="Exception handling with try and except">
    <Tile x={5} y={95} w={140} h={70} lines={['try:', 'run the risky code', 'e.g. 10 / n']} />
    <Arrow x1={147} y1={130} x2={190} y2={130} />
    <polygon points="245,80 300,130 245,180 190,130" fill="#ede9fe" stroke="#7c3aed" strokeWidth="2.5" /><T x={245} y={135} s={13} w={700}>Error?</T>
    <Arrow x1={285} y1={100} x2={345} y2={62} color={ROSE} /><T x={300} y={72} s={12} w={800} c={ROSE}>Yes</T>
    <Arrow x1={285} y1={160} x2={345} y2={198} color={GREEN} /><T x={300} y={195} s={12} w={800} c={GREEN}>No</T>
    <Tile x={347} y={30} w={170} h={64} lines={['except:', 'handle it, show a message']} fill="#ffe4e6" stroke={ROSE} s={13} />
    <Tile x={347} y={166} w={170} h={64} lines={['continue normally', 'use the result']} fill="#dcfce7" stroke={GREEN} s={13} />
    <Arrow x1={519} y1={62} x2={555} y2={110} /><Arrow x1={519} y1={198} x2={555} y2={150} />
    <Tile x={545} y={105} w={90} h={50} lines={['Program', 'keeps running']} fill="#e2e8f0" stroke={SLATE} s={12} />
    <T x={320} y={250} s={12} w={500} c={SLATE}>Without exception handling, the program may crash.</T>
  </Svg>
);

const ReactionGame = () => (
  <Svg h={290} label="Steps of the Scratch reaction game">
    <Tile x={5} y={15} w={135} h={70} lines={['1. Say', 'Wait for the', 'green light']} />
    <Tile x={170} y={15} w={135} h={70} lines={['2. Wait', 'a random time', '(2 to 5 seconds)']} fill="#fef3c7" stroke={AMBER} />
    <Tile x={335} y={15} w={135} h={70} lines={['3. Say Green light!', 'timer starts', '(Game start)']} fill="#dcfce7" stroke={GREEN} s={12} />
    <Tile x={500} y={15} w={135} h={70} lines={['4. Player', 'presses the', 'space key']} fill="#ede9fe" stroke="#7c3aed" />
    <Arrow x1={142} y1={50} x2={168} y2={50} /><Arrow x1={307} y1={50} x2={333} y2={50} /><Arrow x1={472} y1={50} x2={498} y2={50} />
    <Arrow x1={567} y1={87} x2={567} y2={115} />
    <Tile x={470} y={118} w={165} h={64} lines={['5. Reaction time', '= timer − game start']} fill="#dbeafe" s={13} />
    <Arrow x1={468} y1={150} x2={420} y2={150} />
    <polygon points="360,105 420,150 360,195 300,150" fill="#fef3c7" stroke={AMBER} strokeWidth="2.5" /><T x={360} y={154} s={12} w={700}>time &lt; 1 ?</T>
    <Arrow x1={310} y1={132} x2={258} y2={124} color={GREEN} /><T x={290} y={118} s={12} w={800} c={GREEN}>Yes</T>
    <Arrow x1={310} y1={170} x2={258} y2={206} color={ROSE} /><T x={292} y={198} s={12} w={800} c={ROSE}>No</T>
    <Tile x={110} y={102} w={145} h={44} lines={['Say "Great job!"']} fill="#dcfce7" stroke={GREEN} s={13} />
    <Tile x={110} y={184} w={145} h={44} lines={['Say "Try again!"']} fill="#ffe4e6" stroke={ROSE} s={13} />
    <Arrow x1={110} y1={130} x2={62} y2={148} color={SLATE} /><Arrow x1={110} y1={206} x2={62} y2={188} color={SLATE} />
    <Tile x={5} y={150} w={68} h={50} lines={['Reset', 'restart']} fill="#e2e8f0" stroke={SLATE} s={11} />
    <T x={320} y={255} s={12} w={600}>Uses variables, events, a timer, a random number and an if-else condition.</T>
    <T x={320} y={274} s={12} w={500} c={SLATE}>The game can restart after each round.</T>
  </Svg>
);

const CareersHub = () => (
  <Svg h={320} label="Careers in programming">
    {[[105, 36], [105, 156], [105, 276], [535, 36], [535, 156], [535, 276]].map(([x, y], i) => <line key={i} x1={320} y1={156} x2={x} y2={y} stroke={SLATE} strokeWidth="2.5" strokeDasharray="6 5" />)}
    <circle cx="320" cy="156" r="56" fill={BLUE} /><T x={320} y={152} s={15} w={800} c="#fff">Coding</T><T x={320} y={171} s={15} w={800} c="#fff">skills</T>
    <Tile x={10} y={10} w={190} h={52} lines={['Software developer', 'builds apps and systems']} s={13} />
    <Tile x={10} y={130} w={190} h={52} lines={['Game developer', 'designs and programs games']} s={13} fill="#dcfce7" stroke={GREEN} />
    <Tile x={10} y={250} w={190} h={52} lines={['Web developer', 'websites and web apps']} s={13} fill="#fef3c7" stroke={AMBER} />
    <Tile x={440} y={10} w={190} h={52} lines={['Data scientist', 'analyses large data']} s={13} fill="#ede9fe" stroke="#7c3aed" />
    <Tile x={440} y={130} w={190} h={52} lines={['Cybersecurity expert', 'protects systems']} s={13} fill="#ffe4e6" stroke={ROSE} />
    <Tile x={440} y={250} w={190} h={52} lines={['AI and ML engineer', 'smart systems']} s={13} fill="#e2e8f0" stroke={SLATE} />
  </Svg>
);

// ---------- Chapter 4: Computer Programming with C ----------
const Tx = ({ x, y, t, s = 13, w = 600, c = INK, a = 'middle', f = 'inherit' }: { x: number; y: number; t: string; s?: number; w?: number; c?: string; a?: 'start' | 'middle' | 'end'; f?: string }) => (
  <text x={x} y={y} textAnchor={a} fontSize={s} fontWeight={w} fill={c} fontFamily={f}>{t}</text>
);
const MONO = 'Consolas, Menlo, monospace';
const Dia = ({ x, y, w = 150, h = 56, text, fill = '#fef3c7', stroke = AMBER }: { x: number; y: number; w?: number; h?: number; text: string; fill?: string; stroke?: string }) => (
  <g>
    <polygon points={`${x + w / 2},${y} ${x + w},${y + h / 2} ${x + w / 2},${y + h} ${x},${y + h / 2}`} fill={fill} stroke={stroke} strokeWidth="2" />
    <Tx x={x + w / 2} y={y + h / 2 + 5} t={text} s={13} />
  </g>
);

const CCompileFlow = () => (
  <Svg h={190} label="C compile flow: source, compiler, executable, output">
    <Box x={10} y={60} w={120} h={64} text="hello.c" sub="source code" fill="#dcfce7" stroke={GREEN} />
    <Arrow x1={130} y1={92} x2={175} y2={92} />
    <Box x={175} y={60} w={120} h={64} text="Compiler" sub="gcc" />
    <Arrow x1={295} y1={92} x2={340} y2={92} />
    <Box x={340} y={60} w={120} h={64} text="hello.exe" sub="machine code" fill="#fef3c7" stroke={AMBER} />
    <Arrow x1={460} y1={92} x2={505} y2={92} />
    <Box x={505} y={60} w={125} h={64} text="Output" sub="Hello, World!" fill="#e0e7ff" stroke="#6366f1" />
    <Arrow x1={235} y1={124} x2={235} y2={160} color={ROSE} dashed />
    <Tx x={235} y={178} t="Errors? Fix the code and compile again" s={12} c={ROSE} />
    <Tx x={70} y={40} t="1. Write" s={13} c={SLATE} />
    <Tx x={235} y={40} t="2. Compile" s={13} c={SLATE} />
    <Tx x={400} y={40} t="3. Link" s={13} c={SLATE} />
    <Tx x={567} y={40} t="4. Run" s={13} c={SLATE} />
  </Svg>
);

const CAnatomy = () => {
  const rows = [
    ['#include <stdio.h>', 'Header: brings in printf() and scanf()', BLUE],
    ['int main() {', 'main(): the program starts here', GREEN],
    ['    printf("Hi\\n");', 'Statement: does the work, ends with ;', AMBER],
    ['    return 0;', 'Return 0 = finished successfully', ROSE],
    ['}', 'Closing brace ends main()', GREEN],
  ];
  return (
    <Svg h={250} label="Anatomy of a C program">
      <rect x={10} y={10} width={620} height={230} rx={12} fill="#0f172a" />
      {rows.map((r, i) => (
        <g key={i}>
          <Tx x={30} y={55 + i * 40} t={r[0] as string} s={17} c="#e2e8f0" a="start" f={MONO} w={600} />
          <Tx x={610} y={55 + i * 40} t={'← ' + r[1]} s={11} c={r[2] as string} a="end" />
        </g>
      ))}
    </Svg>
  );
};

const VarBox = () => (
  <Svg h={200} label="A variable is a named box in memory">
    {[['int age = 16;', 'age', '16', 20], ['float h = 1.5;', 'h', '1.5', 230], ['char g = \'A\';', 'g', 'A', 440]].map((v, i) => (
      <g key={i}>
        <Tx x={(v[3] as number) + 85} y={30} t={v[0] as string} s={15} f={MONO} />
        <rect x={(v[3] as number) + 10} y={60} width={150} height={70} rx={10} fill={LIGHT} stroke={BLUE} strokeWidth={2} />
        <Tx x={(v[3] as number) + 85} y={105} t={v[2] as string} s={28} c={BLUE} w={800} />
        <Tx x={(v[3] as number) + 85} y={155} t={'name: ' + v[1]} s={13} c={GREEN} />
        <Tx x={(v[3] as number) + 85} y={175} t={['4 bytes', '4 bytes', '1 byte'][i]} s={12} c={SLATE} w={500} />
      </g>
    ))}
  </Svg>
);

const ScopeLevels = () => (
  <Svg h={250} label="Global, function and block scope">
    <rect x={10} y={10} width={620} height={230} rx={14} fill="#dbeafe" stroke={BLUE} strokeWidth={2} />
    <Tx x={30} y={34} t="GLOBAL scope: declared outside functions - everyone can use it" s={13} c={BLUE} a="start" />
    <rect x={40} y={50} width={560} height={170} rx={12} fill="#dcfce7" stroke={GREEN} strokeWidth={2} />
    <Tx x={60} y={74} t="FUNCTION scope: inside main() - only this function can use it" s={13} c={GREEN} a="start" />
    <rect x={80} y={90} width={480} height={110} rx={10} fill="#fef3c7" stroke={AMBER} strokeWidth={2} />
    <Tx x={100} y={114} t="BLOCK scope: inside { } of an if or loop" s={13} c="#b45309" a="start" />
    <Tx x={100} y={150} t="int i;  ← lives only inside this block" s={15} f={MONO} a="start" />
    <Tx x={100} y={178} t="When the block ends, i disappears." s={12} c={SLATE} a="start" w={500} />
  </Svg>
);

const DataTypeBoxes = () => {
  const t = [['int', '4 bytes', '25, -7', '%d', BLUE], ['float', '4 bytes', '3.14', '%f', GREEN], ['double', '8 bytes', '3.14159265', '%lf', AMBER], ['char', '1 byte', "'A'", '%c', ROSE]];
  return (
    <Svg h={190} label="Basic data types in C">
      {t.map((d, i) => (
        <g key={i}>
          <rect x={12 + i * 157} y={15} width={145} height={160} rx={12} fill="#fff" stroke={d[4] as string} strokeWidth={3} />
          <rect x={12 + i * 157} y={15} width={145} height={40} rx={12} fill={d[4] as string} />
          <Tx x={84 + i * 157} y={42} t={d[0] as string} s={20} c="#fff" w={800} f={MONO} />
          <Tx x={84 + i * 157} y={85} t={d[1] as string} s={14} c={SLATE} />
          <Tx x={84 + i * 157} y={115} t={'e.g. ' + d[2]} s={14} f={MONO} />
          <Tx x={84 + i * 157} y={150} t={'print: ' + d[3]} s={15} c={d[4] as string} f={MONO} />
        </g>
      ))}
    </Svg>
  );
};

const PrecedenceLadder = () => {
  const r = [['( )', 'Brackets first'], ['++  --  !', 'Unary'], ['*  /  %', 'Multiply, divide, remainder'], ['+  -', 'Add, subtract'], ['<  >  <=  >=  ==  !=', 'Compare'], ['&&', 'AND'], ['||', 'OR'], ['=  +=  -=', 'Assignment (last)']];
  return (
    <Svg h={330} label="Operator precedence ladder">
      {r.map((x, i) => (
        <g key={i}>
          <rect x={60 + i * 12} y={10 + i * 39} width={440 - i * 12} height={34} rx={8} fill={i < 3 ? '#dbeafe' : i < 5 ? '#dcfce7' : '#fef3c7'} stroke={i < 3 ? BLUE : i < 5 ? GREEN : AMBER} strokeWidth={2} />
          <Tx x={76 + i * 12} y={33 + i * 39} t={x[0]} s={15} f={MONO} a="start" />
          <Tx x={490} y={33 + i * 39} t={x[1]} s={12} c={SLATE} a="end" w={500} />
        </g>
      ))}
      <Tx x={560} y={40} t="HIGH" s={13} c={ROSE} />
      <Arrow x1={570} y1={55} x2={570} y2={290} color={ROSE} />
      <Tx x={560} y={315} t="LOW" s={13} c={SLATE} />
    </Svg>
  );
};

const IfFlow = () => (
  <Svg h={260} label="if-else flowchart">
    <Box x={245} y={5} w={150} h={36} text="Start" fill="#dcfce7" stroke={GREEN} />
    <Arrow x1={320} y1={41} x2={320} y2={70} />
    <Dia x={235} y={70} w={170} h={70} text="condition?" />
    <Arrow x1={235} y1={105} x2={130} y2={105} color={GREEN} />
    <Tx x={185} y={95} t="TRUE" s={12} c={GREEN} />
    <Arrow x1={405} y1={105} x2={510} y2={105} color={ROSE} />
    <Tx x={455} y={95} t="FALSE" s={12} c={ROSE} />
    <Box x={30} y={80} w={100} h={50} text="if block" fill="#dcfce7" stroke={GREEN} />
    <Box x={510} y={80} w={100} h={50} text="else block" fill="#ffe4e6" stroke={ROSE} />
    <Arrow x1={80} y1={130} x2={80} y2={185} />
    <Arrow x1={560} y1={130} x2={560} y2={185} />
    <Line3 />
    <Arrow x1={320} y1={185} x2={320} y2={205} />
    <Box x={245} y={205} w={150} h={40} text="Continue" />
  </Svg>
);
const Line3 = () => (<g><line x1={80} y1={185} x2={560} y2={185} stroke={SLATE} strokeWidth={2.5} /></g>);

const LadderFlow = () => {
  const c = [['marks ≥ 80?', 'A'], ['marks ≥ 60?', 'B'], ['marks ≥ 40?', 'C']];
  return (
    <Svg h={330} label="else-if ladder">
      {c.map((x, i) => (
        <g key={i}>
          <Dia x={30} y={10 + i * 85} w={170} h={64} text={x[0]} />
          <Arrow x1={200} y1={42 + i * 85} x2={290} y2={42 + i * 85} color={GREEN} />
          <Tx x={245} y={34 + i * 85} t="yes" s={12} c={GREEN} />
          <Box x={290} y={22 + i * 85} w={150} h={40} text={'Grade ' + x[1]} fill="#dcfce7" stroke={GREEN} />
          <Arrow x1={115} y1={74 + i * 85} x2={115} y2={(i === 2 ? 280 : 95 + i * 85)} color={ROSE} />
          <Tx x={135} y={90 + i * 85} t="no" s={12} c={ROSE} />
        </g>
      ))}
      <Box x={40} y={280} w={150} h={40} text="else: Grade D" fill="#ffe4e6" stroke={ROSE} />
    </Svg>
  );
};

const LoopBase = ({ kind }: { kind: 'while' | 'for' | 'do' }) => {
  const top = kind !== 'do';
  return (
    <Svg h={270} label={kind + ' loop flowchart'}>
      {kind === 'for' && <Box x={235} y={5} w={170} h={36} text="i = 1  (start)" fill="#dcfce7" stroke={GREEN} />}
      {kind === 'while' && <Box x={235} y={5} w={170} h={36} text="Set up variable" fill="#dcfce7" stroke={GREEN} />}
      {kind === 'do' && <Box x={235} y={5} w={170} h={36} text="Start" fill="#dcfce7" stroke={GREEN} />}
      <Arrow x1={320} y1={41} x2={320} y2={65} />
      {top ? (
        <>
          <Dia x={235} y={65} w={170} h={64} text={kind === 'for' ? 'i <= 5 ?' : 'condition?'} />
          <Arrow x1={320} y1={129} x2={320} y2={158} color={GREEN} />
          <Tx x={345} y={150} t="true" s={12} c={GREEN} />
          <Box x={235} y={158} w={170} h={40} text="Loop body" />
          <Arrow x1={320} y1={198} x2={320} y2={222} />
          <Box x={235} y={222} w={170} h={36} text={kind === 'for' ? 'i++' : 'Change variable'} fill="#fef3c7" stroke={AMBER} />
          <line x1={235} y1={240} x2={150} y2={240} stroke={SLATE} strokeWidth={2.5} />
          <line x1={150} y1={240} x2={150} y2={97} stroke={SLATE} strokeWidth={2.5} />
          <Arrow x1={150} y1={97} x2={235} y2={97} />
          <Arrow x1={405} y1={97} x2={520} y2={97} color={ROSE} />
          <Tx x={460} y={88} t="false" s={12} c={ROSE} />
          <Box x={520} y={77} w={110} h={40} text="Exit loop" fill="#ffe4e6" stroke={ROSE} />
        </>
      ) : (
        <>
          <Box x={235} y={65} w={170} h={40} text="Loop body (runs 1st!)" />
          <Arrow x1={320} y1={105} x2={320} y2={130} />
          <Dia x={235} y={130} w={170} h={64} text="condition?" />
          <line x1={235} y1={162} x2={150} y2={162} stroke={GREEN} strokeWidth={2.5} />
          <line x1={150} y1={162} x2={150} y2={85} stroke={GREEN} strokeWidth={2.5} />
          <Arrow x1={150} y1={85} x2={235} y2={85} color={GREEN} />
          <Tx x={190} y={152} t="true" s={12} c={GREEN} />
          <Arrow x1={320} y1={194} x2={320} y2={222} color={ROSE} />
          <Tx x={345} y={214} t="false" s={12} c={ROSE} />
          <Box x={235} y={222} w={170} h={36} text="Exit loop" fill="#ffe4e6" stroke={ROSE} />
        </>
      )}
    </Svg>
  );
};
const WhileFlow = () => <LoopBase kind="while" />;
const ForFlow = () => <LoopBase kind="for" />;
const DoWhileFlow = () => <LoopBase kind="do" />;

const FuncFlow = () => (
  <Svg h={200} label="Calling a function">
    <rect x={10} y={20} width={250} height={150} rx={12} fill="#dbeafe" stroke={BLUE} strokeWidth={2} />
    <Tx x={135} y={44} t="main()" s={16} c={BLUE} f={MONO} />
    <Tx x={30} y={85} t="int r = add(3, 4);" s={15} f={MONO} a="start" />
    <Tx x={30} y={125} t={'printf("%d", r);'} s={15} f={MONO} a="start" />
    <rect x={380} y={20} width={250} height={150} rx={12} fill="#dcfce7" stroke={GREEN} strokeWidth={2} />
    <Tx x={505} y={44} t="add(int a, int b)" s={16} c={GREEN} f={MONO} />
    <Tx x={400} y={90} t="int s = a + b;" s={15} f={MONO} a="start" />
    <Tx x={400} y={125} t="return s;" s={15} f={MONO} a="start" />
    <Arrow x1={262} y1={80} x2={378} y2={80} color={AMBER} />
    <Tx x={320} y={68} t="3, 4" s={13} c="#b45309" />
    <Arrow x1={378} y1={120} x2={262} y2={120} color={ROSE} />
    <Tx x={320} y={140} t="returns 7" s={13} c={ROSE} />
    <Tx x={320} y={192} t="Arguments go in, the result comes back" s={12} c={SLATE} w={500} />
  </Svg>
);

const CallByValueRef = () => (
  <Svg h={260} label="Call by value compared with call by reference">
    <Tx x={160} y={22} t="Call by VALUE" s={16} c={BLUE} />
    <Tx x={480} y={22} t="Call by REFERENCE" s={16} c={GREEN} />
    <line x1={320} y1={10} x2={320} y2={250} stroke={SLATE} strokeDasharray="5 5" />
    <rect x={20} y={40} width={110} height={60} rx={8} fill={LIGHT} stroke={BLUE} strokeWidth={2} />
    <Tx x={75} y={65} t="x = 5" s={16} f={MONO} /><Tx x={75} y={88} t="(original)" s={11} c={SLATE} w={500} />
    <rect x={190} y={40} width={110} height={60} rx={8} fill="#fef3c7" stroke={AMBER} strokeWidth={2} />
    <Tx x={245} y={65} t="a = 5" s={16} f={MONO} /><Tx x={245} y={88} t="(a COPY)" s={11} c={SLATE} w={500} />
    <Arrow x1={130} y1={70} x2={190} y2={70} />
    <Tx x={160} y={140} t="Function changes the copy only" s={12} c={ROSE} />
    <Tx x={160} y={160} t="x is still 5" s={14} f={MONO} />
    <rect x={340} y={40} width={110} height={60} rx={8} fill="#dcfce7" stroke={GREEN} strokeWidth={2} />
    <Tx x={395} y={65} t="x = 5" s={16} f={MONO} /><Tx x={395} y={88} t="address 100" s={11} c={SLATE} w={500} />
    <rect x={510} y={40} width={110} height={60} rx={8} fill="#fef3c7" stroke={AMBER} strokeWidth={2} />
    <Tx x={565} y={65} t="p = 100" s={16} f={MONO} /><Tx x={565} y={88} t="(address)" s={11} c={SLATE} w={500} />
    <Arrow x1={510} y1={70} x2={450} y2={70} />
    <Tx x={480} y={140} t="Function goes to the address" s={12} c={GREEN} />
    <Tx x={480} y={160} t="x really changes" s={14} f={MONO} />
    <Tx x={160} y={215} t="swap(x, y)  → no change" s={14} f={MONO} c={ROSE} />
    <Tx x={480} y={215} t="swap(&x, &y) → swapped" s={14} f={MONO} c={GREEN} />
  </Svg>
);

const ArrayBoxes = () => (
  <Svg h={190} label="An array is a row of boxes with indexes from 0">
    <Tx x={320} y={24} t="int marks[5] = {70, 85, 60, 90, 75};" s={16} f={MONO} />
    {[70, 85, 60, 90, 75].map((v, i) => (
      <g key={i}>
        <rect x={50 + i * 110} y={55} width={100} height={60} rx={6} fill={i === 3 ? '#fef3c7' : LIGHT} stroke={i === 3 ? AMBER : BLUE} strokeWidth={2} />
        <Tx x={100 + i * 110} y={95} t={String(v)} s={26} c={BLUE} w={800} />
        <Tx x={100 + i * 110} y={140} t={'marks[' + i + ']'} s={13} f={MONO} c={GREEN} />
        <Tx x={100 + i * 110} y={162} t={'index ' + i} s={11} c={SLATE} w={500} />
      </g>
    ))}
    <Tx x={320} y={185} t="First index is 0, last index is size − 1 = 4" s={12} c={ROSE} />
  </Svg>
);

const MatrixGrid = () => (
  <Svg h={230} label="A 2D array is a table of rows and columns">
    <Tx x={320} y={22} t="int m[2][3] = { {1,2,3}, {4,5,6} };" s={15} f={MONO} />
    {['col 0', 'col 1', 'col 2'].map((c, j) => <Tx key={c} x={230 + j * 80} y={55} t={c} s={12} c={SLATE} />)}
    {[0, 1].map(i => (
      <g key={i}>
        <Tx x={150} y={96 + i * 60} t={'row ' + i} s={12} c={SLATE} />
        {[0, 1, 2].map(j => (
          <g key={j}>
            <rect x={195 + j * 80} y={65 + i * 60} width={70} height={50} fill={LIGHT} stroke={BLUE} strokeWidth={2} />
            <Tx x={230 + j * 80} y={97 + i * 60} t={String(i * 3 + j + 1)} s={22} c={BLUE} w={800} />
          </g>
        ))}
      </g>
    ))}
    <Tx x={320} y={205} t="m[1][2] is row 1, column 2 → 6" s={14} f={MONO} c={GREEN} />
  </Svg>
);

const StringNull = () => (
  <Svg h={170} label="A string is characters ending with null">
    <Tx x={320} y={22} t={'char word[6] = "Hello";'} s={16} f={MONO} />
    {['H', 'e', 'l', 'l', 'o', '\\0'].map((c, i) => (
      <g key={i}>
        <rect x={70 + i * 85} y={45} width={75} height={55} rx={6} fill={i === 5 ? '#ffe4e6' : LIGHT} stroke={i === 5 ? ROSE : BLUE} strokeWidth={2} />
        <Tx x={107 + i * 85} y={82} t={c} s={26} c={i === 5 ? ROSE : BLUE} w={800} f={MONO} />
        <Tx x={107 + i * 85} y={125} t={'[' + i + ']'} s={13} c={SLATE} f={MONO} />
      </g>
    ))}
    <Tx x={320} y={158} t={'The last box holds \\0 (null) - it marks the end of the string'} s={12} c={ROSE} />
  </Svg>
);

const FileFlow = () => (
  <Svg h={190} label="File handling steps">
    <Box x={10} y={60} w={130} h={60} text="fopen()" sub="open the file" fill="#dcfce7" stroke={GREEN} />
    <Arrow x1={140} y1={90} x2={180} y2={90} />
    <Box x={180} y={60} w={130} h={60} text="Check NULL" sub="did it open?" fill="#fef3c7" stroke={AMBER} />
    <Arrow x1={310} y1={90} x2={350} y2={90} />
    <Box x={350} y={60} w={140} h={60} text="Read / Write" sub="fprintf, fscanf, fgets" />
    <Arrow x1={490} y1={90} x2={520} y2={90} />
    <Box x={520} y={60} w={110} h={60} text="fclose()" sub="save and close" fill="#ffe4e6" stroke={ROSE} />
    <Tx x={320} y={160} t={'Modes:  "r" read    "w" write (erases)    "a" append (adds at the end)'} s={13} f={MONO} />
  </Svg>
);

const CErrors = () => {
  const e = [['Syntax error', 'Rule broken', 'missing ;', 'Compiler shows it', ROSE], ['Logical error', 'Wrong idea', 'a - b instead of a + b', 'Wrong answer', AMBER], ['Runtime error', 'Crash while running', '10 / 0', 'Program stops', BLUE]];
  return (
    <Svg h={200} label="Three kinds of errors in C">
      {e.map((x, i) => (
        <g key={i}>
          <rect x={10 + i * 210} y={10} width={200} height={180} rx={12} fill="#fff" stroke={x[4] as string} strokeWidth={3} />
          <rect x={10 + i * 210} y={10} width={200} height={40} rx={12} fill={x[4] as string} />
          <Tx x={110 + i * 210} y={37} t={x[0] as string} s={16} c="#fff" w={800} />
          <Tx x={110 + i * 210} y={80} t={x[1] as string} s={14} />
          <Tx x={110 + i * 210} y={115} t={x[2] as string} s={13} f={MONO} c={x[4] as string} />
          <Tx x={110 + i * 210} y={160} t={x[3] as string} s={13} c={SLATE} />
        </g>
      ))}
    </Svg>
  );
};


// ---------- Chapter 5: Python diagrams ----------
const PyRunFlow = () => (
  <Svg h={176} label="How Python runs a program line by line">
    <Box x={10} y={50} w={120} h={64} text="jambo.py" sub="source code" fill="#dcfce7" stroke={GREEN} />
    <Arrow x1={130} y1={82} x2={180} y2={82} />
    <Box x={180} y={50} w={130} h={64} text="Interpreter" sub="reads 1 line" />
    <Arrow x1={310} y1={82} x2={360} y2={82} />
    <Box x={360} y={50} w={120} h={64} text="Computer" sub="does the work" fill="#fef3c7" stroke={AMBER} />
    <Arrow x1={480} y1={82} x2={520} y2={82} />
    <Box x={520} y={50} w={110} h={64} text="Output" sub="on the screen" fill="#e0e7ff" stroke="#6366f1" />
    <Tx x={320} y={160} t="Next line: the interpreter repeats until the program ends" s={12} c={SLATE} />
    <Tx x={70} y={36} t="1. Write" s={13} c={SLATE} />
    <Tx x={245} y={36} t="2. Interpret" s={13} c={SLATE} />
    <Tx x={420} y={36} t="3. Execute" s={13} c={SLATE} />
    <Tx x={575} y={36} t="4. Show" s={13} c={SLATE} />
  </Svg>
);

const PyIndent = () => {
  const good = ['def greet():', '    print("Habari!")', '    print("Karibu!")', 'greet()'];
  const bad = ['def greet():', 'print("Habari!")', '    print("Karibu!")', 'greet()'];
  const Panel = ({ x, lines, ok }: { x: number; lines: string[]; ok: boolean }) => (
    <g>
      <rect x={x} y={44} width={300} height={150} rx={12} fill="#0f172a" stroke={ok ? GREEN : ROSE} strokeWidth={3} />
      {lines.map((l, i) => <text key={i} x={x + 16} y={80 + i * 30} fontSize={15} fontFamily={MONO} fill={ok ? '#e2e8f0' : (i === 1 ? '#fda4af' : '#e2e8f0')} xmlSpace="preserve" style={{ whiteSpace: 'pre' }}>{l}</text>)}
      {ok && <rect x={x + 10} y={90} width={34} height={56} rx={4} fill="none" stroke={AMBER} strokeWidth={2} strokeDasharray="4 3" />}
      <Tx x={x + 150} y={30} t={ok ? 'Correct: 4 spaces' : 'Wrong: no indentation'} s={14} c={ok ? GREEN : ROSE} />
    </g>
  );
  return (
    <Svg h={250} label="Correct and incorrect indentation in Python">
      <Panel x={10} lines={good} ok />
      <Panel x={330} lines={bad} ok={false} />
      <Tx x={160} y={222} t="Inside the function: moved right" s={12} c={SLATE} />
      <Tx x={480} y={222} t="IndentationError" s={13} c={ROSE} />
      <Tx x={320} y={242} t="Lines that belong together use the same indentation" s={12} c={SLATE} />
    </Svg>
  );
};

const PyVarLabels = () => (
  <Svg h={230} label="Variables are names that point to values">
    <Tile x={30} y={30} w={130} h={44} lines={['name']} fill="#dcfce7" stroke={GREEN} />
    <Tile x={30} y={95} w={130} h={44} lines={['age']} fill="#dcfce7" stroke={GREEN} />
    <Tile x={30} y={160} w={130} h={44} lines={['height']} fill="#dcfce7" stroke={GREEN} />
    <Arrow x1={160} y1={52} x2={250} y2={52} />
    <Arrow x1={160} y1={117} x2={250} y2={117} />
    <Arrow x1={160} y1={182} x2={250} y2={182} />
    <Tile x={250} y={30} w={170} h={44} lines={['"Mwandanji"', 'str']} />
    <Tile x={250} y={95} w={170} h={44} lines={['17', 'int']} />
    <Tile x={250} y={160} w={170} h={44} lines={['5.8', 'float']} />
    <Tx x={530} y={70} t="age = 18" s={15} f={MONO} />
    <Arrow x1={500} y1={90} x2={430} y2={112} color={AMBER} dashed />
    <Tx x={530} y={125} t="the label moves" s={12} c={AMBER} />
    <Tx x={530} y={141} t="to a new value" s={12} c={AMBER} />
  </Svg>
);

const PyTypes = () => {
  const t = [
    ['int', 'whole numbers', '10, -3, 0', BLUE, LIGHT],
    ['float', 'decimal numbers', '3.14, -0.5', GREEN, '#dcfce7'],
    ['str', 'text in quotes', '"Jambo"', AMBER, '#fef3c7'],
    ['bool', 'True or False', 'True, False', ROSE, '#ffe4e6'],
  ];
  return (
    <Svg h={190} label="Basic Python data types">
      {t.map((r, i) => (
        <g key={i}>
          <rect x={12 + i * 157} y={20} width={148} height={150} rx={14} fill={r[4]} stroke={r[3]} strokeWidth={2} />
          <Tx x={86 + i * 157} y={62} t={r[0]} s={26} w={800} c={r[3]} f={MONO} />
          <Tx x={86 + i * 157} y={96} t={r[1]} s={13} />
          <Tx x={86 + i * 157} y={132} t={r[2]} s={14} f={MONO} c={SLATE} />
        </g>
      ))}
    </Svg>
  );
};

const PyPrecedence = () => {
  const r = [
    ['1', '( )', 'Brackets', BLUE],
    ['2', '**', 'Power', GREEN],
    ['3', '*  /  //  %', 'Multiply, divide', AMBER],
    ['4', '+  -', 'Add, subtract', ROSE],
    ['5', '<  >  ==  !=', 'Comparison', SLATE],
    ['6', 'not  and  or', 'Logical', '#6366f1'],
  ];
  return (
    <Svg h={260} label="Order of operations in Python">
      {r.map((x, i) => (
        <g key={i}>
          <rect x={20 + i * 12} y={12 + i * 40} width={440 - i * 12} height={34} rx={8} fill="#fff" stroke={x[3]} strokeWidth={2} />
          <circle cx={40 + i * 12} cy={29 + i * 40} r={11} fill={x[3]} />
          <Tx x={40 + i * 12} y={34 + i * 40} t={x[0]} s={12} c="#fff" />
          <Tx x={130 + i * 12} y={34 + i * 40} t={x[1]} s={14} f={MONO} />
          <Tx x={330 + i * 12} y={34 + i * 40} t={x[2]} s={13} c={SLATE} />
        </g>
      ))}
      <Tx x={550} y={30} t="highest" s={12} c={GREEN} />
      <Tx x={550} y={46} t="priority" s={12} c={GREEN} />
      <Arrow x1={550} y1={56} x2={550} y2={210} color={SLATE} />
      <Tx x={550} y={232} t="lowest" s={12} c={ROSE} />
      <Tx x={550} y={248} t="priority" s={12} c={ROSE} />
    </Svg>
  );
};

const PyRange = () => {
  const rows = [
    ['range(5)', [0, 1, 2, 3, 4]],
    ['range(1, 5)', [1, 2, 3, 4]],
    ['range(1, 10, 2)', [1, 3, 5, 7, 9]],
    ['range(10, 0, -2)', [10, 8, 6, 4, 2]],
  ] as [string, number[]][];
  return (
    <Svg h={250} label="What range() produces">
      {rows.map((r, i) => (
        <g key={i}>
          <Tx x={14} y={44 + i * 52} t={r[0]} s={14} f={MONO} a="start" w={700} />
          {r[1].map((n, j) => <Tile key={j} x={230 + j * 62} y={20 + i * 52} w={52} h={36} lines={[String(n)]} fill={i % 2 ? '#dcfce7' : LIGHT} stroke={i % 2 ? GREEN : BLUE} s={15} />)}
        </g>
      ))}
      <Tx x={320} y={244} t="The stop number is never included" s={12} c={ROSE} />
    </Svg>
  );
};

const PyFuncFlow = () => (
  <Svg h={210} label="Calling a function with arguments and getting a result">
    <Box x={10} y={60} w={140} h={70} text="the call" sub="add_numbers(5, 3)" fill="#dcfce7" stroke={GREEN} />
    <Arrow x1={150} y1={95} x2={215} y2={95} />
    <Tx x={182} y={82} t="5, 3" s={12} c={AMBER} />
    <rect x={215} y={30} width={210} height={130} rx={14} fill="#f8fafc" stroke={BLUE} strokeWidth={2} />
    <Tx x={320} y={52} t="def add_numbers(a, b):" s={13} f={MONO} a="middle" />
    <Tx x={320} y={96} t="a = 5,  b = 3" s={14} f={MONO} c={AMBER} />
    <Tx x={320} y={132} t="return a + b" s={14} f={MONO} />
    <Arrow x1={425} y1={95} x2={490} y2={95} />
    <Tx x={457} y={82} t="8" s={13} c={GREEN} />
    <Box x={490} y={60} w={140} h={70} text="result = 8" sub="stored value" fill="#fef3c7" stroke={AMBER} />
    <Tx x={320} y={190} t="Arguments go in, the function works, return sends the answer back" s={12} c={SLATE} />
  </Svg>
);

const PyListIndex = () => {
  const items = ['Victoria', 'Tanganyika', 'Nyasa', 'Rukwa'];
  return (
    <Svg h={214} label="A Python list with positive and negative indexes">
      <Tx x={14} y={26} t={'lakes = ["Victoria", "Tanganyika", "Nyasa", "Rukwa"]'} s={14} f={MONO} a="start" />
      {items.map((s, i) => (
        <g key={i}>
          <Tile x={20 + i * 152} y={60} w={142} h={50} lines={[s]} fill={LIGHT} stroke={BLUE} s={14} />
          <Tx x={91 + i * 152} y={132} t={String(i)} s={16} c={GREEN} w={800} />
          <Tx x={91 + i * 152} y={166} t={String(i - 4)} s={16} c={ROSE} w={800} />
        </g>
      ))}
      <Tx x={14} y={192} t="green: index from the left (starts at 0)" s={11} c={GREEN} a="start" />
      <Tx x={626} y={192} t="red: index from the right (starts at -1)" s={11} c={ROSE} a="end" />
    </Svg>
  );
};

const PyStringIndex = () => {
  const s = 'Ambon1';
  return (
    <Svg h={200} label="Indexes of the string Ambon1">
      <Tx x={320} y={26} t={'text = "Ambon1"'} s={15} f={MONO} />
      {s.split('').map((c, i) => (
        <g key={i}>
          <rect x={65 + i * 85} y={44} width={75} height={56} rx={10} fill={LIGHT} stroke={BLUE} strokeWidth={2} />
          <Tx x={102 + i * 85} y={82} t={c} s={26} f={MONO} w={800} />
          <Tx x={102 + i * 85} y={126} t={String(i)} s={16} c={GREEN} w={800} />
          <Tx x={102 + i * 85} y={160} t={String(i - 6)} s={16} c={ROSE} w={800} />
        </g>
      ))}
      <Tx x={14} y={192} t="green: index from the left (starts at 0)" s={11} c={GREEN} a="start" />
      <Tx x={626} y={192} t="red: index from the right (starts at -1)" s={11} c={ROSE} a="end" />
    </Svg>
  );
};

const PyDict = () => {
  const d = [['"name"', '"Asha"'], ['"age"', '16'], ['"form"', '2']];
  return (
    <Svg h={246} label="A dictionary stores key and value pairs">
      <Tx x={320} y={26} t={'student = {"name": "Asha", "age": 16, "form": 2}'} s={14} f={MONO} />
      <Tx x={150} y={62} t="KEY" s={13} c={GREEN} w={800} />
      <Tx x={450} y={62} t="VALUE" s={13} c={AMBER} w={800} />
      {d.map((r, i) => (
        <g key={i}>
          <Tile x={60} y={72 + i * 50} w={180} h={40} lines={[r[0]]} fill="#dcfce7" stroke={GREEN} s={15} />
          <Arrow x1={240} y1={92 + i * 50} x2={360} y2={92 + i * 50} />
          <Tile x={360} y={72 + i * 50} w={180} h={40} lines={[r[1]]} fill="#fef3c7" stroke={AMBER} s={15} />
        </g>
      ))}
      <Tx x={320} y={238} t={'student["age"] gives 16'} s={13} f={MONO} c={SLATE} />
    </Svg>
  );
};

const PyFileFlow = () => (
  <Svg h={190} label="Open, read or write, then close a file">
    <Box x={10} y={55} w={130} h={64} text="open()" sub="choose a mode" fill="#dcfce7" stroke={GREEN} />
    <Box x={195} y={20} w={140} h={50} text="read()" sub="mode r" />
    <Box x={195} y={104} w={140} h={50} text="write()" sub="mode w or a" fill="#fef3c7" stroke={AMBER} />
    <Arrow x1={140} y1={75} x2={195} y2={50} />
    <Arrow x1={140} y1={100} x2={195} y2={128} />
    <Arrow x1={335} y1={45} x2={400} y2={80} />
    <Arrow x1={335} y1={129} x2={400} y2={95} />
    <Box x={400} y={55} w={130} h={64} text="close()" sub="saves the data" fill="#e0e7ff" stroke="#6366f1" />
    <Arrow x1={530} y1={87} x2={575} y2={87} />
    <Tile x={575} y={63} w={58} h={48} lines={['.txt']} fill="#f1f5f9" stroke={SLATE} />
    <Tx x={320} y={178} t="with open(...) as f: closes the file for you" s={12} c={SLATE} />
  </Svg>
);

const PyTryFlow = () => (
  <Svg h={250} label="try and except flow">
    <Box x={20} y={90} w={110} h={56} text="try:" sub="risky code" fill="#dcfce7" stroke={GREEN} />
    <Arrow x1={130} y1={118} x2={190} y2={118} />
    <Dia x={190} y={86} w={140} h={64} text="Error?" />
    <Arrow x1={330} y1={118} x2={400} y2={50} color={GREEN} />
    <Tx x={385} y={92} t="No" s={13} c={GREEN} />
    <Box x={400} y={22} w={130} h={56} text="else:" sub="all went well" fill="#dcfce7" stroke={GREEN} />
    <Arrow x1={330} y1={118} x2={400} y2={188} color={ROSE} />
    <Tx x={385} y={160} t="Yes" s={13} c={ROSE} />
    <Box x={400} y={160} w={130} h={56} text="except:" sub="handle error" fill="#ffe4e6" stroke={ROSE} />
    <Arrow x1={530} y1={50} x2={575} y2={118} />
    <Arrow x1={530} y1={188} x2={575} y2={125} />
    <Box x={555} y={95} w={80} h={48} text="finally" sub="always" fill="#fef3c7" stroke={AMBER} />
    <Tx x={320} y={240} t="The program continues after finally: it does not crash" s={12} c={SLATE} />
  </Svg>
);

const PyErrors = () => {
  const e = [
    ['Syntax error', 'print("Hi"', 'Python cannot start', ROSE, '#ffe4e6'],
    ['Runtime error', '5 / 0', 'Stops while running', AMBER, '#fef3c7'],
    ['Logic error', 'a + b / 2', 'Runs, wrong answer', BLUE, LIGHT],
  ];
  return (
    <Svg h={190} label="Three kinds of errors">
      {e.map((r, i) => (
        <g key={i}>
          <rect x={10 + i * 210} y={16} width={200} height={158} rx={14} fill={r[4]} stroke={r[3]} strokeWidth={2} />
          <Tx x={110 + i * 210} y={46} t={r[0]} s={16} w={800} c={r[3]} />
          <rect x={26 + i * 210} y={62} width={168} height={36} rx={8} fill="#0f172a" />
          <Tx x={110 + i * 210} y={85} t={r[1]} s={14} f={MONO} c="#e2e8f0" />
          <Tx x={110 + i * 210} y={132} t={r[2]} s={13} />
          <Tx x={110 + i * 210} y={154} t={['Fix the grammar', 'Handle with try', 'Test and check'][i]} s={12} c={SLATE} />
        </g>
      ))}
    </Svg>
  );
};

const PyModules = () => (
  <Svg h={220} label="Importing modules into a program">
    <Box x={10} y={80} w={150} h={64} text="your program" sub="main.py" fill="#dcfce7" stroke={GREEN} />
    <Tile x={300} y={14} w={150} h={52} lines={['math', 'sqrt, pi, pow']} />
    <Tile x={300} y={84} w={150} h={52} lines={['random', 'randint, choice']} fill="#fef3c7" stroke={AMBER} />
    <Tile x={300} y={154} w={150} h={52} lines={['time', 'sleep']} fill="#e0e7ff" stroke="#6366f1" />
    <Arrow x1={160} y1={100} x2={300} y2={42} />
    <Arrow x1={160} y1={112} x2={300} y2={110} />
    <Arrow x1={160} y1={124} x2={300} y2={180} />
    <Tx x={540} y={34} t="import math" s={11} f={MONO} c={SLATE} /><Tx x={540} y={52} t="math.sqrt(16)" s={13} f={MONO} />
    <Tx x={540} y={104} t="import random" s={11} f={MONO} c={SLATE} /><Tx x={540} y={122} t="random.randint(1, 6)" s={13} f={MONO} />
    <Tx x={540} y={174} t="import time" s={11} f={MONO} c={SLATE} /><Tx x={540} y={192} t="time.sleep(2)" s={13} f={MONO} />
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
  'dns-flow': DnsFlow,
  'client-server': ClientServer,
  'browser-parts': BrowserParts,
  'search-engine-work': SearchEngineWork,
  'pros-cons': ProsCons,
  'ip-mac': IpMac,
  'satellite-net': SatelliteNet,
  'cc-bcc': CcBcc,
  'cloud-storage': CloudStorage,
  'iot-hub': IotHub,
  'ethics-map': EthicsMap,
  'modem-flow': ModemFlow,
  'cia-triad': CiaTriad,
  'cyber-words': CyberWords,
  'threat-types': ThreatTypes,
  'threat-vs-attack': ThreatVsAttack,
  'hacker-hats': HackerHats,
  'phishing-flow': PhishingFlow,
  'ransomware-flow': RansomwareFlow,
  'ddos-attack': DdosAttack,
  'mitm-attack': MitmAttack,
  'cybercrime-classes': CybercrimeClasses,
  'password-rules': PasswordRules,
  'auth-factors': AuthFactors,
  'twofa-flow': TwoFaFlow,
  'encryption-flow': EncryptionFlow,
  'digital-signature': DigitalSignature,
  'firewall-diagram': FirewallDiagram,
  'backup-rule': BackupRule,
  'https-check': HttpsCheck,
  'forensics-steps': ForensicsSteps,
  'cloud-threats': CloudThreats,
  'case-timeline': CaseTimeline,
  'ugali-steps': UgaliSteps,
  'hw-sw': HwSw,
  'binary-bits': BinaryBits,
  'program-run': ProgramRun,
  'translators': Translators,
  'ide-parts': IdeParts,
  'lang-classification': LangClassification,
  'generations': Generations,
  'algorithm-parts': AlgorithmParts,
  'flowchart-symbols': FlowchartSymbols,
  'control-flow': ControlFlow,
  'data-types': DataTypes,
  'pdlc-cycle': PdlcCycle,
  'scratch-areas': ScratchAreas,
  'scratch-blocks': ScratchBlocks,
  'error-types': ErrorTypes,
  'try-except': TryExcept,
  'reaction-game': ReactionGame,
  'careers-hub': CareersHub,
  'c-compile-flow': CCompileFlow,
  'c-anatomy': CAnatomy,
  'var-box': VarBox,
  'scope-levels': ScopeLevels,
  'data-type-boxes': DataTypeBoxes,
  'precedence-ladder': PrecedenceLadder,
  'if-flow': IfFlow,
  'ladder-flow': LadderFlow,
  'while-flow': WhileFlow,
  'for-flow': ForFlow,
  'dowhile-flow': DoWhileFlow,
  'func-flow': FuncFlow,
  'call-by-value-ref': CallByValueRef,
  'array-boxes': ArrayBoxes,
  'matrix-grid': MatrixGrid,
  'string-null': StringNull,
  'file-flow': FileFlow,
  'c-errors': CErrors,
  'py-run-flow': PyRunFlow,
  'py-indent': PyIndent,
  'py-var-labels': PyVarLabels,
  'py-types': PyTypes,
  'py-precedence': PyPrecedence,
  'py-range': PyRange,
  'py-func-flow': PyFuncFlow,
  'py-list-index': PyListIndex,
  'py-string-index': PyStringIndex,
  'py-dict': PyDict,
  'py-file-flow': PyFileFlow,
  'py-try-flow': PyTryFlow,
  'py-errors': PyErrors,
  'py-modules': PyModules,
};

export const Diagram = ({ id }: { id: string }) => {
  const C = DIAGRAMS[id];
  return C ? <C /> : null;
};
