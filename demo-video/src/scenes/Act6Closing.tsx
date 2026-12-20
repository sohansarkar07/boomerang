import React from 'react';
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { BackgroundCanvas, BottomCaption, TopBar } from '../components/Chrome';
import { THEME } from '../theme';

const TEST_SUITES = [
  { layer: 'Recovery Classifier', count: '12 / 12', status: 'PASS' },
  { layer: 'State Machine', count: '10 / 10', status: 'PASS' },
  { layer: 'API Integration (8 Scenarios)', count: '12 / 12', status: 'PASS' },
  { layer: 'Soroban Escrow Contract', count: '19 / 19', status: 'PASS' },
];

export const Act6Closing: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const scale = spring({ frame, fps, config: { damping: 16, stiffness: 110 } });

  return (
    <AbsoluteFill>
      <BackgroundCanvas variant="dark" />
      <TopBar section="06 · VERIFIED & PRODUCTION-READY" stepLabel="53 / 53 TESTS PASSING" dark />

      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          padding: '110px 90px',
          transform: `scale(${0.95 + 0.05 * scale})`,
        }}
      >
        <div style={{ display: 'flex', gap: 20, width: '100%', maxWidth: 1380, marginBottom: 46 }}>
          {TEST_SUITES.map((t, i) => {
            const cardIn = spring({
              frame: Math.max(0, frame - i * 18),
              fps,
              config: { damping: 16 },
            });
            return (
              <div
                key={t.layer}
                style={{
                  flex: 1,
                  padding: 26,
                  borderRadius: 24,
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(198,255,0,0.35)',
                  opacity: cardIn,
                  transform: `translateY(${(1 - cardIn) * 24}px)`,
                }}
              >
                <div style={{ fontSize: 14, color: THEME.lime, fontWeight: 800, marginBottom: 8 }}>
                  {t.status} ✓
                </div>
                <div style={{ fontSize: 38, fontWeight: 800, color: THEME.white }}>{t.count}</div>
                <div style={{ fontSize: 17, color: THEME.muted, marginTop: 6 }}>{t.layer}</div>
              </div>
            );
          })}
        </div>

        <div style={{ textAlign: 'center' }}>
          <h1
            style={{
              fontFamily: 'Inter, system-ui, sans-serif',
              fontSize: 82,
              fontWeight: 800,
              color: THEME.white,
              letterSpacing: '-0.04em',
              margin: '0 0 18px 0',
              lineHeight: 1.05,
            }}
          >
            BOOMERANG
          </h1>
          <div
            style={{
              fontFamily: 'Inter, system-ui, sans-serif',
              fontSize: 32,
              fontWeight: 700,
              color: THEME.lime,
              marginBottom: 24,
            }}
          >
            Pay globally. Recover intelligently. Prove every outcome.
          </div>
          <div
            style={{
              display: 'inline-block',
              padding: '12px 28px',
              borderRadius: 999,
              background: 'rgba(255,255,255,0.1)',
              color: THEME.white,
              fontSize: 18,
              fontWeight: 600,
            }}
          >
            Build Your Bridge Hackathon · Stellar & Soroban
          </div>
        </div>
      </AbsoluteFill>

      <BottomCaption dark text="53/53 automated tests passing across Classifier, State Machine, API, and Soroban Contract." />
    </AbsoluteFill>
  );
};
