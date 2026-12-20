import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { BackgroundCanvas, BottomCaption, TopBar } from '../components/Chrome';
import { THEME } from '../theme';

const LAYERS = [
  {
    step: 'LAYER 01',
    title: 'React + Vite Frontend',
    subtitle: 'apps/web',
    items: [
      'Varial Wallet Connect & XDR Signing',
      'VietQR Scanner & 120s Quote Flow',
      'Payment Timeline & Recovery Passport',
      'Institutional MPC Treasury UI',
    ],
    accent: THEME.lime,
    bg: THEME.black,
    textColor: THEME.white,
  },
  {
    step: 'LAYER 02',
    title: 'Express + Prisma API',
    subtitle: 'apps/api + packages/recovery-engine',
    items: [
      'PaymentService & Strict State Machine',
      'Deterministic Recovery Classifier',
      'DuplicateWebhookLog Idempotency',
      'Verification & MPC Approval Pollers',
    ],
    accent: THEME.greenPrimary,
    bg: THEME.white,
    textColor: THEME.black,
  },
  {
    step: 'LAYER 03',
    title: 'Soroban Escrow Contract',
    subtitle: 'contracts/escrow (Rust)',
    items: [
      'create_escrow(payer, amount, intent_hash)',
      'Authorized Verifier Attestations Only',
      'Rejects Double-Release & Double-Refund',
      'Zero Bank Data Stored On-Chain',
    ],
    accent: THEME.lime,
    bg: THEME.forestBottom,
    textColor: THEME.white,
  },
  {
    step: 'LAYER 04',
    title: 'External Rails & Oracles',
    subtitle: 'Gaian · Reflector · Stellar · Fystack',
    items: [
      'Gaian Network (Prefunded VND Payouts)',
      'Reflector FX Oracle (Spread Sanity Check)',
      'Stellar Horizon (Evidence Hash Anchor)',
      'Fystack MPC (Institutional Custody)',
    ],
    accent: THEME.greenPrimary,
    bg: THEME.white,
    textColor: THEME.black,
  },
];

export const Act2Architecture: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerOpacity = interpolate(frame, [0, 25], [0, 1], { extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill>
      <BackgroundCanvas variant="light" />
      <TopBar section="02 · SYSTEM ARCHITECTURE" stepLabel="4-LAYER TRUST MODEL" />

      <AbsoluteFill style={{ padding: '125px 72px 110px 72px', justifyContent: 'space-between' }}>
        <div style={{ opacity: headerOpacity, textAlign: 'center' }}>
          <h2
            style={{
              fontFamily: 'Inter, system-ui, sans-serif',
              fontSize: 54,
              fontWeight: 800,
              letterSpacing: '-0.03em',
              margin: '0 0 10px 0',
              color: THEME.black,
            }}
          >
            End-to-End Architecture
          </h2>
          <p
            style={{
              fontFamily: 'Inter, system-ui, sans-serif',
              fontSize: 22,
              color: THEME.grey,
              margin: 0,
            }}
          >
            Every layer enforces safety independently — from browser signing to Soroban terminal state.
          </p>
        </div>

        {/* 4 Columns */}
        <div style={{ display: 'flex', gap: 24, alignItems: 'stretch', height: 560 }}>
          {LAYERS.map((layer, i) => {
            const enter = spring({
              frame: Math.max(0, frame - 40 - i * 45),
              fps,
              config: { damping: 16, stiffness: 110 },
            });
            const isHighlighted = frame > 180 + i * 150 && frame < 360 + i * 150;

            return (
              <div
                key={layer.step}
                style={{
                  flex: 1,
                  background: layer.bg,
                  color: layer.textColor,
                  borderRadius: 28,
                  padding: 32,
                  border: isHighlighted
                    ? `3px solid ${THEME.lime}`
                    : `1px solid ${THEME.line}`,
                  boxShadow: isHighlighted
                    ? '0 20px 50px rgba(198,255,0,0.28)'
                    : '0 16px 36px rgba(0,0,0,0.08)',
                  transform: `translateY(${(1 - enter) * 45}px) scale(${isHighlighted ? 1.02 : 1})`,
                  opacity: enter,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'inline-block',
                      padding: '6px 14px',
                      borderRadius: 999,
                      background: layer.accent,
                      color: THEME.black,
                      fontFamily: 'Inter, system-ui, sans-serif',
                      fontSize: 13,
                      fontWeight: 800,
                      letterSpacing: '0.06em',
                      marginBottom: 18,
                    }}
                  >
                    {layer.step}
                  </div>
                  <div
                    style={{
                      fontFamily: 'Inter, system-ui, sans-serif',
                      fontSize: 28,
                      fontWeight: 800,
                      letterSpacing: '-0.02em',
                      marginBottom: 6,
                    }}
                  >
                    {layer.title}
                  </div>
                  <div
                    style={{
                      fontFamily: 'monospace',
                      fontSize: 14,
                      opacity: 0.7,
                      marginBottom: 24,
                    }}
                  >
                    {layer.subtitle}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {layer.items.map((item) => (
                      <div
                        key={item}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 10,
                          fontFamily: 'Inter, system-ui, sans-serif',
                          fontSize: 18,
                          lineHeight: 1.35,
                        }}
                      >
                        <span
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            background: layer.accent,
                            marginTop: 8,
                            flexShrink: 0,
                          }}
                        />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  style={{
                    marginTop: 20,
                    paddingTop: 16,
                    borderTop: '1px solid rgba(128,128,128,0.2)',
                    fontFamily: 'Inter, system-ui, sans-serif',
                    fontSize: 14,
                    fontWeight: 600,
                    opacity: 0.75,
                  }}
                >
                  {i < 3 ? 'Connected via REST / Soroban RPC →' : 'Anchored on Stellar Testnet ✓'}
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>

      <BottomCaption text="Soroban holds USDC independently while the Recovery Engine verifies Gaian, Reflector, and Stellar." />
    </AbsoluteFill>
  );
};
