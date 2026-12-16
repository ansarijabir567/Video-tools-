import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {HindiReel, ReelProps} from './HindiReel';
import {StoryFx, Fx} from './StoryFx';
import {EndSequence, EndSeqProps} from './EndSequence';

// Scary-story reel: HindiReel (video, captions, voice, music) plus horror styling on top.
export type Cue = {src: string; at: number; volume?: number};
export type GhostProps = ReelProps & {
  title: string; subtitle?: string; titleEnd: number;   // opening title card (0 -> titleEnd s)
  flicker?: {at: number; dur: number}[];                 // light going on and off
  scares?: number[];                                     // flash + camera shake + red tint
  pushes?: {at: number; dur: number; zoom: number}[];    // slow creeping zoom, snaps back at the end
  cues?: Cue[];                                          // extra sound effects
  endCard?: {at: number; text: string; sub?: string};
  titleStart?: number;                                   // title smashes in here (default 0)
  hook?: {end: number; text: string; big?: string; rec?: string}; // opening hook: REC overlay + teaser (big = golden line)
  rewind?: {at: number; dur: number; text?: string};     // VHS rewind transition from the hook into the story
  scareText?: string;                                    // giant glitch word on each scare
  eyes?: {x: number; y: number};                         // red eyes that show in the dark during flickers
  grain?: boolean;                                       // film grain + drifting dust
  ghostPeek?: {at: number; dur: number};                 // cartoon ghost peeks in from the right edge
  fx?: Fx[];                                             // story graphics: house, door, payal, claws, fire
  punches?: number[];                                    // quick zoom punch on these times (keywords)
  channel?: string;                                      // channel name: corner watermark + end-card follow line
  watermarkFrom?: number;                                // watermark shows from here (after hook/title)
  endSeq?: EndSeqProps;                                  // reel-style ending: Like / Subscribe / Follow taps + channel card
};

const font = '"Poppins", "Noto Sans Devanagari", sans-serif';

