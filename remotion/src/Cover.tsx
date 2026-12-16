import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';

// Thumbnail / cover for a scary-story reel (1080x1920). Key content stays inside the centre
// 1080x1440 so the profile-grid crop still shows it.
export type CoverProps = {
  image: string;              // background photo in the public dir
  title: string;              // golden title at the top
  shout: string;              // red line at the bottom
  label?: string;             // yellow label with an arrow
  target?: {x: number; y: number; r: number}; // what the circle + arrow point at
  channel?: string;
  subject?: string;           // cut-out of the person (transparent PNG), drawn in front of the moon/bats
  outline?: string;           // matching outline/glow PNG
  shoutColor?: string;        // top colour of the shout line (default red)
  shoutGlow?: string;         // bottom colour of its gradient (default dark red)
};

const font = '"Poppins", "Noto Sans Devanagari", sans-serif';

const Gold: React.FC<{text: string; size: number; width: number; id: string}> = ({text, size, width, id}) => (
  <svg width={width} height={size * 1.35} viewBox={`0 0 ${width} ${size * 1.35}`} style={{overflow: 'visible',
    filter: 'drop-shadow(0 10px 0 #3a1d00) drop-shadow(0 0 30px rgba(255,190,40,0.7))'}}>
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0.25" y2="1">
        <stop offset="0" stopColor="#FFF8D0" /><stop offset="0.35" stopColor="#FFD24D" />
        <stop offset="0.55" stopColor="#E7A417" /><stop offset="0.75" stopColor="#FFE27A" /><stop offset="1" stopColor="#B8860B" />
      </linearGradient>
    </defs>
    <text x={width / 2} y={size * 1.05} textAnchor="middle" fontFamily={font} fontWeight={900} fontSize={size}
      fill={`url(#${id})`} stroke="#4a2600" strokeWidth={6} paintOrder="stroke">{text}</text>
  </svg>
);

