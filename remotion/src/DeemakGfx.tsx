import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig, staticFile, random, Easing} from 'remotion';
import {loadFont} from '@remotion/fonts';

for (const sub of ['latin', 'devanagari']) {
  for (const w of [700, 800, 900]) {
    loadFont({family: 'Poppins', url: staticFile(`fonts/poppins-${sub}-${w}-normal.woff2`), weight: String(w)});
  }
}
const F = 'Poppins';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// Film grain + vignette shared by every card.
const Grain: React.FC<{opacity?: number}> = ({opacity = 0.08}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <svg width="100%" height="100%" style={{opacity, mixBlendMode: 'overlay'}}>
        <filter id={`g${frame % 4}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={frame % 13} />
        </filter>
        <rect width="100%" height="100%" filter={`url(#g${frame % 4})`} />
      </svg>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,.75) 100%)'}} />
    </AbsoluteFill>
  );
};

const fadeOut = (frame: number, dur: number, len = 12) => interpolate(frame, [dur - len, dur], [1, 0], clamp);

// 1. Title: "दीमक" with cracks and crawling termites eating it.
export const DTitle: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const s = spring({frame, fps, config: {damping: 14, mass: 0.8}});
  const crack = interpolate(frame, [25, 70], [0, 1], clamp);
  const shake = frame > 25 && frame < 75 ? Math.sin(frame * 2.3) * 3 * (1 - crack) : 0;
  const bugs = new Array(26).fill(0).map((_, i) => {
    const x0 = random(`x${i}`) * 1920, y0 = 380 + random(`y${i}`) * 320;
    const ang = random(`a${i}`) * Math.PI * 2;
    const t = Math.max(0, frame - 20 - random(`d${i}`) * 30);
    return {x: x0 + Math.cos(ang) * t * 4, y: y0 + Math.sin(ang) * t * 2 + Math.sin(t * 0.6 + i) * 6, o: t > 0 ? 1 : 0, r: ang};
  });
  const cracks = ['M760 420 L820 520 L800 600 L860 690', 'M1120 400 L1090 500 L1150 560 L1120 680', 'M960 380 L940 470 L990 540', 'M640 560 L720 580 L760 640', 'M1240 520 L1180 560 L1210 640'];
  return (
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 50%, #2a0d07 0%, #050505 70%)', opacity: fadeOut(frame, durationInFrames, 15)}}>
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', transform: `translateX(${shake}px)`}}>
        <div style={{fontFamily: F, fontWeight: 900, fontSize: 330, color: '#f2e8dc', letterSpacing: 6,
          transform: `scale(${interpolate(s, [0, 1], [1.6, 1])})`, opacity: s,
          textShadow: `0 0 ${40 + crack * 40}px rgba(200,40,20,${0.35 + crack * 0.4}), 0 14px 0 rgba(0,0,0,.6)`}}>दीमक</div>
      </AbsoluteFill>
      <svg width={1920} height={1080} style={{position: 'absolute'}}>
        {cracks.map((d, i) => (
          <path key={i} d={d} stroke="#120604" strokeWidth={9} fill="none" strokeLinecap="round"
            strokeDasharray={400} strokeDashoffset={400 * (1 - interpolate(crack, [i * 0.12, i * 0.12 + 0.5], [0, 1], clamp))} />
        ))}
        {bugs.map((b, i) => (
          <g key={i} transform={`translate(${b.x} ${b.y}) rotate(${(b.r * 180) / Math.PI})`} opacity={b.o}>
            <ellipse rx={9} ry={4.5} fill="#d9b88a" />
            <circle cx={9} r={4} fill="#7a4a22" />
          </g>
        ))}
      </svg>
      <div style={{position: 'absolute', bottom: 150, width: '100%', textAlign: 'center', fontFamily: F, fontWeight: 700,
        fontSize: 46, color: '#d9c7b4', letterSpacing: 4, opacity: interpolate(frame, [55, 75], [0, 1], clamp)}}>
        जो अंदर से खोखला कर देती है
      </div>
      <Grain opacity={0.12} />
    </AbsoluteFill>
  );
};

