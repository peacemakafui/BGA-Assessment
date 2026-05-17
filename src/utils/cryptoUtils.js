/**
 * Cryptographic utilities for transaction signing.
 * Uses `elliptic` (secp256k1) to match the backend key generation curve.
 * Web Crypto API is used only for hashing (SHA-256), which it supports.
 */

import { ec as EC } from 'elliptic';

const ec = new EC('secp256k1');

/**
 * Sign a transaction with a secp256k1 private key.
 *
 * Hash strategy mirrors the backend's crypto.verify call:
 *   backend does: crypto.verify('sha256', sha256(txData), key, sig)
 *   Node internally hashes the data again, so it verifies ECDSA(sha256(sha256(txData))).
 *   We sign sha256(sha256(txData)) here to match.
 *
 * @param {string} privateKeyHex - Raw 32-byte private key in hex (from wallet endpoint)
 * @param {string} fromAddress - Sender public key hex (SPKI DER)
 * @param {string} toAddress - Recipient public key hex
 * @param {number} amount - Transaction amount
 * @param {number} timestamp - Transaction timestamp (must match what the server will use)
 * @returns {Promise<string>} DER-encoded ECDSA signature in hex
 */
export const signTransaction = async (
  privateKeyHex,
  fromAddress,
  toAddress,
  amount,
  timestamp
) => {
  const txData = fromAddress + toAddress + amount + timestamp;
  const encoded = new TextEncoder().encode(txData);

  // First SHA-256 — mirrors Transaction.calculateHash() on the server
  const firstHash = await window.crypto.subtle.digest('SHA-256', encoded);

  // Second SHA-256 — mirrors Node's crypto.verify('sha256', firstHashBytes, ...)
  // which internally hashes its data argument before verifying
  const finalHash = await window.crypto.subtle.digest('SHA-256', firstHash);
  const finalHashHex = arrayBufferToHex(finalHash);

  const key = ec.keyFromPrivate(privateKeyHex, 'hex');
  const sig = key.sign(finalHashHex);
  return sig.toDER('hex');
};

/** @param {string} hex */
export const hexToArrayBuffer = (hex) => {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substr(i, 2), 16);
  }
  return bytes.buffer;
};

/** @param {ArrayBuffer} buffer */
export const arrayBufferToHex = (buffer) => {
  const bytes = new Uint8Array(buffer);
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
};
