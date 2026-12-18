import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

// Reel-style ending over the still-playing video: a pointer taps Like (heart on the right rail),
// then Subscribe, then Follow, then a channel card. Generic icons only (no platform logos).
export type EndSeqProps = {
  at: number;              // start (s)
  question?: string;       // big line at the top, e.g. "डर लगा?"
  questionColor?: string;  // default horror red
  questionSize?: number;   // default 160
  ask?: string;            // smaller line under it
  channel: string;
  avatar?: string;         // square image in the public dir
  tagline?: string;        // on the final card
  thanks?: string;         // big line that pops in above the final card, e.g. "Thanks for Watching 🙏"
  thanksSub?: string;      // smaller line under it
  sfx?: {tap?: string; ding?: string; swoosh?: string};
};

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const font = '"Poppins", "Noto Sans Devanagari", sans-serif';
const T = {like: 0.35, likeTap: 0.85, sub: 1.35, subTap: 1.8, fol: 2.25, folTap: 2.7, card: 3.15};

const Heart: React.FC<{fill: string; size: number; stroke?: string}> = ({fill, size, stroke}) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.4h2c.7-1.2 2.2-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"
      fill={fill} stroke={stroke ?? 'none'} strokeWidth={stroke ? 1.6 : 0} />
  </svg>
);

const Pointer: React.FC<{x: number; y: number; press: number; opacity: number}> = ({x, y, press, opacity}) => (
  <div style={{position: 'absolute', left: x - 20, top: y - 8, opacity, transform: `scale(${1 - 0.15 * press})`, transformOrigin: '20px 8px',
    filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.6))'}}>
    <svg width="110" height="130" viewBox="0 0 22 26">
      <path d="M8 1.5c1 0 1.8.8 1.8 1.8V11l.9-.2c.9-.2 1.8.3 2 1.2l.1.3.6-.1c.9-.2 1.8.4 2 1.3l.1.4.4-.1c1-.1 1.9.6 2 1.6l.5 4.5c.3 2.9-1.8 5.6-4.7 5.9l-2.6.2c-2 .2-3.9-.8-5-2.4L2.4 17c-.6-.8-.4-1.9.4-2.5.8-.6 1.9-.4 2.5.4l.9 1.2V3.3C6.2 2.3 7 1.5 8 1.5z"
        fill="#fff" stroke="#111" strokeWidth="1" />
    </svg>
  </div>
);

const Ripple: React.FC<{x: number; y: number; k: number}> = ({x, y, k}) => {
  if (k < 0 || k > 0.45) return null;
  const r = 30 + k * 260;
  return <div style={{position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: r,
    border: '6px solid rgba(255,255,255,0.8)', opacity: 1 - k / 0.45}} />;
};

