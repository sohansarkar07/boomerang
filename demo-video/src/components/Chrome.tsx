import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { THEME } from '../theme';

export const BackgroundCanvas: React.FC<{ variant?: 'light' | 'dark' | 'lime' }> = ({
  variant = 'light',
}) => {
  const frame = useCurrentFrame();
  const bg =
    variant === 'dark'
      ? `linear-gradient(135deg, ${THEME.forestTop} 0%, ${THEME.forestBottom} 100%)`
      : variant === 'lime'
      ? `linear-gradient(180deg, ${THEME.greenBgTop} 0%, ${THEME.greenBgBottom} 100%)`
      : THEME.white;

  const drift = Math.sin(frame / 90) * 18;

  return (
    <AbsoluteFill style={{ background: bg, overflow: 'hidden' }}>
      {/* Subtle geometric grid */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            variant === 'dark'
              ? 'radial-gradient(rgba(198,255,0,0.08) 1px, transparent 1px)'
              : 'radial-gradient(rgba(11,11,11,0.06) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          transform: `translateY(${drift}px)`,
        }}
      />
      {/* Lime glow orb */}
      <div
        style={{
          position: 'absolute',
          top: -180,
          right: -140,
          width: 620,
          height: 620,
          borderRadius: '50%',
          background:
            variant === 'dark'
              ? 'radial-gradient(circle, rgba(198,255,0,0.16) 0%, transparent 70%)'
              : 'radial-gradient(circle, rgba(198,255,0,0.28) 0%, transparent 70%)',
        }}
      />
    </AbsoluteFill>
  );
};

export const TopBar: React.FC<{ section: string; stepLabel: string; dark?: boolean }> = ({
  section,
  stepLabel,
  dark = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const opacity = interpolate(frame, [0, 15], [0, 1], { extrapolateRight: 'clamp' });
  const y = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });

  return (
    <div
      style={{
        position: 'absolute',
        top: 44,
        left: 72,
        right: 72,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        opacity,
        transform: `translateY(${(1 - y) * -16}px)`,
        zIndex: 20,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div
          style={{
            width: 14,
            height: 14,
            borderRadius: '50%',
            background: THEME.lime,
            boxShadow: '0 0 14px rgba(198,255,0,0.7)',
          }}
        />
        <span
          style={{
            fontFamily: 'Inter, system-ui, sans-serif',
            fontWeight: 800,
            fontSize: 24,
            letterSpacing: '-0.02em',
            color: dark ? THEME.white : THEME.black,
          }}
        >
          BOOMERANG
        </span>
        <span
          style={{
            marginLeft: 12,
            padding: '6px 16px',
            borderRadius: 999,
            background: dark ? 'rgba(198,255,0,0.14)' : THEME.sheet,
            border: `1px solid ${dark ? 'rgba(198,255,0,0.35)' : THEME.line}`,
            fontFamily: 'Inter, system-ui, sans-serif',
            fontSize: 15,
            fontWeight: 600,
            color: dark ? THEME.lime : THEME.black,
          }}
        >
          {section}
        </span>
      </div>
      <div
        style={{
          padding: '8px 18px',
          borderRadius: 999,
          background: dark ? 'rgba(255,255,255,0.08)' : THEME.black,
          color: THEME.white,
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 14,
          fontWeight: 600,
          letterSpacing: '0.04em',
        }}
      >
        {stepLabel}
      </div>
    </div>
  );
};

export const BottomCaption: React.FC<{ text: string; dark?: boolean }> = ({
  text,
  dark = false,
}) => {
  return (
    <div
      style={{
        position: 'absolute',
        bottom: 38,
        left: 120,
        right: 120,
        display: 'flex',
        justifyContent: 'center',
        zIndex: 30,
      }}
    >
      <div
        style={{
          padding: '14px 28px',
          borderRadius: 18,
          background: dark ? 'rgba(7, 20, 12, 0.85)' : 'rgba(11, 11, 11, 0.88)',
          border: '1px solid rgba(198, 255, 0, 0.25)',
          color: THEME.white,
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 20,
          fontWeight: 500,
          textAlign: 'center',
          lineHeight: 1.4,
          boxShadow: '0 12px 32px rgba(0,0,0,0.2)',
        }}
      >
        {text}
      </div>
    </div>
  );
};
