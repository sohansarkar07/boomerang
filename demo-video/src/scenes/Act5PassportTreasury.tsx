import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { BackgroundCanvas, BottomCaption, TopBar } from '../components/Chrome';
import { THEME } from '../theme';

const ANALYTICS_BARS = [
  { month: 'Jul', pct: 48, vol: '$12.4k' },
  { month: 'Aug', pct: 62, vol: '$18.1k' },
  { month: 'Sep', pct: 55, vol: '$15.8k' },
  { month: 'Oct', pct: 78, vol: '$24.2k' },
  { month: 'Nov', pct: 88, vol: '$29.6k' },
  { month: 'Dec', pct: 96, vol: '$34.5k' },
];

export const Act5PassportTreasury: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // 750 frames total (~25s): Phase A (0..375) Institutional MPC Treasury, Phase B (375..750) Passport + Analytics
  const isPhaseB = frame >= 375;
  const localFrame = isPhaseB ? frame - 375 : frame;

  const panelIn = spring({
    frame: localFrame,
    fps,
    config: { damping: 16, stiffness: 110 },
  });

  const approvalProgress = interpolate(localFrame, [30, 220], [33, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill>
      <BackgroundCanvas variant="light" />
      <TopBar
        section={
          isPhaseB
            ? '05B · RECOVERY PASSPORT & ANALYTICS'
            : '05A · INSTITUTIONAL MPC TREASURY'
        }
        stepLabel={isPhaseB ? 'SHA-256 + STELLAR ANCHOR' : 'FYSTACK MPC + RBAC'}
      />

      {/* PHASE A: Full-Screen Institutional Treasury Workflow */}
      {!isPhaseB && (
        <AbsoluteFill
          style={{
            padding: '120px 72px 108px 72px',
            flexDirection: 'row',
            gap: 32,
            transform: `translateY(${(1 - panelIn) * 24}px)`,
            opacity: panelIn,
          }}
        >
          {/* Left: Organization & MPC Wallets */}
          <div
            style={{
              flex: 1.15,
              background: THEME.black,
              color: THEME.white,
              borderRadius: 32,
              padding: 38,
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
                  background: THEME.lime,
                  color: THEME.black,
                  fontSize: 13,
                  fontWeight: 800,
                  marginBottom: 16,
                }}
              >
                /institutional · FYSTACK MPC CUSTODY
              </div>
              <h3 style={{ fontSize: 38, fontWeight: 800, margin: '0 0 22px 0' }}>
                Multi-Wallet Institutional Treasury
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {[
                  {
                    name: 'Primary Treasury MPC',
                    key: 'GBX9...4K2L',
                    bal: '48,500.00 USDC',
                    status: 'ACTIVE',
                  },
                  {
                    name: 'Vietnam Payout Vault',
                    key: 'GD7M...8P1Q',
                    bal: '14,200.00 USDC',
                    status: 'ACTIVE',
                  },
                ].map((w) => (
                  <div
                    key={w.name}
                    style={{
                      padding: 22,
                      borderRadius: 20,
                      background: 'rgba(255,255,255,0.07)',
                      border: '1px solid rgba(198,255,0,0.28)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 20, fontWeight: 700 }}>{w.name}</div>
                      <div style={{ fontSize: 14, color: THEME.muted, fontFamily: 'monospace' }}>
                        Stellar: {w.key}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 24, fontWeight: 800, color: THEME.lime }}>{w.bal}</div>
                      <div style={{ fontSize: 12, color: THEME.greenPrimary, fontWeight: 700 }}>
                        ● {w.status}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div
              style={{
                padding: 18,
                borderRadius: 18,
                background: 'rgba(255,255,255,0.06)',
                fontSize: 16,
                color: THEME.muted,
              }}
            >
              Signed via <span style={{ color: THEME.white, fontWeight: 700 }}>stellar-mpc-signer.ts</span> · Zero single-key custody risk
            </div>
          </div>

          {/* Right: Multi-Approver Governance & RBAC */}
          <div
            style={{
              flex: 0.85,
              background: THEME.white,
              border: `2px solid ${THEME.line}`,
              borderRadius: 32,
              padding: 38,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: '0 20px 50px rgba(0,0,0,0.08)',
            }}
          >
            <div>
              <div style={{ fontSize: 14, fontWeight: 800, color: THEME.greenPrimary, marginBottom: 10 }}>
                /institutional/members · RBAC & APPROVALS
              </div>
              <h3 style={{ fontSize: 32, fontWeight: 800, margin: '0 0 22px 0', color: THEME.black }}>
                MPC Approval Poller
              </h3>

              {/* Animated 2-of-2 Approval Progress */}
              <div style={{ padding: 22, borderRadius: 20, background: THEME.sheet, marginBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, marginBottom: 10 }}>
                  <span>Escrow Disbursement #409</span>
                  <span style={{ color: approvalProgress >= 95 ? THEME.greenPrimary : THEME.warning }}>
                    {approvalProgress >= 95 ? '2 / 2 Approved ✓' : '1 / 2 Polling...'}
                  </span>
                </div>
                <div style={{ height: 12, borderRadius: 999, background: 'rgba(0,0,0,0.08)' }}>
                  <div
                    style={{
                      width: `${approvalProgress}%`,
                      height: '100%',
                      borderRadius: 999,
                      background: approvalProgress >= 95 ? THEME.greenPrimary : THEME.warning,
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {[
                  ['Alice Chen', 'ADMIN', 'Signed ✓'],
                  ['Marcus Tran', 'OPERATOR', approvalProgress >= 95 ? 'Signed ✓' : 'Pending...'],
                  ['Audit Bot', 'VIEWER', 'Read-Only'],
                ].map(([name, role, st]) => (
                  <div
                    key={name}
                    style={{
                      padding: '14px 18px',
                      borderRadius: 16,
                      border: `1px solid ${THEME.line}`,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 17 }}>{name}</div>
                      <div style={{ fontSize: 12, color: THEME.grey, fontWeight: 700 }}>{role}</div>
                    </div>
                    <span
                      style={{
                        padding: '6px 12px',
                        borderRadius: 999,
                        background: THEME.successBg,
                        color: '#1E6B34',
                        fontSize: 13,
                        fontWeight: 700,
                      }}
                    >
                      {st}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ fontSize: 15, fontWeight: 700, color: THEME.black }}>
              ✓ Multi-tenant Organization Onboarding & Role Guards
            </div>
          </div>
        </AbsoluteFill>
      )}

      {/* PHASE B: Recovery Passport + Analytics Bar Chart */}
      {isPhaseB && (
        <AbsoluteFill
          style={{
            padding: '120px 72px 108px 72px',
            flexDirection: 'row',
            gap: 32,
            transform: `translateY(${(1 - panelIn) * 24}px)`,
            opacity: panelIn,
          }}
        >
          {/* Left: Recovery Passport */}
          <div
            style={{
              flex: 1,
              background: THEME.black,
              color: THEME.white,
              borderRadius: 32,
              padding: 38,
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
                  background: THEME.lime,
                  color: THEME.black,
                  fontSize: 13,
                  fontWeight: 800,
                  marginBottom: 16,
                }}
              >
                /payments/:id/passport · EVIDENCE BUNDLE
              </div>
              <h3 style={{ fontSize: 36, fontWeight: 800, margin: '0 0 18px 0' }}>
                Cryptographic Recovery Passport
              </h3>
              <div
                style={{
                  padding: 22,
                  borderRadius: 20,
                  background: 'rgba(255,255,255,0.06)',
                  fontFamily: 'monospace',
                  fontSize: 16,
                  lineHeight: 1.75,
                }}
              >
                <div>evidenceHash: 0x9f4c...e821</div>
                <div>storedHash:   0x9f4c...e821</div>
                <div style={{ color: THEME.lime }}>hashMatch:    true ✓</div>
                <div>stellarTx:    8a7b...c91f (Memo Anchored)</div>
              </div>
            </div>
            <div
              style={{
                padding: 16,
                borderRadius: 16,
                background: 'rgba(255, 149, 0, 0.14)',
                border: '1px solid rgba(255, 149, 0, 0.4)',
                color: '#FFD08A',
                fontSize: 15,
              }}
            >
              Explicitly states: Evidence hash proves provider verification & escrow state — not beneficiary bank receipt.
            </div>
          </div>

          {/* Right: Animated Analytics Bar Chart */}
          <div
            style={{
              flex: 1,
              background: THEME.white,
              border: `2px solid ${THEME.line}`,
              borderRadius: 32,
              padding: 38,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: '0 20px 50px rgba(0,0,0,0.08)',
            }}
          >
            <div>
              <div style={{ fontSize: 14, fontWeight: 800, color: THEME.greenPrimary, marginBottom: 8 }}>
                /analytics · CORRIDOR VOLUME & RELIABILITY
              </div>
              <h3 style={{ fontSize: 36, fontWeight: 800, margin: '0 0 28px 0', color: THEME.black }}>
                6-Month Protected Volume
              </h3>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 18, height: 270, paddingTop: 20 }}>
              {ANALYTICS_BARS.map((b, i) => {
                const barGrow = interpolate(localFrame, [20 + i * 12, 70 + i * 12], [0, b.pct], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                });
                return (
                  <div
                    key={b.month}
                    style={{
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      height: '100%',
                      justifyContent: 'flex-end',
                    }}
                  >
                    <div style={{ fontSize: 13, fontWeight: 700, color: THEME.grey, marginBottom: 8 }}>
                      {b.vol}
                    </div>
                    <div
                      style={{
                        width: '100%',
                        height: `${barGrow}%`,
                        borderRadius: 14,
                        background: i === 5 ? THEME.lime : THEME.black,
                      }}
                    />
                    <div style={{ fontSize: 15, fontWeight: 700, marginTop: 10 }}>{b.month}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </AbsoluteFill>
      )}

      <BottomCaption
        text={
          isPhaseB
            ? 'SHA-256 Recovery Passports anchored on Stellar + real-time corridor analytics.'
            : 'Fystack MPC multi-wallet treasury with role-based access control and approval polling.'
        }
      />
    </AbsoluteFill>
  );
};