export const EndSequence: React.FC<EndSeqProps> = (p) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const k = frame / fps - p.at;
  if (k < 0) return null;
  const sp = (t0: number, cfg = {damping: 10, stiffness: 170}) => spring({frame: frame - Math.round((p.at + t0) * fps), fps, config: cfg});
  const f = (s: number) => Math.round((p.at + s) * fps);

  // pointer path: off-screen -> heart -> subscribe -> follow -> away
  const H = {x: 960, y: 1060}, S = {x: 540, y: 1430}, F = {x: 540, y: 1590};
  const path = (pts: [number, number, number][]) => {
    const ts = pts.map((q) => q[0]);
    return {x: interpolate(k, ts, pts.map((q) => q[1]), clamp), y: interpolate(k, ts, pts.map((q) => q[2]), clamp)};
  };
  const ptr = path([[T.like, 1250, 1500], [T.likeTap - 0.12, H.x + 10, H.y + 20], [T.likeTap + 0.2, H.x + 10, H.y + 20],
    [T.subTap - 0.12, S.x + 140, S.y + 20], [T.subTap + 0.2, S.x + 140, S.y + 20],
    [T.folTap - 0.12, F.x + 120, F.y + 20], [T.folTap + 0.2, F.x + 120, F.y + 20], [T.card, 1250, 2000]]);
  const press = Math.max(...[T.likeTap, T.subTap, T.folTap].map((t0) => interpolate(k, [t0 - 0.06, t0, t0 + 0.12], [0, 1, 0], clamp)));
  const ptrOp = interpolate(k, [T.like, T.like + 0.15, T.card - 0.2, T.card], [0, 1, 1, 0], clamp);

  const liked = k >= T.likeTap, subbed = k >= T.subTap, followed = k >= T.folTap;
  const likePop = sp(T.like), likeBoom = sp(T.likeTap, {damping: 6, stiffness: 260});
  const subIn = sp(T.sub), folIn = sp(T.fol);
  const card = sp(T.card, {damping: 13, stiffness: 120});
  const qIn = sp(0);
  const dim = interpolate(k, [0, 0.4, T.card, T.card + 0.4], [0, 0.35, 0.35, 0.82], clamp);
  const pulse = (t0: number) => 1 + 0.18 * interpolate(k, [t0, t0 + 0.08, t0 + 0.35], [0, 1, 0], clamp);

  return (
    <AbsoluteFill>
      <AbsoluteFill style={{backgroundColor: `rgba(0,0,0,${dim})`}} />

      {/* question at the top */}
      {p.question ? (
        <div style={{position: 'absolute', top: 230, left: 0, right: 0, textAlign: 'center', transform: `scale(${qIn})`,
          opacity: interpolate(k, [T.card - 0.2, T.card], [1, 0], clamp)}}>
          <div style={{fontFamily: font, fontWeight: 900, fontSize: p.questionSize ?? 160, color: p.questionColor ?? '#FF3B3B', textShadow: p.questionColor ? '0 0 26px rgba(0,0,0,0.55), 0 10px 0 #000' : '0 0 30px rgba(255,0,0,0.8), 0 10px 0 #000'}}>{p.question}</div>
          {p.ask ? <div style={{fontFamily: font, fontWeight: 800, fontSize: 58, color: '#fff', textShadow: '0 4px 14px #000'}}>{p.ask}</div> : null}
        </div>
      ) : null}

      {/* right rail heart */}
      {k < T.card + 0.3 ? (
        <div style={{position: 'absolute', left: H.x - 70, top: H.y - 70, width: 140, textAlign: 'center',
          transform: `scale(${likePop * pulse(T.likeTap)})`, opacity: interpolate(k, [T.card, T.card + 0.3], [1, 0], clamp)}}>
          <div style={{filter: liked ? 'drop-shadow(0 0 20px rgba(255,40,80,0.9))' : 'drop-shadow(0 4px 8px rgba(0,0,0,0.7))'}}>
            <Heart size={140} fill={liked ? '#FF2D55' : 'rgba(0,0,0,0.15)'} stroke={liked ? undefined : '#fff'} />
          </div>
          <div style={{fontFamily: font, fontWeight: 800, fontSize: 40, color: '#fff', textShadow: '0 2px 8px #000', marginTop: -6}}>
            Like</div>
        </div>
      ) : null}
      {/* heart burst */}
      {liked && k < T.likeTap + 1.2 ? [...Array(9)].map((_, i) => {
        const a = -Math.PI / 2 + (i - 4) * 0.33;
        const d = (k - T.likeTap) * 520;
        return <div key={i} style={{position: 'absolute', left: H.x - 25 + Math.cos(a) * d * (0.8 + (i % 3) * 0.15), top: H.y - 25 + Math.sin(a) * d,
          opacity: interpolate(k - T.likeTap, [0, 0.9, 1.2], [1, 1, 0], clamp), transform: `scale(${0.5 + likeBoom * 0.5}) rotate(${(i - 4) * 12}deg)`}}>
          <Heart size={50} fill={['#FF2D55', '#FF7AA2', '#FFD1DC'][i % 3]} /></div>;
      }) : null}
      <Ripple x={H.x} y={H.y} k={k - T.likeTap} />

      {/* subscribe pill */}
      {k >= T.sub && k < T.card + 0.3 ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: S.y - 60, display: 'flex', justifyContent: 'center',
          transform: `translateY(${(1 - subIn) * 120}px) scale(${pulse(T.subTap)})`, opacity: subIn * interpolate(k, [T.card, T.card + 0.3], [1, 0], clamp)}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 18, padding: '22px 56px', borderRadius: 60,
            background: subbed ? '#3a3a3a' : '#E62117', boxShadow: '0 10px 30px rgba(0,0,0,0.6)',
            fontFamily: font, fontWeight: 900, fontSize: 56, color: '#fff', letterSpacing: 2}}>
            <svg width="54" height="54" viewBox="0 0 24 24" style={{transform: subbed ? `rotate(${Math.sin(k * 40) * 18 * Math.max(0, 1 - (k - T.subTap) * 2)}deg)` : 'none'}}>
              <path fill="#fff" d="M12 22a2.5 2.5 0 0 0 2.5-2.5h-5A2.5 2.5 0 0 0 12 22zm7-6V11c0-3.1-1.6-5.6-4.5-6.3V4a2.5 2.5 0 0 0-5 0v.7C6.6 5.4 5 7.9 5 11v5l-2 2v1h18v-1l-2-2z" /></svg>
            {subbed ? 'SUBSCRIBED ✓' : 'SUBSCRIBE'}
          </div>
        </div>
      ) : null}
      <Ripple x={S.x + 120} y={S.y} k={k - T.subTap} />

      {/* follow pill */}
      {k >= T.fol && k < T.card + 0.3 ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: F.y - 50, display: 'flex', justifyContent: 'center',
          transform: `translateY(${(1 - folIn) * 120}px) scale(${pulse(T.folTap)})`, opacity: folIn * interpolate(k, [T.card, T.card + 0.3], [1, 0], clamp)}}>
          <div style={{padding: '18px 60px', borderRadius: 18, fontFamily: font, fontWeight: 900, fontSize: 50, color: '#fff',
            background: followed ? 'rgba(255,255,255,0.18)' : 'linear-gradient(90deg,#7b2ff7,#f107a3,#ff8a00)',
            border: followed ? '3px solid rgba(255,255,255,0.6)' : 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.5)'}}>
            {followed ? 'Following ✓' : '+ Follow'}
          </div>
        </div>
      ) : null}
      <Ripple x={F.x + 100} y={F.y} k={k - T.folTap} />

      <Pointer x={ptr.x} y={ptr.y} press={press} opacity={ptrOp} />

      {/* final channel card */}
      {k >= T.card ? (
        <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center'}}>
          {p.thanks ? (() => {
            const th = sp(T.card + 0.45, {damping: 8, stiffness: 180});
            return (
              <div style={{position: 'absolute', top: 230, left: 0, right: 0, textAlign: 'center', opacity: th,
                transform: `scale(${0.3 + 0.7 * th}) rotate(${-3 + Math.sin(k * 4) * 1.5}deg)`}}>
                <div style={{fontFamily: font, fontWeight: 900, fontSize: 80, color: '#FFE14D', lineHeight: 1.1, whiteSpace: 'nowrap',
                  textShadow: '0 0 0 #000, 5px 5px 0 #000, -5px 5px 0 #000, 5px -5px 0 #000, -5px -5px 0 #000, 0 12px 0 #000, 0 0 40px rgba(255,200,60,0.6)'}}>{p.thanks}</div>
                {p.thanksSub ? <div style={{fontFamily: font, fontWeight: 800, fontSize: 54, color: '#fff', marginTop: 12, textShadow: '0 4px 12px #000'}}>{p.thanksSub}</div> : null}
              </div>
            );
          })() : null}
          <div style={{width: 860, padding: '60px 40px 56px', borderRadius: 48, textAlign: 'center',
            background: 'linear-gradient(160deg, rgba(40,10,14,0.95), rgba(10,10,20,0.95))', border: '3px solid rgba(255,215,120,0.55)',
            boxShadow: '0 0 60px rgba(255,60,60,0.35), 0 30px 80px rgba(0,0,0,0.8)',
            transform: `translateY(${(1 - card) * 500}px) scale(${0.8 + 0.2 * card})`, opacity: card}}>
            {p.avatar ? <Img src={staticFile(p.avatar)} style={{width: 250, height: 250, borderRadius: 125, objectFit: 'cover',
              border: '8px solid #FFC94D', boxShadow: '0 0 40px rgba(255,200,80,0.6)'}} /> : null}
            <div style={{fontFamily: font, fontWeight: 900, fontSize: 76, marginTop: 26, lineHeight: 1.15,
              background: 'linear-gradient(180deg,#FFF6C8 0%,#FFD25A 45%,#E39B12 70%,#FFE9A0 100%)', WebkitBackgroundClip: 'text', color: 'transparent',
              filter: 'drop-shadow(0 6px 0 #3a1d00)'}}>{p.channel}</div>
            {p.tagline ? <div style={{fontFamily: font, fontWeight: 700, fontSize: 46, color: '#eee', marginTop: 16}}>{p.tagline}</div> : null}
            <div style={{display: 'flex', justifyContent: 'center', gap: 22, marginTop: 34}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 10, padding: '14px 30px', borderRadius: 40, background: '#FF2D55',
                fontFamily: font, fontWeight: 800, fontSize: 38, color: '#fff'}}><Heart size={40} fill="#fff" /> Like</div>
              <div style={{padding: '14px 30px', borderRadius: 40, background: '#E62117', fontFamily: font, fontWeight: 800, fontSize: 38, color: '#fff'}}>Subscribe</div>
              <div style={{padding: '14px 30px', borderRadius: 40, background: 'linear-gradient(90deg,#7b2ff7,#f107a3)', fontFamily: font, fontWeight: 800, fontSize: 38, color: '#fff'}}>Follow</div>
            </div>
          </div>
        </AbsoluteFill>
      ) : null}

      {p.sfx?.tap ? [T.likeTap, T.subTap, T.folTap].map((t0) => (
        <Sequence key={`t${t0}`} from={f(t0)} durationInFrames={Math.round(0.3 * fps)}><Audio src={staticFile(p.sfx!.tap!)} volume={0.55} /></Sequence>
      )) : null}
      {p.sfx?.ding ? <Sequence from={f(T.subTap + 0.05)}><Audio src={staticFile(p.sfx.ding)} volume={0.4} /></Sequence> : null}
      {p.sfx?.swoosh ? <Sequence from={f(T.card - 0.1)} durationInFrames={Math.round(0.8 * fps)}><Audio src={staticFile(p.sfx.swoosh)} volume={0.4} /></Sequence> : null}
    </AbsoluteFill>
  );
};