// 2. "फूट डालो, राज करो" slam with a tearing split.
export const DDivide: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const a = spring({frame, fps, config: {damping: 9}});
  const b = spring({frame: frame - 18, fps, config: {damping: 9}});
  const tear = interpolate(frame, [40, 70], [0, 60], {...clamp, easing: Easing.out(Easing.cubic)});
  const word = (t: string, sc: number, col: string) => (
    <div style={{fontFamily: F, fontWeight: 900, fontSize: 170, color: col, transform: `scale(${interpolate(sc, [0, 1], [2.4, 1])})`, opacity: sc,
      textShadow: '0 12px 0 rgba(0,0,0,.6)', lineHeight: 1.1}}>{t}</div>
  );
  return (
    <AbsoluteFill style={{background: '#0b0b0b', opacity: fadeOut(frame, durationInFrames)}}>
      <AbsoluteFill style={{clipPath: 'polygon(0 0, 100% 0, 100% 50%, 0 50%)', transform: `translateY(${-tear}px) rotate(${-tear / 60}deg)`}}>
        <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', flexDirection: 'column'}}>
          {word('फूट डालो,', a, '#ffffff')}{word('राज करो', b, '#e03a2f')}
        </AbsoluteFill>
      </AbsoluteFill>
      <AbsoluteFill style={{clipPath: 'polygon(0 50%, 100% 50%, 100% 100%, 0 100%)', transform: `translateY(${tear}px) rotate(${tear / 80}deg)`}}>
        <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', flexDirection: 'column'}}>
          {word('फूट डालो,', a, '#ffffff')}{word('राज करो', b, '#e03a2f')}
        </AbsoluteFill>
      </AbsoluteFill>
      <div style={{position: 'absolute', bottom: 90, width: '100%', textAlign: 'center', fontFamily: F, fontWeight: 700, fontSize: 40,
        color: '#aaa', letterSpacing: 6, opacity: interpolate(frame, [50, 70], [0, 1], clamp)}}>DIVIDE AND RULE</div>
      <Grain />
    </AbsoluteFill>
  );
};

// 3. Timeline 1857 → 1947.
const EVENTS = [
  {y: '1857', t: 'सब मिलकर लड़े', c: '#f4c542'},
  {y: '1905', t: 'बंगाल का बँटवारा', c: '#e03a2f'},
  {y: '1909', t: 'धर्म के नाम पर अलग चुनाव', c: '#e03a2f'},
  {y: '1919', t: 'जलियाँवाला बाग़', c: '#e03a2f'},
  {y: '1927', t: 'बिस्मिल और अशफ़ाक़ को फाँसी', c: '#f4c542'},
  {y: '1947', t: 'आज़ादी', c: '#3fbf5f'},
];
export const DTimeline: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const per = (durationInFrames - 40) / EVENTS.length;
  const line = interpolate(frame, [0, durationInFrames - 40], [0, 1], clamp);
  const x0 = 170, x1 = 1750;
  return (
    <AbsoluteFill style={{background: 'linear-gradient(180deg,#2b2117,#120d08)', opacity: fadeOut(frame, durationInFrames)}}>
      <div style={{position: 'absolute', top: 110, width: '100%', textAlign: 'center', fontFamily: F, fontWeight: 900, fontSize: 70, color: '#f2e3c6'}}>इतिहास गवाह है</div>
      <div style={{position: 'absolute', left: x0, top: 560, height: 8, width: (x1 - x0) * line, background: '#d9c7a4', borderRadius: 4}} />
      {EVENTS.map((e, i) => {
        const x = x0 + ((x1 - x0) * (i + 0.5)) / EVENTS.length;
        const s = spring({frame: frame - i * per - 6, fps, config: {damping: 12}});
        const up = i % 2 === 0;
        return (
          <div key={e.y} style={{position: 'absolute', left: x - 130, width: 260, top: up ? 330 : 600, textAlign: 'center',
            opacity: s, transform: `translateY(${(1 - s) * (up ? -40 : 40)}px)`}}>
            {!up ? <div style={{width: 34, height: 34, borderRadius: 17, background: e.c, margin: '-57px auto 18px', border: '5px solid #f2e3c6'}} /> : null}
            <div style={{fontFamily: F, fontWeight: 900, fontSize: 64, color: e.c}}>{e.y}</div>
            <div style={{fontFamily: F, fontWeight: 700, fontSize: 30, color: '#f2e3c6', lineHeight: 1.25}}>{e.t}</div>
            {up ? <div style={{width: 34, height: 34, borderRadius: 17, background: e.c, margin: '22px auto 0', border: '5px solid #f2e3c6'}} /> : null}
          </div>
        );
      })}
      <Grain opacity={0.14} />
    </AbsoluteFill>
  );
};

