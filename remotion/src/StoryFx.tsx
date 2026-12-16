import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

// Motion-graphic "beats" that illustrate words of a scary story. All drawn here (SVG/CSS), no assets.
export type FxType = 'house' | 'door' | 'payal' | 'claws' | 'fire' | 'inverter' | 'knock';
export type Fx = {type: FxType; at: number; dur: number};

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const font = '"Poppins", "Noto Sans Devanagari", sans-serif';
const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const OUT = '0 0 18px rgba(0,0,0,0.9), 0 6px 0 #000';

// common in/out envelope
const useEnv = (at: number, dur: number) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const k = frame / fps - at;
  const local = frame - Math.round(at * fps);
  const inS = spring({frame: local, fps, config: {damping: 12, stiffness: 140}});
  const out = interpolate(k, [dur - 0.3, dur], [1, 0], clamp);
  return {k, local, inS, out, fps, frame, on: k >= 0 && k <= dur};
};

// haunted house on a hill, moon behind it, bats flapping across the top
const House: React.FC<{at: number; dur: number}> = ({at, dur}) => {
  const {k, inS, out, on, frame} = useEnv(at, dur);
  if (!on) return null;
  const win = rnd(Math.floor(frame / 3)) > 0.3 ? '#FFD25A' : '#5a3b00';
  return (
    <AbsoluteFill style={{opacity: out}}>
      <div style={{position: 'absolute', right: 30, top: 170, transform: `translateY(${(1 - inS) * -260}px)`, opacity: inS}}>
        <svg width="420" height="360" viewBox="0 0 420 360">
          <circle cx="290" cy="110" r="80" fill="#F2F0D8" opacity="0.92" />
          <circle cx="290" cy="110" r="105" fill="#F2F0D8" opacity="0.12" />
          <path d="M0 360 Q120 250 230 290 Q330 320 420 280 L420 360 Z" fill="#06070c" />
          <g fill="#0b0d16">
            <rect x="110" y="170" width="150" height="130" />
            <polygon points="95,175 185,95 275,175" />
            <rect x="200" y="110" width="40" height="70" />
            <polygon points="192,115 220,60 248,115" />
            <rect x="150" y="250" width="34" height="50" fill="#000" />
          </g>
          <rect x="128" y="195" width="26" height="30" fill={win} />
          <rect x="214" y="195" width="26" height="30" fill={win} opacity="0.85" />
          <rect x="212" y="130" width="16" height="22" fill={win} opacity="0.7" />
          <path d="M60 300 L60 230 M60 250 L40 225 M60 262 L82 238 M60 240 L72 215" stroke="#06070c" strokeWidth="7" strokeLinecap="round" />
        </svg>
      </div>
      {[0, 1, 2, 3].map((i) => {
        const p = (k - i * 0.18) / 1.9;
        if (p < 0 || p > 1) return null;
        const x = 1180 - p * 1400;
        const y = 260 + i * 70 + Math.sin(p * 12 + i) * 30;
        const flap = Math.sin(frame * 1.6 + i * 2) > 0 ? 1 : 0.35;
        return (
          <svg key={i} width="110" height="60" viewBox="-55 -30 110 60" style={{position: 'absolute', left: x, top: y}}>
            <path d={`M0 0 Q-20 ${-25 * flap} -50 ${-12 * flap} Q-38 0 -30 8 Q-15 2 0 10 Q15 2 30 8 Q38 0 50 ${-12 * flap} Q20 ${-25 * flap} 0 0 Z`} fill="#050507" />
            <circle cx="-4" cy="2" r="2" fill="#f33" /><circle cx="4" cy="2" r="2" fill="#f33" />
          </svg>
        );
      })}
    </AbsoluteFill>
  );
};

