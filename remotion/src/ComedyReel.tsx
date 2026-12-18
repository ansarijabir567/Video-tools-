import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {HindiReel, ReelProps} from './HindiReel';
import {EndSequence, EndSeqProps} from './EndSequence';

// Funny / vlog reel: HindiReel (video, captions, voice, music) plus comedy styling on top:
// focus zooms onto a point, zoom punches, shakes, emoji/label stickers, meme text, a gold hook,
// a "caught on camera" REC frame, a "थोड़ी देर बाद…" time card with fast-forward badge, white flashes,
// channel watermark and the reel-style Like / Subscribe / Follow ending.
export type Cue = {src: string; at: number; volume?: number};
export type Sticker = {
  at: number; dur: number; x: number; y: number;  // centre, px
  text: string;
  kind?: 'emoji' | 'pill' | 'gold' | 'tag';      // emoji: bare emoji; pill: white text on a coloured pill; gold: gold SVG word; tag: small rotated label
  size?: number; rot?: number; color?: string;
};
export type ComedyProps = ReelProps & {
  hook?: {end: number; text: string; big: string; emoji?: string};
  focus?: {at: number; dur: number; x: number; y: number; zoom: number}[];  // ease in, hold, ease out around (x,y)
  punches?: number[];
  shakes?: {at: number; amp?: number}[];
  flashes?: number[];
  stickers?: Sticker[];
  memes?: {at: number; dur: number; text: string; top?: number; size?: number}[];  // big impact meme words
  rec?: {at: number; dur: number; text: string};
  timecard?: {at: number; dur: number; text: string; ff?: string};
  ffBadge?: {at: number; dur: number; text: string};
  hud?: {from: number; to: number; left: string; right: string; events: {at: number; hp: number}[]; ko?: number; round?: string; koAt?: {x: number; y: number; size: number}};
  errors?: {at: number; dur: number; title: string; text: string; y?: number}[];
  rains?: {at: number; dur: number; emojis: string[]; sides?: boolean}[];
  cutaways?: [number, number][];   // meme cutaway ranges: the HUD and title strip hide here
  strip?: {from: number; to: number; text: string; y?: number};  // persistent white title strip (reference-reel style)
  drifts?: {at: number; dur: number}[];  // slow push-in / pull-out across each story shot (alternating), keeps shots alive
  whips?: number[];   // scene-change whip: blur + zoom kick around these cut times
  cues?: Cue[];
  channel?: string; watermarkFrom?: number;
  endSeq?: EndSeqProps;
};

const font = '"Poppins", "Noto Sans Devanagari", "Noto Color Emoji", sans-serif';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const OUTLINE = (w: number, c = '#000') => [...Array(16)].map((_, i) => {
  const a = (i / 16) * Math.PI * 2;
  return `${(Math.cos(a) * w).toFixed(1)}px ${(Math.sin(a) * w).toFixed(1)}px 0 ${c}`;
}).join(',');

const GoldWord: React.FC<{text: string; size: number; id: string; width?: number}> = ({text, size, id, width}) => {
  const frame = useCurrentFrame();
  const w = width ?? Math.round(size * 0.62 * [...text].length + size);
  const h = Math.round(size * 1.45);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{overflow: 'visible',
      filter: 'drop-shadow(0 8px 0 #3a1d00) drop-shadow(0 0 22px rgba(255,190,40,0.6))'}}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="0.35">
          <stop offset="0" stopColor="#9a6400" />
          <stop offset="0.2" stopColor="#FFD24D" />
          <stop offset={Math.min(0.95, Math.max(0.05, ((frame * 2.5) % 140 - 20) / 100))} stopColor="#FFF8D0" />
          <stop offset="0.6" stopColor="#FFC21A" />
          <stop offset="0.85" stopColor="#B8860B" />
          <stop offset="1" stopColor="#FFE27A" />
        </linearGradient>
      </defs>
      <text x={w / 2} y={h * 0.74} textAnchor="middle" fontFamily={font} fontWeight={900} fontSize={size}
        fill={`url(#${id})`} stroke="#4a2600" strokeWidth={Math.max(4, size / 30)} paintOrder="stroke">{text}</text>
    </svg>
  );
};