// 4. Four pillars; the "भाईचारा" pillar cracks and breaks, the roof tilts.
export const DPillars: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const names = ['शिक्षा', 'इलाज', 'रोज़गार', 'भाईचारा'];
  const breakAt = 75;
  const br = interpolate(frame, [breakAt, breakAt + 25], [0, 1], {...clamp, easing: Easing.in(Easing.quad)});
  const crackP = interpolate(frame, [45, breakAt], [0, 1], clamp);
  const tilt = br * 7;
  const shake = frame > breakAt && frame < breakAt + 30 ? Math.sin(frame * 3) * 6 * (1 - br) : 0;
  return (
    <AbsoluteFill style={{background: 'linear-gradient(180deg,#1b2a3a,#0b1118)', opacity: fadeOut(frame, durationInFrames)}}>
      <div style={{position: 'absolute', top: 70, width: '100%', textAlign: 'center', fontFamily: F, fontWeight: 900, fontSize: 64, color: '#fff'}}>देश के खंभे</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, transform: `translateX(${shake}px)`}}>
        <div style={{position: 'absolute', left: 330, width: 1260, top: 230, height: 110, background: 'linear-gradient(#e9e2d4,#bdb3a0)',
          clipPath: 'polygon(6% 100%, 50% 0, 94% 100%)', transformOrigin: '10% 100%', transform: `rotate(${tilt}deg) translateY(${br * 40}px)`}} />
        <div style={{position: 'absolute', left: 360, width: 1200, top: 340, height: 40, background: '#d8cfbe', borderRadius: 6,
          transformOrigin: '0% 50%', transform: `rotate(${tilt}deg) translateY(${br * 40}px)`, display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: F, fontWeight: 900, fontSize: 30, color: '#3a3328'}}>भारत</div>
        {names.map((n, i) => {
          const x = 430 + i * 300;
          const last = i === 3;
          const s = spring({frame: frame - i * 6, fps, config: {damping: 14}});
          return (
            <div key={n} style={{position: 'absolute', left: x, top: 360, width: 160, height: 480, transformOrigin: '50% 100%',
              transform: `scaleY(${s}) ${last ? `rotate(${br * 18}deg) translateY(${br * 260}px)` : ''}`, opacity: last ? 1 - br * 0.6 : 1}}>
              <div style={{width: '100%', height: '100%', background: 'linear-gradient(90deg,#a99f8c,#efe8da 45%,#a99f8c)', borderRadius: 8, position: 'relative'}}>
                {last ? (
                  <svg width={160} height={480} style={{position: 'absolute'}}>
                    <path d="M80 0 L60 120 L100 220 L55 330 L95 430 L70 520" stroke="#2b2620" strokeWidth={7} fill="none"
                      strokeDasharray={700} strokeDashoffset={700 * (1 - crackP)} />
                  </svg>
                ) : null}
              </div>
              <div style={{position: 'absolute', bottom: -66, width: '100%', textAlign: 'center', fontFamily: F, fontWeight: 900, fontSize: 38,
                color: last ? '#ff5a4e' : '#fff', whiteSpace: 'nowrap'}}>{n}</div>
            </div>
          );
        })}
      </div>
      <div style={{position: 'absolute', bottom: 22, width: '100%', textAlign: 'center', fontFamily: F, fontWeight: 800, fontSize: 44, color: '#ffd166',
        opacity: interpolate(frame, [breakAt + 30, breakAt + 45], [0, 1], clamp)}}>मज़बूत होगा… या कमज़ोर?</div>
      <Grain opacity={0.1} />
    </AbsoluteFill>
  );
};

