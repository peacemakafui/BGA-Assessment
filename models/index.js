const config = require('../config');
const logger = require('../utils/logger');
const { Blockchain, Block, Transaction } = require('./blockchain');
const { load, save } = require('../services/persistence.service');

/**
 * Reconstruct a Transaction instance from a plain deserialised object.
 * @param {Object} data
 * @returns {Transaction}
 */
const restoreTransaction = (data) => {
  const tx = new Transaction(data.fromAddress, data.toAddress, data.amount);
  tx.timestamp = data.timestamp;
  tx.signature = data.signature || '';
  return tx;
};

/**
 * Reconstruct a Block instance from a plain deserialised object.
 * Re-uses the saved hash/nonce instead of recalculating.
 * @param {Object} data
 * @returns {Block}
 */
const restoreBlock = (data) => {
  const transactions = (data.transactions || []).map(restoreTransaction);
  const block = new Block(data.timestamp, transactions, data.previousHash);
  block.nonce = data.nonce;
  block.hash = data.hash;
  return block;
};

// --- Startup: attempt to restore persisted state ---

const savedState = load();

let blockchain = new Blockchain(
  config.blockchain.difficulty,
  config.blockchain.miningReward
);

if (savedState) {
  blockchain.chain = savedState.chain.map(restoreBlock);
  blockchain.pendingTransactions = savedState.pendingTransactions.map(restoreTransaction);

  if (!blockchain.isChainValid()) {
    logger.warn('Persistence: loaded chain failed validation, starting fresh');
    blockchain = new Blockchain(
      config.blockchain.difficulty,
      config.blockchain.miningReward
    );
  }
}

// --- Auto-save: wrap addTransaction and minePendingTransactions ---
// Persistence is triggered here (singleton layer) so controllers stay clean.

const _addTransaction = Blockchain.prototype.addTransaction.bind(blockchain);
blockchain.addTransaction = (...args) => {
  _addTransaction(...args);
  save(blockchain).catch((err) => logger.error(`Auto-save failed: ${err.message}`));
};

const _minePendingTransactions = Blockchain.prototype.minePendingTransactions.bind(blockchain);
blockchain.minePendingTransactions = (...args) => {
  _minePendingTransactions(...args);
  save(blockchain).catch((err) => logger.error(`Auto-save failed: ${err.message}`));
};

module.exports = {
  blockchain,
  Blockchain,
  Block,
  Transaction,
};
