# Blockchain HomeTask Project

A blockchain implementation with a layered Express backend and a React frontend.

> **For Applicants:** See [INSTRUCTIONS.md](./INSTRUCTIONS.md) for task requirements (2 tasks, 4–6 hours).
> See [SETUP.md](./SETUP.md) for a quick-start guide.

---

## Project Structure

```
hometask-blockchain/
│
├── config/
│   └── index.js                  # Environment config (port, CORS, blockchain settings)
│
├── models/
│   ├── blockchain.js             # Block, Transaction, Blockchain domain classes
│   └── index.js                  # Singleton instance + demo data seeding
│
├── utils/
│   ├── logger.js                 # Levelled logger (error / warn / info / debug)
│   ├── response.js               # Unified sendSuccess / sendCreated / sendError helpers
│   └── validator.js              # isValidAddress, isValidAmount, sanitizers
│
├── middleware/
│   ├── cors.middleware.js        # CORS policy
│   ├── logger.middleware.js      # Morgan HTTP request logger
│   ├── errorHandler.middleware.js# Centralised error handler (must be last)
│   ├── notFound.middleware.js    # 404 handler
│   ├── validateRequest.middleware.js  # validateBody / validateParams factories
│   └── rateLimit.middleware.js   # apiLimiter (100 req/min) + writeLimiter (20 req/min)
│
├── routes/
│   ├── index.js                  # Aggregates all /api sub-routes
│   ├── blockchain.routes.js      # /api/chain
│   ├── transaction.routes.js     # /api/transactions
│   ├── mining.routes.js          # /api/mine
│   ├── balance.routes.js         # /api/balance
│   ├── stats.routes.js           # /api/stats
│   └── health.routes.js          # /health (no rate limit)
│
├── controllers/
│   ├── blockchain.controller.js
│   ├── transaction.controller.js
│   ├── mining.controller.js
│   ├── balance.controller.js
│   └── stats.controller.js
│
├── src/                          # React frontend
│   ├── api/
│   │   ├── client.js             # Axios instance with request/response interceptors
│   │   ├── endpoints.js          # All API URL constants
│   │   └── blockchain.api.js     # Typed fetch functions (fetchChain, addTransaction…)
│   ├── hooks/
│   │   ├── useBlockchain.js      # Polls /api/chain + /api/stats, returns state
│   │   └── usePolling.js         # Reusable interval-based polling hook
│   ├── utils/
│   │   ├── formatters.js         # truncateHash, formatTimestamp, formatAmount
│   │   └── helpers.js            # isPositiveNumber, groupTransactionsByBlock, etc.
│   ├── constants/
│   │   └── index.js              # POLL_INTERVAL_MS, DEFAULT_MINER_ADDRESS, enums
│   ├── components/
│   │   ├── BlockchainViewer.js
│   │   ├── TransactionForm.js
│   │   ├── StatsPanel.js
│   │   ├── Header.js
│   │   └── ErrorBoundary.js      # React class error boundary
│   ├── App.js
│   └── index.js
│
├── blockchain.js                 # Backward-compat re-export → models/blockchain.js
├── server.js                     # Entry point — wires middleware, routes, starts server
└── package.json
```

---

## Getting Started

### Prerequisites

- Node.js v16 or higher
- npm

### Install & Configure

```bash
npm install
```

### Run in Development

```bash
# Terminal 1 — React dev server on http://localhost:3000
npm start

# Terminal 2 — API server on http://localhost:3002, with auto-reload
npm run dev
```

The React app proxies all `/api/*` requests to the API server automatically via `src/setupProxy.js`.

### Run in Production

```bash
npm run serve   # builds the React app, then serves everything from port 3002
```

---

## API Reference

All API responses share a common envelope:

```json
{ "success": true, ...payload }
{ "success": false, "error": "message" }
```

### Chain

| Method | Path | Description |
|---|---|---|
| GET | `/api/chain` | Full chain + length |
| GET | `/api/chain/valid` | `{ isValid: bool }` |

### Transactions

| Method | Path | Description |
|---|---|---|
| POST | `/api/transactions` | Add a pending transaction |
| GET | `/api/transactions/pending` | All pending transactions |
| GET | `/api/transactions/all` | All confirmed transactions |