// 5. Clock spinning backwards in sepia.
export const DClock: React.FC = () => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const sp = interpolate(frame, [0, durationInFrames], [0, 1], {...clamp, easing: Easing.in(Easing.quad)});
  const minute = -sp * 360 * 14, hour = minute / 12;
  return (
    <AbsoluteFill style={{background: 'radial-gradient(circle,#4a3a26,#140f08)', opacity: fadeOut(frame, durationInFrames, 10), filter: 'sepia(.6)'}}>
      <svg width={1920} height={1080}>
        <g transform="translate(960 540)">
          <circle r={360} fill="#efe2c4" stroke="#3b2b17" strokeWidth={22} />
          {new Array(12).fill(0).map((_, i) => (
            <rect key={i} x={-6} y={-330} width={12} height={i % 3 === 0 ? 50 : 28} fill="#3b2b17" transform={`rotate(${i * 30})`} />
          ))}
          <rect x={-11} y={-190} width={22} height={210} rx={10} fill="#2a1d0e" transform={`rotate(${hour})`} />
          <rect x={-7} y={-290} width={14} height={310} rx={7} fill="#2a1d0e" transform={`rotate(${minute})`} />
          <circle r={22} fill="#b8322a" />
        </g>
      </svg>
      <div style={{position: 'absolute', top: 60, width: '100%', textAlign: 'center', fontFamily: F, fontWeight: 900, fontSize: 60, color: '#f2e3c6',
        opacity: interpolate(frame, [10, 25], [0, 1], clamp)}}>इतिहास फिर दोहराएगा?</div>
      <Grain opacity={0.2} />
    </AbsoluteFill>
  );
};

// 6. Generic phone chat with hateful "forwarded" messages (blurred text, no real app branding).
export const DChat: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const msgs = [
    {fw: true, l: [520, 380]},
    {fw: true, l: [480, 300, 420]},
    {fw: true, l: [540, 260]},
    {fw: true, l: [460, 510, 200]},
  ];
  return (
    <AbsoluteFill style={{background: '#101418', opacity: fadeOut(frame, durationInFrames)}}>
      <div style={{position: 'absolute', left: 660, top: 40, width: 600, height: 1000, borderRadius: 60, background: '#1d2329', border: '14px solid #000', overflow: 'hidden',
        boxShadow: '0 30px 80px rgba(0,0,0,.6)'}}>
        <div style={{height: 110, background: '#2a323a', display: 'flex', alignItems: 'center', padding: '20px 30px 0', gap: 18}}>
          <div style={{width: 56, height: 56, borderRadius: 28, background: '#6b7884'}} />
          <div style={{fontFamily: F, fontWeight: 800, fontSize: 30, color: '#fff'}}>Family Group</div>
        </div>
        {msgs.map((m, i) => {
          const s = spring({frame: frame - 8 - i * 22, fps, config: {damping: 13}});
          return (
            <div key={i} style={{margin: '26px 26px 0', maxWidth: 470, background: '#2f3a44', borderRadius: 22, padding: '16px 22px',
              opacity: s, transform: `translateY(${(1 - s) * 40}px) scale(${0.9 + s * 0.1})`}}>
              {m.fw ? <div style={{fontFamily: F, fontWeight: 700, fontSize: 20, color: '#9fb0bf', fontStyle: 'italic', marginBottom: 10}}>⏩ Forwarded many times</div> : null}
              {m.l.map((w, j) => <div key={j} style={{height: 18, width: Math.min(w, 420), background: '#c9d3dc', opacity: 0.55, borderRadius: 9, marginBottom: 10, filter: 'blur(2px)'}} />)}
              <div style={{fontSize: 30}}>{['😡', '⚠️', '🔥', '😡'][i]}</div>
            </div>
          );
        })}
      </div>
      <div style={{position: 'absolute', right: 120, top: 420, fontFamily: F, fontWeight: 900, fontSize: 64, color: '#ff5a4e', textAlign: 'center', lineHeight: 1.2,
        opacity: interpolate(frame, [90, 110], [0, 1], clamp), transform: `rotate(-6deg)`}}>नफ़रत<br />बस एक<br />Forward दूर</div>
      <Grain opacity={0.06} />
    </AbsoluteFill>
  );
};

