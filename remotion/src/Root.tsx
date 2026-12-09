import React from 'react';
import {Composition} from 'remotion';
import {KineticCaptions, CaptionProps} from './KineticCaptions';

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
);
