import asyncio
import os
import edge_tts

VOICE = os.environ.get("EDGE_TTS_VOICE", "en-US-AndrewNeural")
RATE = os.environ.get("EDGE_TTS_RATE", "+2%")

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "public", "audio"))
os.makedirs(OUT_DIR, exist_ok=True)

SEGMENTS = [
    (
        "act1",
        "Cross-border stablecoin payouts have a hidden trust gap. When USDC leaves a wallet and a local-currency off-ramp fails, times out, or returns conflicting status codes, users are left guessing. Meet Boomerang: cross-border payment protection and intelligent recovery infrastructure built on Stellar and Soroban. Pay globally. Recover intelligently. Prove every outcome.",
    ),
    (
        "act2",
        "Boomerang sits cleanly between a USDC payer on Stellar and local payout rails like Gaian Network. The React frontend connects to an Express and Prisma backend powered by a deterministic state machine and recovery classifier. Funds are locked in a Soroban conditional escrow contract, while Reflector Oracle checks exchange-rate spreads and Stellar anchors cryptographic evidence.",
    ),
    (
        "act3",
        "Let us walk through the live payment workflow. From the dashboard, users connect their Varial wallet to view live USDC and XLM balances. On the Pay screen, they scan or upload a Vietnamese VietQR code. Banking details are hashed locally and never stored on-chain. Next, Boomerang fetches a one-hundred-twenty-second quote verified against the Reflector FX oracle, and locks USDC into the Soroban escrow contract.",
    ),
    (
        "act4",
        "Once the payout enters processing, Boomerang's deterministic Recovery Engine classifies every provider outcome by evidence, never by guesswork. On confirmed success, the verifier signs an attestation and Soroban releases USDC. On confirmed failure, payers can claim a full refund or trigger a Safe Retry with corrected recipient details from the same escrow. Most importantly, if the provider times out or sends conflicting evidence, Boomerang blocks automatic refunds and locks funds under review, while rejecting duplicate webhooks and replayed attestations.",
    ),
    (
        "act5",
        "Every payment generates a Recovery Passport: a canonical JSON evidence bundle hashed with SHA-256 and anchored directly on Stellar for verifiable auditability. For organizations, Boomerang includes an Institutional Treasury powered by Fystack MPC wallets, role-based access control, multi-approver governance, and real-time analytics.",
    ),
    (
        "act6",
        "All four layers of Boomerang are battle-tested, with fifty-three out of fifty-three automated tests passing across the recovery classifier, state machine, API integration scenarios, and Soroban smart contract. Boomerang, built for the Build Your Bridge Hackathon. Pay globally. Recover intelligently. Prove every outcome.",
    ),
]


async def main():
    for seg_id, text in SEGMENTS:
        out_path = os.path.join(OUT_DIR, f"{seg_id}.mp3")
        print(f"Generating {seg_id}.mp3 with {VOICE}...")
        communicate = edge_tts.Communicate(text, VOICE, rate=RATE)
        await communicate.save(out_path)
        size_kb = os.path.getsize(out_path) / 1024
        print(f"Saved {out_path} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    asyncio.run(main())
