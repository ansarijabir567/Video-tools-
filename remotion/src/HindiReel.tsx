import React from 'react';
import {loadFont} from '@remotion/fonts';
import {CallToAction, ctaTapTimes} from './CallToAction';

// Poppins (SIL Open Font License), loaded from the public dir: fonts/poppins-*.woff2
for (const w of [700, 800, 900]) {
  for (const sub of ['latin', 'devanagari']) {
    loadFont({family: 'Poppins', url: staticFile(`fonts/poppins-${sub}-${w}-normal.woff2`), weight: String(w)});
  }
}
import {AbsoluteFill, Audio, Easing, OffthreadVideo, Sequence, interpolate, spring, staticFile,
  useCurrentFrame, useVideoConfig} from 'remotion';

export type Phrase = {start: number; end: number; text: string; check?: boolean; color?: string}; // color: speaker tint
export type Overlay = {start: number; end: number; text: string};          // on-screen text card (black box)
export type SfxCue = {at: number; src: string; volume?: number};           // one-off sound effect
export type Effect = {type: 'punch' | 'blur'; start: number; end: number; zoom?: number; amount?: number};
export type ReelProps = {
  video: string;            // file in the public dir
  duration: number;         // seconds
  phrases: Phrase[];
  keywords: string[];
  transitions: number[];    // seconds where a cross-dissolve starts
  xfade: number;
  music?: string; musicVolume?: number; musicDuck?: number;
  sfx?: {whoosh?: string; pop?: string; shutter?: string};
  shutterAt?: number;
  voice?: string;           // levelled voice track; if set, the video's own audio is muted
  musicDucked?: boolean;    // music file already has smooth ducking baked in -> play at constant volume
  captionFont?: string;
  captionTop?: number;      // caption box (px from top / bottom); default = lower third, above app UI
  captionBottom?: number;
  captionSize?: number;
  captionWeight?: number;
  highlightColor?: string;  // colour of the word being spoken
  keywordColor?: string;    // optional separate colour for keywords (default: none, they are just bigger)
  cta?: {start: number; duration: number; top: number}; // Like / Subscribe / Follow banner
  sfxVolume?: {whoosh?: number; pop?: number; shutter?: number; cta?: number};
  overlays?: Overlay[]; overlayTop?: number;
  sfxCues?: SfxCue[];
  effects?: Effect[];
};

type Word = {text: string; start: number; end: number; key: boolean};

// Split a phrase into words and spread its time across them by length.
const toWords = (p: Phrase, keywords: string[]): Word[] => {
  const parts = p.text.split(/\s+/).filter(Boolean);
  const weights = parts.map((w) => Math.max(2, [...w].length));
  const total = weights.reduce((x, y) => x + y, 0);
  let t = p.start;
  return parts.map((w, i) => {
    const d = ((p.end - p.start) * weights[i]) / total;
    const clean = w.replace(/[.,!?…।]/g, '');
    // Latin keywords: whole word, any case. Devanagari keywords: substring (catches suffixes like कैमरे).
    const key = keywords.some((k) => /^[\x00-\x7F]+$/.test(k) ? clean.toLowerCase() === k.toLowerCase() : clean.includes(k));
    const word = {text: w, start: t, end: t + d, key};
    t += d;
    return word;
  });
};

const OUTLINE = [...Array(16)].map((_, i) => {
  const a = (i / 16) * Math.PI * 2;
  return `${(Math.cos(a) * 6).toFixed(1)}px ${(Math.sin(a) * 6).toFixed(1)}px 0 #000`;
}).join(',') + ', 0 10px 24px rgba(0,0,0,0.55)';

