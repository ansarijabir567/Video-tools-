import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig, Audio, staticFile} from 'remotion';

export type Word = {text: string; start: number; end: number};
export type CaptionProps = {title?: string; words: Word[]; audio?: string; wordsPerPage?: number};

export const KineticCaptions: React.FC<CaptionProps> = ({title, words, audio, wordsPerPage = 3}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;

  // Group words into short "pages" and show the page containing the current time.
  const pages: Word[][] = [];
  for (let i = 0; i < words.length; i += wordsPerPage) pages.push(words.slice(i, i + wordsPerPage));
  const page = pages.find((p, i) => t < (pages[i + 1]?.[0].start ?? Infinity) && t >= p[0].start - 0.15) ?? [];

  const titleIn = spring({frame, fps, config: {damping: 200}});

  return (
    <AbsoluteFill style={{background: 'linear-gradient(160deg,#141a3a,#05060f)', fontFamily: 'DejaVu Sans, sans-serif'}}>
      {audio ? <Audio src={staticFile(audio)} /> : null}
      {title ? (
        <div style={{position: 'absolute', top: 180, width: '100%', textAlign: 'center', color: '#ff5a36',
          fontSize: 48, fontWeight: 700, letterSpacing: 8, textTransform: 'uppercase',
          opacity: titleIn, transform: `translateY(${(1 - titleIn) * -40}px)`}}>{title}</div>
      ) : null}
      <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', alignContent: 'center', columnGap: 32, rowGap: 8, padding: 80}}>
        {page.map((w) => {
          const local = frame - Math.round(w.start * fps);
          const pop = spring({frame: local, fps, config: {damping: 12, stiffness: 180}});
          const active = t >= w.start && t < w.end;
          return (
            <span key={w.start} style={{
              fontSize: 110, fontWeight: 900, lineHeight: 1.15, textTransform: 'uppercase',
              color: active ? '#ffd23f' : '#ffffff',
              opacity: interpolate(local, [-2, 2], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
              transform: `scale(${0.6 + 0.4 * pop + (active ? 0.08 : 0)})`,
              textShadow: '0 8px 30px rgba(0,0,0,0.6)', WebkitTextStroke: '3px #000'}}>{w.text}</span>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
