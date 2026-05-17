const config = require('../config');
const logger = require('../utils/logger');
const { Blockchain, Block, Transaction } = require('./blockchain');

const blockchain = new Blockchain(
  config.blockchain.difficulty,
  config.blockchain.miningReward
);

const seedDemoData = () => {
  // Demo data conflicts with cryptographic signature requirements
  // Users should generate wallets and transactions manually
  logger.info('Demo data disabled — start with empty blockchain');
};
seedDemoData();

module.exports = {
  blockchain,
  Blockchain,
  Block,
  Transaction,
};