**POST `/api/transactions` body:**
```json
{ "fromAddress": "address1", "toAddress": "address2", "amount": 100, "signature": "<signedHash>"  }
```

> **Note:** `signature` must be included and valid. Sign transactions client-side with your private key before submitting.

### Mining

| Method | Path | Description |
|---|---|---|
| POST | `/api/mine` | Mine pending transactions into a new block |

**POST `/api/mine` body:**
```json
{ "miningRewardAddress": "miner1" }
```

### Wallets

| Method | Path | Description |
|---|---|---|
| POST | `/api/wallets` | Generate a new EC key pair (secp256k1); returns `{ publicKey, privateKey }` in hex format |

### Balance

| Method | Path | Description |
|---|---|---|
| GET | `/api/balance/:address` | Confirmed balance of an address |

### Stats

| Method | Path | Description |
|---|---|---|
| GET | `/api/stats` | Chain length, difficulty, validity, pending count |

### Health

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Server uptime, env, timestamp — no rate limit |

---

## Frontend Architecture

The React app is organised into distinct concerns:

- **`src/api/`** — all network calls live here. Components never call `fetch`/`axios` directly.
- **`src/hooks/useBlockchain`** — single source of truth for chain + stats state; polls every 5 s.
- **`src/utils/formatters`** — pure formatting functions (hash truncation, timestamps, amounts).
- **`src/constants/`** — magic strings and numbers in one place.
- **`ErrorBoundary`** — catches any unhandled React render errors gracefully.

---

## Technologies

### Backend
- Node.js + Express
- `morgan` — HTTP request logging
- `dotenv` — environment variable loading
- `express-rate-limit` — API rate limiting
- `cors` — CORS policy middleware
- Node.js built-in `crypto` — SHA-256 hashing, EC key pair generation (secp256k1), digital signatures

### Frontend
- React 18
- Axios (with interceptors)
- CSS3 (glassmorphism, gradients, animations)

---

## Changes

### Task 1 — Cryptographic Wallet System

Added a complete wallet and transaction signing system using EC cryptography (secp256k1):

**Backend**
- ✅ `POST /api/wallets` (`routes/wallet.routes.js` + `controllers/wallet.controller.js`) — generates a secp256k1 EC key pair; returns the SPKI DER public key hex (used as the wallet address) and the raw 32-byte private key hex extracted via JWK export (suitable for client-side signing with `elliptic`)
- ✅ `Transaction.signTransaction(signingKey)` — ECDSA signing of the transaction hash using Node's built-in `crypto.sign`
- ✅ `Transaction.isValid()` — verifies the ECDSA signature by reconstructing the public key from `fromAddress`; **removed the `return true` bypass** that was previously skipping all validation
- ✅ `Blockchain.addTransaction()` — rejects any transaction missing a valid signature

**Frontend**
- ✅ `src/components/Wallet.js` + `src/components/Wallet.css` — new component that calls `POST /api/wallets`, displays the public key address and live balance, and stores the private key in local component state only (never sent to server)
- ✅ `src/utils/cryptoUtils.js` — **rewritten** from Web Crypto API (P-256, incompatible with secp256k1) to use the `elliptic` library; `signTransaction` now accepts a `timestamp` parameter, double-hashes the transaction data to match Node's `crypto.verify` behaviour, and returns a DER-encoded ECDSA signature
- ✅ `src/components/TransactionForm.js` — updated to accept a `wallet` prop; fixes `timestamp = Date.now()` before signing so both client hash and server hash use the same value; passes `signature` and `timestamp` to `addTransaction`
- ✅ `src/api/blockchain.api.js` — `addTransaction` now includes `signature` and `timestamp` in the POST body; `generateWallet` added
- ✅ `src/App.js` — added wallet state, renders `<Wallet onWalletSelect={setWallet} />`, and passes `wallet` prop down to `TransactionForm`
- ✅ `controllers/transaction.controller.js` — reads `signature` and `timestamp` from `req.body`; validates that a signature is present; sets both on the `Transaction` instance before calling `blockchain.addTransaction()`

