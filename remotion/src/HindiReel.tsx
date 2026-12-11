import React from 'react';
import {loadFont} from '@remotion/fonts';
import {CallToAction, ctaTapTimes} from './CallToAction';
import {Outro} from './Outro';

// Poppins (SIL Open Font License), loaded from the public dir: fonts/poppins-*.woff2
for (const w of [700, 800, 900]) {
  for (const sub of ['latin', 'devanagari']) {
    loadFont({family: 'Poppins', url: staticFile(`fonts/poppins-${sub}-${w}-normal.woff2`), weight: String(w)});
  }
}
import {AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, spring, staticFile,
  useCurrentFrame, useVideoConfig} from 'remotion';

export type Phrase = {start: number; end: number; text: string; check?: boolean;
  words?: {text: string; start: number; end: number}[]}; // optional exact word times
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
  whooshAt?: number[];      // extra whoosh times (seconds), e.g. into highlights
  popAt?: number[];         // extra pop times (seconds), e.g. when a label appears
  voice?: string;           // levelled voice track; if set, the video's own audio is muted
  musicDucked?: boolean;    // music file already has smooth ducking baked in -> play at constant volume
  captionFont?: string;
  captionTop?: number;      // caption box (px from top / bottom); default = lower third, above app UI
  captionBottom?: number;
  captionSize?: number;
  captionWeight?: number;
  highlightColor?: string;  // colour of the word being spoken
  keywordColor?: string;    // optional separate colour for keywords (default: none, they are just bigger)
  captionStyle?: 'outline' | 'pill';
  labels?: Label[];
  stickers?: Sticker[];
  progressBar?: boolean;    // thin bar at the top that fills up until the outro (keeps people watching)
  outro?: {start: number; photo: string; channel: string; caption?: string}; // hand-made end card after the video     // fun emoji / meme stickers that pop in with a wobble         // title / product labels: pop in, gently float, slide away // 'pill': black box, white text, spoken word in a white box (zooms)
  cta?: {start: number; duration: number; top: number}; // Like / Subscribe / Follow banner
  sfxVolume?: {whoosh?: number; pop?: number; shutter?: number; cta?: number};
};

export type Label = {start: number; end: number; text: string; sub?: string; top: number;
  bg?: string; color?: string; size?: number};