type Style = {font: string; top: number; bottom: number; size: number; weight: number; highlight: string; keyword?: string; base?: string};
const Caption: React.FC<{phrase: Phrase; keywords: string[]; st: Style}> = ({phrase, keywords, st}) => {
  const {font, top, bottom, size, weight, highlight, keyword, base} = st;
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const words = toWords(phrase, keywords);
  const enter = spring({frame: frame - Math.round(phrase.start * fps), fps, config: {damping: 14}});
  const exit = interpolate(t, [phrase.end - 0.12, phrase.end + 0.08], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', left: 80, right: 80, top, bottom, display: 'flex', flexWrap: 'wrap',
      justifyContent: 'center', alignContent: 'center', columnGap: 24, rowGap: 0,
      opacity: exit, transform: `translateY(${(1 - enter) * 60}px)`}}>
      {words.map((w) => {
        const local = frame - Math.round(w.start * fps);
        const pop = spring({frame: local, fps, config: {damping: 9, stiffness: 220}});
        const active = t >= w.start && t < w.end;
        const color = active ? highlight : w.key && keyword ? keyword : base ?? '#FFFFFF';
        return (
          <span key={w.start} style={{
            fontFamily: font, fontWeight: weight, fontSize: w.key ? size * 1.1 : size,
            lineHeight: 1.35, color, textShadow: OUTLINE,
            opacity: local < -1 ? 0 : 1,
            transform: `scale(${(local < -1 ? 0.4 : 0.5 + 0.5 * pop) * (active ? 1.12 : 1)}) rotate(${w.key && active ? -3 : 0}deg)`,
            display: 'inline-block', margin: '0 6px'}}>{w.text}</span>
        );
      })}
    </div>
  );
};

// Text card: white bold text on a black rounded box, pops in and fades out.
const TextCard: React.FC<{o: Overlay; font: string; top: number}> = ({o, font, top}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const enter = spring({frame: frame - Math.round(o.start * fps), fps, config: {damping: 12, stiffness: 140}});
  const exit = interpolate(t, [o.end - 0.2, o.end], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', top, left: 70, right: 70, display: 'flex', justifyContent: 'center',
      opacity: exit, transform: `scale(${0.6 + 0.4 * enter})`}}>
      <div style={{background: 'rgba(0,0,0,0.86)', borderRadius: 22, padding: '20px 34px', maxWidth: 900,
        boxShadow: '0 12px 36px rgba(0,0,0,0.5)', fontFamily: font, fontWeight: 800, fontSize: 58,
        lineHeight: 1.35, color: '#FFFFFF', textAlign: 'center'}}>{o.text}</div>
    </div>
  );
};

