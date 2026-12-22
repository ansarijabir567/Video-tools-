import React from 'react';
import {AbsoluteFill, Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';

// Motion-graphic B-roll drawn in code (no stock footage, no app logos).
export type Overlay =
  | {type: 'confetti'; at: number; dur: number}
  | {type: 'calendar'; at: number; dur: number; big: string; head: string; sub: string; color?: string}
  | {type: 'clock'; at: number; dur: number; from: string; to: string; spin?: number; label?: string; color?: string}
  | {type: 'hearts'; at: number; dur: number; n?: number}
  | {type: 'phone'; at: number; dur: number; speed?: number}
  | {type: 'notify'; at: number; dur: number; title: string; body: string}
  | {type: 'xlist'; at: number; dur: number; items: {at: number; text: string}[]}
  | {type: 'dawa'; at: number; dur: number; text: string}
  | {type: 'label'; at: number; dur: number; text: string; top?: number; size?: number}
  | {type: 'flash'; at: number; dur: number; color?: string}
  | {type: 'dip'; at: number; dur: number};

const FONT = 'Poppins, "Noto Sans Devanagari", "Noto Color Emoji", sans-serif';
const shadow = '0 18px 50px rgba(0,0,0,0.45)';
const outline = [...Array(12)].map((_, i) => {
  const a = (i / 12) * Math.PI * 2;
  return `${(Math.cos(a) * 4).toFixed(1)}px ${(Math.sin(a) * 4).toFixed(1)}px 0 #000`;
}).join(',');

// in/out envelope: spring in, quick fade out
const useLife = (at: number, dur: number) => {
  const frame = useCurrentFrame(); const {fps} = useVideoConfig();
  const local = frame - Math.round(at * fps); const end = Math.round(dur * fps);
  const enter = spring({frame: local, fps, config: {damping: 12, stiffness: 140}});
  const exit = interpolate(local, [end - 8, end], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return {local, end, fps, enter, exit, t: local / fps, visible: local >= 0 && local <= end};
};

const toMin = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };

const Confetti: React.FC<{at: number; dur: number}> = ({at, dur}) => {
  const {visible, t, exit} = useLife(at, dur);
  if (!visible) return null;
  const cols = ['#FFE14D', '#FF4D6D', '#4DD2FF', '#7CFF6B', '#B98CFF', '#FF9F1C'];
  return (
    <AbsoluteFill style={{opacity: exit}}>
      {[...Array(90)].map((_, i) => {
        const x = random(`x${i}`) * 1080, vy = 500 + random(`v${i}`) * 700, sway = 40 + random(`s${i}`) * 60;
        const y = -60 - random(`d${i}`) * 400 + vy * t, r = random(`r${i}`) * 360 + t * (200 + random(`w${i}`) * 400);
        const w = 14 + random(`z${i}`) * 14;
        return <div key={i} style={{position: 'absolute', left: x + Math.sin(t * 4 + i) * sway, top: y, width: w, height: w * 0.45,
          background: cols[i % cols.length], borderRadius: 3, transform: `rotate(${r}deg)`}} />;
      })}
    </AbsoluteFill>
  );
};

const Calendar: React.FC<Extract<Overlay, {type: 'calendar'}>> = ({at, dur, big, head, sub, color = '#E53935'}) => {
  const {visible, enter, exit, local, fps} = useLife(at, dur);
  if (!visible) return null;
  const tick = spring({frame: local - 10, fps, config: {damping: 9}});
  return (
    <div style={{position: 'absolute', top: 150, right: 56, width: 340, borderRadius: 34, overflow: 'hidden', background: '#fff',
      boxShadow: shadow, transform: `scale(${enter}) rotate(${(1 - enter) * -14 + 4}deg)`, opacity: exit, fontFamily: FONT}}>
      <div style={{background: color, color: '#fff', fontWeight: 900, fontSize: 40, textAlign: 'center', padding: '12px 0'}}>{head}</div>
      <div style={{fontWeight: 900, fontSize: 150, lineHeight: 1.05, textAlign: 'center', color: '#111', paddingTop: 8}}>{big}</div>
      <div style={{fontWeight: 800, fontSize: 38, textAlign: 'center', color: '#333', paddingBottom: 18}}>
        {sub} <span style={{display: 'inline-block', transform: `scale(${tick})`}}>✅</span></div>
    </div>
  );
};

const Clock: React.FC<Extract<Overlay, {type: 'clock'}>> = ({at, dur, from, to, spin, label, color = '#FFE14D'}) => {
  const {visible, enter, exit, t} = useLife(at, dur);
  if (!visible) return null;
  const s = Math.min(spin ?? dur * 0.7, dur);
  let a = toMin(from), b = toMin(to); if (b < a) b += 24 * 60;
  const p = interpolate(t, [0.15, 0.15 + s], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  const m = a + (b - a) * p; const hh = Math.floor(m / 60) % 24, mm = Math.floor(m % 60);
  const disp = `${((hh + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'AM' : 'PM'}`;
  const R = 130;
  return (
    <div style={{position: 'absolute', top: 140, right: 60, width: 320, display: 'flex', flexDirection: 'column', alignItems: 'center',
      transform: `scale(${enter})`, opacity: exit, fontFamily: FONT}}>
      <svg width={2 * R + 20} height={2 * R + 20} viewBox={`${-R - 10} ${-R - 10} ${2 * R + 20} ${2 * R + 20}`} style={{filter: 'drop-shadow(0 14px 30px rgba(0,0,0,.5))'}}>
        <circle r={R} fill="#fff" stroke="#111" strokeWidth={12} />
        {[...Array(12)].map((_, i) => <line key={i} x1={0} y1={-R + 16} x2={0} y2={-R + (i % 3 ? 30 : 42)} stroke="#111" strokeWidth={i % 3 ? 5 : 9}
          transform={`rotate(${i * 30})`} strokeLinecap="round" />)}
        <line x1={0} y1={10} x2={0} y2={-R * 0.52} stroke="#111" strokeWidth={14} strokeLinecap="round" transform={`rotate(${(m / 60) * 30})`} />
        <line x1={0} y1={14} x2={0} y2={-R * 0.8} stroke="#E53935" strokeWidth={8} strokeLinecap="round" transform={`rotate(${(m % 60) * 6})`} />
        <circle r={12} fill="#111" />
      </svg>
      <div style={{marginTop: 10, fontWeight: 900, fontSize: 56, color, textShadow: outline}}>{disp}</div>
      {label ? <div style={{fontWeight: 900, fontSize: 46, color: '#fff', textShadow: outline, opacity: p > 0.98 ? 1 : 0}}>{label}</div> : null}
    </div>
  );
};

const Heart: React.FC<{size: number; color?: string}> = ({size, color = '#FF2D55'}) => (
  <svg width={size} height={size} viewBox="0 0 24 24"><path fill={color} stroke="#fff" strokeWidth={1.2}
    d="M12 21s-7.5-4.6-10-9.3C.4 8.4 2.2 4.5 6 4.5c2.2 0 3.6 1.3 6 3.7 2.4-2.4 3.8-3.7 6-3.7 3.8 0 5.6 3.9 4 7.2C19.5 16.4 12 21 12 21z" /></svg>
);

const Hearts: React.FC<{at: number; dur: number; n?: number}> = ({at, dur, n = 14}) => {
  const {visible, t, local, fps, exit} = useLife(at, dur);
  if (!visible) return null;
  const big = spring({frame: local, fps, config: {damping: 7, stiffness: 180}});
  return (
    <AbsoluteFill style={{opacity: exit}}>
      <div style={{position: 'absolute', right: 120, top: 760, transform: `scale(${big * 1.0}) rotate(-8deg)`}}><Heart size={260} /></div>
      <div style={{position: 'absolute', right: 150, top: 1010, fontFamily: FONT, fontWeight: 900, fontSize: 70, color: '#fff', textShadow: outline,
        transform: `scale(${big})`}}>+1</div>
      {[...Array(n)].map((_, i) => {
        const d = random(`hd${i}`) * 0.5; const tt = Math.max(0, t - d);
        const x = 760 + random(`hx${i}`) * 260 + Math.sin(tt * 5 + i) * 30, y = 1500 - tt * (600 + random(`hv${i}`) * 500);
        return tt > 0 ? <div key={i} style={{position: 'absolute', left: x, top: y, opacity: interpolate(tt, [0, 0.1, 1.4], [0, 1, 0], {extrapolateRight: 'clamp'})}}>
          <Heart size={50 + random(`hs${i}`) * 50} color={i % 3 ? '#FF2D55' : '#FF7AA2'} /></div> : null;
      })}
    </AbsoluteFill>
  );
};

const Phone: React.FC<{at: number; dur: number; speed?: number}> = ({at, dur, speed = 1}) => {
  const {visible, enter, exit, t} = useLife(at, dur);
  if (!visible) return null;
  const tiles = ['#FF6B6B,#FFD93D', '#6BCB77,#4D96FF', '#B983FF,#FF6FB5', '#FF9F45,#F94C66', '#00C9A7,#845EC2', '#FFC75F,#FF6F91'];
  const H = 640, off = (t * 1100 * speed) % (tiles.length * H);
  return (
    <div style={{position: 'absolute', right: 70, top: 300, width: 380, height: 760, borderRadius: 56, background: '#111', padding: 18,
      boxShadow: shadow, transform: `translateX(${(1 - enter) * 500}px) rotate(6deg)`, opacity: exit}}>
      <div style={{width: '100%', height: '100%', borderRadius: 40, overflow: 'hidden', position: 'relative', background: '#000'}}>
        {[...Array(tiles.length * 2)].map((_, i) => (
          <div key={i} style={{position: 'absolute', left: 0, right: 0, height: H - 10, top: i * H - off,
            background: `linear-gradient(160deg,${tiles[i % tiles.length]})`, display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end', padding: 24}}>
            <div style={{display: 'flex', flexDirection: 'column', gap: 18, alignItems: 'center'}}>
              <Heart size={62} /><div style={{width: 54, height: 54, borderRadius: 27, background: 'rgba(255,255,255,.85)'}} />
            </div>
          </div>
        ))}
        <div style={{position: 'absolute', top: 18, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 34,
          color: '#fff', textShadow: outline}}>⬆ स्क्रॉल ⬆</div>
      </div>
    </div>
  );
};

const Notify: React.FC<Extract<Overlay, {type: 'notify'}>> = ({at, dur, title, body}) => {
  const {visible, enter, exit} = useLife(at, dur);
  if (!visible) return null;
  return (
    <div style={{position: 'absolute', top: 120, left: 60, right: 60, borderRadius: 36, background: 'rgba(250,250,252,0.96)', padding: '26px 30px',
      display: 'flex', gap: 24, alignItems: 'center', boxShadow: shadow, transform: `translateY(${(1 - enter) * -300}px)`, opacity: exit, fontFamily: FONT}}>
      <div style={{width: 96, height: 96, borderRadius: 24, background: 'linear-gradient(135deg,#FF7A00,#E0218A,#7B2FF7)', display: 'flex',
        alignItems: 'center', justifyContent: 'center', fontSize: 56}}>🔔</div>
      <div><div style={{fontWeight: 900, fontSize: 40, color: '#111'}}>{title}</div><div style={{fontWeight: 700, fontSize: 34, color: '#444'}}>{body}</div></div>
    </div>
  );
};

const XList: React.FC<Extract<Overlay, {type: 'xlist'}>> = ({at, dur, items}) => {
  const {visible, exit} = useLife(at, dur);
  const frame = useCurrentFrame(); const {fps} = useVideoConfig();
  if (!visible) return null;
  return (
    <div style={{position: 'absolute', top: 120, left: 50, right: 50, display: 'flex', flexWrap: 'wrap', gap: 22, justifyContent: 'center', opacity: exit}}>
      {items.map((it, i) => {
        const l = frame - Math.round(it.at * fps); if (l < 0) return null;
        const s = spring({frame: l, fps, config: {damping: 10, stiffness: 170}});
        const x = spring({frame: l - 6, fps, config: {damping: 8, stiffness: 200}});
        return (
          <div key={i} style={{position: 'relative', padding: '16px 44px 16px 34px', marginRight: 18, borderRadius: 26, background: '#fff', boxShadow: shadow, transform: `scale(${s})`,
            fontFamily: FONT, fontWeight: 900, fontSize: 52, color: '#222'}}>
            {it.text}
            <div style={{position: 'absolute', right: -40, top: -40, fontSize: 56, transform: `scale(${x}) rotate(${(1 - x) * 90}deg)`}}>❌</div>
          </div>
        );
      })}
    </div>
  );
};

const Dawa: React.FC<{at: number; dur: number; text: string}> = ({at, dur, text}) => {
  const {visible, enter, exit, t} = useLife(at, dur);
  if (!visible) return null;
  const bob = Math.sin(t * 5) * 10;
  return (
    <div style={{position: 'absolute', top: 130, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26,
      opacity: exit, transform: `scale(${enter})`, fontFamily: FONT}}>
      <div style={{width: 300, height: 120, borderRadius: 60, overflow: 'hidden', display: 'flex', boxShadow: shadow, border: '6px solid #fff',
        transform: `rotate(${-18 + Math.sin(t * 3) * 6}deg) translateY(${bob}px)`}}>
        <div style={{flex: 1, background: 'linear-gradient(180deg,#FF5A5F,#C81D25)'}} />
        <div style={{flex: 1, background: 'linear-gradient(180deg,#FFFFFF,#DDE3EA)'}} />
      </div>
      <div style={{display: 'flex', alignItems: 'center', gap: 18, padding: '18px 34px', borderRadius: 999, background: '#fff', boxShadow: shadow}}>
        <svg width="58" height="58" viewBox="0 0 24 24"><path fill="#111" d="M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2z" /></svg>
        <span style={{fontWeight: 900, fontSize: 54, color: '#111'}}>{text}</span>
      </div>
    </div>
  );
};

const Label: React.FC<Extract<Overlay, {type: 'label'}>> = ({at, dur, text, top = 200, size = 64}) => {
  const {visible, enter, exit} = useLife(at, dur);
  if (!visible) return null;
  return <div style={{position: 'absolute', top, left: 40, right: 40, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: size,
    color: '#fff', textShadow: outline, transform: `scale(${enter})`, opacity: exit}}>{text}</div>;
};

const Flash: React.FC<{at: number; dur: number; color?: string; dip?: boolean}> = ({at, dur, color = '#fff', dip}) => {
  const {visible, t} = useLife(at, dur);
  if (!visible) return null;
  const o = dip ? interpolate(t, [0, dur / 2, dur], [0, 1, 0]) : interpolate(t, [0, 0.05, dur], [0, 0.9, 0]);
  return <AbsoluteFill style={{background: dip ? '#000' : color, opacity: o}} />;
};

export const Overlays: React.FC<{items: Overlay[]}> = ({items}) => (
  <>
    {items.map((o, i) => {
      switch (o.type) {
        case 'confetti': return <Confetti key={i} {...o} />;
        case 'calendar': return <Calendar key={i} {...o} />;
        case 'clock': return <Clock key={i} {...o} />;
        case 'hearts': return <Hearts key={i} {...o} />;
        case 'phone': return <Phone key={i} {...o} />;
        case 'notify': return <Notify key={i} {...o} />;
        case 'xlist': return <XList key={i} {...o} />;
        case 'dawa': return <Dawa key={i} {...o} />;
        case 'label': return <Label key={i} {...o} />;
        case 'flash': return <Flash key={i} at={o.at} dur={o.dur} color={o.color} />;
        case 'dip': return <Flash key={i} at={o.at} dur={o.dur} dip />;
      }
    })}
  </>
);

// Video punch-ins / shakes: returns a CSS transform for the main video at the current time.
export type Punch = {at: number; dur: number; scale: number; shake?: number};
export const punchTransform = (punches: Punch[], t: number) => {
  let s = 1, x = 0, y = 0;
  for (const p of punches) {
    if (t < p.at || t > p.at + p.dur) continue;
    const k = (t - p.at) / p.dur;
    const e = k < 0.15 ? k / 0.15 : 1 - Math.pow((k - 0.15) / 0.85, 2) * 0.6;   // snap in, ease part way back
    s *= 1 + (p.scale - 1) * e;
    if (p.shake) { const a = p.shake * (1 - k); x += Math.sin(t * 90) * a; y += Math.cos(t * 77) * a; }
  }
  return `translate(${x}px, ${y}px) scale(${s})`;
};