// door swings shut with "धड़ाम!"
const Door: React.FC<{at: number; dur: number}> = ({at, dur}) => {
  const {k, inS, out, on, local} = useEnv(at, dur);
  if (!on) return null;
  const shutAt = 0.55;
  const swing = interpolate(k, [0, shutAt], [-70, 0], {...clamp, easing: (x) => x * x * x});
  const shake = k > shutAt && k < shutAt + 0.2 ? (rnd(local) - 0.5) * 20 : 0;
  const boom = spring({frame: local - Math.round(shutAt * 30), fps: 30, config: {damping: 8, stiffness: 220}});
  return (
    <AbsoluteFill style={{opacity: out}}>
      <div style={{position: 'absolute', left: 50, top: 300, opacity: inS, transform: `translateX(${shake}px)`, perspective: 700}}>
        <div style={{width: 230, height: 380, background: '#0a0806', border: '10px solid #2a1c10', borderRadius: '110px 110px 6px 6px',
          boxShadow: '0 0 40px rgba(0,0,0,0.8)', overflow: 'hidden', position: 'relative'}}>
          <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(90deg,#3b2614,#5a3a1e 40%,#3b2614)',
            transformOrigin: 'left center', transform: `rotateY(${swing}deg)`, borderRadius: '100px 100px 0 0'}}>
            {[0, 1, 2].map((i) => <div key={i} style={{position: 'absolute', left: 30 + i * 60, top: 20, bottom: 20, width: 4, background: 'rgba(0,0,0,0.35)'}} />)}
            <div style={{position: 'absolute', right: 26, top: 190, width: 18, height: 18, borderRadius: 9, background: '#c9a24a'}} />
          </div>
        </div>
      </div>
      {k > shutAt ? (
        <div style={{position: 'absolute', left: 40, top: 230, fontFamily: font, fontWeight: 900, fontSize: 96, color: '#FFD84D',
          transform: `rotate(-10deg) scale(${boom})`, textShadow: OUT}}>धड़ाम!</div>
      ) : null}
    </AbsoluteFill>
  );
};

// anklet bells shimmering on both sides + "छन छन"
const Payal: React.FC<{at: number; dur: number}> = ({at, dur}) => {
  const {k, inS, out, on, frame} = useEnv(at, dur);
  if (!on) return null;
  const side = (left: boolean) => {
    const sway = Math.sin(k * 9 + (left ? 0 : 1)) * 10;
    return (
      <div style={{position: 'absolute', [left ? 'left' : 'right']: 30, top: 820, transform: `rotate(${sway}deg) scale(${inS})`,
        transformOrigin: 'top center'} as React.CSSProperties}>
        <svg width="230" height="160" viewBox="0 0 230 160">
          <path d="M10 30 Q115 90 220 30" stroke="#E8C25A" strokeWidth="7" fill="none" />
          {[...Array(7)].map((_, i) => {
            const x = 25 + i * 30, y = 30 + Math.sin((i / 6) * Math.PI) * 34;
            return <g key={i}><line x1={x} y1={y} x2={x} y2={y + 22} stroke="#E8C25A" strokeWidth="3" />
              <circle cx={x} cy={y + 32} r="11" fill="#F7D86B" stroke="#a37a1c" strokeWidth="3" />
              <circle cx={x - 3} cy={y + 28} r="3" fill="#fff" opacity="0.8" /></g>;
          })}
        </svg>
        {[...Array(6)].map((_, i) => {
          const tw = (Math.sin(frame * 0.7 + i * 2.3) + 1) / 2;
          return <div key={i} style={{position: 'absolute', left: 20 + rnd(i) * 190, top: 40 + rnd(i + 9) * 110, width: 14, height: 14,
            background: '#fff', opacity: tw, transform: `rotate(45deg) scale(${0.5 + tw})`, boxShadow: '0 0 14px #ffe27a',
            clipPath: 'polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%)'}} />;
        })}
      </div>
    );
  };
  return (
    <AbsoluteFill style={{opacity: out}}>
      {side(true)}{side(false)}
      <div style={{position: 'absolute', left: 0, right: 0, top: 230, textAlign: 'center', fontFamily: font, fontWeight: 900, fontSize: 100,
        color: '#FFE27A', textShadow: '0 0 30px rgba(255,210,90,0.8), 0 6px 0 #000', transform: `scale(${inS}) rotate(${Math.sin(k * 10) * 3}deg)`}}>
        छन... छन...</div>
    </AbsoluteFill>
  );
};

