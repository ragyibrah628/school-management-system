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
};

export const Diagram = ({ id }: { id: string }) => {
  const C = DIAGRAMS[id];
  return C ? <C /> : null;
};