// Punch-in: springs in to `zoom`, eases back out over the last 0.25 s. Blur: ramps in/out over 0.3 s.
const videoFx = (effects: Effect[], t: number) => {
  let scale = 1, blur = 0;
  for (const e of effects) {
    if (t < e.start || t > e.end) continue;
    if (e.type === 'punch') {
      const z = e.zoom ?? 1.15;
      const into = interpolate(t, [e.start, e.start + 0.12], [0, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
      const back = interpolate(t, [e.end - 0.25, e.end], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
      scale *= 1 + (z - 1) * Math.min(into, back);
    } else {
      const k = Math.min(interpolate(t, [e.start, e.start + 0.3], [0, 1], {extrapolateRight: 'clamp'}),
        interpolate(t, [e.end - 0.3, e.end], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
      blur = Math.max(blur, (e.amount ?? 18) * k);
    }
  }
  return {scale: scale * (1 + blur * 0.004), blur};   // tiny zoom while blurred hides the soft frame edge
};

export const HindiReel: React.FC<ReelProps> = (p) => {
  const {fps} = useVideoConfig();
  const now = useCurrentFrame() / fps;
  const f = (s: number) => Math.max(0, Math.round(s * fps));

  // Music ducking: quieter while someone is talking, louder in the gaps.
  const vol = p.musicVolume ?? 0.45, duck = p.musicDuck ?? 0.16;
  const musicVolume = (frame: number) => {
    const t = frame / fps;
    let gap = Infinity;
    for (const ph of p.phrases) gap = Math.min(gap, t < ph.start ? ph.start - t : t > ph.end ? t - ph.end : 0);
    return interpolate(gap, [0, 0.5], [duck, vol], {extrapolateRight: 'clamp'});
  };

  const keyWordTimes = p.phrases.flatMap((ph) => toWords(ph, p.keywords)).filter((w) => w.key).map((w) => w.start);

  return (
    <AbsoluteFill style={{backgroundColor: 'black'}}>
      {(() => {
        const fx = videoFx(p.effects ?? [], now);
        return (
          <AbsoluteFill style={{transform: `scale(${fx.scale})`, filter: fx.blur > 0.05 ? `blur(${fx.blur.toFixed(1)}px)` : undefined}}>
            <OffthreadVideo src={staticFile(p.video)} muted={Boolean(p.voice)} />
          </AbsoluteFill>
        );
      })()}
      {p.voice ? <Audio src={staticFile(p.voice)} /> : null}
      {p.music ? <Audio src={staticFile(p.music)} volume={p.musicDucked ? (p.musicVolume ?? 1) : musicVolume} /> : null}

      {p.sfx?.whoosh && p.transitions.map((t) => (
        <Sequence key={`w${t}`} from={f(t + p.xfade / 2 - 0.27)} durationInFrames={f(0.6)}>
          <Audio src={staticFile(p.sfx!.whoosh!)} volume={p.sfxVolume?.whoosh ?? 0.35} />
        </Sequence>
      ))}
      {p.sfx?.pop && keyWordTimes.map((t) => (
        <Sequence key={`p${t}`} from={f(t)} durationInFrames={f(0.2)}>
          <Audio src={staticFile(p.sfx!.pop!)} volume={p.sfxVolume?.pop ?? 0.3} />
        </Sequence>
      ))}
      {p.sfx?.shutter && p.shutterAt !== undefined ? (
        <Sequence from={f(p.shutterAt)} durationInFrames={f(0.4)}>
          <Audio src={staticFile(p.sfx.shutter)} volume={p.sfxVolume?.shutter ?? 0.6} />
        </Sequence>
      ) : null}

      {(p.sfxCues ?? []).map((c, i) => (
        <Sequence key={`cue${i}`} from={f(c.at)} durationInFrames={f(3)}>
          <Audio src={staticFile(c.src)} volume={c.volume ?? 0.3} />
        </Sequence>
      ))}
      {(p.overlays ?? []).filter((o) => now >= o.start && now <= o.end).map((o) => (
        <TextCard key={`o${o.start}`} o={o} top={p.overlayTop ?? 360}
          font={p.captionFont ?? '"Noto Sans", "Noto Sans Devanagari", sans-serif'} />
      ))}

      {p.cta && p.sfx?.pop && ctaTapTimes(p.cta.start).map((t) => (
        <Sequence key={`cta${t}`} from={f(t)} durationInFrames={f(0.2)}>
          <Audio src={staticFile(p.sfx!.pop!)} volume={p.sfxVolume?.cta ?? 0.2} />
        </Sequence>
      ))}
      {p.cta ? <CallToAction start={p.cta.start} duration={p.cta.duration} top={p.cta.top}
        font={p.captionFont ?? 'Poppins, sans-serif'} /> : null}

      {/* Captions use the absolute timeline (no Sequence), so word times line up. */}
      {p.phrases.filter((ph) => now >= ph.start - 0.05 && now < ph.end + 0.15).map((ph) => (
        <Caption key={ph.start} phrase={ph} keywords={p.keywords} st={{
          font: p.captionFont ?? '"Noto Sans", "Noto Sans Devanagari", sans-serif',
          top: p.captionTop ?? 1300, bottom: p.captionBottom ?? 280, size: p.captionSize ?? 80,
          weight: p.captionWeight ?? 700, highlight: p.highlightColor ?? '#FFE14D', keyword: p.keywordColor, base: ph.color}} />
      ))}
    </AbsoluteFill>
  );
};
