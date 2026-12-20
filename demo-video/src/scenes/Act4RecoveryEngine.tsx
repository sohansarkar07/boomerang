import React from 'react';
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { BackgroundCanvas, BottomCaption, TopBar } from '../components/Chrome';
import { THEME } from '../theme';

const OUTCOMES = [
  {
    code: 'STATUS 10 · COMPLETED',
    title: 'PAYOUT_SUCCESS → COMPLETED',
    action: 'Verifier signs attestation · Soroban releases USDC',
    rule: 'Only triggers on authenticated terminal status = 10',
    badge: 'RELEASE PERMITTED',
    bg: THEME.successBg,
    border: THEME.greenPrimary,
    text: '#1B5E20',
  },
  {
    code: 'STATUS 20 · BANK_REJECTED',
    title: 'PAYOUT_FAILED → REFUND / RETRY',
    action: 'Claim full USDC refund OR Safe Retry with fixed details',
    rule: 'Reuses the same Soroban escrow — no duplicate payout',
    badge: 'SAFE RETRY OR REFUND',
    bg: '#E8F4FD',
    border: '#2196F3',
    text: '#0D47A1',
  },
  {
    code: '3× TIMEOUT / STATUS 99',
    title: 'PAYOUT_UNKNOWN → UNDER_REVIEW',
    action: 'Auto-refund BLOCKED · Auto-release BLOCKED',
    rule: 'A timeout is never treated as a confirmed failure',
    badge: 'FUNDS PROTECTED',
    bg: THEME.dangerBg,
    border: THEME.danger,
    text: '#8E1B20',
  },
];

const GUARDRAILS = [
  'Scenario D · Duplicate Webhook → Blocked by DuplicateWebhookLog',
  'Scenario E · Replayed Attestation → Soroban panics (AlreadySettled)',
  'Scenario F · Expired 120s Quote → Rejected before escrow lock',
  'Scenario G · Conflicting Evidence → Locked UNDER_REVIEW',
];

export const Act4RecoveryEngine: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Highlight each outcome sequentially across 1350 frames
  const activeIdx = frame < 350 ? 0 : frame < 700 ? 1 : frame < 1050 ? 2 : 3;

  return (
    <AbsoluteFill>
      <BackgroundCanvas variant="dark" />
      <TopBar
        section="04 · PAYMENT RECOVERY ENGINE"
        stepLabel="DETERMINISTIC · ZERO LLM GUESSWORK"
        dark
      />

      <AbsoluteFill style={{ padding: '120px 72px 110px 72px', justifyContent: 'space-between' }}>
        <div style={{ textAlign: 'center' }}>
          <h2
            style={{
              fontFamily: 'Inter, system-ui, sans-serif',
              fontSize: 50,
              fontWeight: 800,
              color: THEME.white,
              margin: '0 0 10px 0',
              letterSpacing: '-0.03em',
            }}
          >
            Deterministic Outcome Classification
          </h2>
          <p style={{ fontFamily: 'Inter, system-ui, sans-serif', fontSize: 21, color: THEME.muted, margin: 0 }}>
            CREATED → QUOTED → ESCROWED → PAYOUT_PROCESSING → Verified Terminal Branch
          </p>
        </div>

        {/* 3 Main Branches */}
        <div style={{ display: 'flex', gap: 26 }}>
          {OUTCOMES.map((o, i) => {
            const enter = spring({
              frame: Math.max(0, frame - 30 - i * 40),
              fps,
              config: { damping: 16, stiffness: 110 },
            });
            const isFocus = activeIdx === i;

            return (
              <div
                key={o.title}
                style={{
                  flex: 1,
                  background: o.bg,
                  borderRadius: 28,
                  padding: 32,
                  border: isFocus ? `4px solid ${THEME.lime}` : `2px solid ${o.border}`,
                  transform: `translateY(${(1 - enter) * 36}px) scale(${isFocus ? 1.03 : 1})`,
                  opacity: enter,
                  boxShadow: isFocus ? '0 20px 50px rgba(198,255,0,0.25)' : 'none',
                }}
              >
                <div
                  style={{
                    display: 'inline-block',
                    padding: '6px 14px',
                    borderRadius: 999,
                    background: THEME.black,
                    color: THEME.lime,
                    fontFamily: 'monospace',
                    fontSize: 13,
                    fontWeight: 700,
                    marginBottom: 16,
                  }}
                >
                  {o.code}
                </div>
                <div
                  style={{
                    fontFamily: 'Inter, system-ui, sans-serif',
                    fontSize: 26,
                    fontWeight: 800,
                    color: o.text,
                    marginBottom: 14,
                  }}
                >
                  {o.title}
                </div>
                <div
                  style={{
                    fontFamily: 'Inter, system-ui, sans-serif',
                    fontSize: 19,
                    fontWeight: 700,
                    color: THEME.black,
                    marginBottom: 12,
                  }}
                >
                  {o.action}
                </div>
                <div
                  style={{
                    fontFamily: 'Inter, system-ui, sans-serif',
                    fontSize: 17,
                    color: '#333',
                    lineHeight: 1.4,
                    marginBottom: 20,
                  }}
                >
                  {o.rule}
                </div>
                <div
                  style={{
                    display: 'inline-block',
                    padding: '8px 16px',
                    borderRadius: 999,
                    background: o.border,
                    color: THEME.white,
                    fontSize: 13,
                    fontWeight: 800,
                  }}
                >
                  {o.badge}
                </div>
              </div>
            );
          })}
        </div>

        {/* Recovery Test Lab / Security Guardrails Bar */}
        <div
          style={{
            background: 'rgba(255,255,255,0.06)',
            border: activeIdx === 3 ? `2px solid ${THEME.lime}` : '1px solid rgba(255,255,255,0.14)',
            borderRadius: 24,
            padding: '22px 28px',
          }}
        >
          <div
            style={{
              fontFamily: 'Inter, system-ui, sans-serif',
              fontSize: 15,
              fontWeight: 800,
              color: THEME.lime,
              letterSpacing: '0.06em',
              marginBottom: 14,
            }}
          >
            RECOVERY TEST LAB (/demo) · 8 DETERMINISTIC SECURITY SCENARIOS
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            {GUARDRAILS.map((g) => (
              <div
                key={g}
                style={{
                  fontFamily: 'Inter, system-ui, sans-serif',
                  fontSize: 18,
                  color: THEME.white,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <span style={{ color: THEME.lime, fontWeight: 800 }}>✓</span>
                <span>{g}</span>
              </div>
            ))}
          </div>
        </div>
      </AbsoluteFill>

      <BottomCaption
        dark
        text="PAYOUT_UNKNOWN never auto-refunds. Safe Retry reuses the same escrow without duplicate payouts."
      />
    </AbsoluteFill>
  );
};