export const Cover: React.FC<CoverProps> = ({image, title, shout, label, target, channel, subject, outline, shoutColor, shoutGlow}) => {
  const tg = target ?? {x: 900, y: 880, r: 150};
  return (
    <AbsoluteFill style={{backgroundColor: '#000', overflow: 'hidden'}}>
      <Img src={staticFile(image)} style={{width: 1080, height: 1920, objectFit: 'cover'}} />
      {/* mood: cold dark edges, darker top and bottom for text */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 70% 55% at 50% 45%, rgba(0,0,0,0) 40%, rgba(0,4,18,0.78) 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,10,0.92) 0%, rgba(0,0,10,0.55) 18%, rgba(0,0,10,0.0) 30%, rgba(0,0,10,0) 68%, rgba(0,0,10,0.9) 100%)'}} />

      {/* moon + bats */}
      <div style={{position: 'absolute', right: 30, top: 470, width: 200, height: 200, borderRadius: 100,
        background: 'radial-gradient(circle at 40% 40%, #FFFDE8, #E9E4C0 60%, #CFC79A)', boxShadow: '0 0 90px 30px rgba(240,235,200,0.3)', opacity: 0.85}}>
        {[[50, 60, 26], [120, 110, 18], [80, 140, 12]].map(([x, y, r], i) => <div key={i} style={{position: 'absolute', left: x, top: y, width: r * 2, height: r * 2, borderRadius: r, background: 'rgba(160,150,110,0.35)'}} />)}
      </div>
      {[[700, 470, 1], [880, 690, 0.8], [960, 430, 0.6]].map(([x, y, s], i) => (
        <svg key={i} width={110 * s} height={60 * s} viewBox="-55 -30 110 60" style={{position: 'absolute', left: x, top: y}}>
          <path d="M0 0 Q-20 -25 -50 -12 Q-38 0 -30 8 Q-15 2 0 10 Q15 2 30 8 Q38 0 50 -12 Q20 -25 0 0 Z" fill="#030306" />
        </svg>
      ))}
      {/* red eyes in the dark, top left */}
      {[0, 1].map((i) => (
        <div key={i} style={{position: 'absolute', left: 70 + i * 74, top: 660, width: 48, height: 24, borderRadius: '50%',
          background: 'radial-gradient(ellipse, #fff 0%, #ff2a2a 35%, rgba(255,0,0,0) 75%)', boxShadow: '0 0 34px 12px rgba(255,0,0,0.55)',
          transform: `rotate(${i ? -12 : 12}deg)`}} />
      ))}
      {/* backlight behind the subject */}
      {subject ? <AbsoluteFill style={{background: 'radial-gradient(ellipse 42% 30% at 52% 40%, rgba(170,60,255,0.55), rgba(90,20,160,0.25) 55%, rgba(0,0,0,0) 75%)', mixBlendMode: 'screen'}} /> : null}
      {outline ? <Img src={staticFile(outline)} style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920}} /> : null}
      {subject ? <Img src={staticFile(subject)} style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920}} /> : null}
      {subject ? <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,10,0) 66%, rgba(0,0,10,0.75) 80%, rgba(0,0,10,0.95) 100%)'}} /> : null}
      {/* ghost peeking from the left edge */}
      <div style={{position: 'absolute', left: -70, top: 1150, transform: 'rotate(14deg)', filter: 'drop-shadow(0 0 26px rgba(180,220,255,0.75))'}}>
        <svg width="250" height="300" viewBox="0 0 320 380">
          <path d="M160 10 C70 10 20 80 20 170 L20 330 Q45 300 70 330 Q95 360 120 330 Q145 300 170 330 Q195 360 220 330 Q245 300 270 330 Q290 350 300 330 L300 170 C300 80 250 10 160 10 Z" fill="#F4F8FF" />
          <ellipse cx="135" cy="150" rx="22" ry="30" fill="#111" /><ellipse cx="215" cy="150" rx="22" ry="30" fill="#111" />
          <ellipse cx="175" cy="230" rx="26" ry="34" fill="#111" />
        </svg>
      </div>
      {/* circle + arrow + label on the claws */}
      <div style={{position: 'absolute', left: tg.x - tg.r, top: tg.y - tg.r, width: tg.r * 2, height: tg.r * 2, borderRadius: tg.r,
        border: '12px solid #FF1E1E', boxShadow: '0 0 30px rgba(255,0,0,0.8), inset 0 0 20px rgba(255,0,0,0.4)'}} />
      {label ? (
        <>
          <svg width="1080" height="1920" style={{position: 'absolute', left: 0, top: 0}}>
            <defs><marker id="ah" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 Z" fill="#FF1E1E" /></marker></defs>
            <path d={`M${tg.x - 10} ${tg.y + tg.r + 120} Q${tg.x + 60} ${tg.y + tg.r + 70} ${tg.x + 15} ${tg.y + tg.r + 22}`}
              stroke="#FF1E1E" strokeWidth="16" fill="none" strokeLinecap="round" markerEnd="url(#ah)" />
          </svg>
          <div style={{position: 'absolute', right: 40, top: tg.y + tg.r + 110, padding: '10px 26px', background: '#FFE14D', borderRadius: 16,
            transform: 'rotate(-4deg)', fontFamily: font, fontWeight: 900, fontSize: 64, color: '#111', boxShadow: '0 10px 30px rgba(0,0,0,0.6)'}}>{label}</div>
        </>
      ) : null}

      {/* title */}
      <div style={{position: 'absolute', top: 245, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
        <Gold text={title} size={128} width={1000} id="gT" />
      </div>
      {/* shout: solid colour, thick black outline, hard black drop shadow */}
      <div style={{position: 'absolute', top: 1440, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: 'rotate(-3deg)'}}>
        <svg width="1060" height="240" viewBox="0 0 1060 240" style={{overflow: 'visible',
          filter: 'drop-shadow(0 14px 0 #000) drop-shadow(0 18px 22px rgba(0,0,0,0.75))'}}>
          <defs>
            <linearGradient id="shoutFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={shoutColor ?? '#FF3B30'} />
              <stop offset="1" stopColor={shoutGlow ?? '#C80000'} />
            </linearGradient>
          </defs>
          <text x="530" y="185" textAnchor="middle" fontFamily={font} fontWeight={900} fontSize={170}
            fill="url(#shoutFill)" stroke="#000" strokeWidth={16} strokeLinejoin="round" paintOrder="stroke">{shout}</text>
        </svg>
      </div>
      {channel ? (
        <div style={{position: 'absolute', top: 1760, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
          <div style={{padding: '12px 40px', borderRadius: 50, background: 'linear-gradient(90deg,#ff2d55,#ff7a18)',
            fontFamily: font, fontWeight: 900, fontSize: 52, color: '#fff', boxShadow: '0 8px 30px rgba(255,60,60,0.5)'}}>{channel}</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
