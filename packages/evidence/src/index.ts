/**
 * Evidence package — evidence hash generation and passport utilities.
 * Thin wrapper; full implementation in Phase 9.
 */

export function generateEvidenceHash(bundle: unknown): string {
  // Node.js crypto — works server-side
  const { createHash } = require('crypto');
  const canonical = JSON.stringify(bundle, null, 0);
  return createHash('sha256').update(canonical).digest('hex');
}
