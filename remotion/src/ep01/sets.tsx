import React from 'react';
import {random} from 'remotion';
import {INK} from './rig';

// Every set is a stack of layers with a depth: far layers move less than near ones when the camera moves.
export type Cam = {x: number; y: number; z: number};
export const Layer: React.FC<{cam: Cam; d?: number; children: React.ReactNode; o?: number; style?: React.CSSProperties}> = ({cam, d = 1, children, o, style}) =>
  <g opacity={o} style={style} transform={`translate(540 960) scale(${1 + (cam.z - 1) * d}) translate(${-(540 + (cam.x - 540) * d)} ${-(960 + (cam.y - 960) * d)})`}>{children}</g>;
const ol = (w = 7) => ({stroke: INK, strokeWidth: w, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const});
const seq = (n: number) => [...Array(n)].map((_, i) => i);
const R = (k: string, a: number, b: number) => a + random(k) * (b - a);

export const Defs: React.FC = () => <defs>
  <radialGradient id="eyeglow"><stop offset="0" stopColor="#FFE35A" stopOpacity={0.9} /><stop offset="1" stopColor="#FFB01E" stopOpacity={0} /></radialGradient>
  <radialGradient id="warm"><stop offset="0" stopColor="#FFD98A" stopOpacity={0.85} /><stop offset=".35" stopColor="#FFB04A" stopOpacity={0.35} /><stop offset="1" stopColor="#FF8A1E" stopOpacity={0} /></radialGradient>
  <radialGradient id="cool"><stop offset="0" stopColor="#E9F1FF" stopOpacity={0.75} /><stop offset=".3" stopColor="#9FB8FF" stopOpacity={0.35} /><stop offset="1" stopColor="#6E86FF" stopOpacity={0} /></radialGradient>
  <radialGradient id="viol"><stop offset="0" stopColor="#E7C8FF" stopOpacity={0.95} /><stop offset=".35" stopColor="#A24BFF" stopOpacity={0.6} /><stop offset="1" stopColor="#5A16C8" stopOpacity={0} /></radialGradient>
  <radialGradient id="shadow"><stop offset="0" stopColor="#0A0520" stopOpacity={0.62} /><stop offset=".6" stopColor="#0A0520" stopOpacity={0.32} /><stop offset="1" stopColor="#0A0520" stopOpacity={0} /></radialGradient>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0A0D33" /><stop offset=".45" stopColor="#232C78" /><stop offset=".8" stopColor="#5B4BA8" /><stop offset="1" stopColor="#A06BB8" /></linearGradient>
  <radialGradient id="moon" cx="38%" cy="34%" r="75%"><stop offset="0" stopColor="#FFFDF0" /><stop offset=".6" stopColor="#FFF0C2" /><stop offset="1" stopColor="#EBCB8E" /></radialGradient>
  <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#C6D6FF" stopOpacity={0.55} /><stop offset="1" stopColor="#8FA8FF" stopOpacity={0} /></linearGradient>
  <linearGradient id="fog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#B9C2FF" stopOpacity={0} /><stop offset=".5" stopColor="#B9C2FF" stopOpacity={0.3} /><stop offset="1" stopColor="#B9C2FF" stopOpacity={0} /></linearGradient>
  <linearGradient id="hw" x1="0" y1="0" x2="1" y2=".25"><stop offset="0" stopColor="#D77F5A" /><stop offset=".5" stopColor="#B45A5C" /><stop offset="1" stopColor="#5E3468" /></linearGradient>
  <linearGradient id="roof" x1="0" y1="0" x2="1" y2=".5"><stop offset="0" stopColor="#A9434B" /><stop offset="1" stopColor="#4A1E4A" /></linearGradient>
  <linearGradient id="bw" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4B62A8" /><stop offset=".5" stopColor="#37478C" /><stop offset="1" stopColor="#222A5E" /></linearGradient>
  <linearGradient id="fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6B3A3E" /><stop offset="1" stopColor="#3A1C36" /></linearGradient>
  <linearGradient id="wood" x1="0" y1="0" x2="1" y2=".6"><stop offset="0" stopColor="#B4703E" /><stop offset="1" stopColor="#6A361F" /></linearGradient>
  <linearGradient id="cur" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#E65A7E" /><stop offset=".3" stopColor="#B2305F" /><stop offset=".55" stopColor="#EC6E8C" /><stop offset=".8" stopColor="#A02656" /><stop offset="1" stopColor="#D64A75" /></linearGradient>
  <linearGradient id="quilt" x1="0" y1="0" x2="1" y2=".7"><stop offset="0" stopColor="#E8476A" /><stop offset="1" stopColor="#8E1C4C" /></linearGradient>
  <linearGradient id="kw" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3E9C92" /><stop offset=".55" stopColor="#256E72" /><stop offset="1" stopColor="#143F4E" /></linearGradient>
  <linearGradient id="fr" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#F3F7FC" /><stop offset="1" stopColor="#9FB0CA" /></linearGradient>
