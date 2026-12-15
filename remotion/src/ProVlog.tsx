import React from 'react';
import {loadFont} from '@remotion/fonts';
import {AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, spring, staticFile,
  useCurrentFrame, useVideoConfig, random} from 'remotion';

// Clean "cinematic vlog" overlay set: chapter titles, short spoken captions,
// location tag, letterbox, flash cuts, film grain, vignette and an end card.
for (const w of [700, 800, 900]) {
  for (const sub of ['latin', 'devanagari']) {
    loadFont({family: 'Poppins', url: staticFile(`fonts/poppins-${sub}-${w}-normal.woff2`), weight: String(w)});
  }
}

export type Chapter = {start: number; end: number; kicker: string; title: string; top?: number};
export type Cap = {start: number; end: number; text: string; hl?: string; bottom?: number}; // hl: word to colour
export type Tag = {start: number; end: number; text: string};
export type ProVlogProps = {
  video: string; duration: number; audio?: string;
  chapters: Chapter[]; captions: Cap[]; tags: Tag[];
  flashes: number[]; letterbox?: {start: number; end: number}[];
  sfx: {t: number; src: string; vol: number}[];
  end?: {start: number; channel: string; line: string};
  accent?: string;
  clean?: boolean; // no vignette / grain (bright, fresh look)
};

const FONT = 'Poppins, "Noto Sans Devanagari", sans-serif';

const ChapterTitle: React.FC<{c: Chapter; accent: string}> = ({c, accent}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  if (t < c.start || t > c.end + 0.5) return null;
  const local = frame - Math.round(c.start * fps);
  const line = spring({frame: local, fps, config: {damping: 200}, durationInFrames: 18});
  const out = interpolate(t, [c.end, c.end + 0.45], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const letters = [...c.title];
  return (
    <div style={{position: 'absolute', top: c.top ?? 300, left: 0, right: 0, textAlign: 'center', opacity: out,
      transform: `translateY(${(1 - out) * -20}px)`}}>
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 22}}>
        <div style={{height: 3, width: 90 * line, background: accent}} />
        <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 38, letterSpacing: 10, color: accent,
          textShadow: '0 0 3px rgba(0,0,0,0.9), 0 2px 14px rgba(0,0,0,0.8)', opacity: line}}>{c.kicker.toUpperCase()}</div>
        <div style={{height: 3, width: 90 * line, background: accent}} />
      </div>
      <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 112, color: 'white', lineHeight: 1.05, marginTop: 14,
        textShadow: '0 6px 30px rgba(0,0,0,0.55)', letterSpacing: 2}}>
        {letters.map((ch, i) => {
          const s = spring({frame: local - 4 - i * 1.2, fps, config: {damping: 14, stiffness: 160}});
          return <span key={i} style={{display: 'inline-block', opacity: s, transform: `translateY(${(1 - s) * 40}px)`,
            whiteSpace: 'pre'}}>{ch}</span>;
        })}
      </div>
    </div>
  );
};

const Caption: React.FC<{c: Cap; accent: string}> = ({c, accent}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  if (t < c.start || t > c.end) return null;
  const s = spring({frame: frame - Math.round(c.start * fps), fps, config: {damping: 12, stiffness: 220}});
  const words = c.text.split(' ');
  return (
    <div style={{position: 'absolute', bottom: c.bottom ?? 430, left: 60, right: 60, textAlign: 'center',
      transform: `scale(${0.85 + 0.15 * s})`, opacity: s}}>
      <span style={{fontFamily: FONT, fontWeight: 800, fontSize: 74, lineHeight: 1.2, color: 'white',
        textShadow: '0 0 4px rgba(0,0,0,0.9), 0 4px 18px rgba(0,0,0,0.8)', WebkitTextStroke: '2px rgba(0,0,0,0.55)',
        paintOrder: 'stroke fill'}}>
        {words.map((w, i) => (
          <span key={i} style={{color: c.hl && w.toLowerCase().startsWith(c.hl.toLowerCase()) ? accent : 'white'}}>
            {w}{i < words.length - 1 ? ' ' : ''}
          </span>
        ))}
      </span>
    </div>
  );
};