// three red claw slashes ripping across the screen
const Claws: React.FC<{at: number; dur: number}> = ({at, dur}) => {
  const {k, on} = useEnv(at, dur);
  if (!on) return null;
  const out = interpolate(k, [dur - 0.4, dur], [1, 0], clamp);
  return (
    <AbsoluteFill style={{opacity: out}}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{position: 'absolute'}}>
        <defs><filter id="glow"><feGaussianBlur stdDeviation="6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
        {[0, 1, 2].map((i) => {
          const d = interpolate(k, [i * 0.06, i * 0.06 + 0.18], [0, 1], clamp);
          const x0 = 850 + i * 70, y0 = 200, x1 = 770 + i * 70, y1 = 1080;
          return <path key={i} d={`M${x0} ${y0} Q${(x0 + x1) / 2 + 40} ${(y0 + y1) / 2} ${x0 + (x1 - x0) * d} ${y0 + (y1 - y0) * d}`}
            stroke="#C8001E" strokeWidth={34 - i * 4} strokeLinecap="round" fill="none" filter="url(#glow)" opacity="0.92" />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

// flames licking up from the bottom + warm flicker on the whole frame
const Fire: React.FC<{at: number; dur: number}> = ({at, dur}) => {
  const {k, out, on, frame} = useEnv(at, dur);
  if (!on) return null;
  const rise = interpolate(k, [0, 0.4], [0, 1], clamp);
  return (
    <AbsoluteFill style={{opacity: out}}>
      <AbsoluteFill style={{background: `rgba(255,110,20,${0.08 + 0.06 * Math.sin(frame * 0.9)})`, mixBlendMode: 'screen'}} />
      {[...Array(16)].map((_, i) => {
        const h = (170 + rnd(i) * 200) * rise * (0.8 + 0.25 * Math.sin(frame * 0.5 + i * 1.7));
        return <div key={i} style={{position: 'absolute', bottom: -30, left: i * 70 - 20 + Math.sin(frame * 0.3 + i) * 8, width: 110, height: h,
          background: 'radial-gradient(ellipse at 50% 100%, #fff3b0 0%, #ffb02e 25%, #ff5a0a 50%, rgba(200,20,0,0) 75%)',
          borderRadius: '50% 50% 40% 40% / 70% 70% 30% 30%', filter: 'blur(3px)', mixBlendMode: 'screen'}} />;
      })}
    </AbsoluteFill>
  );
};

// home inverter: battery drains, power light turns red, "OFF" with a spark
const Inverter: React.FC<{at: number; dur: number}> = ({at, dur}) => {
  const {k, inS, out, on, local} = useEnv(at, dur);
  if (!on) return null;
  const level = interpolate(k, [0.15, 0.75], [1, 0], clamp);
  const dead = k > 0.75;
  const spark = dead && k < 1.0;
  const bars = Math.ceil(level * 4);
  return (
    <AbsoluteFill style={{opacity: out}}>
      <div style={{position: 'absolute', left: 50, top: 330, transform: `scale(${inS}) translateX(${spark ? (rnd(local) - 0.5) * 16 : 0}px)`,
        transformOrigin: 'left top'}}>
        <div style={{width: 250, height: 300, borderRadius: 22, background: 'linear-gradient(160deg,#3a3f48,#1c1f25)',
          border: '5px solid #555b66', boxShadow: '0 10px 40px rgba(0,0,0,0.7)', position: 'relative'}}>
          <div style={{position: 'absolute', top: 22, left: 22, right: 22, height: 70, borderRadius: 10, background: dead ? '#0a0c0a' : '#9fe07a',
            boxShadow: dead ? 'none' : '0 0 18px rgba(160,255,120,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'monospace', fontWeight: 900, fontSize: 40, color: dead ? '#300' : '#123'}}>{dead ? '' : `${Math.round(level * 100)}%`}</div>
          <div style={{position: 'absolute', left: 40, top: 120, display: 'flex', gap: 12}}>
            {[0, 1, 2, 3].map((i) => <div key={i} style={{width: 34, height: 90, borderRadius: 6,
              background: i < bars ? (bars <= 1 ? '#ff3b30' : '#6bdc4a') : '#2a2d33'}} />)}
          </div>
          <div style={{position: 'absolute', right: 26, bottom: 26, width: 34, height: 34, borderRadius: 17,
            background: dead ? '#ff1a1a' : '#36d46a', boxShadow: `0 0 22px ${dead ? '#ff1a1a' : '#36d46a'}`,
            opacity: dead ? (Math.floor(local / 5) % 2 ? 1 : 0.3) : 1}} />
          <div style={{position: 'absolute', left: 28, bottom: 28, fontFamily: font, fontWeight: 800, fontSize: 30, color: '#aab'}}>INVERTER</div>
        </div>
        {spark ? <svg width="160" height="160" viewBox="-80 -80 160 160" style={{position: 'absolute', right: -70, top: -60}}>
          {[...Array(8)].map((_, i) => { const a = i * Math.PI / 4 + local; return <line key={i} x1={Math.cos(a) * 15} y1={Math.sin(a) * 15}
            x2={Math.cos(a) * (40 + rnd(i + local) * 30)} y2={Math.sin(a) * (40 + rnd(i + local) * 30)} stroke="#FFE680" strokeWidth="6" strokeLinecap="round" />; })}
        </svg> : null}
      </div>
      {dead ? <div style={{position: 'absolute', left: 330, top: 380, fontFamily: font, fontWeight: 900, fontSize: 120, color: '#FF3B3B',
        transform: `rotate(-8deg) scale(${spring({frame: local - 23, fps: 30, config: {damping: 8, stiffness: 220}})})`, textShadow: OUT}}>OFF!</div> : null}
    </AbsoluteFill>
  );
};

// someone knocking on the gate: closed door jolts on each knock, "खट!" pops
const Knock: React.FC<{at: number; dur: number}> = ({at, dur}) => {
  const {k, inS, out, on} = useEnv(at, dur);
  if (!on) return null;
  const knocks = [0.1, 0.52, 0.94, 1.6, 2.02];
  const hit = knocks.reduce((m, t0) => (k >= t0 && k < t0 + 0.15 ? Math.max(m, 1 - (k - t0) / 0.15) : m), 0);
  return (
    <AbsoluteFill style={{opacity: out}}>
      <div style={{position: 'absolute', left: 50, top: 330, opacity: inS, transform: `translateX(${-hit * 14}px) scale(${1 + hit * 0.03})`}}>
        <div style={{width: 230, height: 380, background: 'linear-gradient(90deg,#3b2614,#5a3a1e 40%,#3b2614)', border: '10px solid #2a1c10',
          borderRadius: '110px 110px 6px 6px', boxShadow: `0 0 ${30 + hit * 40}px rgba(0,0,0,0.85)`, position: 'relative'}}>
          {[0, 1, 2].map((i) => <div key={i} style={{position: 'absolute', left: 30 + i * 60, top: 20, bottom: 20, width: 4, background: 'rgba(0,0,0,0.35)'}} />)}
          <div style={{position: 'absolute', left: 26, top: 190, width: 18, height: 18, borderRadius: 9, background: '#c9a24a'}} />
        </div>
      </div>
      {knocks.map((t0, i) => {
        if (k < t0 || k > t0 + 0.7) return null;
        const s = spring({frame: Math.round((k - t0) * 30), fps: 30, config: {damping: 8, stiffness: 240}});
        const o = interpolate(k - t0, [0.45, 0.7], [1, 0], clamp);
        return <div key={i} style={{position: 'absolute', left: 200 + (i % 3) * 110 - 60, top: 240 + (i % 2) * 110,
          fontFamily: font, fontWeight: 900, fontSize: 92, color: '#FFD84D', opacity: o,
          transform: `rotate(${(i % 2 ? 8 : -8)}deg) scale(${s})`, textShadow: OUT}}>खट!</div>;
      })}
    </AbsoluteFill>
  );
};

export const StoryFx: React.FC<{fx: Fx[]}> = ({fx}) => (
  <>
    {fx.map((f, i) => {
      const C = {house: House, door: Door, payal: Payal, claws: Claws, fire: Fire, inverter: Inverter, knock: Knock}[f.type];
      return <C key={i} at={f.at} dur={f.dur} />;
    })}
  </>
);
