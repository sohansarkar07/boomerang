Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
# Prefer a male voice if installed (e.g., Microsoft David Desktop)
$maleVoice = $synth.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Gender -eq 'Male' } | Select-Object -First 1
if ($maleVoice) {
  $synth.SelectVoice($maleVoice.VoiceInfo.Name)
  Write-Host "Selected voice: $($maleVoice.VoiceInfo.Name)"
}
$synth.Rate = 0

$outDir = Join-Path $PSScriptRoot "..\public\audio"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$segments = @(
  @{ id = "act1"; text = "Cross-border stablecoin payouts have a hidden trust gap. When USDC leaves a wallet and a local-currency off-ramp fails, times out, or returns conflicting status codes, users are left guessing. Meet Boomerang: cross-border payment protection and intelligent recovery infrastructure built on Stellar and Soroban. Pay globally. Recover intelligently. Prove every outcome." },
  @{ id = "act2"; text = "Boomerang sits cleanly between a USDC payer on Stellar and local payout rails like Gaian Network. The React frontend connects to an Express and Prisma backend powered by a deterministic state machine and recovery classifier. Funds are locked in a Soroban conditional escrow contract, while Reflector Oracle checks exchange-rate spreads and Stellar anchors cryptographic evidence." },
  @{ id = "act3"; text = "Let us walk through the live payment workflow. From the dashboard, users connect their Varial wallet to view live USDC and XLM balances. On the Pay screen, they scan or upload a Vietnamese VietQR code. Banking details are hashed locally and never stored on-chain. Next, Boomerang fetches a one-hundred-twenty-second quote verified against the Reflector FX oracle, and locks USDC into the Soroban escrow contract." },
  @{ id = "act4"; text = "Once the payout enters processing, Boomerang's deterministic Recovery Engine classifies every provider outcome by evidence, never by guesswork. On confirmed success, the verifier signs an attestation and Soroban releases USDC. On confirmed failure, payers can claim a full refund or trigger a Safe Retry with corrected recipient details from the same escrow. Most importantly, if the provider times out or sends conflicting evidence, Boomerang blocks automatic refunds and locks funds under review, while rejecting duplicate webhooks and replayed attestations." },
  @{ id = "act5"; text = "Every payment generates a Recovery Passport: a canonical JSON evidence bundle hashed with SHA-256 and anchored directly on Stellar for verifiable auditability. For organizations, Boomerang includes an Institutional Treasury powered by Fystack MPC wallets, role-based access control, multi-approver governance, and real-time analytics." },
  @{ id = "act6"; text = "All four layers of Boomerang are battle-tested, with fifty-three out of fifty-three automated tests passing across the recovery classifier, state machine, API integration scenarios, and Soroban smart contract. Boomerang, built for the Build Your Bridge Hackathon. Pay globally. Recover intelligently. Prove every outcome." }
)

foreach ($seg in $segments) {
  $wavPath = Join-Path $outDir "$($seg.id).wav"
  $mp3Path = Join-Path $outDir "$($seg.id).mp3"
  $synth.SetOutputToWaveFile($wavPath)
  $synth.Speak($seg.text)
  $synth.SetOutputToNull()
  & ffmpeg -y -i $wavPath -codec:a libmp3lame -qscale:a 3 $mp3Path 2>$null
  Remove-Item $wavPath -Force
  Write-Host "Generated $mp3Path"
}
$synth.Dispose()
