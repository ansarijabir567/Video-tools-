import React from 'react';
import {INK} from './rig';

// Props and the cat.
const o = (w = 14) => ({stroke: INK, strokeWidth: w, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const});
export const Dentures: React.FC<{open?: number}> = ({open = 0}) => (
  <g>
    <path d={`M-70 ${-8 - open * 22}Q0 ${-62 - open * 22} 70 ${-8 - open * 22}Q0 ${-22 - open * 22} -70 ${-8 - open * 22}Z`} fill="#FF7C93" {...o(9)} />
    <path d={`M-62 ${-8 - open * 22}Q0 ${-26 - open * 22} 62 ${-8 - open * 22}V${10 - open * 14}Q0 ${0 - open * 14} -62 ${10 - open * 14}Z`} fill="#fff" {...o(8)} />
    <path d={`M-62 ${10 + open * 14}Q0 ${0 + open * 14} 62 ${10 + open * 14}V${28 + open * 22}Q0 ${40 + open * 22} -62 ${28 + open * 22}Z`} fill="#fff" {...o(8)} />
    {[-32, 0, 32].map((x) => <path key={x} d={`M${x} ${-14 - open * 22}V${4 - open * 14}M${x} ${8 + open * 14}V${30 + open * 22}`} {...o(5)} />)}
  </g>
);

export const Slipper: React.FC = () => (
  <g><path d="M-52 120Q-62 40 -50 -20Q-78 -150 0 -158Q78 -150 50 -20Q62 40 52 120Q0 168 -52 120Z" fill="#2D8CFF" {...o(15)} />
    <path d="M-60 -20Q-30 -60 0 -112Q30 -60 60 -20" fill="none" stroke={INK} strokeWidth={36} strokeLinecap="round" />
    <path d="M-60 -20Q-30 -60 0 -112Q30 -60 60 -20" fill="none" stroke="#fff" strokeWidth={16} strokeLinecap="round" /></g>
);

export const Cat: React.FC<{t: number; teeth: boolean; shock: number}> = ({t, teeth, shock}) => (
  <g>
    <path d={`M190 520Q420 500 380 ${280 + Math.sin(t * 5) * 40}Q370 190 300 220`} fill="none" stroke={INK} strokeWidth={84} strokeLinecap="round" />
    <path d={`M190 520Q420 500 380 ${280 + Math.sin(t * 5) * 40}Q370 190 300 220`} fill="none" stroke="#8A93A8" strokeWidth={56} strokeLinecap="round" />
    <path d="M-190 600Q-230 200 0 190Q230 200 190 600Z" fill="#8A93A8" {...o(17)} /><path d="M-90 600Q-100 330 0 320Q100 330 90 600Z" fill="#E6EAF2" />
    <path d="M-250 -120L-235 -330 -90 -220ZM250 -120L235 -330 90 -220Z" fill="#8A93A8" {...o(17)} /><path d="M-214 -180L-208 -272 -140 -218ZM214 -180L208 -272 140 -218Z" fill="#FF9BB0" />
    <ellipse rx={275} ry={235} fill="#8A93A8" {...o(18)} />
    <path d="M-40 -230V-160M0 -236V-150M40 -230V-160" {...o(16)} />
    {[-1, 1].map((s) => <g key={s}><circle cx={s * 112} cy={-40} r={62 + shock * 24} fill="#C9F26B" {...o(14)} />
      <ellipse cx={s * 112} cy={-40} rx={shock > 0.5 ? 12 : 24} ry={shock > 0.5 ? 18 : 46} fill={INK} />
      <path d={`M${s * 150} 60L${s * 330} 36M${s * 150} 84L${s * 330} 100`} {...o(8)} /></g>)}
    <path d="M-24 34H24L0 60Z" fill="#FF7C93" {...o(9)} />
    {teeth ? <g transform="translate(0 116) scale(1.75 1.35)"><Dentures open={0.12} /></g> : <path d="M-60 92Q-30 124 0 92Q30 124 60 92" fill="none" {...o(12)} />}
  </g>
);

export const Laddu: React.FC<{x: number; y: number; r?: number}> = ({x, y, r = 46}) => (
  <g transform={`translate(${x} ${y}) scale(${r / 24})`}><circle r={24} fill="#F79A1C" stroke={INK} strokeWidth={5} /><circle cx={-6} cy={-7} r={11} fill="#FFC45C" opacity={0.75} />{[[-9, 6], [8, -9], [4, 9], [-13, -5], [13, 4], [0, -1]].map(([a, b]) => <circle key={a} cx={a} cy={b} r={2.4} fill="#C65F05" />)}</g>
);