</defs>;

const cloud = 'M0 0Q10 -46 62 -40Q84 -92 150 -74Q206 -110 250 -56Q318 -64 326 -8Q300 18 160 15Q16 18 0 0Z';
export const Sky: React.FC<{cam: Cam; t: number; moon?: [number, number, number]; flash?: number}> = ({cam, t, moon = [650, 420, 215], flash = 0}) => <>
  <rect x={-100} y={-100} width={1280} height={2120} fill="url(#sky)" />
  <Layer cam={cam} d={0.25}>{seq(90).map((i) => <circle key={i} cx={R(`a${i}`, -300, 1400)} cy={R(`b${i}`, -300, 1050)} r={R(`c${i}`, 1.3, 3.8)} fill="#fff" opacity={0.45 + 0.45 * Math.sin(t * R(`d${i}`, 1, 4) + i)} />)}</Layer>
  <Layer cam={cam} d={0.45}><circle cx={moon[0]} cy={moon[1]} r={moon[2] * 2.7} fill="url(#cool)" /><circle cx={moon[0]} cy={moon[1]} r={moon[2]} fill="url(#moon)" />
    {[[-0.35, -0.2, 0.2], [0.25, 0.3, 0.26], [0.36, -0.36, 0.13], [-0.15, 0.52, 0.12], [-0.6, 0.25, 0.1]].map(([x, y, r], i) => <circle key={i} cx={moon[0] + x * moon[2]} cy={moon[1] + y * moon[2]} r={r * moon[2]} fill="#D9B878" opacity={0.38} />)}</Layer>
  <Layer cam={cam} d={0.55}>{[[-250, 330, 1.5, 0.34], [720, 610, 1.7, 0.42], [150, 720, 1.2, 0.3], [560, 200, 0.9, 0.22]].map(([x, y, s, o], i) => <path key={i} transform={`translate(${x + t * (9 + i * 4)} ${y}) scale(${s})`} d={cloud} fill={i % 2 ? '#7E78C8' : '#A9A3E6'} opacity={o + flash * 0.4} />)}</Layer></>;

const Tree: React.FC<{t: number; dark?: string}> = ({t, dark = '#141036'}) => <g fill={dark}>
  <path d="M-40 900Q-10 500 -70 120Q-60 40 -20 100Q10 -60 90 -160L104 -146Q50 -40 44 90Q90 20 190 -20L196 -4Q90 70 62 220Q50 560 110 900Z" />
  {seq(26).map((i) => { const a = Math.sin(t * 1.3 + i) * 5; return <g key={i} transform={`translate(${R(`tx${i}`, -190, 300)} ${R(`ty${i}`, -330, 60)}) rotate(${a})`}><ellipse rx={R(`tr${i}`, 60, 120)} ry={R(`ts${i}`, 42, 78)} fill={i % 3 ? dark : '#201A4E'} /></g>; })}
</g>;