const Hook: React.FC<{end: number; text: string; big: string; emoji?: string}> = ({end, text, big, emoji}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  if (t >= end) return null;
  const pop = spring({frame: frame + 3, fps, config: {damping: 9, stiffness: 180}});
  const bigIn = spring({frame: frame + 5, fps, config: {damping: 10, stiffness: 190}});
  const out = interpolate(t, [end - 0.2, end], [1, 0], clamp);
  const wob = Math.sin(t * 9) * 2.5;
  return (
    <AbsoluteFill style={{opacity: out}}>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.2) 22%, rgba(0,0,0,0) 32%)'}} />
      <div style={{position: 'absolute', top: 150, left: 20, right: 20, textAlign: 'center'}}>
        <div style={{fontFamily: font, fontWeight: 800, fontSize: 66, color: '#fff', opacity: pop,
          transform: `translateY(${(1 - pop) * -30}px)`, textShadow: OUTLINE(4) + ', 0 6px 16px rgba(0,0,0,0.6)'}}>{text}</div>
        <div style={{display: 'inline-flex', alignItems: 'center', marginTop: -6,
          transform: `scale(${0.2 + 0.8 * bigIn}) rotate(${-3 + wob}deg)`}}>
          <GoldWord text={big} size={150} id="goldHookC" />
          {emoji ? <span style={{fontFamily: font, fontSize: 150, marginLeft: -40, transform: `rotate(${wob * 3}deg)`, display: 'inline-block'}}>{emoji}</span> : null}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const StickerView: React.FC<{s: Sticker; i: number}> = ({s, i}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const k = frame / fps - s.at;
  if (k < 0 || k > s.dur) return null;
  const inS = spring({frame: frame - Math.round(s.at * fps), fps, config: {damping: 8, stiffness: 200}});
  const out = interpolate(k, [s.dur - 0.18, s.dur], [1, 0], clamp);
  const wob = Math.sin(k * 7 + i) * 4;
  const size = s.size ?? (s.kind === 'emoji' || !s.kind ? 140 : 58);
  let body: React.ReactNode;
  if (s.kind === 'pill') {
    body = <div style={{fontFamily: font, fontWeight: 900, fontSize: size, color: '#fff', whiteSpace: 'nowrap',
      background: s.color ?? 'linear-gradient(90deg,#ff2d55,#ff7a18)', padding: `${size * 0.16}px ${size * 0.5}px`, borderRadius: size,
      border: '5px solid #fff', boxShadow: '0 10px 28px rgba(0,0,0,0.45)', textShadow: '0 3px 0 rgba(0,0,0,0.35)'}}>{s.text}</div>;
  } else if (s.kind === 'tag') {
    body = <div style={{fontFamily: font, fontWeight: 900, fontSize: size, color: '#111', whiteSpace: 'nowrap',
      background: s.color ?? '#FFE14D', padding: `${size * 0.12}px ${size * 0.4}px`, borderRadius: 12,
      border: '5px solid #111', boxShadow: '8px 8px 0 #111'}}>{s.text}</div>;
  } else if (s.kind === 'gold') {
    body = <GoldWord text={s.text} size={size} id={`gold${i}`} />;
  } else {
    body = <div style={{fontFamily: font, fontSize: size, lineHeight: 1, filter: 'drop-shadow(0 8px 10px rgba(0,0,0,0.45))'}}>{s.text}</div>;
  }
  return (
    <div style={{position: 'absolute', left: s.x, top: s.y, opacity: out,
      transform: `translate(-50%, -50%) scale(${inS}) rotate(${(s.rot ?? 0) + wob}deg)`}}>{body}</div>
  );
};

const Meme: React.FC<{at: number; dur: number; text: string; top?: number; size?: number}> = ({at, dur, text, top, size}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const local = frame - Math.round(at * fps);
  const k = local / fps;
  if (k < 0 || k > dur) return null;
  const s = spring({frame: local, fps, config: {damping: 7, stiffness: 260}});
  const o = interpolate(k, [dur - 0.2, dur], [1, 0], clamp);
  const j = local < 10 ? (rnd(local * 9) - 0.5) * 30 : (rnd(local) - 0.5) * 6;
  const fs = size ?? 120;
  return (
    <div style={{position: 'absolute', top: top ?? 260, left: 0, right: 0, textAlign: 'center', opacity: o,
      transform: `translateX(${j}px) scale(${0.3 + 0.7 * s}) rotate(-4deg)`}}>
      <span style={{fontFamily: 'Impact, "Poppins", "Noto Sans Devanagari", sans-serif', fontWeight: 900, fontSize: fs, color: '#fff',
        letterSpacing: 2, textShadow: OUTLINE(7) + ', 0 0 30px rgba(255,0,0,0.75), 0 12px 0 #000'}}>{text}</span>
    </div>
  );
};

