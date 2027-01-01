import React from 'react';
import {loadFont} from '@remotion/fonts';
import {CallToAction, ctaTapTimes} from './CallToAction';
import {Overlay, Overlays, Punch, PushIn, punchTransform} from './Overlays';
import {Watermark} from './Watermark';

// Poppins (SIL Open Font License), loaded from the public dir: fonts/poppins-*.woff2
for (const w of [700, 800, 900]) {
  for (const sub of ['latin', 'devanagari']) {
    loadFont({family: 'Poppins', url: staticFile(`fonts/poppins-${sub}-${w}-normal.woff2`), weight: String(w)});
  }
}
import {AbsoluteFill, Audio, Easing, OffthreadVideo, Sequence, interpolate, spring, staticFile,
  useCurrentFrame, useVideoConfig} from 'remotion';

export type Phrase = {start: number; end: number; text: string; check?: boolean};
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
  musicDips?: {at: number; dur: number}[]; // music drops out briefly (e.g. right before a punchline)
  progressBar?: boolean;    // thin progress line at the very top
  musicDucked?: boolean;    // music file already has smooth ducking baked in -> play at constant volume
  captionFont?: string;
  captionTop?: number;      // caption box (px from top / bottom); default = lower third, above app UI
  captionBottom?: number;
  captionSize?: number;
  captionWeight?: number;
  highlightColor?: string;  // colour of the word being spoken
  keywordColor?: string;    // optional separate colour for keywords (default: none, they are just bigger)
  keywordColors?: Record<string, string>;
  captionStyle?: 'pop' | 'smooth' | 'simple'; // 'simple': one plain line, white with a thin dark edge, quick fade (looks hand-made)
  splits?: {at: number; dur: number; shift?: number; cut?: boolean}[]; // split screen: the video slides down by `shift` px, a B-roll panel fills the top // 'smooth': soft fade/slide word reveal, thin outline (default 'pop') // per-keyword colours, e.g. {'दवा': '#5CFF8A'}
  cta?: {start: number; duration: number; top: number}; // Like / Subscribe / Follow banner
  logo?: string;            // channel logo in the public dir: corner watermark + banner
  channelName?: string;     // shown in the banner
  sfxVolume?: {whoosh?: number; pop?: number; shutter?: number; cta?: number};
  keywordPops?: boolean;    // pop sound on keywords (default true)
  overlays?: Overlay[];     // motion-graphic B-roll (Overlays.tsx)
  punches?: Punch[];        // quick zoom punches / shakes on the video
  pushins?: PushIn[];
  videoBlur?: {at: number; ramp: number; amount: number}; // blur the video from `at` on (end cards); no backdrop-filter       // slow continuous zooms (hide jump cuts inside a shot)
  sfxEvents?: {at: number; file: string; volume?: number}[]; // any sound at any time (public-dir files)
};

type Word = {text: string; start: number; end: number; key: boolean; kw?: string};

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
    const kw = keywords.find((k) => /^[\x00-\x7F]+$/.test(k) ? clean.toLowerCase() === k.toLowerCase() : clean.includes(k));
    const word = {text: w, start: t, end: t + d, key: kw !== undefined, kw};
    t += d;
    return word;
  });
};

const OUTLINE = [...Array(16)].map((_, i) => {
  const a = (i / 16) * Math.PI * 2;
  return `${(Math.cos(a) * 6).toFixed(1)}px ${(Math.sin(a) * 6).toFixed(1)}px 0 #000`;
}).join(',') + ', 0 10px 24px rgba(0,0,0,0.55)';

type Style = {font: string; top: number; bottom: number; size: number; weight: number; highlight: string; keyword?: string; kwColors?: Record<string, string>;
  smooth?: boolean; simple?: boolean};
