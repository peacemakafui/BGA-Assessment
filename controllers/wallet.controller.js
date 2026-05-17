const crypto = require('crypto');
const { sendCreated, sendError } = require('../utils/response');
const logger = require('../utils/logger');

/**
 * Generates a new EC key pair using secp256k1 curve
 * Returns: { publicKey (hex), privateKey (hex) }
 */
const generateWallet = (req, res) => {
  try {
    // Generate EC key pair with secp256k1 curve (Bitcoin standard)
    const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', {
      namedCurve: 'secp256k1',
    });

    // Export public key in DER format, then convert to hex for use as address
    const publicKeyDER = publicKey.export({
      type: 'spki',
      format: 'der',
    });
    const publicKeyHex = publicKeyDER.toString('hex');

    // Export private key in PKCS8 format, convert to hex
    const privateKeyDER = privateKey.export({
      type: 'pkcs8',
      format: 'der',
    });
    const privateKeyHex = privateKeyDER.toString('hex');

    logger.info(`Generated new wallet: ${publicKeyHex.substring(0, 16)}...`);

    sendCreated(res, {
      publicKey: publicKeyHex,
      privateKey: privateKeyHex,
    });
  } catch (err) {
    logger.error(`Wallet generation failed: ${err.message}`);
    sendError(res, 'Failed to generate wallet', 500);
  }
};

module.exports = { generateWallet };