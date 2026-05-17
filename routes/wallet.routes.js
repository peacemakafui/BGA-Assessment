const { Router } = require('express');
const { generateWallet } = require('../controllers/wallet.controller');

const router = Router();

/**
 * POST /api/wallets
 * Generates a new EC key pair (secp256k1) and returns public/private keys
 */
router.post('/', generateWallet);

module.exports = router;