-- Manual Wallet Import Script
-- Use this if the Fystack API sync is not working

-- ============================================================================
-- INSTRUCTIONS:
-- 1. Get your organization ID from browser console:
--    localStorage.getItem("current_organization_id")
-- 
-- 2. Get your wallet information from Fystack dashboard:
--    - Wallet ID (UUID format)
--    - Wallet name
--    - Stellar public key (if available)
--
-- 3. Replace the placeholders below with your actual values
--
-- 4. Run this SQL against your Neon PostgreSQL database
-- ============================================================================

-- First, check your organization ID exists
SELECT id, name, created_at 
FROM organizations 
WHERE id = 'YOUR_ORG_ID_HERE';
-- ^ Replace YOUR_ORG_ID_HERE with actual org ID

-- ============================================================================
-- ADD WALLET 1
-- ============================================================================

INSERT INTO mpc_wallets (
  id,
  organization_id,
  fystack_wallet_id,
  name,
  stellar_public_key,
  wallet_type,
  wallet_purpose,
  status,
  network,
  is_active,
  created_at,
  updated_at
) VALUES (
  gen_random_uuid(),                    -- Auto-generate internal ID
  'YOUR_ORG_ID_HERE',                   -- Replace with your org ID
  'FYSTACK_WALLET_ID_1',                -- Replace with Fystack wallet ID
  'Treasury Wallet',                    -- Replace with wallet name
  NULL,                                 -- Stellar key (NULL if unknown)
  'MPC',                                -- Wallet type
  'General',                            -- Purpose
  'active',                             -- Status
  'stellar-testnet',                    -- Network
  true,                                 -- Is active
  now(),                                -- Created timestamp
  now()                                 -- Updated timestamp
);

-- ============================================================================
-- ADD WALLET 2
-- ============================================================================

INSERT INTO mpc_wallets (
  id,
  organization_id,
  fystack_wallet_id,
  name,
  stellar_public_key,
  wallet_type,
  wallet_purpose,
  status,
  network,
  is_active,
  created_at,
  updated_at
) VALUES (
  gen_random_uuid(),
  'YOUR_ORG_ID_HERE',                   -- Same org ID
  'FYSTACK_WALLET_ID_2',                -- Different wallet ID
  'Operations Wallet',                  -- Different wallet name
  NULL,
  'MPC',
  'General',
  'active',
  'stellar-testnet',
  true,
  now(),
  now()
);

-- ============================================================================
-- VERIFY - Check if wallets were added
-- ============================================================================

SELECT 
  id,
  name,
  fystack_wallet_id,
  status,
  network,
  created_at
FROM mpc_wallets
WHERE organization_id = 'YOUR_ORG_ID_HERE'
ORDER BY created_at DESC;

-- ============================================================================
-- NOTES:
-- ============================================================================
-- 
-- If you have more than 2 wallets, copy the INSERT statement and change:
-- - fystack_wallet_id (must be unique for each wallet)
-- - name (descriptive name)
--
-- If you know the Stellar public key, replace NULL with:
-- 'GXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX'
--
-- After running this script:
-- 1. Refresh your BOOMERANG app
-- 2. Navigate to /institutional page
-- 3. Your wallets should appear!
-- 4. Click on a wallet to select it
-- ============================================================================