const LocTag: React.FC<{g: Tag}> = ({g}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  if (t < g.start || t > g.end + 0.4) return null;
  const s = spring({frame: frame - Math.round(g.start * fps), fps, config: {damping: 200}, durationInFrames: 15});
  const out = interpolate(t, [g.end, g.end + 0.4], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', left: 60, top: 150, opacity: s * out, transform: `translateX(${(1 - s) * -40}px)`,
      display: 'flex', alignItems: 'center', gap: 14, padding: '12px 26px 12px 18px', borderRadius: 40,
      background: 'rgba(15,15,15,0.42)', backdropFilter: 'blur(10px)', border: '1.5px solid rgba(255,255,255,0.35)'}}>
      <div style={{width: 16, height: 16, borderRadius: 8, background: '#FF4B4B', boxShadow: '0 0 12px #FF4B4B'}} />
      <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 34, color: 'white', letterSpacing: 1}}>{g.text}</div>
    </div>
  );
};

const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  const seed = Math.floor(random(`g${frame}`) * 1000);
  return (
    <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'overlay', opacity: 0.16}}>
      <svg width="1080" height="1920">
        <filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={seed} /></filter>
        <rect width="1080" height="1920" filter="url(#n)" />
      </svg>
    </AbsoluteFill>
  );
};

const EndCard: React.FC<{start: number; channel: string; line: string; accent: string}> = ({start, channel, line, accent}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const local = frame - Math.round(start * fps);
  if (local < 0) return null;
  const bg = interpolate(local, [0, 15], [0, 0.55], {extrapolateRight: 'clamp'});
  const a = spring({frame: local - 4, fps, config: {damping: 14}});
  const b = spring({frame: local - 14, fps, config: {damping: 12}});
  const press = local > 40 && local < 48 ? 0.92 : 1;
  const done = local >= 46;
  return (
    <AbsoluteFill style={{background: `rgba(0,0,0,${bg})`, justifyContent: 'center', alignItems: 'center'}}>
      <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 36, letterSpacing: 10, color: accent, opacity: a}}>{line.toUpperCase()}</div>
      <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 96, color: 'white', marginTop: 10, opacity: a,
        transform: `translateY(${(1 - a) * 30}px)`, textShadow: '0 6px 30px rgba(0,0,0,0.6)'}}>{channel}</div>
      <div style={{marginTop: 50, transform: `scale(${b * press})`, padding: '24px 64px', borderRadius: 60,
        background: done ? '#2b2b2b' : '#FF0033', fontFamily: FONT, fontWeight: 800, fontSize: 48, color: 'white',
        boxShadow: '0 10px 40px rgba(0,0,0,0.5)'}}>{done ? 'SUBSCRIBED ✓' : 'SUBSCRIBE'}</div>
    </AbsoluteFill>
  );
};

export const ProVlog: React.FC<ProVlogProps> = (p) => {
  const {fps} = useVideoConfig();
  const frame = useCurrentFrame();
  const t = frame / fps;
  const accent = p.accent ?? '#FFC94D';
  const f = (s: number) => Math.max(0, Math.round(s * fps));
  const flash = Math.max(0, ...p.flashes.map((x) => interpolate(t, [x - 0.03, x, x + 0.18], [0, 0.85, 0],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})));
  const box = Math.max(0, ...(p.letterbox ?? []).map((l) => interpolate(t, [l.start, l.start + 0.4, l.end - 0.3, l.end],
    [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})));
  return (
    <AbsoluteFill style={{backgroundColor: 'black'}}>
      <OffthreadVideo src={staticFile(p.video)} muted={Boolean(p.audio)} />
      {p.audio ? <Audio src={staticFile(p.audio)} /> : null}
      {p.sfx.map((s, i) => (
        <Sequence key={i} from={f(s.t)} durationInFrames={f(2.5)}><Audio src={staticFile(s.src)} volume={s.vol} /></Sequence>
      ))}
      {p.clean ? null : <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)'}} />}
      {p.clean ? null : <Grain />}
      <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: 210 * box, background: 'black'}} />
      <div style={{position: 'absolute', bottom: 0, left: 0, right: 0, height: 210 * box, background: 'black'}} />
      {p.tags.map((g) => <LocTag key={g.start} g={g} />)}
      {p.chapters.map((c) => <ChapterTitle key={c.start} c={c} accent={accent} />)}
      {p.captions.map((c) => <Caption key={c.start} c={c} accent={accent} />)}
      {p.end ? <EndCard {...p.end} accent={accent} /> : null}
      <AbsoluteFill style={{background: 'white', opacity: flash}} />
    </AbsoluteFill>
  );
};