// 7. Three-step cards.
export const DSteps: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const steps = [
    {n: '1', t: 'Forward से पहले सोचो', e: '🤔'},
    {n: '2', t: 'धर्म नहीं, सवाल पूछो', e: '❓'},
    {n: '3', t: 'एक दोस्त को फ़ोन करो', e: '📞'},
  ];
  const per = (durationInFrames - 30) / 3;
  return (
    <AbsoluteFill style={{background: 'linear-gradient(135deg,#0f2027,#203a43,#2c5364)', opacity: fadeOut(frame, durationInFrames)}}>
      <div style={{position: 'absolute', top: 90, width: '100%', textAlign: 'center', fontFamily: F, fontWeight: 900, fontSize: 70, color: '#fff'}}>चक्र तोड़ने के 3 काम</div>
      <div style={{position: 'absolute', top: 300, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 60}}>
        {steps.map((s, i) => {
          const p = spring({frame: frame - i * per, fps, config: {damping: 11}});
          return (
            <div key={s.n} style={{width: 480, height: 520, background: '#fff', borderRadius: 36, padding: 40, boxSizing: 'border-box', textAlign: 'center',
              opacity: p, transform: `translateY(${(1 - p) * 120}px) rotate(${(1 - p) * (i - 1) * 8}deg)`, boxShadow: '0 30px 60px rgba(0,0,0,.4)'}}>
              <div style={{width: 120, height: 120, borderRadius: 60, background: '#ff9933', color: '#fff', fontFamily: F, fontWeight: 900, fontSize: 76,
                lineHeight: '120px', margin: '0 auto'}}>{s.n}</div>
              <div style={{fontSize: 110, margin: '30px 0 10px'}}>{s.e}</div>
              <div style={{fontFamily: F, fontWeight: 900, fontSize: 44, color: '#111', lineHeight: 1.25}}>{s.t}</div>
            </div>
          );
        })}
      </div>
      <Grain opacity={0.06} />
    </AbsoluteFill>
  );
};

// 8. Ending lines over a sunrise with tricolour glow.
export const DEnd: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const lines = ['हिंदू भी हम…', 'मुसलमान भी हम…', 'सिख, ईसाई… सब हम…', 'और हिंदुस्तान भी हम'];
  const per = Math.floor((durationInFrames - 60) / lines.length);
  const sun = interpolate(frame, [0, durationInFrames], [0, 1], clamp);
  return (
    <AbsoluteFill style={{background: `linear-gradient(180deg, hsl(220,50%,${8 + sun * 18}%) 0%, hsl(25,80%,${20 + sun * 30}%) 75%, hsl(35,95%,${35 + sun * 25}%) 100%)`,
      opacity: interpolate(frame, [0, 15], [0, 1], clamp) * fadeOut(frame, durationInFrames, 20)}}>
      <div style={{position: 'absolute', left: 960 - 260, top: 1080 - sun * 330, width: 520, height: 520, borderRadius: 260,
        background: 'radial-gradient(circle,#fff6d5 0%,#ffcf6b 45%,rgba(255,150,40,0) 70%)'}} />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 18}}>
        {lines.map((l, i) => {
          const s = spring({frame: frame - i * per, fps, config: {damping: 15}});
          const last = i === lines.length - 1;
          return (
            <div key={l} style={{fontFamily: F, fontWeight: 900, fontSize: last ? 104 : 72, opacity: s, transform: `translateY(${(1 - s) * 30}px) scale(${last ? 0.9 + s * 0.1 : 1})`,
              color: last ? '#fff' : '#fdf3e1', textShadow: last ? '0 0 30px #ff9933, 0 0 60px #138808, 0 8px 0 rgba(0,0,0,.4)' : '0 6px 0 rgba(0,0,0,.35)'}}>{l}</div>
          );
        })}
        <div style={{display: 'flex', width: 360, height: 14, marginTop: 30, borderRadius: 7, overflow: 'hidden',
          opacity: interpolate(frame, [3 * per + 20, 3 * per + 40], [0, 1], clamp)}}>
          <div style={{flex: 1, background: '#ff9933'}} /><div style={{flex: 1, background: '#fff'}} /><div style={{flex: 1, background: '#138808'}} />
        </div>
      </AbsoluteFill>
      <Grain opacity={0.05} />
    </AbsoluteFill>
  );
};
