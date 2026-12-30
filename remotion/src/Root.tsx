import React from 'react';
import {Composition} from 'remotion';
import {KineticCaptions, CaptionProps} from './KineticCaptions';
import {EpisodeProps, Film} from './ep01/Film';
import {Sheet} from './ep01/Sheet';
import {Intro} from './Intro';
import {HindiReel, ReelProps} from './HindiReel';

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

  <Composition id="IntroVertical" component={Intro} fps={FPS} width={1080} height={1920} durationInFrames={120} defaultProps={{word: 'ANIMATION'}} />
  <Composition id="IntroWide" component={Intro} fps={FPS} width={1920} height={1080} durationInFrames={120} defaultProps={{word: 'ANIMATION'}} />
  <Composition id="Sheet" component={Sheet} fps={60} width={1800} height={1700} durationInFrames={2} />
  <Composition id="Episode01" component={Film} fps={60} width={1080} height={1920} durationInFrames={300}
    defaultProps={{duration: 10, title: '', lines: [], cues: {}} as EpisodeProps}
    calculateMetadata={({props}) => ({durationInFrames: Math.ceil(props.duration * 60)})} />
  </>
);
