import React from 'react';
import {Composition} from 'remotion';
import {KineticCaptions, CaptionProps} from './KineticCaptions';
import {HindiReel, ReelProps} from './HindiReel';
import {ProVlog, ProVlogProps} from './ProVlog';
import {DTitle, DDivide, DTimeline, DPillars, DClock, DChat, DSteps, DEnd} from './DeemakGfx';

const GFX: [string, React.FC, number][] = [
  ['DTitle', DTitle, 4], ['DDivide', DDivide, 3.5], ['DTimeline', DTimeline, 9], ['DPillars', DPillars, 6],
  ['DClock', DClock, 4], ['DChat', DChat, 5.5], ['DSteps', DSteps, 9], ['DEnd', DEnd, 9],
];

const FPS = 30;
const sample: CaptionProps = {
  title: 'Remotion test',
  words: [
    {text: 'Kinetic', start: 0.3, end: 0.8},
    {text: 'captions', start: 0.8, end: 1.4},
    {text: 'are', start: 1.5, end: 1.7},
    {text: 'working', start: 1.7, end: 2.4},
  ],
};

export const RemotionRoot: React.FC = () => (
  <>
  <Composition
    id="KineticCaptions"
    component={KineticCaptions}
    fps={FPS}
    width={1080}
    height={1920}
    durationInFrames={90}
    defaultProps={sample}
    calculateMetadata={({props}) => {
      const last = props.words.length ? props.words[props.words.length - 1].end : 2.5;
      return {durationInFrames: Math.max(30, Math.ceil((last + 0.6) * FPS))};
    }}
  />

  <Composition
    id="HindiReel"
    component={HindiReel}
    fps={FPS}
    width={1080}
    height={1920}
    durationInFrames={300}
    defaultProps={{video: 'edited.mp4', duration: 10, phrases: [], keywords: [], transitions: [], xfade: 0.25} as ReelProps}
    calculateMetadata={({props}) => ({durationInFrames: Math.ceil(props.duration * FPS)})}
  />
  <Composition
    id="ProVlog"
    component={ProVlog}
    fps={FPS}
    width={1080}
    height={1920}
    durationInFrames={300}
    defaultProps={{video: 'edited.mp4', duration: 10, chapters: [], captions: [], tags: [], flashes: [], sfx: []} as ProVlogProps}
    calculateMetadata={({props}) => ({durationInFrames: Math.ceil(props.duration * FPS)})}
  />
  {GFX.map(([id, C, sec]) => (
    <Composition key={id} id={id} component={C} fps={FPS} width={1920} height={1080} durationInFrames={Math.round(sec * FPS)} />
  ))}
  </>
);
