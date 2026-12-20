import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { BackgroundCanvas, BottomCaption, TopBar } from '../components/Chrome';
import { THEME } from '../theme';

const STEPS = [
  { num: '01', title: 'Dashboard & Wallet', desc: 'Varial Wallet · Live USDC & XLM' },
  { num: '02', title: 'VietQR Payment Scan', desc: 'Camera / Upload · Local QR Hash' },
  { num: '03', title: 'Quote & Reflector FX', desc: '120s TTL · Oracle Spread Check' },
  { num: '04', title: 'Soroban Escrow Lock', desc: 'Sign XDR · Lock USDC On-Chain' },
];

// Deterministic 7x7 QR pattern for visual VietQR animation
const QR_MATRIX = [
  [1, 1, 1, 0, 1, 1, 1],
  [1, 0, 1, 1, 1, 0, 1],
  [1, 1, 1, 0, 1, 1, 1],
  [0, 1, 0, 1, 0, 1, 0],
  [1, 1, 1, 1, 0, 1, 1],
  [1, 0, 1, 0, 1, 0, 1],
  [1, 1, 1, 0, 1, 1, 1],
];

export const Act3PaymentFlow: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // 1050 frames total (~35s): 4 sub-steps ~262 frames each
  const activeStep = Math.min(3, Math.floor(frame / 262));
  const localFrame = frame % 262;

  const cardIn = spring({
    frame: localFrame,
    fps,
    config: { damping: 18, stiffness: 120 },
  });

  // Animated scan laser for Step 1 (VietQR)
  const scanY = interpolate(localFrame % 120, [0, 60, 120], [16, 250, 16]);
  const qrDecoded = localFrame > 70;

  // Animated quote timer & oracle bar for Step 2
  const quoteSeconds = Math.max(12, 120 - Math.floor(localFrame / 3));
  const oracleBarWidth = interpolate(localFrame, [15, 75], [0, 86], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Animated signing progress for Step 3
  const signProgress = interpolate(localFrame, [20, 170], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill>
      <BackgroundCanvas variant="lime" />
      <TopBar section="03 · VIETQR PAYMENT WORKFLOW" stepLabel={`STEP 0${activeStep + 1} / 04`} />

      <AbsoluteFill style={{ padding: '115px 68px 108px 68px', flexDirection: 'row', gap: 32 }}>
        {/* Boomerang Forest-Green Sidebar */}
        <div
          style={{
            width: 330,
            borderRadius: 32,
            background: `linear-gradient(180deg, ${THEME.forestTop} 0%, ${THEME.forestBottom} 100%)`,
            padding: 30,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxShadow: '0 24px 48px rgba(0,0,0,0.18)',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 32 }}>
              <div style={{ width: 12, height: 12, borderRadius: '50%', background: THEME.lime }} />
              <span
                style={{
                  color: THEME.white,
                  fontFamily: 'Inter, system-ui, sans-serif',
                  fontSize: 22,
                  fontWeight: 800,
                }}
              >
                BOOMERANG
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {STEPS.map((s, idx) => {
                const active = idx === activeStep;
                const done = idx < activeStep;
                return (
                  <div
                    key={s.num}
                    style={{
                      padding: '15px 16px',
                      borderRadius: 18,
                      background: active ? 'rgba(198,255,0,0.15)' : 'transparent',
                      borderLeft: active ? `4px solid ${THEME.lime}` : '4px solid transparent',
                    }}
                  >
                    <div
                      style={{
                        fontFamily: 'Inter, system-ui, sans-serif',
                        fontSize: 12,
                        fontWeight: 800,
                        color: active ? THEME.lime : done ? THEME.greenPrimary : THEME.muted,
                        marginBottom: 4,
                      }}
                    >
                      {done ? '✓ COMPLETED' : `STEP ${s.num}`}
                    </div>
                    <div
                      style={{
                        fontFamily: 'Inter, system-ui, sans-serif',
                        fontSize: 18,
                        fontWeight: 700,
                        color: active ? THEME.white : THEME.muted,
                      }}
                    >
                      {s.title}
                    </div>
                    <div
                      style={{
                        fontFamily: 'Inter, system-ui, sans-serif',
                        fontSize: 13,
                        color: THEME.muted,
                        marginTop: 3,
                      }}
                    >
                      {s.desc}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div
            style={{
              padding: 16,
              borderRadius: 18,
              background: 'rgba(255,255,255,0.06)',
              color: THEME.muted,
              fontFamily: 'Inter, system-ui, sans-serif',
              fontSize: 14,
            }}
          >
            Varial Wallet: <span style={{ color: THEME.lime, fontWeight: 700 }}>GCK4...9X2P</span>
            <br />
            Corridor: India → Vietnam
          </div>
        </div>

        {/* Main Animated App Window */}
        <div
          style={{
            flex: 1,
            background: THEME.white,
            borderRadius: 36,
            padding: 44,
            boxShadow: '0 24px 60px rgba(0,0,0,0.12)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            transform: `translateY(${(1 - cardIn) * 20}px)`,
            opacity: interpolate(cardIn, [0, 1], [0.5, 1]),
          }}
        >
          {/* STEP 0: Dashboard */}
          {activeStep === 0 && (
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: THEME.greenPrimary, marginBottom: 8 }}>
                /dashboard · VARIAL WALLET CONNECTED
              </div>
              <h3 style={{ fontSize: 40, fontWeight: 800, margin: '0 0 26px 0', color: THEME.black }}>
                Live Treasury & Payment Summary
              </h3>
              <div style={{ display: 'flex', gap: 24, marginBottom: 28 }}>
                <div
                  style={{
                    flex: 1,
                    padding: 28,
                    borderRadius: 24,
                    background: THEME.black,
                    color: THEME.white,
                  }}
                >
                  <div style={{ fontSize: 15, color: THEME.muted }}>USDC Balance (Stellar)</div>
                  <div style={{ fontSize: 48, fontWeight: 800, color: THEME.lime, marginTop: 8 }}>
                    1,250.00 USDC
                  </div>
                </div>
                <div
                  style={{
                    flex: 1,
                    padding: 28,
                    borderRadius: 24,
                    background: THEME.sheet,
                    color: THEME.black,
                  }}
                >
                  <div style={{ fontSize: 15, color: THEME.grey }}>XLM Gas Balance</div>
                  <div style={{ fontSize: 48, fontWeight: 800, marginTop: 8 }}>84.50 XLM</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 18 }}>
                {[
                  ['Total Payments', '24', THEME.black],
                  ['Completed', '19', THEME.greenPrimary],
                  ['Refunded', '3', '#2196F3'],
                  ['Under Review', '2', THEME.warning],
                ].map(([label, val, col]) => (
                  <div
                    key={label}
                    style={{
                      flex: 1,
                      padding: 20,
                      borderRadius: 20,
                      border: `1px solid ${THEME.line}`,
                    }}
                  >
                    <div style={{ fontSize: 14, color: THEME.grey }}>{label}</div>
                    <div style={{ fontSize: 34, fontWeight: 800, marginTop: 6, color: col as string }}>
                      {val}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 1: Live Animated VietQR Scanner */}
          {activeStep === 1 && (
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: THEME.greenPrimary, marginBottom: 8 }}>
                /pay · STEP 1 · VIETQR CAMERA & PARSER
              </div>
              <h3 style={{ fontSize: 40, fontWeight: 800, margin: '0 0 24px 0', color: THEME.black }}>
                Scan VietQR → Hash Locally → Zero Bank Data On-Chain
              </h3>
              <div style={{ display: 'flex', gap: 36, alignItems: 'center' }}>
                {/* Animated QR Box with Moving Laser Line */}
                <div
                  style={{
                    position: 'relative',
                    width: 280,
                    height: 280,
                    borderRadius: 28,
                    background: THEME.black,
                    padding: 28,
                    border: `4px solid ${qrDecoded ? THEME.lime : THEME.greenPrimary}`,
                    display: 'grid',
                    gridTemplateColumns: 'repeat(7, 1fr)',
                    gap: 6,
                    overflow: 'hidden',
                  }}
                >
                  {QR_MATRIX.flat().map((cell, idx) => (
                    <div
                      key={idx}
                      style={{
                        borderRadius: 4,
                        background: cell ? THEME.white : 'rgba(255,255,255,0.08)',
                      }}
                    />
                  ))}
                  {/* Laser Scan Line */}
                  <div
                    style={{
                      position: 'absolute',
                      left: 12,
                      right: 12,
                      top: scanY,
                      height: 4,
                      borderRadius: 4,
                      background: THEME.lime,
                      boxShadow: `0 0 18px ${THEME.lime}`,
                    }}
                  />
                </div>

                {/* Decoded VietQR Fields */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {[
                    ['Status', qrDecoded ? '✓ VietQR Decoded (EMVCo)' : 'Scanning QR Payload...'],
                    ['Beneficiary Bank', '970436 · Vietcombank (VCB)'],
                    ['Account Number', '1029••••8841 (NGUYEN VAN A)'],
                    ['Payout Amount', '2,500,000 VND'],
                    ['On-Chain Privacy', 'recipientQrHash: 0x4e8a...91c2 (SHA-256)'],
                  ].map(([k, v], i) => {
                    const rowIn = interpolate(localFrame, [25 + i * 18, 45 + i * 18], [0, 1], {
                      extrapolateLeft: 'clamp',
                      extrapolateRight: 'clamp',
                    });
                    return (
                      <div
                        key={k}
                        style={{
                          padding: '14px 20px',
                          borderRadius: 16,
                          background: i === 0 && qrDecoded ? THEME.successBg : THEME.sheet,
                          display: 'flex',
                          justifyContent: 'space-between',
                          opacity: rowIn,
                          transform: `translateX(${(1 - rowIn) * 20}px)`,
                        }}
                      >
                        <span style={{ fontWeight: 600, color: THEME.grey }}>{k}</span>
                        <span style={{ fontWeight: 700, color: THEME.black }}>{v}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Quote & Reflector FX Oracle */}
          {activeStep === 2 && (
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: THEME.greenPrimary, marginBottom: 8 }}>
                /pay · STEP 2 · GAIAN QUOTE + REFLECTOR ORACLE
              </div>
              <h3 style={{ fontSize: 40, fontWeight: 800, margin: '0 0 24px 0', color: THEME.black }}>
                120-Second Quote Verified Against Reflector FX
              </h3>
              <div style={{ display: 'flex', gap: 24, marginBottom: 24 }}>
                <div style={{ flex: 1, padding: 28, borderRadius: 24, background: THEME.sheet }}>
                  <div style={{ fontSize: 15, color: THEME.grey }}>USDC to Lock in Soroban Escrow</div>
                  <div style={{ fontSize: 46, fontWeight: 800, marginTop: 6 }}>98.42 USDC</div>
                  <div style={{ fontSize: 16, color: THEME.grey, marginTop: 8 }}>
                    Rate: 1 USDC = 25,400 VND · Provider Fee: 0.50 USDC
                  </div>
                </div>
                <div
                  style={{
                    width: 240,
                    padding: 28,
                    borderRadius: 24,
                    background: THEME.black,
                    color: THEME.white,
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontSize: 14, color: THEME.muted }}>QUOTE TTL</div>
                  <div style={{ fontSize: 54, fontWeight: 800, color: THEME.lime, marginTop: 6 }}>
                    {quoteSeconds}s
                  </div>
                </div>
              </div>

              {/* Animated Reflector Spread Bar */}
              <div style={{ padding: 24, borderRadius: 20, background: THEME.successBg }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 18,
                    fontWeight: 800,
                    color: '#1E6B34',
                    marginBottom: 12,
                  }}
                >
                  <span>✓ Reflector FX Oracle Sanity Check Passed</span>
                  <span>Spread: 0.18% (Max: 2.00%)</span>
                </div>
                <div style={{ height: 12, borderRadius: 999, background: 'rgba(0,0,0,0.08)' }}>
                  <div
                    style={{
                      width: `${oracleBarWidth}%`,
                      height: '100%',
                      borderRadius: 999,
                      background: THEME.greenPrimary,
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Varial Signing & Soroban Escrow */}
          {activeStep === 3 && (
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: THEME.greenPrimary, marginBottom: 8 }}>
                /pay · STEP 3 · SOROBAN CONDITIONAL ESCROW
              </div>
              <h3 style={{ fontSize: 40, fontWeight: 800, margin: '0 0 24px 0', color: THEME.black }}>
                Varial XDR Signing → Escrow Locked → Gaian Payout
              </h3>
              <div
                style={{
                  padding: 28,
                  borderRadius: 24,
                  background: THEME.black,
                  color: THEME.white,
                  fontFamily: 'monospace',
                  fontSize: 18,
                  lineHeight: 1.7,
                  marginBottom: 22,
                }}
              >
                <div style={{ color: THEME.lime }}>
                  fn create_escrow(payer, 98_4200000, intent_hash)
                </div>
                <div>→ State: EscrowState::Active · Replay Guard: intent_hash</div>
                <div>→ Varial Wallet Signed XDR & Submitted to Soroban RPC ✓</div>
              </div>

              {/* Animated State Pipeline */}
              <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                {['CREATED', 'QUOTED', 'ESCROWED', 'PAYOUT_PROCESSING'].map((st, idx) => {
                  const reached = signProgress >= idx * 30;
                  return (
                    <div
                      key={st}
                      style={{
                        flex: 1,
                        padding: '16px 14px',
                        borderRadius: 16,
                        textAlign: 'center',
                        fontWeight: 800,
                        fontSize: 15,
                        background: reached ? THEME.lime : THEME.sheet,
                        color: THEME.black,
                      }}
                    >
                      {reached ? '✓ ' : ''}
                      {st}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingTop: 18,
              borderTop: `1px solid ${THEME.line}`,
              fontFamily: 'Inter, system-ui, sans-serif',
              fontSize: 16,
              color: THEME.grey,
            }}
          >
            <span>VietQR → Reflector FX → Soroban Escrow → Gaian VND Payout</span>
            <span style={{ fontWeight: 700, color: THEME.black }}>
              Zero private keys in browser or logs
            </span>
          </div>
        </div>
      </AbsoluteFill>

      <BottomCaption text="Live VietQR scan, Reflector FX spread check, and Soroban conditional escrow lock." />
    </AbsoluteFill>
  );
};