export const Exterior: React.FC<{cam: Cam; t: number; flash?: number; devil?: React.ReactNode; lit?: number; inWindow?: React.ReactNode}> = ({cam, t, flash = 0, devil, lit = 1, inWindow}) => {
  const glow = (0.92 + 0.08 * Math.sin(t * 9) * Math.sin(t * 5.3)) * lit;
  const win = (x: number, y: number, w: number, h: number, on: number, inner?: React.ReactNode, k = 'w') => <g key={k} transform={`translate(${x} ${y})`}>
    <rect x={-w / 2 - 16} y={-h / 2 - 16} width={w + 32} height={h + 32} rx={5} fill="#7A3E2A" {...ol(6)} /><rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#1A1A4A" /><rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#FFC45C" opacity={on} /><circle r={w * 0.7} fill="#FFF0B8" opacity={0.55 * on} cy={-10} clipPath={`url(#c${k})`} />
    <clipPath id={`c${k}`}><rect x={-w / 2} y={-h / 2} width={w} height={h} /></clipPath><g clipPath={`url(#c${k})`}>{inner}</g>
    <path d={`M0 ${-h / 2}V${h / 2}M${-w / 2} ${-h / 6}H${w / 2}`} {...ol(9)} /><rect x={-w / 2} y={-h / 2} width={w} height={h} fill="none" {...ol(6)} />
    {[-1, 1].map((s) => <path key={s} d={`M${s * (w / 2 + 14)} ${-h / 2 - 8}L${s * (w / 2 + 52)} ${-h / 2 - 22}V${h / 2 + 22}L${s * (w / 2 + 14)} ${h / 2 + 8}Z`} fill={s < 0 ? '#3D8A86' : '#1F4E63'} {...ol(6)} />)}
    <rect x={-w / 2 - 30} y={h / 2 + 12} width={w + 60} height={18} fill="#D8A07A" {...ol(5)} /></g>;
  return <><Sky cam={cam} t={t} flash={flash} />
    <Layer cam={cam} d={0.68}>
      <path d="M-500 1330Q-250 1180 20 1270Q280 1130 560 1250Q850 1150 1100 1260Q1350 1190 1600 1330V1900H-500Z" fill="#332C72" />
      {seq(17).map((i) => { const x = -430 + i * 118, h = R(`vh${i}`, 60, 170); return <g key={i}><rect x={x} y={1390 - h} width={104} height={h + 300} fill="#211B52" />{i % 4 === 1 ? <path d={`M${x - 8} ${1390 - h}L${x + 52} ${1330 - h}L${x + 112} ${1390 - h}Z`} fill="#211B52" /> : null}{random(`vl${i}`) > 0.45 ? <rect x={x + 24} y={1410 - h} width={20} height={26} fill="#FFC45C" opacity={0.75} /> : null}{random(`vm${i}`) > 0.6 ? <rect x={x + 62} y={1424 - h} width={20} height={26} fill="#FFC45C" opacity={0.5} /> : null}</g>; })}
      <path d="M1010 1330V1200Q1010 1090 1060 1010Q1110 1090 1110 1200V1330ZM1056 1012V960" fill="#211B52" stroke="#211B52" strokeWidth={6} /><path d="M1060 962l34 12 -34 14z" fill="#E7683A" />
      <rect x={-600} y={1240} width={2400} height={320} fill="url(#fog)" /></Layer>
    <Layer cam={cam}>
      <rect x={-900} y={1540} width={2900} height={1200} fill="#1D2348" /><path d="M-900 1552Q200 1524 540 1546Q900 1528 2000 1552V1600H-900Z" fill="#34427A" />
      <path d="M430 1548H650L900 2200H180Z" fill="#6A5A92" opacity={0.8} />
      <ellipse cx={560} cy={1560} rx={520} ry={40} fill="url(#shadow)" />
      {/* house */}
      <rect x={250} y={930} width={620} height={620} fill="url(#hw)" {...ol(8)} />
      {seq(26).map((i) => <path key={i} d={`M${R(`bx${i}`, 270, 820)} ${R(`by${i}`, 950, 1520)}h34`} stroke="#fff" opacity={0.09} strokeWidth={7} strokeLinecap="round" />)}
      <rect x={236} y={1232} width={648} height={26} fill="#E2A27C" {...ol(6)} />
      <path d="M180 946L330 760H790L940 946Z" fill="url(#roof)" {...ol(8)} />
      {seq(5).map((r) => seq(16).map((i) => { const y = 786 + r * 34, l = 330 - (y - 760) * 0.8, w = 460 + (y - 760) * 1.6; const x = l + (i + 0.5 + (r % 2) * 0.5) * w / 16.5; return <path key={`${r}${i}`} d={`M${x - w / 34} ${y}q${w / 34} 26 ${w / 17} 0`} stroke="#FFB39B" opacity={0.28} strokeWidth={4} fill="none" />; }))}
      <path d="M318 760H802" stroke="#D77F6A" strokeWidth={18} strokeLinecap="round" /><path d="M168 946H952" {...ol(20)} /><path d="M172 944H948" stroke="#D98A6E" strokeWidth={9} strokeLinecap="round" />
      {win(420, 1085, 150, 180, glow, inWindow, 'wa')}{win(712, 1085, 130, 170, 0.0, undefined, 'wb')}
      {/* balcony with drying clothes */}
      <path d="M600 1190H860V1240H600Z" fill="#8A4B52" {...ol(6)} />{seq(9).map((i) => <path key={i} d={`M${614 + i * 29} 1150V1190`} {...ol(7)} />)}<path d="M598 1150H862" {...ol(11)} />
      {/* veranda */}
      <path d="M210 1290H910L950 1340H170Z" fill="url(#roof)" {...ol(7)} />{[230, 890].map((x) => <rect key={x} x={x - 14} y={1338} width={28} height={208} fill="#E2A27C" {...ol(6)} />)}
      <rect x={480} y={1366} width={130} height={182} fill="#4A2438" {...ol(7)} /><path d="M545 1366V1548M496 1390h34v54h-34zM560 1390h34v54h-34z" {...ol(5)} fill="#6A3444" /><path d="M470 1362Q545 1388 620 1362" stroke="#FFB92E" strokeWidth={11} fill="none" strokeDasharray="3 13" strokeLinecap="round" />
      {win(345, 1440, 96, 100, 0.55, undefined, 'wc')}{win(750, 1440, 96, 100, 0.12, undefined, 'wd')}
      <circle cx={545} cy={1352} r={190} fill="url(#warm)" opacity={0.75} /><path d="M545 1330V1346" {...ol(5)} /><path d="M530 1346h30l-6 30h-18z" fill="#FFE9A8" {...ol(5)} />
      <circle cx={420} cy={1085} r={330} fill="url(#warm)" opacity={0.75 * glow} />
      {/* tulsi and gate wall */}
      <g transform="translate(760 1560)"><path d="M-34 0V-50H34V0ZM-42 -50H42V-66H-42Z" fill="#D8794F" {...ol(6)} />{seq(9).map((i) => <ellipse key={i} cx={R(`ux${i}`, -34, 34)} cy={R(`uy${i}`, -130, -76)} rx={17} ry={11} fill={i % 2 ? '#2F7D54' : '#48A56C'} transform={`rotate(${Math.sin(t * 2 + i) * 6})`} />)}<circle cy={-24} r={26} fill="url(#warm)" /><path d="M0 -40q8 12 0 18q-8 -6 0 -18z" fill="#FFE14D" /></g>
      {seq(40).map((i) => <path key={i} d={`M${-200 + i * 40} 1566q${6 + Math.sin(t * 2 + i) * 6} -26 ${10 + Math.sin(t * 2 + i) * 10} -${R(`gr${i}`, 26, 50)}`} stroke="#4E63A0" strokeWidth={5} fill="none" strokeLinecap="round" />)}
      {devil}
    </Layer>
    <Layer cam={cam} d={1.35}><g transform="translate(1010 1000) scale(1.25)"><Tree t={t} /></g>
      <path d="M-700 1690H330V2300H-700ZM760 1690H1900V2300H760Z" fill="#141036" /><path d="M-700 1676H346M744 1676H1900" stroke="#3A3478" strokeWidth={22} />
      {seq(16).map((i) => { const x = R(`fx${i}`, 0, 1080) + Math.sin(t * 0.9 + i * 2) * 70, y = R(`fy${i}`, 1200, 1700) + Math.cos(t * 1.2 + i) * 50; const o = Math.max(0, Math.sin(t * 2.2 + i * 1.7)); return <g key={i} opacity={o}><circle cx={x} cy={y} r={22} fill="url(#warm)" /><circle cx={x} cy={y} r={4} fill="#FFF3B0" /></g>; })}</Layer>
    <Layer cam={cam} d={1.7}><rect x={-900} y={1560} width={2900} height={420} fill="url(#fog)" opacity={0.8} transform={`translate(${Math.sin(t * 0.4) * 60} 0)`} /></Layer>
    {flash > 0.01 ? <rect x={-100} y={-100} width={1280} height={2120} fill="#C9D6FF" opacity={flash * 0.6} /> : null}</>;
};

