import client from './client';
import ENDPOINTS from './endpoints';

export const fetchChain = () => client.get(ENDPOINTS.CHAIN);

export const fetchChainValidity = () => client.get(ENDPOINTS.CHAIN_VALID);

export const fetchStats = () => client.get(ENDPOINTS.STATS);

export const fetchPendingTransactions = () =>
  client.get(ENDPOINTS.TRANSACTIONS_PENDING);

export const fetchAllTransactions = () =>
  client.get(ENDPOINTS.TRANSACTIONS_ALL);

/**
 * Add a signed transaction to the blockchain
 * @param {string} fromAddress - Public key (wallet address)
 * @param {string} toAddress - Recipient public key
 * @param {number} amount - Transaction amount
 * @param {string} signature - ECDSA signature of transaction hash
 */
export const addTransaction = (fromAddress, toAddress, amount, signature, timestamp) =>
  client.post(ENDPOINTS.TRANSACTIONS, { fromAddress, toAddress, amount, signature, timestamp });

export const mineBlock = (miningRewardAddress = 'miner1') =>
  client.post(ENDPOINTS.MINE, { miningRewardAddress });

export const fetchBalance = (address) =>
  client.get(ENDPOINTS.balance(address));

/**
 * Generate a new EC key pair (secp256k1)
 * @returns {Promise} { publicKey, privateKey } both in hex format
 */
export const generateWallet = () =>
  client.post(ENDPOINTS.WALLETS);

export const fetchDashboard = () =>
  Promise.all([fetchChain(), fetchStats()]).then(([chainData, statsData]) => ({
    chainData,
    statsData,
  }));