const Rec: React.FC<{at: number; dur: number; text: string}> = ({at, dur, text}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const k = frame / fps - at;
  if (k < 0 || k > dur) return null;
  const o = interpolate(k, [0, 0.05, dur - 0.2, dur], [0, 1, 1, 0], clamp);
  const blink = Math.floor(k * 3) % 2 === 0;
  const pop = spring({frame: frame - Math.round((at + 0.1) * fps), fps, config: {damping: 8, stiffness: 220}});
  const c = '#fff';
  const corner = (pos: React.CSSProperties) => <div style={{position: 'absolute', width: 90, height: 90, borderColor: c, borderStyle: 'solid', borderWidth: 0, ...pos}} />;
  return (
    <AbsoluteFill style={{opacity: o}}>
      {corner({top: 130, left: 60, borderTopWidth: 7, borderLeftWidth: 7})}
      {corner({top: 130, right: 60, borderTopWidth: 7, borderRightWidth: 7})}
      {corner({bottom: 150, left: 60, borderBottomWidth: 7, borderLeftWidth: 7})}
      {corner({bottom: 150, right: 60, borderBottomWidth: 7, borderRightWidth: 7})}
      <div style={{position: 'absolute', top: 165, left: 100, display: 'flex', alignItems: 'center', gap: 14,
        fontFamily: 'monospace', fontWeight: 700, fontSize: 48, color: c, textShadow: '0 2px 6px #000'}}>
        <div style={{width: 32, height: 32, borderRadius: 16, background: '#FF2020', opacity: blink ? 1 : 0.2, boxShadow: '0 0 14px #f22'}} />REC
      </div>
      <div style={{position: 'absolute', top: 260, left: 0, right: 0, textAlign: 'center', transform: `scale(${pop}) rotate(-3deg)`}}>
        <span style={{fontFamily: font, fontWeight: 900, fontSize: 96, color: '#fff', background: '#E0001B', padding: '8px 34px',
          borderRadius: 18, border: '6px solid #fff', boxShadow: '0 12px 30px rgba(0,0,0,0.5)'}}>{text}</span>
      </div>
    </AbsoluteFill>
  );
};

const TimeCard: React.FC<{at: number; dur: number; text: string}> = ({at, dur, text}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const k = frame / fps - at;
  if (k < 0 || k > dur) return null;
  const s = spring({frame: frame - Math.round(at * fps), fps, config: {damping: 10, stiffness: 160}});
  const o = interpolate(k, [dur - 0.25, dur], [1, 0], clamp);
  const bounce = Math.sin(k * 8) * 6;
  return (
    <div style={{position: 'absolute', top: 700, left: 0, right: 0, textAlign: 'center', opacity: o,
      transform: `scale(${s}) translateY(${bounce}px) rotate(-2deg)`}}>
      <span style={{fontFamily: font, fontWeight: 900, fontSize: 104, color: '#4B1E00', background: 'linear-gradient(180deg,#FFF06A,#FFB800)',
        padding: '16px 44px', borderRadius: 30, border: '8px solid #4B1E00', boxShadow: '12px 12px 0 #4B1E00'}}>{text}</span>
    </div>
  );
};

const FfBadge: React.FC<{at: number; dur: number; text: string}> = ({at, dur, text}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const k = frame / fps - at;
  if (k < 0 || k > dur) return null;
  const o = interpolate(k, [0, 0.1, dur - 0.15, dur], [0, 1, 1, 0], clamp);
  const pulse = 1 + 0.06 * Math.sin(k * 12);
  return (
    <div style={{position: 'absolute', top: 170, right: 70, opacity: o, transform: `scale(${pulse})`, fontFamily: font, fontWeight: 900,
      fontSize: 64, color: '#fff', textShadow: OUTLINE(4)}}>{'▶▶ '}{text}</div>
  );
};