// thin, soft outline for the 'smooth' caption style
const SOFT = [...Array(12)].map((_, i) => {
  const a = (i / 12) * Math.PI * 2;
  return `${(Math.cos(a) * 2.6).toFixed(1)}px ${(Math.sin(a) * 2.6).toFixed(1)}px 0 rgba(0,0,0,.9)`;
}).join(',') + ', 0 4px 18px rgba(0,0,0,0.65)';
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a: string, b: string, k: number) => { const x = hex(a), y = hex(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',')})`; };
const Caption: React.FC<{phrase: Phrase; keywords: string[]; st: Style}> = ({phrase, keywords, st}) => {
  const {font, top, bottom, size, weight, highlight, keyword, kwColors, smooth} = st;
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const words = toWords(phrase, keywords);
  const enter = spring({frame: frame - Math.round(phrase.start * fps), fps, config: {damping: 14}});
  const exit = interpolate(t, [phrase.end - 0.12, phrase.end + 0.08], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  if (st.simple) {
    const a = interpolate(t, [phrase.start - 0.05, phrase.start + 0.08, phrase.end - 0.06, phrase.end + 0.06], [0, 1, 1, 0],
      {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    const len = [...phrase.text].length; const fs = Math.min(size, Math.round(size * 24 / Math.max(24, len)));
    return (
      <div style={{position: 'absolute', left: 40, right: 40, top, height: size * 1.5, display: 'flex', justifyContent: 'center', alignItems: 'center', opacity: a}}>
        <span style={{fontFamily: font, fontWeight: weight, fontSize: fs, color: '#fff', whiteSpace: 'nowrap', lineHeight: 1.2,
          textShadow: SOFT}}>{words.map((w, i) => {
            const own = w.kw && kwColors ? kwColors[w.kw] : undefined;
            return <span key={i} style={{color: own ?? '#fff'}}>{w.text}{i < words.length - 1 ? ' ' : ''}</span>;
          })}</span>
      </div>
    );
  }
  if (smooth) {
    const ease = Easing.out(Easing.cubic);
    const out = interpolate(t, [phrase.end - 0.15, phrase.end + 0.05], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    return (
      <div style={{position: 'absolute', left: 90, right: 90, top, bottom, display: 'flex', flexWrap: 'wrap', justifyContent: 'center',
        alignContent: 'center', columnGap: 14, rowGap: 2, opacity: out, transform: `translateY(${(1 - out) * -12}px)`}}>
        {words.map((w) => {
          const k = ease(interpolate(t, [w.start - 0.06, w.start + 0.16], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
          const on = interpolate(t, [w.start - 0.04, w.start + 0.06, w.end, w.end + 0.12], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
          const own = w.kw && kwColors ? kwColors[w.kw] : undefined;
          const color = own ?? mix('#FFFFFF', highlight, on);
          return (
            <span key={w.start} style={{fontFamily: font, fontWeight: weight, fontSize: w.key ? size * 1.08 : size, lineHeight: 1.3, color,
              textShadow: SOFT, opacity: k, filter: `blur(${(1 - k) * 6}px)`, display: 'inline-block',
              transform: `translateY(${(1 - k) * 22}px) scale(${1 + on * 0.04})`}}>{w.text}</span>
          );
        })}
      </div>
    );
  }
  return (
    <div style={{position: 'absolute', left: 80, right: 80, top, bottom, display: 'flex', flexWrap: 'wrap',
      justifyContent: 'center', alignContent: 'center', columnGap: 24, rowGap: 0,
      opacity: exit, transform: `translateY(${(1 - enter) * 60}px)`}}>
      {words.map((w) => {
        const local = frame - Math.round(w.start * fps);
        const pop = spring({frame: local, fps, config: {damping: 9, stiffness: 220}});
        const active = t >= w.start && t < w.end;
        const own = w.kw && kwColors ? kwColors[w.kw] : undefined;
        const color = own ?? (active ? highlight : w.key && keyword ? keyword : '#FFFFFF');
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

  let shift = 0, splitK = 0;
  for (const sp of p.splits ?? []) {
    // same frame window as useLife, so a hard-cut split and its half clip switch together
    const fr0 = Math.round(now * fps) - Math.round(sp.at * fps);
    const k = sp.cut ? (fr0 >= 0 && fr0 <= Math.round(sp.dur * fps) ? 1 : 0) : interpolate(now, [sp.at, sp.at + 0.4, sp.at + sp.dur - 0.4, sp.at + sp.dur], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.cubic)});
    shift = Math.max(shift, k * (sp.shift ?? 420)); splitK = Math.max(splitK, k);
  }
  const keyWordTimes = p.phrases.flatMap((ph) => toWords(ph, p.keywords)).filter((w) => w.key).map((w) => w.start);

  return (
    <AbsoluteFill style={{backgroundColor: 'black'}}>
      <AbsoluteFill style={{transform: `translateY(${shift}px) ` + punchTransform(p.punches ?? [], now, p.pushins ?? []),
        filter: p.videoBlur && now >= p.videoBlur.at ? `blur(${Math.min(1, (now - p.videoBlur.at) / p.videoBlur.ramp) * p.videoBlur.amount}px)` : undefined}}>
        <OffthreadVideo src={staticFile(p.video)} muted={Boolean(p.voice)} />
      </AbsoluteFill>
      {p.overlays ? <Overlays items={p.overlays} splitK={splitK} /> : null}
      {(p.sfxEvents ?? []).map((e, i) => (
        <Sequence key={`e${i}`} from={f(e.at)} durationInFrames={f(3)}>
          <Audio src={staticFile(e.file)} volume={e.volume ?? 0.3} />
        </Sequence>
      ))}
      {p.voice ? <Audio src={staticFile(p.voice)} /> : null}
      {p.music ? <Audio src={staticFile(p.music)} volume={(fr: number) => {
        const t = fr / fps; let k = 1;
        for (const d of p.musicDips ?? []) k = Math.min(k, interpolate(t, [d.at - 0.06, d.at, d.at + d.dur, d.at + d.dur + 0.12], [1, 0.08, 0.08, 1],
          {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
        return (p.musicDucked ? (p.musicVolume ?? 1) : musicVolume(fr)) * k;
      }} /> : null}
      {p.progressBar ? <div style={{position: 'absolute', top: 0, left: 0, height: 7, width: `${(now / p.duration) * 100}%`,
        background: 'rgba(255,255,255,0.85)', boxShadow: '0 0 8px rgba(0,0,0,.4)'}} /> : null}

      {p.sfx?.whoosh && p.transitions.map((t) => (
        <Sequence key={`w${t}`} from={f(t + p.xfade / 2 - 0.27)} durationInFrames={f(0.6)}>
          <Audio src={staticFile(p.sfx!.whoosh!)} volume={p.sfxVolume?.whoosh ?? 0.35} />
        </Sequence>
      ))}
      {p.sfx?.pop && (p.keywordPops ?? true) && keyWordTimes.map((t) => (
        <Sequence key={`p${t}`} from={f(t)} durationInFrames={f(0.2)}>
          <Audio src={staticFile(p.sfx!.pop!)} volume={p.sfxVolume?.pop ?? 0.3} />
        </Sequence>
      ))}
      {p.sfx?.shutter && p.shutterAt !== undefined ? (
        <Sequence from={f(p.shutterAt)} durationInFrames={f(0.4)}>
          <Audio src={staticFile(p.sfx.shutter)} volume={p.sfxVolume?.shutter ?? 0.6} />
        </Sequence>
      ) : null}

      {p.cta && p.sfx?.pop && ctaTapTimes(p.cta.start).map((t) => (
        <Sequence key={`cta${t}`} from={f(t)} durationInFrames={f(0.2)}>
          <Audio src={staticFile(p.sfx!.pop!)} volume={p.sfxVolume?.cta ?? 0.2} />
        </Sequence>
      ))}
      {p.logo ? <Watermark logo={p.logo} hide={p.cta} /> : null}
      {p.cta ? <CallToAction start={p.cta.start} duration={p.cta.duration} top={p.cta.top}
        font={p.captionFont ?? 'Poppins, sans-serif'} logo={p.logo} channelName={p.channelName} /> : null}

      {/* Captions use the absolute timeline (no Sequence), so word times line up. */}
      {p.phrases.filter((ph) => now >= ph.start - 0.05 && now < ph.end + 0.15).map((ph) => (
        <Caption key={ph.start} phrase={ph} keywords={p.keywords} st={{
          font: p.captionFont ?? '"Noto Sans", "Noto Sans Devanagari", sans-serif',
          top: p.captionTop ?? 1300, bottom: p.captionBottom ?? 280, size: p.captionSize ?? 80,
          weight: p.captionWeight ?? 700, highlight: p.highlightColor ?? '#FFE14D', keyword: p.keywordColor, kwColors: p.keywordColors, smooth: p.captionStyle === 'smooth', simple: p.captionStyle === 'simple'}} />
      ))}
    </AbsoluteFill>
  );
};
