export interface NarrationSegment {
  id: string;
  startFrame: number;
  durationFrames: number;
  audioFile: string;
  text: string;
}

export const NARRATION_SEGMENTS: NarrationSegment[] = [
  {
    id: 'act1',
    startFrame: 15,
    durationFrames: 720,
    audioFile: 'audio/act1.mp3',
    text: 'Cross-border stablecoin payouts have a hidden trust gap. When USDC leaves a wallet and a local-currency off-ramp fails, times out, or returns conflicting status codes, users are left guessing. Meet Boomerang: cross-border payment protection and intelligent recovery infrastructure built on Stellar and Soroban. Pay globally. Recover intelligently. Prove every outcome.',
  },
  {
    id: 'act2',
    startFrame: 765,
    durationFrames: 870,
    audioFile: 'audio/act2.mp3',
    text: 'Boomerang sits cleanly between a USDC payer on Stellar and local payout rails like Gaian Network. The React frontend connects to an Express and Prisma backend powered by a deterministic state machine and recovery classifier. Funds are locked in a Soroban conditional escrow contract, while Reflector Oracle checks exchange-rate spreads and Stellar anchors cryptographic evidence.',
  },
  {
    id: 'act3',
    startFrame: 1665,
    durationFrames: 1020,
    audioFile: 'audio/act3.mp3',
    text: 'Let us walk through the live payment workflow. From the dashboard, users connect their Varial wallet to view live USDC and XLM balances. On the Pay screen, they scan or upload a Vietnamese VietQR code—banking details are hashed locally and never stored on-chain. Next, Boomerang fetches a one-hundred-twenty-second quote verified against the Reflector FX oracle, and locks USDC into the Soroban escrow contract.',
  },
  {
    id: 'act4',
    startFrame: 2715,
    durationFrames: 1320,
    audioFile: 'audio/act4.mp3',
    text: 'Once the payout enters processing, Boomerang’s deterministic Recovery Engine classifies every provider outcome by evidence—never by guesswork. On confirmed success, the verifier signs an attestation and Soroban releases USDC. On confirmed failure, payers can claim a full refund or trigger a Safe Retry with corrected recipient details from the same escrow. Most importantly, if the provider times out or sends conflicting evidence, Boomerang blocks automatic refunds and locks funds under review, while rejecting duplicate webhooks and replayed attestations.',
  },
  {
    id: 'act5',
    startFrame: 4065,
    durationFrames: 720,
    audioFile: 'audio/act5.mp3',
    text: 'Every payment generates a Recovery Passport: a canonical JSON evidence bundle hashed with SHA-256 and anchored directly on Stellar for verifiable auditability. For organizations, Boomerang includes an Institutional Treasury powered by Fystack MPC wallets, role-based access control, multi-approver governance, and real-time analytics.',
  },
  {
    id: 'act6',
    startFrame: 4815,
    durationFrames: 570,
    audioFile: 'audio/act6.mp3',
    text: 'All four layers of Boomerang are battle-tested, with fifty-three out of fifty-three automated tests passing across the recovery classifier, state machine, API integration scenarios, and Soroban smart contract. Boomerang—built for the Build Your Bridge Hackathon. Pay globally. Recover intelligently. Prove every outcome.',
  },
];