// fighting-game HUD: two health bars, the left one drops on each event, K.O. at the end
const Hud: React.FC<NonNullable<ComedyProps['hud']>> = ({from, to, left, right, events, ko, round, koAt}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  if (t < from || t > to) return null;
  const inS = spring({frame: frame - Math.round(from * fps), fps, config: {damping: 12, stiffness: 160}});
  const out = interpolate(t, [to - 0.25, to], [1, 0], clamp);
  let hp = 100, ghost = 100, hitK = 99;
  for (const e of events) {
    if (t >= e.at) {
      const k = t - e.at;
      ghost = hp; hp = e.hp; hitK = k;
      ghost = interpolate(k, [0.25, 0.8], [ghost, hp], clamp);
    }
  }
  const shake = hitK < 0.35 ? (rnd(frame * 5) - 0.5) * 18 * (1 - hitK / 0.35) : 0;
  const low = hp <= 30;
  const blink = low && Math.floor(t * 6) % 2 === 0;
  const bar = (pct: number, ghostPct: number, flip: boolean, name: string, flash: boolean) => (
    <div style={{width: 400, display: 'flex', flexDirection: 'column', alignItems: flip ? 'flex-end' : 'flex-start'}}>
      <div style={{width: 400, height: 40, background: '#300', border: '5px solid #fff', borderRadius: 8, overflow: 'hidden', position: 'relative',
        boxShadow: '0 6px 16px rgba(0,0,0,0.5)', transform: flip ? 'scaleX(-1)' : undefined}}>
        <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: `${ghostPct}%`, background: '#fff6'}} />
        <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: `${pct}%`,
          background: flash ? '#fff' : pct <= 30 ? 'linear-gradient(180deg,#ff6b6b,#c40000)' : 'linear-gradient(180deg,#9dff6b,#1fb800)'}} />
      </div>
      <div style={{fontFamily: font, fontWeight: 900, fontSize: 40, color: '#fff', textShadow: OUTLINE(4), marginTop: 2}}>{name}</div>
    </div>
  );
  const koK = ko !== undefined ? t - ko : -1;
  const koS = koK >= 0 ? spring({frame: frame - Math.round(ko! * fps), fps, config: {damping: 6, stiffness: 240}}) : 0;
  return (
    <AbsoluteFill style={{opacity: out}}>
      <div style={{position: 'absolute', top: 120, left: 40, right: 40, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
        transform: `translateY(${(1 - inS) * -200}px)`}}>
        <div style={{transform: `translateX(${shake}px)`}}>{bar(hp, ghost, false, left, hitK < 0.08 || blink)}</div>
        <div style={{fontFamily: 'Impact, Poppins, sans-serif', fontWeight: 900, fontSize: 64, color: '#FFE14D', textShadow: OUTLINE(5), marginTop: -6}}>VS</div>
        {bar(100, 100, true, right, false)}
      </div>
      {round && t - from < 1.1 ? (
        <div style={{position: 'absolute', top: 250, left: 0, right: 0, textAlign: 'center', fontFamily: 'Impact, Poppins, sans-serif', fontSize: 70,
          color: '#fff', textShadow: OUTLINE(5), opacity: interpolate(t - from, [0, 0.1, 0.9, 1.1], [0, 1, 1, 0], clamp)}}>{round}</div>
      ) : null}
      {koK >= 0 ? (
        <div style={{position: 'absolute', top: koAt ? koAt.y : 260, ...(koAt ? {left: koAt.x - 540, width: 1080} : {left: 0, right: 0}), textAlign: 'center', transform: `scale(${0.2 + 0.8 * koS}) rotate(-6deg)`}}>
          <span style={{fontFamily: 'Impact, Poppins, sans-serif', fontWeight: 900, fontSize: koAt ? koAt.size : 200, color: '#FF2A2A', letterSpacing: 6,
            textShadow: OUTLINE(9, '#fff') + ', 0 14px 0 #000'}}>K.O.!</span>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// fake system error dialog (generic, no OS logos)
const ErrorBox: React.FC<{at: number; dur: number; title: string; text: string; y?: number}> = ({at, dur, title, text, y}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const k = frame / fps - at;
  if (k < 0 || k > dur) return null;
  const s = spring({frame: frame - Math.round(at * fps), fps, config: {damping: 9, stiffness: 220}});
  const o = interpolate(k, [dur - 0.15, dur], [1, 0], clamp);
  // copies stack up like a frozen screen
  const copies = Math.min(4, 1 + Math.floor(Math.max(0, k - 0.6) / 0.25));
  return (
    <AbsoluteFill style={{opacity: o}}>
      {[...Array(copies)].map((_, i) => (
        <div key={i} style={{position: 'absolute', left: 110 + i * 34, top: (y ?? 1080) + i * 34, width: 800, transform: i === 0 ? `scale(${s})` : undefined,
          background: '#ECECEC', border: '3px solid #555', borderRadius: 10, boxShadow: '0 16px 40px rgba(0,0,0,0.5)', overflow: 'hidden'}}>
          <div style={{background: 'linear-gradient(90deg,#1f4fd1,#3b7bff)', padding: '10px 18px', display: 'flex', justifyContent: 'space-between',
            fontFamily: font, fontWeight: 800, fontSize: 34, color: '#fff'}}><span>{title}</span><span style={{background: '#e33', padding: '0 14px', borderRadius: 4}}>✕</span></div>
          <div style={{padding: '22px 26px', display: 'flex', alignItems: 'center', gap: 22}}>
            <div style={{width: 70, height: 70, borderRadius: 35, background: '#e22', color: '#fff', fontFamily: font, fontWeight: 900, fontSize: 52,
              display: 'flex', justifyContent: 'center', alignItems: 'center', flexShrink: 0}}>✕</div>
            <div style={{fontFamily: font, fontWeight: 800, fontSize: 44, color: '#111', lineHeight: 1.25}}>{text}</div>
          </div>
          <div style={{display: 'flex', justifyContent: 'flex-end', padding: '0 26px 20px'}}>
            <div style={{border: '3px solid #333', padding: '4px 40px', fontFamily: font, fontWeight: 800, fontSize: 34, background: '#fff'}}>OK</div>
          </div>
        </div>
      ))}
    </AbsoluteFill>
  );
};

// emoji rain: falling, spinning emojis (sides = keep the middle clear for faces)
const Rain: React.FC<{at: number; dur: number; emojis: string[]; sides?: boolean}> = ({at, dur, emojis, sides}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const k = frame / fps - at;
  if (k < 0 || k > dur + 1.5) return null;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {[...Array(22)].map((_, i) => {
        const start = rnd(i + 7) * dur;
        const kk = k - start;
        if (kk < 0 || kk > 1.6) return null;
        let x = rnd(i) * 1000;
        if (sides) x = i % 2 ? -10 + rnd(i) * 140 : 930 + rnd(i) * 110;
        const yy = -150 + kk * (1300 + rnd(i + 3) * 700);
        const size = 80 + rnd(i + 11) * 70;
        return <div key={i} style={{position: 'absolute', left: x, top: yy, fontFamily: font, fontSize: size,
          transform: `rotate(${(rnd(i + 5) - 0.5) * 360 * kk}deg)`}}>{emojis[i % emojis.length]}</div>;
      })}
    </AbsoluteFill>
  );
};

// persistent title strip: white band, bold black text, emojis (like the reference reel)
const Strip: React.FC<{from: number; to: number; text: string; y?: number}> = ({from, to, text, y}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  if (t < from || t > to) return null;
  const inS = spring({frame: frame - Math.round(from * fps), fps, config: {damping: 14, stiffness: 160}});
  const o = interpolate(t, [to - 0.2, to], [1, 0], clamp);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: y ?? 1188, height: 92, background: '#fff', opacity: o,
      transform: `scaleX(${inS})`, display: 'flex', justifyContent: 'center', alignItems: 'center',
      boxShadow: '0 6px 18px rgba(0,0,0,0.35)'}}>
      <span style={{fontFamily: font, fontWeight: 900, fontSize: 58, color: '#111', whiteSpace: 'nowrap'}}>{text}</span>
    </div>
  );
};

