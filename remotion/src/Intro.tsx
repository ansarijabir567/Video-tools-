import React from 'react';
import {AbsoluteFill, Audio, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/fonts';

// Channel intro, 4 s at 30 fps. Sound cues are in pipeline/intro_audio.py.
loadFont({family: 'Poppins', url: staticFile('fonts/poppins-latin-900-normal.woff2'), weight: '900'});

const INK = '#150A2B';
const HIT = 20;       // the two halves of the face collide
const BOARD = 40;     // board starts falling (lands ~frame 44)
const WORD = 55;      // letters of the second line
const WINK = 87;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const STARS = [[8, 12, 34], [30, 7, 22], [55, 14, 40], [84, 9, 26], [20, 30, 24], [90, 28, 36], [70, 40, 20],
  [92, 55, 30], [80, 72, 24], [35, 86, 34], [62, 91, 22], [88, 88, 38], [12, 78, 20]];

const Star: React.FC<{size: number; style?: React.CSSProperties}> = ({size, style}) => (
  <svg width={size} height={size} viewBox="-10 -10 20 20" style={{position: 'absolute', ...style}}>
    <path d="M0-10Q1.6-1.6 10 0 1.6 1.6 0 10-1.6 1.6-10 0-1.6-1.6 0-10Z" fill="#fff" />
  </svg>
);
const Bat: React.FC<{x: number; y: number; size: number; frame: number}> = ({x, y, size, frame}) => (
  <svg width={size} height={size * 0.4} viewBox="0 0 110 40" style={{position: 'absolute', left: x, top: y,
    transform: `scaleY(${0.75 + 0.35 * Math.sin(frame * 0.9)})`}}>
    <path fill={INK} d="M0 12Q20-6 42 6L46 2 50 9H60L64 2 68 6Q90-6 110 12 98 10 93 20 84 14 77 23 66 22 55 38 44 22 33 23 26 14 17 20 12 10 0 12Z" />
  </svg>
);

export const Intro: React.FC<{word: string}> = ({word}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const tall = height > width;
  const scale = tall ? 1.3 : 1.06;                       // logo units (1000x1000) -> px
  const cx = width / 2, cy = height * (tall ? 0.46 : 0.5);

  const bgIn = interpolate(frame, [0, 11], [1, 0], {...clamp, easing: Easing.out(Easing.cubic)});
  const faceIn = interpolate(frame, [2, HIT], [1, 0], {...clamp, easing: Easing.in(Easing.poly(1.6))});
  const far = width / 2 / scale + 300;

  // After the hit: squash-and-stretch wobble, screen shake, flash
  const h = frame - HIT;
  const wobble = h >= 0 ? Math.exp(-h / 7) * Math.cos(h * 0.85) : 0;
  const landed = frame - (BOARD + 4);
  const thud = landed >= 0 ? Math.exp(-landed / 5) * Math.cos(landed * 0.9) : 0;
  const shake = (h >= 0 ? Math.exp(-h / 5) * 26 : 0) + (landed >= 0 ? Math.exp(-landed / 4) * 12 : 0);
  const flash = interpolate(h, [-1, 0, 7], [0, 0.85, 0], clamp);
  const ring = interpolate(h, [0, 16], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});

  const drop = interpolate(frame, [BOARD, BOARD + 4], [-1100, 0], {...clamp, easing: Easing.in(Easing.quad)});
  const idle = frame > WORD ? Math.sin((frame - WORD) / 9) * 1.2 : 0;
  const lid = interpolate(frame, [WINK - 3, WINK, WINK + 7, WINK + 11], [0, 1, 1, 0], clamp);
  const zoom = interpolate(frame, [0, 119], [1, 1.04]);
  const layer: React.CSSProperties = {position: 'absolute', left: 0, top: 0, width: 1000, height: 1000};

  return (
    <AbsoluteFill style={{backgroundColor: INK, overflow: 'hidden'}}>
      <Audio src={staticFile('audio/intro.wav')} />
      <AbsoluteFill style={{transform: `translate(${Math.sin(frame * 2.7) * shake}px, ${Math.cos(frame * 3.4) * shake}px) scale(${zoom + shake / 500})`}}>
        {/* day half */}
        <div style={{position: 'absolute', left: -60, width: cx + 60, top: -60, bottom: -60, overflow: 'hidden',
          background: 'linear-gradient(#FFB92E,#FF8A33 50%,#FF5638)', transform: `translateX(${-bgIn * 105}%)`}}>
          <div style={{position: 'absolute', width: 3000, height: 3000, left: cx + 60 - 1500, top: cy + 60 - 1500,
            background: `repeating-conic-gradient(from ${frame * 0.35}deg, rgba(255,240,190,0.33) 0deg 10deg, transparent 10deg 20deg)`}} />
        </div>
        {/* night half */}
        <div style={{position: 'absolute', left: cx, width: cx + 60, top: -60, bottom: -60, overflow: 'hidden',
          background: 'linear-gradient(#1C144F,#3A1D80 50%,#5E2DBD)', transform: `translateX(${bgIn * 105}%)`}}>
          {STARS.map(([x, y, s], i) => (
            <Star key={i} size={s * 1.3} style={{left: `${x}%`, top: `${y}%`, opacity: 0.55 + 0.45 * Math.sin(frame / 5 + i * 2),
              transform: `scale(${0.8 + 0.25 * Math.sin(frame / 5 + i * 2)})`}} />
          ))}
          <svg width={170} height={170} viewBox="0 0 120 120" style={{position: 'absolute', right: tall ? 150 : 190, top: tall ? 170 : 110}}>
            <path fill="#FFF5D0" d="M56 2A59 59 0 1 0 114 82 50 50 0 0 1 56 2Z" />
          </svg>
          <Bat x={cx * 0.95 - frame * 3.2} y={(tall ? 90 : 130) + Math.sin(frame / 7) * 22} size={150} frame={frame} />
          <Bat x={cx * 0.3 + frame * 2.6} y={(tall ? 1560 : 860) + Math.cos(frame / 8) * 20} size={110} frame={frame + 3} />
        </div>

        {/* logo, in its own 1000x1000 space */}
        <div style={{position: 'absolute', left: cx - 500, top: cy - 530, width: 1000, height: 1000,
          transform: `scale(${scale})`, transformOrigin: '500px 530px'}}>
          {h >= 0 && ring < 1 ? (
            <div style={{position: 'absolute', left: 500 - 700 * ring, top: 470 - 700 * ring, width: 1400 * ring, height: 1400 * ring,
              boxSizing: 'border-box', borderRadius: '50%', border: `${46 * (1 - ring)}px solid #fff`, opacity: 1 - ring}} />
          ) : null}
          <div style={{...layer, transformOrigin: '500px 760px',
            transform: `rotate(${idle}deg) scale(${1 - 0.2 * wobble + 0.05 * thud}, ${1 + 0.2 * wobble - 0.09 * thud})`}}>
            <Img src={staticFile('brand/face_left.png')} style={{...layer, transform: `translateX(${-faceIn * far}px) rotate(${-faceIn * 50}deg)`}} />
            <Img src={staticFile('brand/face_right.png')} style={{...layer, transform: `translateX(${faceIn * far}px) rotate(${faceIn * 50}deg)`}} />
            {lid > 0 ? (
              <svg viewBox="0 0 1000 1000" style={layer}>
                <defs><clipPath id="eye"><circle cx={385} cy={417} r={85} /></clipPath>
                  <linearGradient id="lid"><stop offset="0" stopColor="#FFE157" /><stop offset="1" stopColor="#FFEB78" /></linearGradient></defs>
                <g clipPath="url(#eye)">
                  <rect x={300} y={330} width={170} height={lid * 175} fill="url(#lid)" />
                  <path d={`M300 ${330 + lid * 100}Q385 ${330 + lid * 170} 470 ${330 + lid * 100}`} stroke={INK} strokeWidth={15} fill="none" />
                </g>
                {lid < 1 ? <circle cx={385} cy={417} r={72} stroke={INK} strokeWidth={14} fill="none" /> : null}
              </svg>
            ) : null}
          </div>
          {frame >= BOARD ? (
            <Img src={staticFile('brand/board.png')} style={{...layer, transformOrigin: '500px 850px',
              transform: `translateY(${drop}px) scale(${1 + 0.14 * thud}, ${1 - 0.2 * thud}) rotate(${-idle * 0.6}deg)`}} />
          ) : null}
          <div style={{position: 'absolute', left: 0, right: 0, top: 858, display: 'flex', justifyContent: 'center', gap: 5}}>
            {[...word].map((c, i) => {
              const s = spring({frame: frame - WORD - i * 1.5, fps, config: {damping: 9, stiffness: 190}});
              return <span key={i} style={{fontFamily: 'Poppins', fontWeight: 900, fontSize: 82, lineHeight: 1.1,
                color: i < word.length / 2 ? '#FFE14D' : '#fff', WebkitTextStroke: `18px ${INK}`, paintOrder: 'stroke fill',
                display: 'inline-block', transform: `translateY(${(1 - s) * 60}px) scale(${s}) rotate(${(1 - s) * 25}deg)`}}>{c}</span>;
            })}
          </div>
          {lid > 0 ? <Star size={110} style={{left: 235, top: 285, transform: `scale(${lid}) rotate(${(frame - WINK) * 9}deg)`}} /> : null}
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{backgroundColor: '#fff', opacity: flash}} />
    </AbsoluteFill>
  );
};
