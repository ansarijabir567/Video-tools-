import React from 'react';
import {Composition, Still} from 'remotion';
import {KineticCaptions, CaptionProps} from './KineticCaptions';
import {HindiReel, ReelProps} from './HindiReel';
import {GhostStory, GhostProps} from './GhostStory';
import {Cover, CoverProps} from './Cover';
import {ComedyReel, ComedyProps} from './ComedyReel';
import {ComedyCover, ComedyCoverProps} from './ComedyCover';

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
    id="GhostStory"
    component={GhostStory}
    fps={FPS}
    width={1080}
    height={1920}
    durationInFrames={300}
    defaultProps={{video: 'edited.mp4', duration: 10, phrases: [], keywords: [], transitions: [], xfade: 0.25,
      title: 'भूत वाली कहानी', titleEnd: 3} as GhostProps}
    calculateMetadata={({props}) => ({durationInFrames: Math.ceil(props.duration * FPS)})}
  />
  <Composition
    id="ComedyReel"
    component={ComedyReel}
    fps={FPS}
    width={1080}
    height={1920}
    durationInFrames={300}
    defaultProps={{video: 'edited.mp4', duration: 10, phrases: [], keywords: [], transitions: [], xfade: 0.25} as ComedyProps}
    calculateMetadata={({props}) => ({durationInFrames: Math.ceil(props.duration * FPS)})}
  />
  <Still id="Cover" component={Cover} width={1080} height={1920}
    defaultProps={{image: 'cover_base.jpg', title: 'भूत वाली कहानी', shout: 'डर जाओगे!'} as CoverProps} />
  <Still id="ComedyCover" component={ComedyCover} width={1080} height={1920}
    defaultProps={{subject: 'cover/kid_boost.png', title: 'टेक्नोलॉजी', shout: 'छोटू की चालाकी'} as ComedyCoverProps} />
  </>
);
