/**
 * Blockchain persistence service.
 *
 * Reads and writes blockchain state to `blockchain.json` in the project root.
 *
 * File shape:
 * {
 *   "savedAt": 1716000000000,            // Unix ms timestamp of last save
 *   "chain": [                           // Array of serialised Block objects
 *     {
 *       "timestamp": 1716000000000,
 *       "previousHash": "0",
 *       "nonce": 42,
 *       "hash": "00abc...",
 *       "transactions": [                // Array of serialised Transaction objects
 *         {
 *           "fromAddress": null,         // null for mining reward transactions
 *           "toAddress": "3059...",      // SPKI DER public key hex
 *           "amount": 100,
 *           "timestamp": 1716000000000,
 *           "signature": ""             // empty string for reward transactions
 *         }
 *       ]
 *     }
 *   ],
 *   "pendingTransactions": []            // Same shape as chain[].transactions
 * }
 */

const fs = require('fs');
const fsPromises = require('fs/promises');
const path = require('path');
const logger = require('../utils/logger');

const FILE_PATH = path.join(__dirname, '..', 'blockchain.json');

/**
 * Serialise and write blockchain state to disk.
 * Errors are caught and logged — the server never crashes on a save failure.
 *
 * @param {import('../models/blockchain').Blockchain} blockchain
 * @returns {Promise<void>}
 */
const save = async (blockchain) => {
  try {
    const state = {
      savedAt: Date.now(),
      chain: blockchain.chain,
      pendingTransactions: blockchain.pendingTransactions,
    };
    await fsPromises.writeFile(FILE_PATH, JSON.stringify(state, null, 2), 'utf8');
    logger.info(
      `Persistence: saved (${blockchain.chain.length} blocks, ` +
      `${blockchain.pendingTransactions.length} pending)`
    );
  } catch (err) {
    logger.error(`Persistence: save failed — ${err.message}`);
  }
};

/**
 * Read and deserialise blockchain state from disk.
 *
 * Uses synchronous I/O intentionally: this is called once at module startup,
 * before the server starts accepting requests, so blocking is acceptable.
 *
 * @returns {{ chain: Object[], pendingTransactions: Object[] } | null}
 *   The raw parsed state, or null if the file is missing, corrupt, or structurally invalid.
 */
const load = () => {
  try {
    const raw = fs.readFileSync(FILE_PATH, 'utf8');
    const data = JSON.parse(raw);

    if (!Array.isArray(data.chain) || !Array.isArray(data.pendingTransactions)) {
      logger.warn('Persistence: file has unexpected structure, starting fresh');
      return null;
    }

    logger.info(
      `Persistence: loaded saved state (${data.chain.length} blocks, ` +
      `${data.pendingTransactions.length} pending)`
    );
    return data;
  } catch (err) {
    if (err.code === 'ENOENT') {
      logger.info('Persistence: no saved state found, starting fresh');
      return null;
    }
    logger.warn(`Persistence: could not load state (${err.message}), starting fresh`);
    return null;
  }
};

/**
 * Delete the saved state file.
 * Silently ignores "file not found" — useful for tests and manual resets.
 *
 * @returns {Promise<void>}
 */
const clear = async () => {
  try {
    await fsPromises.unlink(FILE_PATH);
    logger.info('Persistence: saved state cleared');
  } catch (err) {
    if (err.code !== 'ENOENT') {
      logger.error(`Persistence: clear failed — ${err.message}`);
    }
  }
};

module.exports = { save, load, clear };
