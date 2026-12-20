import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const publicAudioDir = path.join(rootDir, 'public', 'audio');

// Load .env from demo-video or parent Boomerang root if ELEVENLABS_API_KEY not in env
function loadEnvKey() {
  if (process.env.ELEVENLABS_API_KEY) return process.env.ELEVENLABS_API_KEY;
  for (const envPath of [path.join(rootDir, '.env'), path.resolve(rootDir, '..', '.env')]) {
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf8');
      const match = content.match(/^ELEVENLABS_API_KEY=(.+)$/m);
      if (match && match[1].trim()) {
        return match[1].trim().replace(/^["']|["']$/g, '');
      }
    }
  }
  return null;
}

const SEGMENTS = [
  {
    id: 'act1',
    text: 'Cross-border stablecoin payouts have a hidden trust gap. When USDC leaves a wallet and a local-currency off-ramp fails, times out, or returns conflicting status codes, users are left guessing. Meet Boomerang: cross-border payment protection and intelligent recovery infrastructure built on Stellar and Soroban. Pay globally. Recover intelligently. Prove every outcome.',
  },
  {
    id: 'act2',
    text: 'Boomerang sits cleanly between a USDC payer on Stellar and local payout rails like Gaian Network. The React frontend connects to an Express and Prisma backend powered by a deterministic state machine and recovery classifier. Funds are locked in a Soroban conditional escrow contract, while Reflector Oracle checks exchange-rate spreads and Stellar anchors cryptographic evidence.',
  },
  {
    id: 'act3',
    text: 'Let us walk through the live payment workflow. From the dashboard, users connect their Varial wallet to view live USDC and XLM balances. On the Pay screen, they scan or upload a Vietnamese VietQR code—banking details are hashed locally and never stored on-chain. Next, Boomerang fetches a one-hundred-twenty-second quote verified against the Reflector FX oracle, and locks USDC into the Soroban escrow contract.',
  },
  {
    id: 'act4',
    text: 'Once the payout enters processing, Boomerang’s deterministic Recovery Engine classifies every provider outcome by evidence—never by guesswork. On confirmed success, the verifier signs an attestation and Soroban releases USDC. On confirmed failure, payers can claim a full refund or trigger a Safe Retry with corrected recipient details from the same escrow. Most importantly, if the provider times out or sends conflicting evidence, Boomerang blocks automatic refunds and locks funds under review, while rejecting duplicate webhooks and replayed attestations.',
  },
  {
    id: 'act5',
    text: 'Every payment generates a Recovery Passport: a canonical JSON evidence bundle hashed with SHA-256 and anchored directly on Stellar for verifiable auditability. For organizations, Boomerang includes an Institutional Treasury powered by Fystack MPC wallets, role-based access control, multi-approver governance, and real-time analytics.',
  },
  {
    id: 'act6',
    text: 'All four layers of Boomerang are battle-tested, with fifty-three out of fifty-three automated tests passing across the recovery classifier, state machine, API integration scenarios, and Soroban smart contract. Boomerang—built for the Build Your Bridge Hackathon. Pay globally. Recover intelligently. Prove every outcome.',
  },
];

async function main() {
  const apiKey = loadEnvKey();
  if (!apiKey) {
    console.error('ERROR: ELEVENLABS_API_KEY is not set in environment or .env');
    process.exit(1);
  }

  // Default ElevenLabs voice: Rachel (21m00Tcm4TlvDq8ikWAM) or Adam (pNInz6obpgDQGcFmaJgB)
  const voiceId = process.env.ELEVENLABS_VOICE_ID || 'pNInz6obpgDQGcFmaJgB';
  const modelId = process.env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2';

  fs.mkdirSync(publicAudioDir, { recursive: true });

  for (const seg of SEGMENTS) {
    const outPath = path.join(publicAudioDir, `${seg.id}.mp3`);
    console.log(`Generating ${seg.id}.mp3 via ElevenLabs (voice=${voiceId})...`);

    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text: seg.text,
        model_id: modelId,
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.78,
          style: 0.2,
          use_speaker_boost: true,
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`ElevenLabs API error for ${seg.id}: ${res.status} ${errText}`);
    }

    const buf = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(outPath, buf);
    console.log(`Saved ${outPath} (${(buf.length / 1024).toFixed(1)} KB)`);
  }

  console.log('All ElevenLabs narration tracks generated successfully.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