export const ComedyReel: React.FC<ComedyProps> = (p) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const f = (s: number) => Math.max(0, Math.round(s * fps));

  // camera: focus zoom (around a point), punches, shakes
  let zoom = 1, ox = 540, oy = 960;
  for (const fo of p.focus ?? []) {
    const k = t - fo.at;
    if (k >= 0 && k < fo.dur) {
      const e = Math.min(0.35, fo.dur / 3);
      const a = interpolate(k, [0, e, fo.dur - e, fo.dur], [0, 1, 1, 0], clamp);
      const ease = a * a * (3 - 2 * a);
      zoom *= 1 + (fo.zoom - 1) * ease; ox = fo.x; oy = fo.y;
    }
  }
  (p.drifts ?? []).forEach((d, i) => {
    const k = (t - d.at) / d.dur;
    if (k >= 0 && k < 1) zoom *= i % 2 ? 1.07 - 0.05 * k : 1.02 + 0.05 * k;
  });
  for (const pt of p.punches ?? []) {
    const k = t - pt;
    if (k >= 0 && k < 0.5) zoom *= 1 + 0.08 * interpolate(k, [0, 0.06, 0.5], [0, 1, 0], {extrapolateRight: 'clamp'});
  }
  let dx = 0, dy = 0, rot = 0;
  for (const sh of p.shakes ?? []) {
    const k = t - sh.at;
    if (k >= 0 && k < 0.7) {
      const amp = Math.exp(-k * 6) * (sh.amp ?? 40);
      dx += (rnd(frame * 3) - 0.5) * amp; dy += (rnd(frame * 7 + 1) - 0.5) * amp; rot += (rnd(frame * 11 + 2) - 0.5) * amp / 25;
    }
  }
  let flash = 0;
  for (const fl of p.flashes ?? []) {
    const k = t - fl;
    if (k >= 0 && k < 0.3) flash = Math.max(flash, interpolate(k, [0, 0.03, 0.3], [0, 0.85, 0], clamp));
  }
  let blur = 0;
  for (const w of p.whips ?? []) {
    const k = t - w;
    if (k > -0.12 && k < 0.16) {
      const a = 1 - Math.abs(k) / (k < 0 ? 0.12 : 0.16);
      blur = Math.max(blur, 16 * a); zoom *= 1 + 0.1 * a; dx += (k < 0 ? -1 : 1) * 60 * a;
    }
  }
  const ended = p.endSeq && t >= p.endSeq.at;
  const inCut = (p.cutaways ?? []).some(([a, b]) => t >= a && t < b);

  return (
    <AbsoluteFill style={{backgroundColor: 'black', overflow: 'hidden'}}>
      <AbsoluteFill style={{transformOrigin: `${ox}px ${oy}px`, transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg) scale(${zoom})`, filter: blur > 0.5 ? `blur(${blur.toFixed(1)}px)` : undefined}}>
        <HindiReel {...p} layer="base" />
      </AbsoluteFill>
      <HindiReel {...p} layer="captions" />
      {flash > 0 ? <AbsoluteFill style={{backgroundColor: `rgba(255,255,255,${flash})`}} /> : null}
      {(p.stickers ?? []).map((s, i) => <StickerView key={`s${i}`} s={s} i={i} />)}
      {(p.memes ?? []).map((m, i) => <Meme key={`m${i}`} {...m} />)}
      {p.rec ? <Rec {...p.rec} /> : null}
      {p.timecard ? <TimeCard {...p.timecard} /> : null}
      {p.ffBadge ? <FfBadge {...p.ffBadge} /> : null}
      {p.hud && !inCut ? <Hud {...p.hud} /> : null}
      {p.strip && !inCut ? <Strip {...p.strip} /> : null}
      {(p.rains ?? []).map((r, i) => <Rain key={`r${i}`} {...r} />)}
      {(p.errors ?? []).map((e, i) => <ErrorBox key={`e${i}`} {...e} />)}
      {p.hook ? <Hook {...p.hook} /> : null}
      {p.channel && t >= (p.watermarkFrom ?? 0) && !ended ? (
        <div style={{position: 'absolute', top: 70, left: 50, fontFamily: font, fontWeight: 800, fontSize: 34, color: 'rgba(255,255,255,0.8)',
          textShadow: '0 2px 8px rgba(0,0,0,0.8)', opacity: interpolate(t, [p.watermarkFrom ?? 0, (p.watermarkFrom ?? 0) + 0.5], [0, 1], clamp)}}>
          @{p.channel}</div>) : null}
      {p.endSeq ? <EndSequence {...p.endSeq} /> : null}
      {(p.cues ?? []).map((c, i) => (
        <Sequence key={`c${i}`} from={f(c.at)}>
          <Audio src={staticFile(c.src)} volume={c.volume ?? 0.5} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
