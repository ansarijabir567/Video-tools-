import React from 'react';
import {Img, staticFile, interpolate, spring, useCurrentFrame, useVideoConfig, Easing} from 'remotion';

// Generic icons drawn as SVG (no platform logos).
const Thumb: React.FC<{c: string}> = ({c}) => (
  <svg width="46" height="46" viewBox="0 0 24 24"><path fill={c} d="M2 21h4V9H2v12zm20-11a2 2 0 0 0-2-2h-6.3l1-4.6v-.3c0-.4-.2-.8-.4-1.1L13.2 1 6.6 7.6C6.2 8 6 8.5 6 9v10c0 1.1.9 2 2 2h9c.8 0 1.5-.5 1.8-1.2l3-7.1c.1-.2.2-.5.2-.7v-2z"/></svg>
);
const Bell: React.FC<{c: string}> = ({c}) => (
  <svg width="46" height="46" viewBox="0 0 24 24"><path fill={c} d="M12 22a2.5 2.5 0 0 0 2.5-2.5h-5A2.5 2.5 0 0 0 12 22zm7-6V11c0-3.1-1.6-5.6-4.5-6.3V4a2.5 2.5 0 0 0-5 0v.7C6.6 5.4 5 7.9 5 11v5l-2 2v1h18v-1l-2-2z"/></svg>
);
const Plus: React.FC<{c: string}> = ({c}) => (
  <svg width="46" height="46" viewBox="0 0 24 24"><path fill={c} d="M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z"/></svg>
);

type Btn = {label: string; icon: React.FC<{c: string}>; bg: string; tapAt: number};

export const CallToAction: React.FC<{start: number; duration: number; top: number; font: string; logo?: string; channelName?: string}> = ({start, duration, top, font, logo, channelName}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const local = frame - Math.round(start * fps);
  const end = Math.round(duration * fps);
  if (local < 0 || local > end) return null;

  const enter = spring({frame: local, fps, config: {damping: 13, stiffness: 120}});
  const exit = interpolate(local, [end - 12, end], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.cubic)});
  const y = (1 - enter) * -240 - exit * 260;

  const buttons: Btn[] = [
    {label: 'LIKE', icon: Thumb, bg: 'linear-gradient(135deg,#2D8CFF,#1559D6)', tapAt: 0.9},
    {label: 'SUBSCRIBE', icon: Bell, bg: 'linear-gradient(135deg,#FF3B3B,#C80F0F)', tapAt: 1.9},
    {label: 'FOLLOW', icon: Plus, bg: 'linear-gradient(135deg,#FF7A00,#E0218A)', tapAt: 2.9},
  ];

  return (
    <div style={{position: 'absolute', top, left: 0, right: 0, display: 'flex', flexDirection: 'column',
      alignItems: 'center', transform: `translateY(${y}px)`, opacity: 1 - exit}}>
      {logo || channelName ? (
        <div style={{display: 'flex', alignItems: 'center', gap: 20, marginBottom: 24}}>
          {logo ? <Img src={staticFile(logo)} style={{width: 130, height: 130, borderRadius: 28,
            border: '4px solid #fff', boxShadow: '0 10px 30px rgba(0,0,0,0.45)'}} /> : null}
          {channelName ? <span style={{fontFamily: font, fontWeight: 900, fontSize: 54, color: '#fff', whiteSpace: 'nowrap',
            WebkitTextStroke: '10px #160A2C', paintOrder: 'stroke fill', textShadow: '0 8px 20px rgba(0,0,0,0.5)'}}>{channelName}</span> : null}
        </div>
      ) : null}
      <div style={{display: 'flex', gap: 14}}>
        {buttons.map((b, i) => {
          const tf = local - Math.round(b.tapAt * fps);
          const pressed = tf >= 0;
          const press = tf >= 0 && tf < 8 ? interpolate(tf, [0, 3, 8], [1, 0.86, 1]) : 1;
          const pop = spring({frame: local - 4 - i * 4, fps, config: {damping: 10, stiffness: 160}});
          const glow = pressed ? interpolate(tf, [0, 6, 20], [0, 1, 0.35], {extrapolateRight: 'clamp'}) : 0;
          const Icon = b.icon;
          return (
            <div key={b.label} style={{display: 'flex', alignItems: 'center', gap: 10, padding: '14px 26px 14px 18px',
              borderRadius: 999, background: pressed ? b.bg : 'rgba(20,20,28,0.82)',
              border: `4px solid ${pressed ? '#ffffff' : 'rgba(255,255,255,0.65)'}`,
              boxShadow: `0 10px 30px rgba(0,0,0,0.45), 0 0 ${40 * glow}px ${12 * glow}px rgba(255,225,77,${0.8 * glow})`,
              transform: `scale(${pop * press})`}}>
              <Icon c="#fff" />
              <span style={{fontFamily: font, fontWeight: 900, fontSize: 38, color: '#fff', letterSpacing: 0.5}}>
                {pressed && b.label === 'SUBSCRIBE' ? 'SUBSCRIBED' : pressed && b.label === 'FOLLOW' ? 'FOLLOWING' : b.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const ctaTapTimes = (start: number) => [0.9, 1.9, 2.9].map((t) => start + t);
