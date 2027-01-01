import React from 'react';
import {Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

// Small channel logo in the top-left corner; fades out while the banner (which has the logo too) is on screen.
export const Watermark: React.FC<{logo: string; hide?: {start: number; duration: number}}> = ({logo, hide}) => {
  const {fps} = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
  const visible = hide
    ? interpolate(t, [hide.start - 0.3, hide.start, hide.start + hide.duration, hide.start + hide.duration + 0.3], [1, 0, 0, 1], clamp)
    : 1;
  return <Img src={staticFile(logo)} style={{position: 'absolute', top: 130, left: 44, width: 130, height: 130,
    borderRadius: 28, opacity: 0.85 * visible, boxShadow: '0 6px 18px rgba(0,0,0,0.35)'}} />;
};
