import React from 'react';
import {AbsoluteFill, Audio, Easing, Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {Bedroom, Cat, Dada, Dentures, HeroBody, HeroHead, INK, Kitchen, Laddu, Limb, Mummy, Slipper} from './art';

for (const sub of ['latin', 'devanagari']) for (const w of ['800', '900'])
  loadFont({family: 'Poppins', url: staticFile(`fonts/poppins-${sub}-${w}-normal.woff2`), weight: w});

type Line = {id: string; who: string; text: string; start: number; end: number; mouth: number[]};
export type EpisodeProps = {duration: number; title: string; lines: Line[]; cues: Record<string, number>};
const COLORS: Record<string, string> = {dada: '#FFFFFF', mastu: '#FFE14D', shaitan: '#C9A2FF', mummy: '#FF8FB0', both: '#FFE14D'};
const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const OUT = [...Array(16)].map((_, i) => `${(Math.cos(i / 8 * Math.PI) * 7).toFixed(1)}px ${(Math.sin(i / 8 * Math.PI) * 7).toFixed(1)}px 0 ${INK}`).join(',') + ',0 12px 22px rgba(0,0,0,.5)';

const Caption: React.FC<{line: Line; t: number}> = ({line, t}) => {
  const words = line.text.split(' '); const total = words.join('').length; let acc = 0;
  return <div style={{position: 'absolute', left: 70, right: 70, top: 1330, height: 250, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignContent: 'center', columnGap: 22}}>
    {words.map((w, i) => {
      const a = line.start + (line.end - line.start) * acc / total; acc += w.length;
      const on = t >= a - 0.03; const p = interpolate(t, [a - 0.03, a + 0.1], [0.6, 1], {...cl, easing: Easing.out(Easing.back(2.5))});
      return <span key={i} style={{fontFamily: 'Poppins', fontWeight: 800, fontSize: 82, lineHeight: 1.3, color: COLORS[line.who], textShadow: OUT, opacity: on ? 1 : 0, transform: `scale(${p})`, display: 'inline-block'}}>{w}</span>;
    })}</div>;
};
const Boom: React.FC<{text: string; x: number; y: number; at: number; t: number; size?: number; rot?: number; color?: string; hold?: number}> = ({text, x, y, at, t, size = 130, rot = -8, color = '#FFE14D', hold = 0.6}) => {
  if (t < at || t > at + hold) return null;
  const p = interpolate(t, [at, at + 0.1], [0.3, 1], {...cl, easing: Easing.out(Easing.back(3))});
  return <text x={x} y={y} textAnchor="middle" transform={`rotate(${rot} ${x} ${y}) translate(${x} ${y}) scale(${p}) translate(${-x} ${-y})`} fontFamily="Poppins" fontWeight={900} fontSize={size}
    fill={color} stroke={INK} strokeWidth={size * 0.2} strokeLinejoin="round" paintOrder="stroke">{text}</text>;
};

export const Episode01: React.FC<EpisodeProps> = ({lines, cues: c, duration}) => {
  const frame = useCurrentFrame(); const {fps} = useVideoConfig(); const t = frame / fps;
  const L = Object.fromEntries(lines.map((l) => [l.id, l])) as Record<string, Line>;
  const cur = lines.find((l) => t >= l.start && t < l.end);
  const m = (...who: string[]) => (cur && who.includes(cur.who) ? cur.mouth[Math.floor((t - cur.start) * 30)] ?? 0 : 0);
  const hero = m('mastu', 'shaitan', 'both');
  const talks = cur?.who;
  const tilt = talks === 'shaitan' ? 5 : talks === 'mastu' ? -5 : 0;

  // shot list: [start time, name]
  const shots: [number, string][] = [
    [0, 'dada'], [L.m1.start - 0.12, 'bed'], [L.d2.start - 0.08, 'dada2'], [L.d2.end + 0.08, 'snore'], [L.m2.start - 0.12, 'bedHold'],
    [c.teeth - 0.12, 'cat'], [L.m3.start - 0.1, 'laugh'], [c.chime1 - 0.05, 'clock'], [c.morph - 0.35, 'morph'],
    [L.s4.start - 0.3, 'kitchen'], [c.step1 - 0.1, 'freeze'], [L.p1.start - 0.35, 'mummy'], [L.b1.start - 0.12, 'blame'], [L.p2.start - 0.15, 'mummy2'],
    [L.s6.start - 0.2, 'slap'], [L.m7.start - 0.4, 'bump'], [L.p3.start - 0.5, 'horns'], [c.endcard, 'end']];
  let k = 0; while (k + 1 < shots.length && t >= shots[k + 1][0]) k++;
  const [t0, shot] = shots[k]; const dur = (shots[k + 1]?.[0] ?? duration) - t0; const u = t - t0;
  const push = 1 + 0.07 * (u / dur);                                                     // slow push-in on every shot
  const punch = interpolate(u, [0, 0.18], [1.06, 1], {...cl, easing: Easing.out(Easing.quad)});
  const hit = (at: number, amp: number) => (t >= at ? amp * Math.exp(-(t - at) * 9) : 0);
  const sh = hit(0, 22) + hit(L.d1.end - 0.1, 16) + hit(c.morph, 34) + hit(c.crash, 24) + hit(c.step1, 8) + hit(c.step2, 12) + hit(c.step3, 16) + hit(c.slap, 40);
  const lightning = Math.max(hit(0, 1), hit(L.d1.end - 0.1, 0.9), hit(c.morph, 1));
  const bob = Math.sin(t * 5) * 6;
  const H = (p: React.ComponentProps<typeof HeroHead>) => <HeroHead {...p} />;

  const scene = (() => {
    switch (shot) {
      case 'dada': case 'dada2': case 'snore': {
        const snore = Math.max(0, Math.sin(((u - 0.1) / 0.8) * Math.PI * 2)); const asleep = shot === 'snore';
        return <><Bedroom t={t} flash={lightning} />
          <g transform={`translate(540 ${760 + (asleep ? 0 : bob)}) rotate(${asleep ? 7 : Math.sin(t * 7) * 2.2}) scale(${shot === 'dada2' ? 1.55 : 1.35})`}>
            <Dada t={t + 1} mouth={asleep ? 0.45 + 0.5 * snore : m('dada')} asleep={asleep} teeth={asleep ? snore : undefined} />
            {!asleep ? <><Limb from={[-300, 640]} to={[-150, 420]} bend={40} color="#F4EFE2" hand="#F5B27C" w={70} />{shot === 'dada' ? <path d="M-150 388V318" stroke={INK} strokeWidth={46} strokeLinecap="round" /> : null}{shot === 'dada' ? <path d="M-150 392V318" stroke="#F5B27C" strokeWidth={22} strokeLinecap="round" /> : null}</> : null}
          </g>
          {asleep ? [0, 1, 2].map((i) => { const q = (u * 0.9 + i / 3) % 1; return <text key={i} x={800 + q * 130} y={560 - q * 330} fontFamily="Poppins" fontWeight={900} fontSize={70 + q * 70} fill="#fff" stroke={INK} strokeWidth={16} paintOrder="stroke" opacity={1 - q}>Z</text>; }) : null}
          {!asleep ? <><defs><radialGradient id="torch" cx="50%" cy="44%" r="52%"><stop offset=".45" stopColor="#0A0520" stopOpacity={0} /><stop offset="1" stopColor="#0A0520" stopOpacity={0.88} /></radialGradient></defs><rect x={-200} y={-200} width={1480} height={2320} fill="url(#torch)" /></> : null}</>;
      }
      case 'bed': case 'bedHold': case 'laugh': case 'bump': {
        const devil = shot === 'bump' ? 1 : 0, laugh = shot === 'laugh', hold = shot === 'bedHold';
        const jig = laugh ? Math.sin(t * 32) * 14 : hold ? Math.sin(t * 40) * 5 : 0;
        return <><Bedroom t={t} />
          <path d="M120 1500V620Q120 500 300 500H780Q960 500 960 620V1500Z" fill="#B96F3A" {...{stroke: INK, strokeWidth: 18}} />
          <path d="M210 1000Q170 700 330 690H750Q910 700 870 1000Q850 1100 540 1100Q230 1100 210 1000Z" fill="#fff" stroke={INK} strokeWidth={16} />
          <g transform={`translate(540 ${860 + jig}) rotate(${laugh ? Math.sin(t * 16) * 8 : tilt}) scale(${laugh ? 1.15 : 1})`}>
            {H({t, devil, bump: devil === 1, mouth: hold ? Math.min(0.18, hero * 0.3) : hero, smile: hold ? 0.2 : devil && talks === 'shaitan' ? 0.4 : 1, eyes: laugh ? 'shut' : hold || talks === 'shaitan' ? 'wide' : 'open', look: hold ? [-0.8, 0.5] : talks === 'shaitan' ? [0.9, -0.2] : [0.2, 0]})}
          </g>
          <path d={`M60 1180Q300 ${1110 + jig} 540 1150Q780 ${1110 - jig} 1020 1180V2120H60Z`} fill="#E8213F" stroke={INK} strokeWidth={18} />
          {[[220, 1290], [540, 1340], [860, 1290], [380, 1520], [700, 1520], [220, 1740], [540, 1760], [860, 1740]].map(([x, y]) => <path key={`${x}${y}`} transform={`translate(${x} ${y})`} d="M0-34l10 22 24 3-18 17 5 24-21-12-21 12 5-24-18-17 24-3z" fill="#FFB92E" />)}
          <path d={`M60 1180Q300 ${1110 + jig} 540 1150Q780 ${1110 - jig} 1020 1180V1240Q780 1180 540 1215Q300 1180 60 1240Z`} fill="#fff" stroke={INK} strokeWidth={16} />
          {hold ? <><Limb from={[300, 1220]} to={[450, 985 + jig]} bend={0} color="#FFDA45" hand="#FFDA45" w={66} /><Limb from={[780, 1220]} to={[620, 985 + jig]} bend={0} color="#FFDA45" hand="#FFDA45" w={66} /></> : null}
          {hold ? [[250, 620], [840, 600]].map(([x, y], i) => <path key={i} transform={`translate(${x} ${y + ((t * 160 + i * 60) % 130)})`} d="M0-34Q26 6 0 24Q-26 6 0-34Z" fill="#6EC8FF" stroke={INK} strokeWidth={8} />) : null}
          {laugh ? <><Boom text="हा हा!" x={270} y={560} at={t0 + 0.1} t={t} hold={9} rot={-14} /><Boom text="हा हा हा!" x={700} y={380} at={t0 + 0.5} t={t} hold={9} rot={8} size={125} /></> : null}</>;
      }
      case 'cat': {
        const q = interpolate(t, [c.teeth, c.land], [0, 1], cl); const landed = t >= c.land;
        const sq = landed ? Math.exp(-(t - c.land) * 9) * Math.cos((t - c.land) * 32) : 0;
        return <><Bedroom t={t} /><path d="M160 1500Q540 1420 920 1500Q900 1600 540 1610Q180 1600 160 1500Z" fill="#E8213F" stroke={INK} strokeWidth={16} />
          <g transform={`translate(540 ${900 + 600 * 0}) scale(${1.15 + sq * 0.1} ${1.15 - sq * 0.12})`}><Cat t={t} teeth={landed} shock={landed && t < c.land + 0.3 ? 1 : q > 0 && !landed ? 1 : 0} /></g>
          {!landed && q > 0 ? <g transform={`translate(${-80 + 620 * q} ${1034 - 760 * Math.sin(q * Math.PI) * 0.9 - (1 - q) * 250}) rotate(${q * 720}) scale(1.6)`}><Dentures open={0.6} /></g> : null}
          {t > c.land + 0.3 ? <g transform={`translate(700 1010) rotate(${t * 200}) scale(${interpolate(t, [c.land + 0.3, c.land + 0.42, c.land + 0.7], [0, 6, 0], cl)})`}><path d="M0-14Q2-2 14 0 2 2 0 14-2 2-14 0-2-2 0-14Z" fill="#fff" stroke={INK} strokeWidth={1.4} /></g> : null}</>;
      }
      case 'clock': {
        const ring = Math.max(hit(c.chime1, 1), hit(c.chime2, 1)) * Math.sin(t * 60) * 7;
        return <><Bedroom t={t} /><g transform={`translate(540 800) rotate(${ring}) scale(1.25)`}>
          <circle r={330} fill="#B96F3A" stroke={INK} strokeWidth={20} /><circle r={265} fill="#FFF5D0" stroke={INK} strokeWidth={15} />
          {[...Array(12)].map((_, i) => <circle key={i} cx={Math.sin(i * Math.PI / 6) * 222} cy={-Math.cos(i * Math.PI / 6) * 222} r={i % 3 ? 9 : 17} fill={INK} />)}
          <path d="M0 0V-125" stroke={INK} strokeWidth={28} strokeLinecap="round" /><path d="M0 0V-190" stroke="#E8213F" strokeWidth={16} strokeLinecap="round" transform={`rotate(${interpolate(u, [0, 0.12], [-6, 0], cl)})`} /><circle r={24} fill={INK} /></g>
          <Boom text="टन!" x={360} y={390} at={c.chime1} t={t} size={180} rot={-14} hold={0.45} /><Boom text="टन!" x={800} y={1270} at={c.chime2} t={t} size={220} rot={10} hold={0.6} /></>;
      }
      case 'morph': {
        const devil = interpolate(t, [c.morph, c.morph + 0.55], [0, 1], cl); const pre = t < c.morph;
        const calm = ['s2', 'm5', 's3'].includes(cur?.id ?? '') || t > L.s2.start;
        const zoom = talks === 'shaitan' ? 1.42 : 1.22;
        return <><Bedroom t={t} flash={lightning} />
          {t < L.m4.start ? <g opacity={0.9}>{[...Array(14)].map((_, i) => { const q = ((t - c.morph) * 0.55 + random(i)) % 1; return t > c.morph ? <circle key={i} cx={540 + (random(`x${i}`) - 0.5) * 1000} cy={1500 - q * 1300} r={70 + 120 * q} fill={i % 2 ? '#7E40EA' : '#4A1FA8'} opacity={(1 - q) * 0.75} /> : null; })}</g> : null}
          <g transform={`translate(${540 + (pre ? Math.sin(t * 60) * 12 : 0)} ${780 + bob}) scale(${zoom})`}>
            <HeroBody devil={devil} handL={talks === 'mastu' ? [-265, 250 + Math.sin(t * 9) * 26] : [-235, 500]} handR={talks === 'shaitan' && !calm ? [285, 170 + Math.sin(t * 9) * 26] : cur?.id === 's3' ? [205, 215] : [235, 500]} />
            <g transform={`rotate(${tilt + (calm ? 0 : Math.sin(t * 8) * 2)})`}>{H({t, devil, mouth: pre ? 0.2 : hero, smile: calm && talks === 'shaitan' ? 0.15 : 1, eyes: pre || cur?.id === 's2' || cur?.id === 's3' || (t > L.s2.end && t < L.m5.start) ? 'wide' : 'open', look: talks === 'mastu' ? [0.9, 0] : [-0.6, 0], glow: t < L.m4.start && devil === 1 ? 0.6 + 0.4 * Math.sin(t * 12) : 0})}</g>
          </g>
          {cur?.id === 'm5' ? <g transform={`translate(${interpolate(t, [L.m5.start, L.m5.start + 0.2], [1300, 860], cl)} 420) rotate(9)`}><rect x={-140} y={-170} width={280} height={340} rx={12} fill="#fff" stroke={INK} strokeWidth={15} />
            <text x={0} y={-60} textAnchor="middle" fontFamily="Poppins" fontWeight={800} fontSize={64} fill="#E8213F">गणित</text><text x={0} y={40} textAnchor="middle" fontFamily="Poppins" fontWeight={800} fontSize={54} fill={INK}>17 × 23</text><text x={0} y={125} textAnchor="middle" fontFamily="Poppins" fontWeight={900} fontSize={76} fill={INK}>= ?</text></g> : null}</>;
      }
      case 'kitchen': case 'freeze': {
        const fall = interpolate(t, [L.s5.end + 0.2, c.crash], [0, 1], {...cl, easing: Easing.in(Easing.quad)}); const broken = t >= c.crash; const frozen = shot === 'freeze';
        const tug = t > L.m6.start && t < L.s5.end + 0.2 ? Math.sin(t * 17) * 46 : 0; const jx = 540 + tug + fall * 330, jy = 1110 + fall * 520;
        return <><Kitchen /><g transform={`translate(540 ${650 + (frozen ? 0 : bob)}) scale(1)`}>
            <HeroBody devil={1} handL={broken ? [-215, 420] : [-115 + tug, 450]} handR={broken ? [215, 420] : [115 + tug, 450]} />
            <g transform={`rotate(${frozen ? Math.sin(t * 50) * 1.2 : tilt})`}>{H({t, devil: 1, mouth: frozen ? 0.05 : broken ? 0.7 : hero, smile: broken ? -0.7 : 1, eyes: broken ? 'wide' : 'open', look: frozen ? [1, -0.1] : broken ? [0.7, 1] : talks === 'shaitan' ? [0, 0.9] : [0.8, 0.4]})}</g></g>
          <rect x={-200} y={1290} width={1480} height={60} fill="#F4EFE2" stroke={INK} strokeWidth={16} /><rect x={-200} y={1358} width={1480} height={800} fill="#9C5A2C" />
          {!broken ? <g transform={`translate(${jx} ${jy}) rotate(${fall * 130})`}><rect x={-130} y={-140} width={260} height={290} rx={40} fill="#CFF3FF" stroke={INK} strokeWidth={15} opacity={0.96} />
            <Laddu x={-60} y={92} /><Laddu x={56} y={94} /><Laddu x={-4} y={18} /><Laddu x={-66} y={-18} r={38} /><Laddu x={66} y={-14} r={40} /><rect x={-112} y={-184} width={224} height={52} rx={14} fill="#E8213F" stroke={INK} strokeWidth={14} /></g>
            : [...Array(9)].map((_, i) => { const a = (t - c.crash), q = Math.min(1, a / 0.75), vx = (random(`l${i}`) - 0.5) * 1150; return <Laddu key={i} x={760 + vx * q * 0.7 - 160 * q} y={1560 + (i % 3) * 90 - Math.abs(Math.sin(q * Math.PI * 1.5)) * 420 * (1 - q)} r={42} />; })}
          {cur?.id === 's4' ? <><Laddu x={150} y={1235} /></> : null}
          <Boom text="धड़ाम!" x={540} y={340} at={c.crash} t={t} size={200} hold={0.45} color="#FF5638" />
          <Boom text="चट" x={250} y={330} at={c.step1} t={t} size={105} hold={2} rot={-10} color="#fff" /><Boom text="चट" x={500} y={320} at={c.step2} t={t} size={135} hold={2} rot={4} color="#fff" /><Boom text="चट!" x={800} y={350} at={c.step3} t={t} size={165} hold={2} rot={10} color="#FF5638" />
          {frozen ? <rect x={-200} y={-200} width={1480} height={2320} fill="#0A0520" opacity={0.42} /> : null}</>;
      }
      case 'mummy': case 'mummy2': {
        const lit = shot === 'mummy2'; const p = shot === 'mummy' ? interpolate(u, [0, 0.35], [0, 1], cl) : 1;
        return <><rect x={-200} y={-200} width={1480} height={2320} fill={lit ? '#7A1140' : '#120733'} />
          {[...Array(14)].map((_, i) => <path key={i} transform={`translate(540 800) rotate(${i * 25.7 + t * 9})`} d="M0 0L-110 -1700H110Z" fill={lit ? '#A81C50' : '#2A1160'} opacity={0.8} />)}
          <g transform={`translate(540 ${800 + bob * 0.6}) scale(${(lit ? 1.18 : 1.05) * (0.8 + 0.2 * p)}) rotate(${Math.sin(t * 6)})`}><Mummy t={t} mouth={m('mummy')} hand={[300, lit ? 150 + Math.sin(t * 13) * 34 : 170]} /></g>
          {!lit ? <rect x={-200} y={-200} width={1480} height={2320} fill="#0A0520" opacity={0.72 * (1 - interpolate(u, [0.25, 0.5], [0, 1], cl))} /> : null}
          {cur?.id === 'p2' ? [...Array(3)].map((_, i) => <path key={i} transform={`translate(${190 + i * 30} ${270 + i * 26}) rotate(${-40 + i * 20})`} d="M0 0V-80" stroke="#FFE14D" strokeWidth={18} strokeLinecap="round" />) : null}</>;
      }
      case 'blame':
        return <><Kitchen /><g transform="translate(540 760) scale(1.25)"><HeroBody devil={1} handL={[95, 300 + Math.sin(t * 22) * 12]} handR={[-95, 375 + Math.sin(t * 22 + 1) * 12]} bendL={130} bendR={130} />
          <g transform={`rotate(${Math.sin(t * 20) * 3})`}>{H({t, devil: 1, mouth: hero, smile: 0.1, eyes: 'wide', look: [Math.sin(t * 14) > 0 ? 0.9 : -0.9, 0]})}</g>
        </g></>;
      case 'slap': {
        const fly = interpolate(t, [c.slap - 0.4, c.slap], [0, 1], {...cl, easing: Easing.in(Easing.quad)}); const done = t >= c.slap; const rec = done ? Math.exp(-(t - c.slap) * 4) : 0;
        return <><Kitchen /><g transform={`translate(${540 - rec * 60} ${780 + bob}) scale(1.2) rotate(${-rec * 18})`}><HeroBody devil={1} handL={[-235, 180 + Math.sin(t * 24) * 20]} handR={[235, 180 + Math.cos(t * 24) * 20]} />
            {H({t, devil: 1, mouth: done ? 0.6 : hero, smile: -0.8, eyes: done ? 'shut' : 'wide', look: [0.6, -0.4], bump: done})}
            {!done ? [-1, 1].map((s) => <path key={s} d={`M${s * 170} 40Q${s * 230} ${120 + Math.sin(t * 25) * 16} ${s * 215} 190`} fill="none" stroke="#6EC8FF" strokeWidth={24} strokeLinecap="round" />) : null}</g>
          {fly > 0 ? <g transform={done ? `translate(${800 + (t - c.slap) * 900} ${470 + (t - c.slap) * 500}) rotate(${(t - c.slap) * 900}) scale(1.2)` : `translate(${1250 - 470 * fly} ${-100 + 570 * fly}) rotate(${-fly * 700}) scale(1.2)`}><Slipper /></g> : null}
          {done ? [...Array(5)].map((_, i) => <path key={i} transform={`translate(${540 + Math.cos(t * 6 + i * 1.26) * 330} ${380 + Math.sin(t * 6 + i * 1.26) * 80})`} d="M0-42l12 27 30 4-22 21 6 30-26-15-26 15 6-30-22-21 30-4z" fill="#FFE14D" stroke={INK} strokeWidth={9} />) : null}
          <Boom text="चटाक!" x={540} y={340} at={c.slap} t={t} size={200} hold={0.8} color="#FF5638" /></>;
      }
      case 'horns': {
        const g = interpolate(t, [c.horns + 0.1, c.horns + 0.7], [0, 1], cl);
        return <><rect x={-200} y={-200} width={1480} height={2320} fill="#3A2580" /><path d="M80 1700V200Q80 80 200 80H880Q1000 80 1000 200V1700Z" fill="#FFB92E" stroke={INK} strokeWidth={18} />
          <g fill="#4B1B6B" transform={`translate(560 ${830 - g * 30}) scale(${1.12 + g * 0.1})`}><circle cy={-330} r={105} /><path d="M-290 330Q-350 -330 0 -330Q350 -330 290 330Z" /><path d="M-340 1700Q-340 400 -150 320H150Q340 400 340 1700Z" />
            <g transform={`translate(0 ${(1 - g) * 210})`}><path d="M-250 -170Q-330 -330 -210 -450Q-215 -330 -110 -270Z" /><path d="M250 -170Q330 -330 210 -450Q215 -330 110 -270Z" /></g></g>
          <g transform={`translate(430 ${1060 + bob * 0.4}) scale(.8)`}><Mummy t={t} calm mouth={m('mummy')} glow={g} hand={[290, 200]} /></g>
          <defs><radialGradient id="vg" cx="50%" cy="45%" r="60%"><stop offset=".4" stopColor="#0A0520" stopOpacity={0} /><stop offset="1" stopColor="#0A0520" stopOpacity={0.35 + 0.55 * g} /></radialGradient></defs><rect x={-200} y={-200} width={1480} height={2320} fill="url(#vg)" /></>;
      }
      default: return <rect x={-200} y={-200} width={1480} height={2320} fill="#0A0520" />;
    }
  })();

  const pop = (d: number) => spring({frame: frame - Math.round((c.endcard + d) * fps), fps, config: {damping: 11, stiffness: 170}});
  return (
    <AbsoluteFill style={{backgroundColor: INK}}>
      <Audio src={staticFile('audio/mix.wav')} />
      <AbsoluteFill style={{transform: `translate(${Math.sin(frame * 2.7) * sh}px,${Math.cos(frame * 3.4) * sh}px) scale(${push * punch + sh / 600})`, transformOrigin: '50% 42%'}}>
        <svg viewBox="0 0 1080 1920" width={1080} height={1920} overflow="visible">{scene}</svg>
      </AbsoluteFill>
      <AbsoluteFill style={{backgroundColor: '#fff', opacity: lightning * 0.75}} />
      {shot === 'end' ? <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', gap: 34, paddingBottom: 260}}>
        <div style={{transform: `scale(${pop(0)})`, fontFamily: 'Poppins', fontWeight: 900, fontSize: 150, lineHeight: 1.2, color: '#FFE14D', textShadow: OUT}}>मम्मी का राज़</div>
        <div style={{transform: `scale(${pop(0.18)})`, fontFamily: 'Poppins', fontWeight: 800, fontSize: 74, color: '#fff'}}>अगले एपिसोड में!</div>
        <Img src={staticFile('brand/logo.png')} style={{width: 330, borderRadius: 70, marginTop: 30, transform: `scale(${pop(0.32)})`}} />
        <div style={{transform: `scale(${pop(0.5)})`, background: '#E8213F', borderRadius: 99, padding: '18px 54px', fontFamily: 'Poppins', fontWeight: 900, fontSize: 62, color: '#fff'}}>SUBSCRIBE</div>
      </AbsoluteFill> : <Img src={staticFile('brand/logo.png')} style={{position: 'absolute', top: 130, left: 44, width: 110, borderRadius: 24, opacity: 0.85}} />}
      {cur && !cur.id.match(/^(m3)$/) ? <Caption line={cur} t={t} /> : null}
    </AbsoluteFill>
  );
};