// ---------------------------------------------------------------- bedroom. Window opening: x 350..730, y 520..1080. Floor line 1420.
export const Bedroom: React.FC<{cam: Cam; t: number; open?: number; wind?: number; lamp?: number; flash?: number; beyond?: React.ReactNode; clock?: number; ring?: number; back?: React.ReactNode; children?: React.ReactNode; door?: number}> =
  ({cam, t, open = 0, wind = 0, lamp = 1, flash = 0, beyond, clock = 0, ring = 0, back, children, door = 0}) => {
    const wv = (k: number) => Math.sin(t * (2 + wind * 5) + k) * (5 + wind * 34);
    const curtain = (s: number) => { const x0 = 540 + s * 262, bl = s * wind * 105; const e = (k: number) => x0 + s * 26 + bl * k * k + wv(k * 3) * k, i2 = (k: number) => x0 - s * 84 + bl * 1.25 * k * k + wv(k * 3 + 1) * k; const up = wind * 90;
      return <g key={s}><path d={`M${x0 + s * 34} 440Q${e(0.4)} 700 ${e(0.7)} 900Q${e(0.9)} 1060 ${e(1)} ${1230 - up}L${i2(1)} ${1240 - up * 1.4}Q${i2(0.75)} 960 ${i2(0.5)} 740Q${i2(0.2)} 560 ${x0 - s * 76} 440Z`} fill="url(#cur)" {...ol(8)} />
        <path d={`M${x0} 450Q${(e(0.5) + i2(0.5)) / 2} 740 ${(e(1) + i2(1)) / 2} ${1222 - up}`} stroke="#7E1C48" strokeWidth={7} fill="none" opacity={0.6} /></g>; };
    const shutter = (s: number) => { const q = open; const x = 540 + s * 190; const w = 190 * Math.cos(q * 1.95), sk = Math.sin(q * 1.95) * 62; const ix = x - s * w;
      return <g key={s}><path d={`M${x} 520L${ix} ${520 - sk}V${1080 + sk}L${x} 1080Z`} fill={q > 0.5 ? '#2C6470' : '#3D8A86'} {...ol(8)} />
        {[0, 1].map((k) => <path key={k} d={`M${x - s * w * 0.18} ${560 + k * 270 - sk * 0.2}L${x - s * w * 0.82} ${560 + k * 270 - sk * 0.75}V${790 + k * 250 + sk * (k ? 0.7 : 0.1)}L${x - s * w * 0.18} ${790 + k * 250 + sk * 0.15}Z`} fill={open < 0.6 ? '#1B2560' : '#4C74A0'} {...ol(6)} />)}</g>; };
    return <>
      <g><clipPath id="wn"><rect x={350} y={520} width={380} height={560} /></clipPath>
        <Layer cam={cam}><g clipPath="url(#wn)"><rect x={340} y={510} width={400} height={580} fill="url(#sky)" />
          {seq(26).map((i) => <circle key={i} cx={R(`wa${i}`, 350, 730)} cy={R(`wb${i}`, 520, 900)} r={R(`wc${i}`, 1.5, 3.5)} fill="#fff" opacity={0.5 + 0.4 * Math.sin(t * 3 + i)} />)}
          <circle cx={600} cy={690} r={270} fill="url(#cool)" /><circle cx={600} cy={690} r={104} fill="url(#moon)" /><circle cx={566} cy={670} r={20} fill="#D9B878" opacity={0.4} /><circle cx={628} cy={724} r={27} fill="#D9B878" opacity={0.4} />
          {[0, 1].map((i) => <path key={i} transform={`translate(${280 + i * 210 + t * 8} ${800 + i * 110}) scale(.8)`} d={cloud} fill="#8E88D8" opacity={0.45} />)}
          <path d="M340 1090V1010Q430 960 520 1000Q640 950 740 1000V1090Z" fill="#1A1646" />
          {flash > 0.05 ? <rect x={340} y={510} width={400} height={580} fill="#E6ECFF" opacity={flash * 0.8} /> : null}{beyond}</g></Layer></g>
      <Layer cam={cam}>
        <path fillRule="evenodd" d="M-1200 -900H2600V1420H-1200ZM350 520V1080H730V520Z" fill="url(#bw)" />
        {seq(22).map((i) => { const x = -1100 + i * 170; return x > 200 && x < 760 ? null : <path key={i} d={`M${x} -900V1330`} stroke="#fff" opacity={0.045} strokeWidth={60} />; })}
        {seq(34).map((i) => { const x = -500 + (i % 9) * 260 + (Math.floor(i / 9) % 2) * 130, y = 160 + Math.floor(i / 9) * 300; return x > 240 && x < 840 && y > 380 && y < 1200 ? null : <path key={i} transform={`translate(${x} ${y}) scale(.7)`} d="M0 -22Q14 -8 0 14Q-14 -8 0 -22ZM0 14Q-30 10 -26 -10Q-8 -8 0 14ZM0 14Q30 10 26 -10Q8 -8 0 14Z" fill="#8FA4E8" opacity={0.25} />; })}
        <rect x={-1200} y={1330} width={3800} height={92} fill="#5B3560" {...ol(7)} /><path d="M-1200 1350H2600" stroke="#8A5A8E" strokeWidth={7} opacity={0.6} />
        <rect x={-1200} y={1420} width={3800} height={1500} fill="url(#fl)" />{seq(9).map((i) => <path key={i} d={`M-1200 ${1450 + i * i * 13 + i * 40}H2600`} stroke="#2C142C" strokeWidth={6} opacity={0.6} />)}{seq(24).map((i) => <path key={i} d={`M${540 + (i - 12) * 170} 1420L${540 + (i - 12) * 330} 2300`} stroke="#2C142C" strokeWidth={5} opacity={0.35} />)}
        {/* window frame */}
        <path fillRule="evenodd" d="M312 482H768V1080H312ZM350 520V1080H730V520Z" fill="url(#wood)" {...ol(7)} /><rect x={286} y={1076} width={508} height={40} rx={6} fill="#C98850" {...ol(7)} /><path d="M296 1086H784" stroke="#F0BE86" strokeWidth={6} />
        {[0, 1].map((i) => <g key={i} opacity={open < 0.4 ? 1 : 0}><circle cx={522 + i * 36} cy={810} r={9} fill="#FFD24A" {...ol(4)} /></g>)}
        {shutter(-1)}{shutter(1)}
        {/* moonlight beam */}
        <path d="M350 520L730 520 860 1980H-140Z" fill="url(#beam)" opacity={open * (0.5 + flash * 0.5) + (1 - open) * 0.05} />
        <path d="M226 440H854" {...ol(26)} /><path d="M228 438H852" stroke="#D9A24A" strokeWidth={13} strokeLinecap="round" />{[222, 858].map((x) => <circle key={x} cx={x} cy={440} r={19} fill="#FFD24A" {...ol(6)} />)}
        {curtain(-1)}{curtain(1)}
        {/* clock */}
        <g transform={`translate(1010 700) rotate(${ring * Math.sin(t * 60) * 5})`}><path d="M-104 -40Q-104 -170 0 -186Q104 -170 104 -40V210H-104Z" fill="url(#wood)" {...ol(8)} /><circle cy={-52} r={80} fill="#FFF3D0" {...ol(7)} />{seq(12).map((i) => <circle key={i} cx={Math.sin(i * 0.5236) * 64} cy={-52 - Math.cos(i * 0.5236) * 64} r={i % 3 ? 3.5 : 6.5} fill={INK} />)}
          <g transform={`translate(0 -52) rotate(${-9 + clock * 9})`}><path d="M0 6V-34" {...ol(11)} /></g><g transform={`translate(0 -52) rotate(${-60 + clock * 60})`}><path d="M0 8V-54" stroke="#D6263E" strokeWidth={7} strokeLinecap="round" /></g><circle cy={-52} r={8} fill={INK} />
          <rect x={-62} y={52} width={124} height={136} rx={10} fill="#3A1A20" {...ol(6)} /><g transform={`translate(0 52) rotate(${Math.sin(t * 3.4) * 15})`}><path d="M0 0V92" stroke="#FFD24A" strokeWidth={7} /><circle cy={96} r={21} fill="#FFD24A" {...ol(5)} /></g></g>
        {/* pictures, shelf */}
        <g transform="translate(70 600) rotate(-3)"><rect x={-96} y={-122} width={192} height={244} fill="#F2C14E" {...ol(8)} /><rect x={-74} y={-100} width={148} height={200} fill="#24306E" {...ol(5)} /><path d="M0 -76Q42 -20 30 44H-30Q-42 -20 0 -76ZM-30 14L-56 58 -30 48ZM30 14L56 58 30 48Z" fill="#fff" {...ol(5)} /><circle cy={-8} r={13} fill="#4AA8FF" {...ol(4)} /><path d="M-15 50Q0 96 15 50Z" fill="#FF6B3A" /></g>
        <g transform="translate(-330 760)"><rect x={-150} y={0} width={300} height={22} fill="url(#wood)" {...ol(7)} />{[[-110, 96, '#E8476A'], [-72, 116, '#FFC93D'], [-32, 90, '#4AA8FF'], [6, 108, '#48A56C']].map(([x, h, c]) => <rect key={x as number} x={x as number} y={-(h as number)} width={34} height={h as number} fill={c as string} {...ol(6)} />)}<circle cx={94} cy={-38} r={36} fill="#E8476A" {...ol(6)} /><path d="M60 -46Q94 -24 128 -46" stroke="#fff" strokeWidth={7} fill="none" /></g>
        {door ? <path d="M-900 1980L-560 400H-300L240 1980Z" fill="#FFC45C" opacity={0.25 * door} /> : null}
        {/* rug */}
        <ellipse cx={560} cy={1640} rx={470} ry={104} fill="#8E2A56" {...ol(8)} /><ellipse cx={560} cy={1636} rx={400} ry={82} fill="none" stroke="#FFC93D" strokeWidth={9} strokeDasharray="26 18" /><ellipse cx={560} cy={1634} rx={260} ry={50} fill="#C6426C" />
        {/* bedside lamp */}
        <g transform="translate(-60 1420)"><path d="M-86 130V-90H86V130" fill="url(#wood)" {...ol(8)} /><rect x={-100} y={-104} width={200} height={24} fill="#C98850" {...ol(7)} /><rect x={-60} y={-52} width={120} height={64} fill="#8A4B28" {...ol(5)} /><circle cy={-20} r={8} fill="#FFD24A" /><path d="M-22 -104Q-30 -150 0 -160Q30 -150 22 -104Z" fill="#4AA8FF" {...ol(6)} /><path d="M-66 -160L-38 -250H38L66 -160Z" fill={lamp > 0.3 ? '#FFE5A0' : '#7A6A8A'} {...ol(7)} /></g>
        {back}
      </Layer>
      <Layer cam={cam}>{children}</Layer>
      <Layer cam={cam}><circle cx={-60} cy={1220} r={820} fill="url(#warm)" opacity={0.62 * lamp} />{open > 0 ? <circle cx={540} cy={800} r={760} fill="url(#cool)" opacity={0.13 * open} /> : null}
        {seq(26).map((i) => <circle key={i} cx={R(`mx${i}`, 100, 1000) + Math.sin(t * 0.5 + i) * 40} cy={R(`my${i}`, 500, 1650) - ((t * 14 + i * 30) % 160)} r={R(`mr${i}`, 1.5, 4)} fill="#EAF0FF" opacity={0.35} />)}</Layer></>;
  };
