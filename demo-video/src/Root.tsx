import React from 'react';
import { Composition } from 'remotion';
import { BoomerangDemo } from './BoomerangDemo';
import { FPS, HEIGHT, TOTAL_DURATION_FRAMES, WIDTH } from './theme';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="BoomerangDemo"
      component={BoomerangDemo}
      durationInFrames={TOTAL_DURATION_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={{
        enableAudio: true,
      }}
    />
  );
};