const LabelCard: React.FC<{l: Label; font: string}> = ({l, font}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  if (t < l.start - 0.02 || t > l.end + 0.4) return null;
  const enter = spring({frame: frame - Math.round(l.start * fps), fps, config: {damping: 11, stiffness: 150}});
  const out = interpolate(t, [l.end, l.end + 0.35], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const float = Math.sin(t * 2.2) * 4;
  const size = l.size ?? 58;
  return (
    <div style={{position: 'absolute', top: l.top, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center',
      opacity: Math.min(enter * 1.5, 1) * (1 - out),
      transform: `translateY(${(1 - enter) * -60 + float - out * 40}px) scale(${0.7 + 0.3 * enter})`}}>
      <div style={{fontFamily: font, fontWeight: 900, fontSize: size, color: l.color ?? '#111', background: l.bg ?? '#fff',
        padding: '10px 34px', borderRadius: 26, boxShadow: '0 12px 30px rgba(0,0,0,0.35)', whiteSpace: 'nowrap'}}>{l.text}</div>
      {l.sub ? <div style={{marginTop: 14, fontFamily: font, fontWeight: 800, fontSize: size * 0.72, color: '#fff',
        background: 'rgba(0,0,0,0.82)', padding: '8px 26px', borderRadius: 22, whiteSpace: 'nowrap'}}>{l.sub}</div> : null}
    </div>
  );
};

export type Sticker = {start: number; end: number; text: string; x: number; y: number; size?: number; rotate?: number; bg?: string};

const StickerPop: React.FC<{s: Sticker; font: string}> = ({s, font}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  if (t < s.start || t > s.end + 0.3) return null;
  const local = frame - Math.round(s.start * fps);
  const pop = spring({frame: local, fps, config: {damping: 7, stiffness: 180}});
  const out = interpolate(t, [s.end, s.end + 0.25], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const wob = Math.sin(local / 3.2) * 6 * Math.exp(-local / 25);
  const size = s.size ?? 54;
  return (
    <div style={{position: 'absolute', left: s.x, top: s.y, transform: `translate(-50%,-50%) scale(${pop * (1 - out)}) rotate(${(s.rotate ?? -6) + wob}deg)`,
      fontFamily: font, fontWeight: 900, fontSize: size, whiteSpace: 'nowrap', color: '#111',
      background: s.bg ?? (s.text.match(/[A-Za-z]/) ? '#fff' : 'transparent'), padding: s.text.match(/[A-Za-z]/) ? '8px 24px' : 0,
      borderRadius: 22, boxShadow: s.text.match(/[A-Za-z]/) ? '0 10px 24px rgba(0,0,0,0.35)' : 'none',
      filter: s.text.match(/[A-Za-z]/) ? 'none' : 'drop-shadow(0 8px 12px rgba(0,0,0,0.35))'}}>{s.text}</div>
  );
};

type Word = {text: string; start: number; end: number; key: boolean};

// Split a phrase into words and spread its time across them by length.
const toWords = (p: Phrase, keywords: string[]): Word[] => {
  if (p.words?.length) return p.words.map((w) => ({...w, key: false}));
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

type Style = {font: string; top: number; bottom: number; size: number; weight: number; highlight: string; keyword?: string};
const Caption: React.FC<{phrase: Phrase; keywords: string[]; st: Style}> = ({phrase, keywords, st}) => {
  const {font, top, bottom, size, weight, highlight, keyword} = st;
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
        const color = active ? highlight : w.key && keyword ? keyword : '#FFFFFF';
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

// Black pill box at the bottom. The phrase slides up from below, words write themselves in one by one,
// the spoken word sits in a white box and zooms a little, then the phrase slides down and to the side.
const PillCaption: React.FC<{phrase: Phrase; keywords: string[]; st: Style; nextStart?: number}> = ({phrase, keywords, st, nextStart}) => {
  const {font, bottom, size, weight} = st;
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const words = toWords(phrase, keywords);
  if (frame < Math.round((phrase.start - 0.06) * fps)) return null;
  const enter = spring({frame: frame - Math.round((phrase.start - 0.05) * fps), fps, config: {damping: 15, stiffness: 140}});
  // Leave before the next phrase arrives, so two boxes never overlap.
  const gone = Math.min(phrase.end + 0.3, (nextStart ?? Infinity) - 0.08);
  const out = interpolate(t, [Math.min(phrase.end - 0.05, gone - 0.12), gone], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  if (t > gone) return null;
  const ease = out * out;
  return (
    <div style={{position: 'absolute', left: 40, right: 120, bottom, display: 'flex', justifyContent: 'center',
      opacity: Math.min(enter * 1.4, 1) * (1 - ease),
      transform: `translate(${ease * 90}px, ${(1 - enter) * 140 + ease * 70}px) scale(${0.94 + 0.06 * enter - 0.06 * ease}) rotate(${ease * 3}deg)`}}>
      <div style={{background: 'rgba(0,0,0,0.82)', borderRadius: 30, padding: '14px 22px', display: 'flex', flexWrap: 'wrap',
        justifyContent: 'center', alignItems: 'center', columnGap: 4, rowGap: 6, boxShadow: '0 10px 30px rgba(0,0,0,0.35)'}}>
        {words.filter((w) => frame >= Math.round((w.start - 0.06) * fps)).map((w) => {
          const local = frame - Math.round((w.start - 0.06) * fps);
          const appear = spring({frame: local, fps, config: {damping: 12, stiffness: 200}});
          const active = t >= w.start && t < w.end + 0.04;
          const zoom = active ? 1 + 0.16 * spring({frame: local, fps, config: {damping: 10, stiffness: 260}}) : 1;
          return (
            <span key={w.start} style={{fontFamily: font, fontWeight: weight, fontSize: size, lineHeight: 1.25,
              color: active ? '#000' : '#fff', background: active ? '#fff' : 'transparent', borderRadius: 16,
              padding: '2px 14px', display: 'inline-block', position: 'relative', zIndex: active ? 2 : 1,
              whiteSpace: 'nowrap', opacity: appear, transform: `translateY(${(1 - appear) * 22}px) scale(${zoom})`}}>{w.text}</span>
          );
        })}
      </div>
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

  const keyWordTimes = p.phrases.flatMap((ph) => toWords(ph, p.keywords)).filter((w) => w.key).map((w) => w.start);

  return (
    <AbsoluteFill style={{backgroundColor: 'black'}}>
      {p.outro ? (
        <Sequence durationInFrames={f(p.outro.start)}><OffthreadVideo src={staticFile(p.video)} muted={Boolean(p.voice)} /></Sequence>
      ) : <OffthreadVideo src={staticFile(p.video)} muted={Boolean(p.voice)} />}
      {p.voice ? <Audio src={staticFile(p.voice)} /> : null}
      {p.music ? <Audio src={staticFile(p.music)} volume={p.musicDucked ? (p.musicVolume ?? 1) : musicVolume} /> : null}

      {p.sfx?.whoosh && p.transitions.map((t) => (
        <Sequence key={`w${t}`} from={f(t + p.xfade / 2 - 0.27)} durationInFrames={f(0.6)}>
          <Audio src={staticFile(p.sfx!.whoosh!)} volume={p.sfxVolume?.whoosh ?? 0.35} />
        </Sequence>
      ))}
      {p.sfx?.whoosh && (p.whooshAt ?? []).map((t) => (
        <Sequence key={`wa${t}`} from={f(t)} durationInFrames={f(0.7)}>
          <Audio src={staticFile(p.sfx!.whoosh!)} volume={p.sfxVolume?.whoosh ?? 0.35} />
        </Sequence>
      ))}
      {p.sfx?.pop && (p.popAt ?? []).map((t) => (
        <Sequence key={`pa${t}`} from={f(t)} durationInFrames={f(0.25)}>
          <Audio src={staticFile(p.sfx!.pop!)} volume={p.sfxVolume?.pop ?? 0.3} />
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

      {p.cta && p.sfx?.pop && ctaTapTimes(p.cta.start).map((t) => (
        <Sequence key={`cta${t}`} from={f(t)} durationInFrames={f(0.2)}>
          <Audio src={staticFile(p.sfx!.pop!)} volume={p.sfxVolume?.cta ?? 0.2} />
        </Sequence>
      ))}
      {p.cta ? <CallToAction start={p.cta.start} duration={p.cta.duration} top={p.cta.top}
        font={p.captionFont ?? 'Poppins, sans-serif'} /> : null}

      {(p.stickers ?? []).map((st) => <StickerPop key={`s${st.start}`} s={st} font={p.captionFont ?? 'Poppins, sans-serif'} />)}
      {(p.labels ?? []).map((l) => <LabelCard key={`l${l.start}`} l={l} font={p.captionFont ?? 'Poppins, sans-serif'} />)}

      {p.progressBar && now < (p.outro?.start ?? p.duration) ? (
        <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: 12, background: 'rgba(0,0,0,0.25)'}}>
          <div style={{height: '100%', width: `${(now / (p.outro?.start ?? p.duration)) * 100}%`,
            background: 'linear-gradient(90deg,#FF5C7A,#FFE14D,#4CD964)', borderRadius: '0 6px 6px 0',
            boxShadow: '0 0 10px rgba(255,225,77,0.7)'}} />
        </div>
      ) : null}
      {p.outro ? <Outro start={p.outro.start} photo={p.outro.photo} channel={p.outro.channel} caption={p.outro.caption}
        font={p.captionFont ?? 'Poppins, sans-serif'} /> : null}

      {/* Captions use the absolute timeline (no Sequence), so word times line up. */}
      {p.phrases.map((ph, i) => ({ph, next: p.phrases[i + 1]?.start})).filter(({ph}) => now >= ph.start - 0.1 && now < ph.end + 0.35)
        .map(({ph, next}) => React.createElement(
        p.captionStyle === 'pill' ? PillCaption : Caption, {key: ph.start, phrase: ph, keywords: p.keywords, nextStart: next, st: {
          font: p.captionFont ?? '"Noto Sans", "Noto Sans Devanagari", sans-serif',
          top: p.captionTop ?? 1300, bottom: p.captionBottom ?? 280, size: p.captionSize ?? 80,
          weight: p.captionWeight ?? 700, highlight: p.highlightColor ?? '#FFE14D', keyword: p.keywordColor}}))}
    </AbsoluteFill>
  );
};