export const BedBack: React.FC = () => <g>
  <path d="M1452 1640V1010Q1452 940 1522 940H1556Q1606 940 1606 1010V1640Z" fill="url(#wood)" {...ol(8)} /><rect x={700} y={1430} width={800} height={120} fill="url(#wood)" {...ol(8)} />{[724, 1474].map((x) => <rect key={x} x={x - 20} y={1430} width={42} height={210} rx={8} fill="#7E4326" {...ol(7)} />)}
  <rect x={690} y={1360} width={780} height={96} rx={34} fill="#F3EEFF" {...ol(8)} /><path d="M1240 1366Q1220 1210 1340 1186Q1470 1176 1466 1300Q1462 1372 1400 1376Z" fill="#fff" {...ol(8)} /><path d="M1290 1330Q1320 1250 1410 1236" stroke="#C9C3DD" strokeWidth={8} fill="none" strokeLinecap="round" /></g>;
export const Quilt: React.FC<{lift?: number; t: number; shake?: number}> = ({lift = 0, t, shake = 0}) => { const j = Math.sin(t * 38) * shake; return <g>
  <path d={`M680 1590Q664 1420 700 1372Q800 ${1316 + j} 900 ${1330 - j}Q1010 ${1296 - lift + j} 1120 ${1316 - lift}Q1210 ${1330 - lift} 1216 1400Q1224 1520 1200 1600Q1130 1576 1060 1600Q990 1576 920 1602Q850 1578 780 1602Q730 1580 680 1590Z`} fill="url(#quilt)" {...ol(8)} />
  {[[780, 1440], [900, 1420], [1020, 1440], [1140, 1430], [840, 1530], [960, 1520], [1080, 1530]].map(([x, y]) => <path key={x} transform={`translate(${x} ${y}) scale(.72)`} d="M0-34l10 22 24 3-18 17 5 24-21-12-21 12 5-24-18-17 24-3z" fill="#FFC93D" />)}
  <path d={`M1060 ${1304 - lift}Q1010 1440 1060 1596M880 ${1334 - j}Q850 1450 886 1590`} stroke="#6E123C" strokeWidth={7} fill="none" opacity={0.55} /></g>; };
