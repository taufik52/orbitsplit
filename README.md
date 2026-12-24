# OrbitSplit 🪐

**One Stellar transaction pays every collaborator of an invoice at once.**

Creators, editors, and AI agents split revenue all the time — but usually through
spreadsheets, manual transfers, and trust. OrbitSplit turns an invoice into a single
Stellar transaction with one payment operation per collaborator, split by basis points
with exact stroop arithmetic (no float rounding, parts always sum to the total).
The invoice id rides in the transaction memo, so **anyone can re-verify the whole split
from the transaction hash alone** — no server, no database, no trust in OrbitSplit.

Built for **Stellar Hacks: Full Orbit** (DoraHacks), Stellar testnet.

## How it works

1. Define shares in basis points (e.g. creator 7000 / editor 2000 / ai-agent 1000 = 100%).
2. `splitByBps` converts the total to stroops (1 XLM = 10,000,000 stroops) and splits it
   exactly; remainder stroops are distributed deterministically.
3. One transaction carries every payment operation plus a text memo with the invoice id.
4. The receipt (`receipt.json`) records public keys, amounts, and the transaction hash.
5. `verify.js` (or the web page) re-reads the transaction from Horizon and checks the
   memo, payment count, and total against the receipt.

## Run it

```bash
npm install
npm test          # unit tests for exact split arithmetic (3 tests)
npm run demo      # funds ephemeral testnet accounts via Friendbot, submits the split tx,
                  # verifies it on Horizon, writes receipt.json
npm run verify    # re-verify receipt.json from its transaction hash alone
```

Open `public/index.html` in a browser (served from the repo root, e.g.
`npx serve .`) to verify any testnet transaction hash against Horizon live.

Ephemeral testnet keys are generated per demo run and never written to disk.
No mainnet funds, no secrets in the repo.

## Verification

- Network: Stellar **testnet** (`https://horizon-testnet.stellar.org`)
- Demo transaction hash: see `receipt.json` after `npm run demo`
  (also linked from the receipt's `explorer` / `horizon` fields).
- Judges can verify without running code: open the Horizon transaction URL in
  `receipt.json`, check `successful: true`, the invoice memo, and the three
  payment operations (7 / 2 / 1 XLM of a 10 XLM invoice).

## Roadmap

- Soroban escrow contract: hold invoice funds until delivery is confirmed, then release the split.
- Claimable balances for collaborators without a Stellar account yet.
- Multi-asset splits (USDC on Stellar) and per-invoice share templates for agent teams.

## License

MIT