// deterministic pseudo-random in [0,1)
const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const TitleCard: React.FC<{title: string; subtitle?: string; start: number; end: number}> = ({title, subtitle, start, end}) => {
  const frame0 = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (frame0 < Math.round(start * fps)) return null;
  const frame = frame0 - Math.round(start * fps);
  const t = frame / fps;
  end -= start;
  const inS = spring({frame: frame - 1, fps, config: {damping: 10, stiffness: 200}});
  const out = interpolate(t, [end - 0.45, end], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  // neon-tube style flicker in the first second, then a slow breathing glow
  const flick = t < 0.7 ? (rnd(frame) > 0.35 ? 1 : 0.25) : 0.85 + 0.15 * Math.sin(t * 5);
  const shadow = `0 0 18px rgba(255,40,40,${0.9 * flick}), 0 0 48px rgba(200,0,0,${0.7 * flick}), 0 8px 0 #000`;
  return (
    <AbsoluteFill style={{opacity: out}}>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.35) 35%, rgba(0,0,0,0) 55%)'}} />
      <div style={{position: 'absolute', top: 190, left: 20, right: 20, textAlign: 'center',
        transform: `scale(${2.2 - 1.2 * inS}) translateY(${(1 - inS) * -40}px)`}}>
        <div style={{fontFamily: font, fontWeight: 900, fontSize: 116, lineHeight: 1.2, whiteSpace: 'nowrap', color: '#FFF1E8',
          opacity: 0.4 + 0.6 * flick, textShadow: shadow, letterSpacing: 2}}>{title}</div>
        {subtitle ? <div style={{fontFamily: font, fontWeight: 700, fontSize: 50, color: '#E8E8E8', marginTop: 0,
          opacity: interpolate(t, [0.4, 0.8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
          textShadow: '0 4px 12px #000'}}>{subtitle}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

const EndCard: React.FC<{at: number; text: string; sub?: string; channel?: string}> = ({at, text, sub, channel}) => {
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
        {channel ? <div style={{marginTop: 46, opacity: interpolate(local, [20, 32], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
          transform: `translateY(${interpolate(local, [20, 32], [30, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px)`}}>
          <div style={{fontFamily: font, fontWeight: 700, fontSize: 40, color: '#ddd'}}>Follow करें</div>
          <div style={{display: 'inline-block', marginTop: 10, padding: '12px 36px', borderRadius: 50, background: 'linear-gradient(90deg,#ff2d55,#ff7a18)',
            fontFamily: font, fontWeight: 900, fontSize: 62, color: '#fff', boxShadow: '0 8px 30px rgba(255,60,60,0.5)'}}>{channel}</div>
        </div> : null}
      </div>
    </AbsoluteFill>
  );
};

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// Camcorder "found footage" overlay + teaser line for the hook
const Hook: React.FC<{end: number; text: string; big?: string; rec?: string}> = ({end, text, big, rec}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  if (t >= end) return null;
  const blink = Math.floor(t * 2) % 2 === 0;
  const pop = spring({frame: frame + 4, fps, config: {damping: 9, stiffness: 180}});
  const jitter = (rnd(frame) - 0.5) * 6;
  const c = '#F4F4F4';
  const corner = (pos: React.CSSProperties) => <div style={{position: 'absolute', width: 90, height: 90, borderColor: c, borderStyle: 'solid', borderWidth: 0, ...pos}} />;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 2px, rgba(0,0,0,0) 3px, rgba(0,0,0,0) 6px)'}} />
      {corner({top: 120, left: 70, borderTopWidth: 6, borderLeftWidth: 6})}
      {corner({top: 120, right: 70, borderTopWidth: 6, borderRightWidth: 6})}
      {corner({bottom: 140, left: 70, borderBottomWidth: 6, borderLeftWidth: 6})}
      {corner({bottom: 140, right: 70, borderBottomWidth: 6, borderRightWidth: 6})}
      <div style={{position: 'absolute', top: 150, left: 110, display: 'flex', alignItems: 'center', gap: 16,
        fontFamily: 'monospace', fontWeight: 700, fontSize: 48, color: c, textShadow: '0 2px 6px #000'}}>
        <div style={{width: 34, height: 34, borderRadius: 17, background: '#FF2020', opacity: blink ? 1 : 0.15,
          boxShadow: '0 0 16px #ff2020'}} />REC
      </div>
      <div style={{position: 'absolute', top: 150, right: 110, fontFamily: 'monospace', fontWeight: 700, fontSize: 44,
        color: c, textShadow: '0 2px 6px #000'}}>{rec ?? '03:13 AM'}</div>
      {big ? (
        <div style={{position: 'absolute', top: 225, left: 30, right: 30, textAlign: 'center', transform: `translateX(${jitter * 0.5}px)`}}>
          <div style={{fontFamily: font, fontWeight: 800, fontSize: 64, color: '#fff', opacity: pop,
            transform: `translateY(${(1 - pop) * -30}px)`, textShadow: '0 4px 14px #000, 0 0 2px #000'}}>{text}</div>
          <div style={{position: 'relative', display: 'inline-block', marginTop: 6,
            transform: `scale(${0.2 + 0.8 * spring({frame: frame - 10, fps, config: {damping: 13, stiffness: 190}})}) rotate(-3deg)`}}>
            <svg width="1020" height="220" viewBox="0 0 1020 220" style={{overflow: 'visible',
              filter: 'drop-shadow(0 8px 0 #3a1d00) drop-shadow(0 0 24px rgba(255,190,40,0.65))'}}>
              <defs>
                <linearGradient id="goldHook" x1="0" y1="0" x2="1" y2="0.35">
                  <stop offset="0" stopColor="#9a6400" />
                  <stop offset="0.2" stopColor="#FFD24D" />
                  <stop offset={Math.min(0.95, Math.max(0.05, ((frame * 2.5) % 140 - 20) / 100))} stopColor="#FFF8D0" />
                  <stop offset="0.6" stopColor="#FFC21A" />
                  <stop offset="0.85" stopColor="#B8860B" />
                  <stop offset="1" stopColor="#FFE27A" />
                </linearGradient>
              </defs>
              <text x="510" y="165" textAnchor="middle" fontFamily={font} fontWeight={900} fontSize={150}
                fill="url(#goldHook)" stroke="#4a2600" strokeWidth={5} paintOrder="stroke">{big}</text>
            </svg>
          </div>
        </div>
      ) : (
        <div style={{position: 'absolute', top: 290, left: 60, right: 60, textAlign: 'center',
          transform: `translateX(${jitter}px) scale(${0.3 + 0.7 * pop})`, opacity: pop}}>
          <span style={{fontFamily: font, fontWeight: 900, fontSize: 92, color: '#fff', background: '#D10000',
            padding: '6px 28px', borderRadius: 14, boxShadow: '0 10px 30px rgba(0,0,0,0.6)',
            textShadow: '4px 0 0 rgba(0,255,255,0.45), -4px 0 0 rgba(255,0,80,0.5)'}}>{text}</span>
        </div>
      )}
    </AbsoluteFill>
  );
};

// VHS rewind: rolling bars, tracking noise, "<<" symbol
const Rewind: React.FC<{at: number; dur: number; text?: string}> = ({at, dur, text}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const k = frame / fps - at;
  if (k < 0 || k >= dur) return null;
  const roll = (frame * 140) % 1920;
  const a = interpolate(k, [0, 0.08, dur - 0.1, dur], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill style={{opacity: a}}>
      <AbsoluteFill style={{background: 'rgba(10,20,40,0.35)'}} />
      {[0, 1, 2].map((i) => (
        <div key={i} style={{position: 'absolute', left: 0, right: 0, top: (roll + i * 640) % 1920, height: 60 + 40 * rnd(frame + i),
          background: 'linear-gradient(180deg, rgba(255,255,255,0), rgba(255,255,255,0.55), rgba(255,255,255,0))',
          transform: `translateX(${(rnd(frame * 5 + i) - 0.5) * 80}px)`}} />
      ))}
      <div style={{position: 'absolute', top: 1150, left: 0, right: 0, textAlign: 'center', fontFamily: font,
        fontWeight: 900, fontSize: 130, color: '#fff', textShadow: '6px 0 0 rgba(0,255,255,0.6), -6px 0 0 rgba(255,0,80,0.6), 0 6px 20px #000'}}>
        {'◀◀'}
        {text ? <div style={{fontSize: 70, marginTop: 10}}>{text}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

// big glitch word at a scare
const ScareWord: React.FC<{at: number; text: string}> = ({at, text}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const local = frame - Math.round(at * fps);
  if (local < 0 || local > 32) return null;
  const s = spring({frame: local, fps, config: {damping: 7, stiffness: 260}});
  const o = interpolate(local, [24, 32], [1, 0], clamp);
  const g = local < 10 ? (rnd(local * 9) - 0.5) * 40 : (rnd(local) - 0.5) * 8;
  const word = (color: string, dx: number, op: number) => (
    <div style={{position: 'absolute', inset: 0, display: 'flex', justifyContent: 'center', alignItems: 'center',
      transform: `translateX(${dx}px)`, opacity: op, mixBlendMode: 'screen'}}>
      <span style={{fontFamily: font, fontWeight: 900, fontSize: 330, color}}>{text}</span>
    </div>
  );
  return (
    <AbsoluteFill style={{opacity: o, transform: `scale(${0.4 + 0.6 * s}) rotate(${-6 + g / 10}deg)`, top: -660}}>
      {word('#00FFFF', g, 0.7)}
      {word('#FF0040', -g, 0.8)}
      <div style={{position: 'absolute', inset: 0, display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
        <span style={{fontFamily: font, fontWeight: 900, fontSize: 330, color: '#fff',
          textShadow: '0 0 40px rgba(255,0,0,0.9), 0 14px 0 #000'}}>{text}</span>
      </div>
    </AbsoluteFill>
  );
};

// film grain (SVG noise, new seed every frame) + slow dust specks
const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <svg width="1080" height="1920" style={{position: 'absolute', opacity: 0.13, mixBlendMode: 'overlay'}}>
        <filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={frame % 97} /></filter>
        <rect width="1080" height="1920" filter="url(#g)" />
      </svg>
      {[...Array(28)].map((_, i) => {
        const x = (rnd(i) * 1080 + Math.sin(frame / 40 + i) * 40 + frame * (0.4 + rnd(i + 50))) % 1080;
        const y = (rnd(i + 100) * 1920 - frame * (0.6 + rnd(i + 7) * 1.2) + 1920 * 4) % 1920;
        const r = 2 + rnd(i + 3) * 5;
        return <div key={i} style={{position: 'absolute', left: x, top: y, width: r, height: r, borderRadius: r,
          background: 'rgba(255,255,255,0.55)', filter: 'blur(1px)', opacity: 0.3 + 0.5 * rnd(i + 9)}} />;
      })}
    </AbsoluteFill>
  );
};

// cute cartoon ghost that slides in from the right edge, bobs, then ducks back out
const GhostPeek: React.FC<{at: number; dur: number}> = ({at, dur}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const k = frame / fps - at;
  if (k < 0 || k > dur) return null;
  const inS = spring({frame: frame - Math.round(at * fps), fps, config: {damping: 11, stiffness: 120}});
  const outS = interpolate(k, [dur - 0.35, dur], [0, 1], clamp);
  const x = 1080 - 300 * inS + 360 * outS;
  const bob = Math.sin(k * 6) * 14;
  const tilt = -14 + Math.sin(k * 4) * 5;
  const blink = (k % 1.3) > 1.2;
  return (
    <div style={{position: 'absolute', left: x, top: 470 + bob, transform: `rotate(${tilt}deg)`,
      filter: 'drop-shadow(0 0 24px rgba(180,220,255,0.7))', opacity: 0.93}}>
      <svg width="320" height="380" viewBox="0 0 320 380">
        <path d="M160 10 C70 10 20 80 20 170 L20 330 Q45 300 70 330 Q95 360 120 330 Q145 300 170 330 Q195 360 220 330 Q245 300 270 330 Q290 350 300 330 L300 170 C300 80 250 10 160 10 Z"
          fill="#F4F8FF" />
        <ellipse cx="115" cy="150" rx="22" ry={blink ? 3 : 30} fill="#111" />
        <ellipse cx="200" cy="150" rx="22" ry={blink ? 3 : 30} fill="#111" />
        <ellipse cx="160" cy="230" rx="28" ry="36" fill="#111" />
        <ellipse cx="85" cy="200" rx="18" ry="10" fill="#FFB3C1" opacity="0.7" />
        <ellipse cx="235" cy="200" rx="18" ry="10" fill="#FFB3C1" opacity="0.7" />
      </svg>
      <div style={{position: 'absolute', left: 30, top: -110, fontFamily: font, fontWeight: 900, fontSize: 90,
        color: '#fff', transform: `rotate(${-tilt - 8}deg) scale(${inS})`, textShadow: '0 0 20px rgba(0,0,0,0.9), 0 6px 0 #000'}}>बू!</div>
    </div>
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
  for (const pt of p.punches ?? []) {
    const k = t - pt;
    if (k >= 0 && k < 0.6) zoom *= 1 + 0.07 * interpolate(k, [0, 0.07, 0.6], [0, 1, 0], {extrapolateRight: 'clamp'});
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
  const mood = interpolate(t, [p.titleEnd, p.duration * 0.8], [0.12, 0.4], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill style={{backgroundColor: 'black', overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg) scale(${zoom})`}}>
        <HindiReel {...p} />
      </AbsoluteFill>
      <AbsoluteFill style={{pointerEvents: 'none',
        background: `radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 38%, rgba(0,0,12,${mood + 0.25}) 100%)`}} />
      {red > 0 ? <AbsoluteFill style={{backgroundColor: `rgba(160,0,0,${red})`, mixBlendMode: 'multiply'}} /> : null}
      {dark > 0 ? <AbsoluteFill style={{backgroundColor: `rgba(0,0,0,${dark})`}} /> : null}
      {dark > 0.5 && p.eyes ? [0, 1].map((i) => (
        <div key={i} style={{position: 'absolute', left: p.eyes!.x + i * 70, top: p.eyes!.y, width: 44, height: 22,
          borderRadius: '50%', background: 'radial-gradient(ellipse, #fff 0%, #ff2a2a 35%, rgba(255,0,0,0) 75%)',
          boxShadow: '0 0 30px 10px rgba(255,0,0,0.55)', transform: `rotate(${i ? -12 : 12}deg)`}} />
      )) : null}
      {flash > 0 ? <AbsoluteFill style={{backgroundColor: `rgba(255,255,255,${flash})`}} /> : null}
      {p.fx ? <StoryFx fx={p.fx} /> : null}
      {p.grain ? <Grain /> : null}
      {p.hook ? <Hook {...p.hook} /> : null}
      {p.rewind ? <Rewind {...p.rewind} /> : null}
      {p.scareText ? (p.scares ?? []).map((s) => <ScareWord key={s} at={s} text={p.scareText!} />) : null}
      <TitleCard title={p.title} subtitle={p.subtitle} start={p.titleStart ?? 0} end={p.titleEnd} />
      {p.ghostPeek ? <GhostPeek {...p.ghostPeek} /> : null}
      {p.channel && t >= (p.watermarkFrom ?? 0) && !(p.endCard && t >= p.endCard.at) && !(p.endSeq && t >= p.endSeq.at) ? (
        <div style={{position: 'absolute', top: 70, left: 50, fontFamily: font, fontWeight: 800, fontSize: 34, color: 'rgba(255,255,255,0.75)',
          textShadow: '0 2px 8px rgba(0,0,0,0.8)', opacity: interpolate(t, [p.watermarkFrom ?? 0, (p.watermarkFrom ?? 0) + 0.5], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
          @{p.channel}</div>) : null}
      {p.endCard ? <EndCard {...p.endCard} channel={p.channel} /> : null}
      {p.endSeq ? <EndSequence {...p.endSeq} /> : null}
      {(p.cues ?? []).map((c, i) => (
        <Sequence key={`c${i}`} from={f(c.at)}>
          <Audio src={staticFile(c.src)} volume={c.volume ?? 0.5} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