export const Chair: React.FC<{front?: boolean}> = ({front}) => front ? <g><path d="M-120 -230Q-150 -240 -146 -214L-112 -196H-60M120 -230Q150 -240 146 -214L112 -196H60" fill="none" {...ol(34)} /><path d="M-120 -230Q-150 -240 -146 -214L-112 -196H-60M120 -230Q150 -240 146 -214L112 -196H60" fill="none" stroke="#A8683A" strokeWidth={20} strokeLinecap="round" strokeLinejoin="round" /></g>
  : <g><path d="M-116 -120V-560Q-110 -640 0 -650Q110 -640 116 -560V-120Z" fill="url(#wood)" {...ol(8)} /><path d="M-84 -190V-540Q-80 -606 0 -612Q80 -606 84 -540V-190Z" fill="#4D8F7A" {...ol(6)} /><path d="M-130 -150H130V-100H-130Z" fill="#C98850" {...ol(8)} />{[-116, 116].map((x) => <path key={x} d={`M${x} -100V-6`} {...ol(32)} />)}{[-116, 116].map((x) => <path key={x} d={`M${x} -100V-6`} stroke="#8A4B28" strokeWidth={18} strokeLinecap="round" />)}<path d="M-190 -4Q0 46 190 -4" fill="none" {...ol(30)} /><path d="M-190 -4Q0 46 190 -4" fill="none" stroke="#A8683A" strokeWidth={16} strokeLinecap="round" /></g>;

