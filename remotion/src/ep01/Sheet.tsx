import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Char, REST} from './rig';
const g = <defs><radialGradient id="eyeglow"><stop offset="0" stopColor="#FFE35A" stopOpacity={0.9} /><stop offset="1" stopColor="#FFB01E" stopOpacity={0} /></radialGradient></defs>;
export const Sheet: React.FC = () => <AbsoluteFill style={{background: '#41508c'}}><svg viewBox="0 0 1800 1700" width={1800} height={1700}>{g}
  <Char kind="mastu" t={1} p={{...REST, x: 230, y: 800, hl: [-90, -40], smile: 1, mouth: 0.5, turn: 0.3}} handL="open" />
  <Char kind="dada" t={1} p={{...REST, x: 640, y: 800, hr: [90, -60], ang: 0.8, mouth: 0.3, turn: 0.4}} handR="point" />
  <Char kind="mummy" t={1} p={{...REST, x: 1060, y: 800, hl: [-40, 60], hr: [40, -140], ang: 1, smile: -0.6, mouth: 0.4, turn: -0.5}} />
  <Char kind="shaitan" t={1} glow={0.7} p={{...REST, x: 1500, y: 800, hl: [-150, -90], hr: [150, -90], ang: 1, smile: 1, mouth: 0.6}} handL="open" handR="open" />
  <Char kind="mastu" t={1} split={1} p={{...REST, x: 230, y: 1600, hl: [-90, 40], hr: [90, -60], smile: 0.8, mouth: 0.4}} handR="open" />
  <Char kind="mastu" t={1} split={1} p={{...REST, x: 640, y: 1600, turn: 0.7, fl: [-70, 0], fr: [70, -10], smile: -0.8, mouth: 0.1, eye: 1.2, brow: 1, ang: -1}} />
  <Char kind="mastu" t={1} p={{...REST, x: 1060, y: 1600, eye: -1, smile: 1, mouth: 1, tilt: -12, hl: [60, 70], hr: [-60, 80]}} />
  <Char kind="shaitan" t={1} p={{...REST, x: 1500, y: 1640, crouch: 190, lean: 14, fl: [-90, 0], fr: [90, 0], hl: [-20, 250], hr: [60, 250], turn: 0.5, smile: 1, ang: 1}} />
</svg></AbsoluteFill>;
