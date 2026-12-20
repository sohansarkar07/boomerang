import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
import { SCENES } from './theme';
import { NARRATION_SEGMENTS } from './narration';
import { Act1Intro } from './scenes/Act1Intro';
import { Act2Architecture } from './scenes/Act2Architecture';
import { Act3PaymentFlow } from './scenes/Act3PaymentFlow';
import { Act4RecoveryEngine } from './scenes/Act4RecoveryEngine';
import { Act5PassportTreasury } from './scenes/Act5PassportTreasury';
import { Act6Closing } from './scenes/Act6Closing';

export interface BoomerangDemoProps {
  enableAudio?: boolean;
}

export const BoomerangDemo: React.FC<BoomerangDemoProps> = ({ enableAudio = false }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#07140C' }}>
      <Sequence from={SCENES[0].start} durationInFrames={SCENES[0].duration}>
        <Act1Intro />
      </Sequence>
      <Sequence from={SCENES[1].start} durationInFrames={SCENES[1].duration}>
        <Act2Architecture />
      </Sequence>
      <Sequence from={SCENES[2].start} durationInFrames={SCENES[2].duration}>
        <Act3PaymentFlow />
      </Sequence>
      <Sequence from={SCENES[3].start} durationInFrames={SCENES[3].duration}>
        <Act4RecoveryEngine />
      </Sequence>
      <Sequence from={SCENES[4].start} durationInFrames={SCENES[4].duration}>
        <Act5PassportTreasury />
      </Sequence>
      <Sequence from={SCENES[5].start} durationInFrames={SCENES[5].duration}>
        <Act6Closing />
      </Sequence>

      {enableAudio &&
        NARRATION_SEGMENTS.map((seg) => (
          <Sequence
            key={seg.id}
            from={seg.startFrame}
            durationInFrames={seg.durationFrames}
          >
            <Audio src={staticFile(seg.audioFile)} volume={1} />
          </Sequence>
        ))}
    </AbsoluteFill>
  );
};
