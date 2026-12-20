import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { BackgroundCanvas, BottomCaption, TopBar } from '../components/Chrome';
import { THEME } from '../theme';

const PAIN_POINTS = [
  {
    title: 'Silent Off-Ramp Failures',
    desc: 'USDC leaves the wallet, but the local bank transfer fails or stalls.',
    badge: 'FUNDS AT RISK',
    color: THEME.danger,
  },
  {
    title: 'Ambiguous Timeouts',
    desc: 'HTTP timeouts leave payers and operators guessing if fiat was delivered.',
    badge: 'UNKNOWN OUTCOME',
    color: THEME.warning,
  },
  {
    title: 'Double-Refund Exploits',
    desc: 'Auto-refunding on a timeout risks paying both the bank and the sender.',
    badge: 'NO PROOF',
    color: THEME.danger,
  },
];

export const Act1Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Phase 1: 0..330 Problem statement; Phase 2: 330..750 Boomerang reveal
  const showReveal = frame >= 310;
  const problemOpacity = interpolate(frame, [280, 325], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const revealOpacity = interpolate(frame, [315, 355], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const heroScale = spring({
    frame: Math.max(0, frame - 320),
    fps,
    config: { damping: 16, stiffness: 100 },
  });

  return (
    <AbsoluteFill>
      <BackgroundCanvas variant={showReveal ? 'light' : 'dark'} />
      <TopBar
        section="01 · THE TRUST GAP"
        stepLabel="INDIA → VIETNAM · STELLAR TESTNET"
        dark={!showReveal}
      />

      {/* Phase 1: Problem */}
      {frame < 335 && (
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            padding: '100px 90px',
            opacity: problemOpacity,
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: 48 }}>
            <div
              style={{
                display: 'inline-block',
                padding: '8px 20px',
                borderRadius: 999,
                background: 'rgba(229, 72, 77, 0.16)',
                border: '1px solid rgba(229, 72, 77, 0.45)',
                color: '#FF7B7F',
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 16,
                fontWeight: 700,
                letterSpacing: '0.08em',
                marginBottom: 22,
              }}
            >
              CROSS-BORDER STABLECOIN PAYOUTS
            </div>
            <h1
              style={{
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 70,
                fontWeight: 800,
                color: THEME.white,
                letterSpacing: '-0.03em',
                margin: 0,
                lineHeight: 1.08,
              }}
            >
              When an off-ramp fails,
              <br />
              <span style={{ color: THEME.lime }}>who protects the funds?</span>
            </h1>
          </div>

          <div style={{ display: 'flex', gap: 28, width: '100%', maxWidth: 1520 }}>
            {PAIN_POINTS.map((p, idx) => {
              const cardIn = spring({
                frame: Math.max(0, frame - 35 - idx * 25),
                fps,
                config: { damping: 16, stiffness: 120 },
              });
              return (
                <div
                  key={p.title}
                  style={{
                    flex: 1,
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.14)',
                    borderRadius: 28,
                    padding: 34,
                    transform: `translateY(${(1 - cardIn) * 40}px)`,
                    opacity: cardIn,
                  }}
                >
                  <div
                    style={{
                      display: 'inline-block',
                      padding: '6px 14px',
                      borderRadius: 999,
                      background: 'rgba(255,255,255,0.08)',
                      color: p.color,
                      fontFamily: 'Inter, system-ui, sans-serif',
                      fontSize: 13,
                      fontWeight: 700,
                      letterSpacing: '0.06em',
                      marginBottom: 18,
                    }}
                  >
                    {p.badge}
                  </div>
                  <div
                    style={{
                      fontFamily: 'Inter, system-ui, sans-serif',
                      fontSize: 28,
                      fontWeight: 700,
                      color: THEME.white,
                      marginBottom: 12,
                    }}
                  >
                    {p.title}
                  </div>
                  <div
                    style={{
                      fontFamily: 'Inter, system-ui, sans-serif',
                      fontSize: 20,
                      color: THEME.muted,
                      lineHeight: 1.45,
                    }}
                  >
                    {p.desc}
                  </div>
                </div>
              );
            })}
          </div>
        </AbsoluteFill>
      )}

      {/* Phase 2: Boomerang Reveal */}
      {frame >= 310 && (
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            padding: '80px 100px',
            opacity: revealOpacity,
          }}
        >
          {/* Giant subtle background text matching LandingPageRedesign */}
          <div
            style={{
              position: 'absolute',
              fontFamily: 'Inter, system-ui, sans-serif',
              fontSize: 310,
              fontWeight: 800,
              letterSpacing: '-0.05em',
              color: THEME.lime,
              opacity: 0.14,
              userSelect: 'none',
            }}
          >
            payment
          </div>

          <div
            style={{
              textAlign: 'center',
              transform: `scale(${0.92 + 0.08 * heroScale})`,
              zIndex: 10,
            }}
          >
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 22px',
                borderRadius: 999,
                background: THEME.lime,
                color: THEME.black,
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 16,
                fontWeight: 800,
                letterSpacing: '0.06em',
                marginBottom: 28,
              }}
            >
              MEET BOOMERANG · STELLAR & SOROBAN
            </div>

            <h1
              style={{
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 94,
                fontWeight: 800,
                color: THEME.black,
                letterSpacing: '-0.04em',
                lineHeight: 1.02,
                margin: '0 0 28px 0',
              }}
            >
              Pay globally.
              <br />
              <span
                style={{
                  background: THEME.lime,
                  padding: '0 18px',
                  borderRadius: 18,
                }}
              >
                Recover
              </span>{' '}
              intelligently.
              <br />
              <span style={{ color: THEME.grey }}>Prove</span> every outcome.
            </h1>

            <p
              style={{
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 26,
                color: THEME.grey,
                maxWidth: 960,
                margin: '0 auto',
                lineHeight: 1.45,
              }}
            >
              Conditional Soroban escrow + deterministic payment recovery + cryptographic Recovery Passports.
            </p>
          </div>
        </AbsoluteFill>
      )}

      <BottomCaption
        dark={!showReveal}
        text={
          showReveal
            ? 'Boomerang: Cross-border payment protection & intelligent recovery on Stellar & Soroban.'
            : 'When local-currency payouts fail or time out, payers need deterministic protection.'
        }
      />
    </AbsoluteFill>
  );
};
