import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';

// Bright thumbnail / cover for funny reels (1080x1920): sunburst, colour-boosted cut-out with a white
// sticker outline, a tilted polaroid inset (the "before" moment), gold title, yellow shout, channel pill.
// Key content stays inside y 240-1680 so the 3:4 profile-grid crop still shows it.
export type ComedyCoverProps = {
  subject: string; outline?: string;            // cut-out PNG + its outline layer (same size as the frame)
  subjectScale?: number; subjectDy?: number;     // move/scale the cut-out
  title: string; titleEmoji?: string;
  shout: string; shoutEmoji?: string;
  inset?: string; insetLabel?: string;
  label?: string; labelAt?: {x: number; y: number};
  channel?: string;
  colors?: [string, string];                     // sunburst colours
};
const font = '"Poppins", "Noto Sans Devanagari", "Noto Color Emoji", sans-serif';

export const ComedyCover: React.FC<ComedyCoverProps> = (p) => {
  const s = p.subjectScale ?? 1, dy = p.subjectDy ?? 0;
  const [c1, c2] = p.colors ?? ['#FFD21F', '#FF8A00'];
  const rays = [...Array(24)].map((_, i) => `${i % 2 ? c1 : c2} ${i * 15}deg ${(i + 1) * 15}deg`).join(',');
  const subj: React.CSSProperties = {position: 'absolute', left: 0, top: 0, width: 1080, height: 1920,
    transformOrigin: '540px 960px', transform: `translateY(${dy}px) scale(${s})`};
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: c1}}>
      <AbsoluteFill style={{background: `conic-gradient(from 0deg at 50% 42%, ${rays})`}} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 60% 45% at 50% 42%, rgba(255,255,255,0.55), rgba(255,255,255,0) 60%), radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(90,30,0,0.55) 100%)'}} />
      {p.outline ? <Img src={staticFile(p.outline)} style={subj} /> : null}
      <Img src={staticFile(p.subject)} style={subj} />
      {p.inset ? (
        <div style={{position: 'absolute', left: 22, top: 455, transform: 'rotate(-7deg)', background: '#fff', padding: '14px 14px 70px',
          boxShadow: '0 18px 40px rgba(0,0,0,0.45)', borderRadius: 6}}>
          <Img src={staticFile(p.inset)} style={{width: 262, height: 290, objectFit: 'cover', display: 'block'}} />
          {p.insetLabel ? <div style={{position: 'absolute', left: 0, right: 0, bottom: 10, textAlign: 'center', fontFamily: font, fontWeight: 900,
            fontSize: 40, color: '#111'}}>{p.insetLabel}</div> : null}
        </div>
      ) : null}
      {p.label ? (
        <div style={{position: 'absolute', left: p.labelAt?.x ?? 700, top: p.labelAt?.y ?? 1150, transform: 'rotate(6deg)', padding: '10px 26px',
          background: '#E0001B', border: '6px solid #fff', borderRadius: 18, fontFamily: font, fontWeight: 900, fontSize: 60, color: '#fff',
          boxShadow: '0 12px 30px rgba(0,0,0,0.45)'}}>{p.label}</div>
      ) : null}
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(60,10,0,0.55) 0%, rgba(60,10,0,0) 22%, rgba(60,10,0,0) 74%, rgba(60,10,0,0.6) 100%)'}} />
      <div style={{position: 'absolute', top: 205, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
        <svg width="900" height="210" viewBox="0 0 900 210" style={{overflow: 'visible', filter: 'drop-shadow(0 12px 0 #3a1d00) drop-shadow(0 0 30px rgba(0,0,0,0.35))'}}>
          <defs>
            <linearGradient id="ccg" x1="0" y1="0" x2="0.25" y2="1">
              <stop offset="0" stopColor="#FFF8D0" /><stop offset="0.35" stopColor="#FFD24D" />
              <stop offset="0.55" stopColor="#E7A417" /><stop offset="0.75" stopColor="#FFE27A" /><stop offset="1" stopColor="#B8860B" />
            </linearGradient>
          </defs>
          <text x="450" y="160" textAnchor="middle" fontFamily={font} fontWeight={900} fontSize={150}
            fill="url(#ccg)" stroke="#3a1d00" strokeWidth={14} strokeLinejoin="round" paintOrder="stroke">{p.title}</text>
        </svg>
        {p.titleEmoji ? <span style={{fontFamily: font, fontSize: 130, marginLeft: -30}}>{p.titleEmoji}</span> : null}
      </div>
      <div style={{position: 'absolute', top: 1470, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', transform: 'rotate(-3deg)'}}>
        <svg width="900" height="200" viewBox="0 0 900 200" style={{overflow: 'visible', filter: 'drop-shadow(0 14px 0 #000) drop-shadow(0 18px 22px rgba(0,0,0,0.6))'}}>
          <text x="450" y="150" textAnchor="middle" fontFamily={font} fontWeight={900} fontSize={124}
            fill="#FFFFFF" stroke="#000" strokeWidth={18} strokeLinejoin="round" paintOrder="stroke">{p.shout}</text>
        </svg>
        {p.shoutEmoji ? <span style={{fontFamily: font, fontSize: 110, marginLeft: -20}}>{p.shoutEmoji}</span> : null}
      </div>
      {p.channel ? (
        <div style={{position: 'absolute', top: 1755, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
          <div style={{padding: '12px 40px', borderRadius: 50, background: 'linear-gradient(90deg,#ff2d55,#ff7a18)', border: '4px solid #fff',
            fontFamily: font, fontWeight: 900, fontSize: 52, color: '#fff', boxShadow: '0 8px 30px rgba(0,0,0,0.4)'}}>{p.channel}</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