**New dependency**
- `elliptic` — pure-JS secp256k1 implementation used for client-side transaction signing; required because the Web Crypto API does not support the secp256k1 curve

**Security notes**
- Private keys never leave the client
- Transaction signatures validated on every `addTransaction` and `minePendingTransactions`
- Mining reward transactions (`fromAddress === null`) bypass signature requirement by design

---

### Task 2 — Blockchain Persistence

Added automatic save/load of blockchain state to survive server restarts:

**Backend**
- ✅ `services/persistence.service.js` — three functions:
  - `save(blockchain)` — async (`fs/promises`); serialises `chain` + `pendingTransactions` to `blockchain.json`; catches all I/O errors and logs them so the server never crashes
  - `load()` — synchronous (`fs.readFileSync`); used once at module startup before requests arrive; returns `null` on missing file, corrupt JSON, or invalid structure
  - `clear()` — async; deletes `blockchain.json`; silently ignores "file not found"
- ✅ Updated `models/index.js`:
  - Calls `load()` at startup; if a saved state exists, reconstructs proper `Block` and `Transaction` class instances (plain JSON objects lack prototype methods like `isValid()` and `calculateHash()`)
  - Runs `isChainValid()` on the restored chain — falls back to a fresh chain if validation fails
  - **Wraps `addTransaction` and `minePendingTransactions` on the singleton** so `save()` fires automatically after every mutation — persistence is wired here, not in controllers, keeping the controller layer clean
- ✅ Comprehensive edge-case handling:
  - File not found → start fresh, no crash
  - Corrupt JSON → log warning, start fresh
  - Invalid chain structure → log warning, start fresh
  - `isChainValid()` fails on load → log warning, start fresh
  - Any I/O error during save → log error, continue serving requests

**Storage format** — `blockchain.json` in project root (already `.gitignore`d):
```json
{
  "savedAt": 1716000000000,
  "chain": [
    {
      "timestamp": 1716000000000,
      "previousHash": "0",
      "nonce": 42,
      "hash": "00abc...",
      "transactions": [
        {
          "fromAddress": null,
          "toAddress": "3059...",
          "amount": 100,
          "timestamp": 1716000000000,
          "signature": ""
        }
      ]
    }
  ],
  "pendingTransactions": []
}
```
`savedAt` is a Unix millisecond timestamp. `difficulty` and `miningReward` are not persisted — they are always read from `config/index.js` on startup.

**Demo data**
- Demo data seeding is **disabled** — it conflicted with the signature requirement (pre-seeded transactions have no valid signatures and would fail `isValid()`)
- Users generate wallets and transactions manually via the UI

---

## Known Limitations & Trade-offs

| Limitation | Reason | Mitigation |
|---|---|---|
| **Client-side signing only** | Private keys kept in browser, never sent to server for security | Users must manage their own key backup; no password recovery |
| **JSON file persistence** | Simple, no external dependencies | Not suitable for high-frequency writes or distributed systems; performance degrades with large chains |
| **No key rotation** | Simplified implementation per requirements | Use new wallet for security-critical applications |
| **Single-threaded mining** | Proof-of-work blocks mining sequentially | Mining can block the event loop; use worker threads for production |
| **In-memory state except persistence** | Blockchain lives in memory, only synced to disk on mutations | Server crash between saves loses transactions; no real-time replication |
| **No transaction fees** | Simplified model | Mining reward is only income; introduces no economic incentives |
| **Public-key addresses only** | No aliases or names | Users see long hex strings; UI truncates for readability |
| **Synchronous load on startup** | `fs.readFileSync` used in `load()` for simplicity at module init | Acceptable since it runs once before the server accepts requests; save is fully async |

---

## Troubleshooting

**Port already in use**
```bash
# Use a different port
PORT=3003 npm run dev
```

**Frontend can't reach the API**
- Confirm `npm run dev` is running on port 3002
- Confirm `src/setupProxy.js` target matches `PORT`

**Chain resets on every restart**
- This is expected until you implement Task 2 (Data Persistence) from INSTRUCTIONS.md

---

## License

MIT — for learning and assessment purposes.