// ---------------------------------------------------------------- kitchen. Floor line 1420, doorway on the right (x 860..1240), counter on the left.
export const Kitchen: React.FC<{cam: Cam; t: number; door?: number; children?: React.ReactNode; inDoor?: React.ReactNode}> = ({cam, t, door = 0, children, inDoor}) => <>
  <Layer cam={cam}><rect x={-1200} y={-900} width={3800} height={2330} fill="url(#kw)" />
    {seq(9).map((i) => <path key={i} d={`M-1200 ${830 + i * 72}H860`} stroke="#fff" opacity={0.1} strokeWidth={5} />)}{seq(20).map((i) => <path key={i} d={`M${-1100 + i * 100} 830V1420`} stroke="#fff" opacity={0.1} strokeWidth={5} />)}<path d="M-1200 830H850" stroke="#FFC93D" strokeWidth={12} opacity={0.7} />
    <rect x={-1200} y={1420} width={3800} height={1500} fill="#7A4A46" />{seq(30).map((i) => { const r = Math.floor(i / 10), c = i % 10; const y0 = 1420 + r * 130 + r * r * 20, y1 = 1420 + (r + 1) * 130 + (r + 1) * (r + 1) * 20; const X = (k: number, y: number) => 540 + (k - 5) * (190 + (y - 1420) * 0.35); return (r + c) % 2 ? <path key={i} d={`M${X(c, y0)} ${y0}H${X(c + 1, y0)}L${X(c + 1, y1)} ${y1}H${X(c, y1)}Z`} fill="#A06A55" opacity={0.6} /> : null; })}
    {/* window with moonlight */}
    <g transform="translate(120 560)"><rect x={-150} y={-170} width={300} height={320} fill="url(#wood)" {...ol(8)} /><rect x={-122} y={-142} width={244} height={264} fill="url(#sky)" {...ol(6)} /><circle cx={44} cy={-50} r={40} fill="url(#moon)" /><path d="M0 -142V122M-122 -10H122" {...ol(9)} /></g>
    <path d="M0 420L240 420 620 1900H40Z" fill="url(#beam)" opacity={0.42} />
    {/* shelf */}
    <g transform="translate(560 600)"><rect x={-210} y={0} width={420} height={24} fill="url(#wood)" {...ol(7)} />{[[-150, '#E8476A', 100], [-50, '#FFC93D', 126], [50, '#8A5AE0', 92], [150, '#4AA8FF', 112]].map(([x, c, h]) => <g key={x as number}><rect x={(x as number) - 38} y={-(h as number)} width={76} height={h as number} rx={13} fill={c as string} {...ol(7)} /><rect x={(x as number) - 34} y={-(h as number) - 20} width={68} height={24} rx={7} fill="#F4EFE2" {...ol(6)} /><path d={`M${(x as number) - 22} ${-(h as number) + 18}V-18`} stroke="#fff" opacity={0.5} strokeWidth={8} strokeLinecap="round" /></g>)}</g>
    <g>{[[420, 'M-6 0H6V86Q34 96 27 122Q0 140 -27 122Q-34 96 -6 86Z', '#D5DDE8'], [520, 'M-6 0H6V74H23V140H-23V74H-6Z', '#D5DDE8'], [640, 'M-6 0H6V62A50 50 0 1 1 -6 62Z', '#50587A']].map(([x, d, c], i) => <g key={i} transform={`translate(${x} 640) rotate(${Math.sin(t * 2.3 + i) * 5})`}><path d={d as string} fill={c as string} {...ol(6)} /></g>)}</g>
    {/* fridge */}
    <g transform="translate(-330 1430)"><rect x={-150} y={-640} width={300} height={640} rx={24} fill="url(#fr)" {...ol(8)} /><path d="M-150 -430H150" {...ol(7)} /><path d="M-112 -580V-480M-112 -390V-250" {...ol(12)} /><path d="M-146 -424H148" stroke="#B06BFF" strokeWidth={7} opacity={0.6 + 0.4 * Math.sin(t * 5)} /></g>
    {/* doorway */}
    <rect x={850} y={560} width={400} height={866} fill="url(#wood)" {...ol(8)} /><rect x={884} y={596} width={332} height={830} fill={door > 0.05 ? '#FFD07A' : '#12142E'} {...ol(6)} />
    {door > 0.05 ? <><rect x={884} y={596} width={332} height={830} fill="#FFF0C0" opacity={0.5 * door} /><path d={`M884 1426H1216L${1216 + 40 * door} 2100H${884 - 760 * door}Z`} fill="#FFC45C" opacity={0.4 * door} /></> : null}
    <clipPath id="kd"><rect x={884} y={300} width={332} height={1400} /></clipPath><g>{inDoor}</g>
    <path d={`M884 596L${884 + 332 * Math.cos(door * 1.75)} ${596 - Math.sin(door * 1.75) * 60}V${1426 + Math.sin(door * 1.75) * 90}L884 1426Z`} transform={door > 0 ? undefined : undefined} fill="#8A4B52" {...ol(8)} /></Layer>
  <Layer cam={cam}>{children}</Layer>
  <Layer cam={cam}><circle cx={400} cy={300} r={900} fill="url(#warm)" opacity={0.26} />{door ? <circle cx={1050} cy={1000} r={760} fill="url(#warm)" opacity={0.4 * door} /> : null}</Layer></>;
