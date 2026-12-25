import React from 'react';
import {Easing, interpolate, random} from 'remotion';

// Small illustrated scenes (flat SVG, 1080x860) for the B-roll panel. t = seconds since the panel appeared, k(at) helpers use local seconds.
export type SceneProps = {name: 'crowd' | 'train' | 'clock' | 'salary' | 'home' | 'storm' | 'jar' | 'growth'; at?: number; from?: number; to?: number; label?: string};
const F = 'Poppins, "Noto Sans Devanagari", "Noto Color Emoji", sans-serif';
const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ramp = (t: number, a: number, d: number) => interpolate(t, [a, a + d], [0, 1], {...cl, easing: Easing.inOut(Easing.cubic)});
const back = (t: number, a: number, d = 0.45) => interpolate(t, [a, a + d], [0, 1], {...cl, easing: Easing.out(Easing.back(1.6))});

// simple person: head + shoulders, feet at (x, y)
const Man: React.FC<{x: number; y: number; s?: number; c: string; head?: string}> = ({x, y, s = 1, c, head}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M-62 0 V-118 Q-62 -176 0 -176 Q62 -176 62 -118 V0 Z" fill={c} /><circle cx={0} cy={-226} r={44} fill={head ?? c} /></g>);

const Crowd: React.FC<{t: number}> = ({t}) => (
  <g>
    <defs><radialGradient id="spot" cx=".5" cy=".6" r=".5"><stop offset="0" stopColor="#ffe9b0" stopOpacity=".75" /><stop offset="1" stopColor="#ffe9b0" stopOpacity="0" /></radialGradient></defs>
    {[...Array(9)].map((_, i) => { const x = 40 + i * 125, k = ramp(t, i * 0.05, 0.5);
      return <g key={i} opacity={k}><Man x={x} y={620 + Math.sin(t * 1.5 + i) * 5} s={1.05} c="#1c2140" />
        {[-15, 15].map((d) => <circle key={d} cx={x + d + (540 - x) * 0.02} cy={620 - 236} r={6 * (Math.sin(t * 1.3 + i * 2) > 0.97 ? 0.1 : 1)} fill="#ffdf7a" />)}</g>; })}
    <ellipse cx={540} cy={690} rx={330} ry={260} fill="url(#spot)" />
    <g transform={`translate(${Math.sin(t * 22) * 1.6},0)`}><Man x={540} y={860} s={0.98} c="#ff8a5c" head="#8d5a3b" /><path d="M497 632 Q500 582 540 582 Q582 582 583 632 Q560 606 497 632" fill="#1a1a1a" /></g>
    {['😒', '🤨', '😏', '🗣️'].map((e, i) => <text key={i} x={[130, 370, 700, 940][i]} y={270 + Math.sin(t * 2 + i) * 10} fontSize={84 * back(t, 0.35 + i * 0.22)} textAnchor="middle">{e}</text>)}
  </g>);

const Train: React.FC<{t: number}> = ({t}) => {
  const hill = (sp: number, y: number, a: number, c: string, s: number) => <path fill={c} d={`M0 860 ` + [...Array(28)].map((_, i) => {
    const x = i * 40, u = (x + t * sp) / s; return `L${x} ${y + Math.sin(u) * a + Math.sin(u * 2.3) * a * 0.4}`; }).join(' ') + ' L1080 860 Z'} />;
  const tx = -1500 + Math.min(1, t / 2.6) * 1500 + Math.max(0, t - 2.6) * 60;
  return <g>
    <circle cx={800} cy={330 + t * 8} r={95} fill="#ffcf7d" /><circle cx={800} cy={330 + t * 8} r={150} fill="#ffcf7d" opacity={0.25} />
    {hill(14, 470, 46, '#7a3f63', 150)}{hill(40, 560, 34, '#4d2750', 110)}
    <rect x={0} y={690} width={1080} height={170} fill="#22132c" />
    {[...Array(16)].map((_, i) => <rect key={i} x={i * 75 - 20} y={724} width={42} height={18} fill="#5a4030" />)}<rect x={0} y={714} width={1080} height={9} fill="#b9a6a0" />
    <g transform={`translate(${tx},${Math.sin(t * 16) * 1.2})`}>
      {[0, 1, 2, 3].map((c) => <g key={c} transform={`translate(${c * 505 - 300},0)`}>
        <rect x={0} y={520} width={490} height={172} rx={14} fill={c === 3 ? '#c0392b' : '#24508f'} /><rect x={0} y={630} width={490} height={14} fill="#e9c46a" />
        {[...Array(6)].map((_, w) => <g key={w}><rect x={30 + w * 74} y={552} width={52} height={58} rx={6} fill="#ffe6a3" />
          {(c * 3 + w) % 4 === 1 ? <><circle cx={56 + w * 74} cy={582} r={12} fill="#3b2a33" /><rect x={40 + w * 74} y={594} width={32} height={16} fill="#3b2a33" /></> : null}</g>)}
        {[70, 130, 360, 420].map((w) => <circle key={w} cx={w} cy={700} r={20} fill="#111" stroke="#777" strokeWidth={5} />)}</g>)}</g>
    <g opacity={ramp(t, 0.3, 0.4)}><Man x={150} y={850} s={0.86} c="#ff8a5c" head="#8d5a3b" /><path d="M112 662 Q114 616 150 616 Q186 616 188 662 Q168 640 112 662" fill="#1a1a1a" /><rect x={212} y={748} width={76} height={100} rx={12} fill="#2a9d8f" /><rect x={233} y={730} width={34} height={22} rx={8} fill="none" stroke="#d9f2ee" strokeWidth={7} /></g>
  </g>;
};

// clock with racing hands + a year counter
const Clock: React.FC<{t: number; label?: string}> = ({t, label}) => {
  const a = t * 300;
  return <g transform="translate(540,470) scale(0.82)">
    <circle r={228} fill="rgba(0,0,0,.25)" cy={16} /><circle r={222} fill="#fbf6ea" stroke="#d6a84a" strokeWidth={18} />
    {[...Array(12)].map((_, i) => <rect key={i} x={-5} y={-192} width={10} height={i % 3 ? 20 : 36} rx={5} fill="#5b4a33" transform={`rotate(${i * 30})`} />)}
    <rect x={-9} y={-112} width={18} height={124} rx={9} fill="#222" transform={`rotate(${a / 12 + 40})`} /><rect x={-6} y={-166} width={12} height={184} rx={6} fill="#222" transform={`rotate(${a})`} />
    <circle r={16} fill="#c0392b" />
    {label !== undefined ? <g transform="translate(0,315)"><rect x={-245} y={-50} width={490} height={84} rx={42} fill="#ffe14d" /><text y={12} textAnchor="middle" fontFamily={F} fontWeight={800} fontSize={50} fill="#1a1a1a">{label}</text></g> : null}
  </g>;
};

const Salary: React.FC<{t: number; from: number; to: number; label?: string}> = ({t, from, to, label}) => {
  const v = Math.round((from + (to - from) * ramp(t, 0.3, 1.1)) / 100) * 100, k = back(t, 0.05, 0.5);
  return <g transform={`translate(540,440) scale(${k}) rotate(${-3 + Math.sin(t * 1.4)})`}>
    <rect x={-345} y={-235} width={690} height={500} rx={26} fill="rgba(0,0,0,.28)" /><rect x={-350} y={-250} width={700} height={500} rx={26} fill="#fffdf6" />
    <path d="M-350 -224 Q-350 -250 -324 -250 H324 Q350 -250 350 -224 V-150 H-350 Z" fill="#1f6f5c" />
    <text x={0} y={-180} textAnchor="middle" fontFamily={F} fontWeight={800} fontSize={54} fill="#fff">{label ?? 'महीने की सैलरी'}</text>
    <text x={0} y={30} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={150} fill="#1b1b1b">₹{v.toLocaleString('en-IN')}</text>
    <line x1={-290} x2={290} y1={90} y2={90} stroke="#c9c2ae" strokeWidth={5} strokeDasharray="16 12" />
    <text x={0} y={175} textAnchor="middle" fontFamily={F} fontWeight={700} fontSize={48} fill="#8a6d3b">30 दिन की मेहनत</text></g>;
};

// home at night: family in the lit house; `at` = one more person joins
const Home: React.FC<{t: number; at?: number}> = ({t, at}) => {
  const j = at === undefined ? 0 : ramp(t, at, 0.7);
  return <g>
    {[...Array(24)].map((_, i) => <circle key={i} cx={random(`hx${i}`) * 1480 - 200} cy={180 + random(`hy${i}`) * 260} r={2 + random(`hr${i}`) * 3} fill="#fff" opacity={0.4 + 0.5 * Math.abs(Math.sin(t * 1.5 + i))} />)}
    <path d="M-300 740 Q540 690 1380 740 V860 H-300 Z" fill="#16331f" />
    <path d="M210 420 L540 230 L870 420 Z" fill="#a8462f" /><rect x={260} y={410} width={560} height={340} fill="#e9d3a7" />
    <rect x={300} y={465} width={480} height={285} rx={10} fill="#ffb84d" /><rect x={300} y={465} width={480} height={285} rx={10} fill="#fff1b8" opacity={0.35 + 0.1 * Math.sin(t * 3)} />
    <Man x={385} y={750} s={0.8} c="#6b4a86" head="#8d5a3b" /><Man x={480} y={750} s={0.84} c="#355c7d" head="#8d5a3b" /><Man x={580} y={750} s={0.92} c="#2a6f62" head="#7d4f33" />
    <Man x={690} y={750} s={0.76} c="#ff8a5c" head="#8d5a3b" />
    {at !== undefined ? <g opacity={j}><Man x={1010 - j * 90} y={790} s={0.86} c="#c2185b" head="#8d5a3b" /><path d={`M${962 - j * 90} 600 q${48} -58 ${96} 0 l12 120 h-120 z`} fill="#e91e63" opacity={0.85} /><circle cx={1010 - j * 90} cy={604} r={30} fill="#a06a48" />
      <text x={920} y={520 - Math.sin(t * 3) * 8} fontSize={76 * j} textAnchor="middle">❤️</text></g> : null}
  </g>;
};

// sunny -> storm over the house
const Storm: React.FC<{t: number; at?: number}> = ({t, at = 1.4}) => {
  const k = ramp(t, at, 1.1), fl = k > 0.8 && (t % 1.7) < 0.09 ? 1 : 0;
  return <g>
    <rect width={1080} height={860} fill="#7cc7ef" /><rect width={1080} height={860} fill="#1b2233" opacity={k} />
    <circle cx={830} cy={220 + k * 420} r={86} fill="#ffd54a" opacity={1 - k} />
    <path d="M0 720 Q540 650 1080 720 V860 H0 Z" fill={k > 0.5 ? '#20372a' : '#4d9a4f'} />
    <path d="M330 470 L540 320 L750 470 Z" fill="#a8462f" /><rect x={365} y={462} width={350} height={250} fill="#ecd8ae" /><rect x={500} y={570} width={84} height={142} fill="#6b4226" />
    {[400, 620].map((x) => <rect key={x} x={x} y={510} width={64} height={60} fill={k > 0.6 ? '#4a4a55' : '#fff3c4'} stroke="#6b4226" strokeWidth={6} />)}
    {[0, 1, 2].map((i) => <g key={i} transform={`translate(${-420 + k * (520 + i * 270) + Math.sin(t + i) * 12},${150 + (i % 2) * 60})`} fill="#4a5268"><circle cx={0} cy={0} r={78} /><circle cx={86} cy={-26} r={92} /><circle cx={180} cy={4} r={74} /><rect x={-20} y={10} width={220} height={66} rx={33} /></g>)}
    {[...Array(46)].map((_, i) => { const x = random(`rx${i}`) * 1140, y = (random(`ry${i}`) * 700 + t * 900) % 700; return <line key={i} x1={x} y1={160 + y} x2={x - 14} y2={204 + y} stroke="#a9c4e6" strokeWidth={4} opacity={0.6 * k} />; })}
    {fl ? <><rect width={1080} height={860} fill="#fff" opacity={0.35} /><path d="M640 230 l-60 130 h50 l-46 120 l120 -160 h-56 l44 -90 z" fill="#ffe14d" /></> : null}
  </g>;
};

// coins dropping into a glass jar
const Jar: React.FC<{t: number}> = ({t}) => {
  const n = Math.min(24, Math.floor(t * 5));
  return <g>
    <ellipse cx={540} cy={770} rx={260} ry={28} fill="rgba(0,0,0,.3)" />
    {[...Array(n)].map((_, i) => { const row = Math.floor(i / 4), age = Math.min(1, (t - (i + 1) / 5) / 0.32), y = 720 - row * 46; return <g key={i} transform={`translate(${420 + (i % 4) * 80 + (row % 2) * 8},${150 + (y - 150) * age * age})`}>
      <ellipse rx={42} ry={22} fill="#c98f1b" cy={7} /><ellipse rx={42} ry={22} fill="#ffcf40" /><text y={11} textAnchor="middle" fontSize={30} fontWeight={800} fontFamily={F} fill="#9a6a0c">₹</text></g>; })}
    <path d="M400 290 Q330 330 330 400 V700 Q330 765 395 765 H685 Q750 765 750 700 V400 Q750 330 680 290 Z" fill="rgba(255,255,255,.16)" stroke="rgba(255,255,255,.85)" strokeWidth={9} />
    <rect x={386} y={258} width={308} height={36} rx={16} fill="none" stroke="rgba(255,255,255,.9)" strokeWidth={9} /><path d="M372 420 V680" stroke="#fff" strokeWidth={12} strokeLinecap="round" opacity={0.55} />
  </g>;
};

const Growth: React.FC<{t: number}> = ({t}) => {
  const H = [90, 150, 215, 300, 420], p = ramp(t, 0.3, 0.8);
  return <g>
    {H.map((h, i) => { const k = back(t, 0.1 + i * 0.16, 0.5); return <rect key={i} x={190 + i * 150} y={740 - h * k} width={100} height={h * k} rx={14} fill={i === 4 ? '#ffe14d' : '#8ff0b5'} opacity={0.95} />; })}
    <line x1={150} x2={930} y1={744} y2={744} stroke="#fff" strokeWidth={7} strokeLinecap="round" />
    <polyline points="240,610 390,550 540,482 690,395 860,255" fill="none" stroke="#fff" strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
    {p > 0.97 ? <path d="M884 232 l-62 12 l42 46 z" fill="#fff" /> : null}
  </g>;
};

export const Scene: React.FC<{s: SceneProps; t: number; at0: number; H: number}> = ({s, t, at0, H}) => {
  const at = s.at === undefined ? undefined : s.at - at0;
  // short strips: show the whole subject by widening the view instead of cropping its top
  const y0 = s.name === 'home' ? 180 : 215, h0 = 795 - y0, w0 = (1080 * h0) / H;
  const vb = H < 600 ? `${540 - w0 / 2} ${y0} ${w0} ${h0}` : '0 0 1080 860';
  return <svg width={1080} height={H} viewBox={vb} preserveAspectRatio="xMidYMax slice" style={{position: 'absolute', left: 0, top: 0}}>
    {s.name === 'crowd' ? <Crowd t={t} /> : s.name === 'train' ? <Train t={t} /> : s.name === 'clock' ? <Clock t={t} label={s.label} />
      : s.name === 'salary' ? <Salary t={t} from={s.from ?? 0} to={s.to ?? 15000} label={s.label} /> : s.name === 'home' ? <Home t={t} at={at} />
      : s.name === 'storm' ? <Storm t={t} at={at} /> : s.name === 'jar' ? <Jar t={t} /> : <Growth t={t} />}
  </svg>;
};
