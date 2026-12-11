import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing} from 'remotion';

// Hand-made looking outro: the photo as a taped polaroid on a blurred copy of itself,
// doodles that draw themselves, a marker-underlined thank-you, and support buttons that pop in.
export type OutroProps = {start: number; photo: string; channel: string; font: string; caption?: string};

const Doodle: React.FC<{d: string; at: number; x: number; y: number; s?: number; color?: string; local: number}> = ({d, at, x, y, s = 1, color = '#FFE14D', local}) => {
  const {fps} = useVideoConfig();
  const p = interpolate(local, [at * fps, (at + 0.45) * fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  return (
    <svg style={{position: 'absolute', left: x, top: y, overflow: 'visible', transform: `scale(${s})`}} width="120" height="120" viewBox="0 0 120 120">
      <path d={d} fill="none" stroke={color} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round"
        pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
    </svg>
  );
};
const STAR = 'M60 8 L72 46 L112 46 L80 70 L92 108 L60 84 L28 108 L40 70 L8 46 L48 46 Z';
const SPARK = 'M60 10 L60 110 M10 60 L110 60 M25 25 L95 95 M95 25 L25 95';
const HEART = 'M60 104 C20 74 6 52 20 32 C34 14 54 20 60 38 C66 20 86 14 100 32 C114 52 100 74 60 104 Z';
const SWIRL = 'M10 90 C30 20 70 20 70 60 C70 90 40 90 45 65 C50 40 95 40 110 20';

const Btn: React.FC<{label: string; icon: string; bg: string; at: number; local: number; font: string}> = ({label, icon, bg, at, local, font}) => {
  const {fps} = useVideoConfig();
  const pop = spring({frame: local - at * fps, fps, config: {damping: 9, stiffness: 200}});
  const tap = interpolate(local - (at + 0.5) * fps, [0, 4, 9], [1, 0.9, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 12, padding: '16px 30px', borderRadius: 40, background: bg,
      color: '#fff', fontFamily: font, fontWeight: 900, fontSize: 44, boxShadow: '0 10px 0 rgba(0,0,0,0.25), 0 16px 30px rgba(0,0,0,0.35)',
      transform: `scale(${pop * tap}) rotate(${(1 - pop) * -20}deg)`, opacity: Math.min(1, pop * 2)}}>
      <span style={{fontSize: 46}}>{icon}</span>{label}
    </div>
  );
};

export const Outro: React.FC<OutroProps> = ({start, photo, channel, font, caption}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const local = frame - Math.round(start * fps);
  if (local < 0) return null;
  const t = local / fps;
  const fadeIn = interpolate(local, [0, 8], [0, 1], {extrapolateRight: 'clamp'});
  const card = spring({frame: local - 3, fps, config: {damping: 12, stiffness: 110}});
  const rot = interpolate(card, [0, 1], [-18, -5]) + Math.sin(t * 1.6) * 0.8;
  const thanks = spring({frame: local - 0.55 * fps, fps, config: {damping: 11, stiffness: 160}});
  const marker = interpolate(local, [0.85 * fps, 1.25 * fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)});
  const support = spring({frame: local - 1.2 * fps, fps, config: {damping: 11, stiffness: 160}});
  const chan = spring({frame: local - 2.4 * fps, fps, config: {damping: 14}});
  return (
    <AbsoluteFill style={{opacity: fadeIn}}>
      <Img src={staticFile(photo)} style={{position: 'absolute', width: '100%', height: '100%', objectFit: 'cover',
        filter: 'blur(28px) brightness(0.55) saturate(1.2)', transform: `scale(${1.15 + t * 0.02})`}} />
      {/* polaroid */}
      <div style={{position: 'absolute', left: 540, top: 600, transform: `translate(-50%,-50%) translateY(${(1 - card) * 700}px) rotate(${rot}deg)`,
        background: '#fdfbf4', padding: '22px 22px 96px 22px', boxShadow: '0 30px 60px rgba(0,0,0,0.5)', borderRadius: 6}}>
        <Img src={staticFile(photo)} style={{width: 560, height: 700, objectFit: 'cover', objectPosition: '50% 22%', display: 'block'}} />
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 18, textAlign: 'center', fontFamily: font, fontWeight: 800,
          fontSize: 44, color: '#333', transform: 'rotate(-2deg)'}}>{caption ?? 'Taku Babu ❤️'}</div>
        {/* tape */}
        <div style={{position: 'absolute', left: -40, top: -18, width: 170, height: 52, background: 'rgba(255,236,150,0.78)',
          transform: 'rotate(-32deg)', boxShadow: '0 2px 6px rgba(0,0,0,0.15)'}} />
        <div style={{position: 'absolute', right: -40, top: -18, width: 170, height: 52, background: 'rgba(160,220,255,0.75)',
          transform: 'rotate(30deg)', boxShadow: '0 2px 6px rgba(0,0,0,0.15)'}} />
      </div>
      <Doodle d={STAR} at={0.6} x={60} y={250} s={1.1} local={local} />
      <Doodle d={SPARK} at={0.8} x={890} y={170} s={0.8} color="#fff" local={local} />
      <Doodle d={HEART} at={1.0} x={900} y={880} s={0.9} color="#FF5C7A" local={local} />
      <Doodle d={SWIRL} at={0.7} x={50} y={900} s={0.9} color="#7FE3FF" local={local} />
      {/* thank you with marker underline */}
      <div style={{position: 'absolute', top: 1110, left: 0, right: 0, display: 'flex', justifyContent: 'center',
        transform: `scale(${thanks}) rotate(${-2 + (1 - thanks) * 8}deg)`, opacity: Math.min(1, thanks * 2)}}>
        <div style={{position: 'relative', display: 'inline-block', whiteSpace: 'nowrap', fontFamily: font, fontWeight: 900, fontSize: 72,
          color: '#fff', textShadow: '0 6px 0 rgba(0,0,0,0.35)', isolation: 'isolate'}}>
          <div style={{position: 'absolute', left: -14, bottom: 6, height: 30, width: `calc(${marker} * (100% + 28px))`, background: '#FFE14D',
            opacity: 0.9, borderRadius: 18, transform: 'rotate(-1.5deg)', zIndex: -1}} />
          <span style={{position: 'relative'}}>Thanks for Watching! 🙏</span>
        </div>
      </div>
      <div style={{position: 'absolute', top: 1265, left: 0, right: 0, textAlign: 'center', fontFamily: font, fontWeight: 800,
        fontSize: 54, color: '#fff', transform: `translateY(${(1 - support) * 40}px)`, opacity: support}}>Please Support ❤️</div>
      <div style={{position: 'absolute', top: 1380, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 22}}>
        <Btn label="Like" icon="👍" bg="linear-gradient(135deg,#2D8CFF,#1559D6)" at={1.45} local={local} font={font} />
        <Btn label="Subscribe" icon="🔔" bg="linear-gradient(135deg,#FF3B3B,#C80F0F)" at={1.75} local={local} font={font} />
      </div>
      <div style={{position: 'absolute', top: 1515, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
        <Btn label="Follow" icon="➕" bg="linear-gradient(135deg,#FF9A1F,#F2541B)" at={2.05} local={local} font={font} />
      </div>
      <div style={{position: 'absolute', top: 1660, left: 0, right: 0, textAlign: 'center', fontFamily: font, fontWeight: 900,
        fontSize: 50, color: '#FFE14D', letterSpacing: 1, opacity: chan, transform: `scale(${0.8 + 0.2 * chan})`}}>{channel}</div>
    </AbsoluteFill>
  );
};

// Times (relative to outro start) where a pop sound fits: buttons appearing.
export const outroPopTimes = (start: number) => [start + 0.55, start + 1.45, start + 1.75, start + 2.05];