export const Counter: React.FC<{t: number}> = ({t}) => <g transform="translate(0 0)">
  <rect x={-160} y={1300} width={560} height={300} fill="url(#wood)" {...ol(8)} />{[-130, 130].map((x) => <g key={x}><rect x={x} y={1346} width={236} height={226} rx={8} fill="#A8683A" {...ol(6)} /><circle cx={x + (x < 0 ? 208 : 28)} cy={1460} r={10} fill="#FFD24A" {...ol(4)} /></g>)}<rect x={-190} y={1262} width={620} height={44} rx={8} fill="#F1E6D6" {...ol(8)} /><path d="M-170 1276H410" stroke="#fff" strokeWidth={8} opacity={0.7} />
  <g transform={`translate(-60 1262) rotate(${Math.sin(t * 40) * 0.7})`}><path d="M-80 0V-96H80V0Z" fill="url(#fr)" {...ol(7)} /><path d="M-90 -96Q0 -146 90 -96Z" fill="#D5DDE8" {...ol(7)} /><path d="M80 -74H146" {...ol(18)} /><rect x={-10} y={-150} width={20} height={30} fill="#E8476A" {...ol(5)} /></g>
  {seq(3).map((i) => { const q = (t * 0.6 + i / 3) % 1; return <circle key={i} cx={-60 + Math.sin(q * 6 + i) * 18} cy={1100 - q * 200} r={12 + q * 34} fill="#fff" opacity={0.32 * (1 - q)} />; })}</g>;
