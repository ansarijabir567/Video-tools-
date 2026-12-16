import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {HindiReel, ReelProps} from './HindiReel';

// Scary-story reel: HindiReel (video, captions, voice, music) plus horror styling on top.
export type Cue = {src: string; at: number; volume?: number};
export type GhostProps = ReelProps & {
  title: string; subtitle?: string; titleEnd: number;   // opening title card (0 -> titleEnd s)
  flicker?: {at: number; dur: number}[];                 // light going on and off
  scares?: number[];                                     // flash + camera shake + red tint
  pushes?: {at: number; dur: number; zoom: number}[];    // slow creeping zoom, snaps back at the end
  cues?: Cue[];                                          // extra sound effects
  endCard?: {at: number; text: string; sub?: string};
};

const font = '"Poppins", "Noto Sans Devanagari", sans-serif';

// deterministic pseudo-random in [0,1)
const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const TitleCard: React.FC<{title: string; subtitle?: string; end: number}> = ({title, subtitle, end}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const inS = spring({frame: frame - 6, fps, config: {damping: 12, mass: 1.4}});
  const out = interpolate(t, [end - 0.45, end], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  // neon-tube style flicker in the first second, then a slow breathing glow
  const flick = t < 1.1 ? (rnd(frame) > 0.35 ? 1 : 0.25) : 0.85 + 0.15 * Math.sin(t * 5);
  const shadow = `0 0 18px rgba(255,40,40,${0.9 * flick}), 0 0 48px rgba(200,0,0,${0.7 * flick}), 0 8px 0 #000`;
  return (
    <AbsoluteFill style={{opacity: out}}>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 30%, rgba(0,0,0,0.15), rgba(0,0,0,0.75) 70%)'}} />
      <div style={{position: 'absolute', top: 220, left: 40, right: 40, textAlign: 'center',
        transform: `scale(${0.6 + 0.4 * inS}) translateY(${(1 - inS) * -40}px)`}}>
        <div style={{fontFamily: font, fontWeight: 900, fontSize: 150, lineHeight: 1.25, color: '#FFF1E8',
          opacity: 0.4 + 0.6 * flick, textShadow: shadow, letterSpacing: 2}}>{title}</div>
        {subtitle ? <div style={{fontFamily: font, fontWeight: 700, fontSize: 54, color: '#E8E8E8', marginTop: 10,
          opacity: interpolate(t, [1.0, 1.6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
          textShadow: '0 4px 12px #000'}}>{subtitle}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

const EndCard: React.FC<{at: number; text: string; sub?: string}> = ({at, text, sub}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const local = frame - Math.round(at * fps);
  if (local < 0) return null;
  const s = spring({frame: local, fps, config: {damping: 8, stiffness: 160}});
  const shake = local < 12 ? (rnd(local) - 0.5) * 24 : 0;
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center'}}>
      <div style={{textAlign: 'center', transform: `translateX(${shake}px) scale(${s})`}}>
        <div style={{fontFamily: font, fontWeight: 900, fontSize: 170, color: '#FF3B3B',
          textShadow: '0 0 30px rgba(255,0,0,0.8), 0 10px 0 #000'}}>{text}</div>
        {sub ? <div style={{fontFamily: font, fontWeight: 800, fontSize: 60, color: '#fff', marginTop: 10,
          opacity: interpolate(local, [12, 24], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
          textShadow: '0 4px 14px #000'}}>{sub}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

export const GhostStory: React.FC<GhostProps> = (p) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const f = (s: number) => Math.max(0, Math.round(s * fps));

  // camera: creeping push-ins + shake after each scare
  let zoom = 1;
  for (const pu of p.pushes ?? []) {
    if (t >= pu.at && t < pu.at + pu.dur) zoom *= interpolate(t, [pu.at, pu.at + pu.dur], [1, pu.zoom]);
  }
  let dx = 0, dy = 0, rot = 0, flash = 0, red = 0;
  for (const s of p.scares ?? []) {
    const k = t - s;
    if (k >= 0 && k < 0.9) {
      const amp = Math.exp(-k * 5);
      dx += (rnd(frame * 3) - 0.5) * 70 * amp; dy += (rnd(frame * 7 + 1) - 0.5) * 70 * amp;
      rot += (rnd(frame * 11 + 2) - 0.5) * 3 * amp; zoom *= 1 + 0.06 * amp;
      flash = Math.max(flash, interpolate(k, [0, 0.05, 0.25], [0, 0.85, 0], {extrapolateRight: 'clamp'}));
    }
    if (k >= 0 && k < 2.5) red = Math.max(red, interpolate(k, [0, 0.1, 2.5], [0, 0.32, 0], {extrapolateRight: 'clamp'}));
  }
  // light flicker: random dark frames
  let dark = 0;
  for (const fl of p.flicker ?? []) {
    if (t >= fl.at && t < fl.at + fl.dur) dark = Math.max(dark, rnd(Math.floor(frame / 2)) > 0.55 ? 0.82 : 0.1);
  }
  // story gets darker as it goes on
  const mood = interpolate(t, [p.titleEnd, p.duration * 0.8], [0.15, 0.5], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill style={{backgroundColor: 'black', overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg) scale(${zoom})`}}>
        <HindiReel {...p} />
      </AbsoluteFill>
      <AbsoluteFill style={{pointerEvents: 'none',
        background: `radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 38%, rgba(0,0,12,${mood + 0.25}) 100%)`}} />
      {red > 0 ? <AbsoluteFill style={{backgroundColor: `rgba(160,0,0,${red})`, mixBlendMode: 'multiply'}} /> : null}
      {dark > 0 ? <AbsoluteFill style={{backgroundColor: `rgba(0,0,0,${dark})`}} /> : null}
      {flash > 0 ? <AbsoluteFill style={{backgroundColor: `rgba(255,255,255,${flash})`}} /> : null}
      <TitleCard title={p.title} subtitle={p.subtitle} end={p.titleEnd} />
      {p.endCard ? <EndCard {...p.endCard} /> : null}
      {(p.cues ?? []).map((c, i) => (
        <Sequence key={`c${i}`} from={f(c.at)}>
          <Audio src={staticFile(c.src)} volume={c.volume ?? 0.5} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
