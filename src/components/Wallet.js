import React, { useState, useEffect } from 'react';
import { generateWallet, fetchBalance } from '../api/blockchain.api';
import './Wallet.css';

/**
 * Wallet component
 * - Generates a new wallet (public + private key pair)
 * - Displays public key as the wallet address
 * - Fetches and displays balance
 * - Stores private key in local component state (never sent to server)
 * - Notifies parent when wallet is generated
 */
function Wallet({ onWalletSelect }) {
  const [wallet, setWallet] = useState(null);
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleGenerateWallet = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await generateWallet();

      if (!data.success) {
        throw new Error(data.error || 'Failed to generate wallet');
      }

      setWallet(data);

      // Notify parent component (TransactionForm, etc.)
      if (onWalletSelect) {
        onWalletSelect(data);
      }

      // Fetch initial balance
      refreshBalance(data.publicKey);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const refreshBalance = async (address) => {
    try {
      const data = await fetchBalance(address);
      if (data.success) {
        setBalance(data.balance);
      }
    } catch (err) {
      console.error('Failed to fetch balance:', err);
    }
  };

  // Auto-refresh balance every 5 seconds
  useEffect(() => {
    if (wallet) {
      const interval = setInterval(() => {
        refreshBalance(wallet.publicKey);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [wallet]);

  return (
    <div className="wallet-container">
      <h2>💼 Wallet</h2>

      {!wallet ? (
        <button
          onClick={handleGenerateWallet}
          disabled={loading}
          className="btn-primary"
        >
          {loading ? 'Generating...' : 'Generate New Wallet'}
        </button>
      ) : (
        <div className="wallet-info">
          <div className="wallet-field">
            <label>Address (Public Key):</label>
            <code className="address">{wallet.publicKey.substring(0, 40)}...</code>
            <button
              className="btn-copy"
              onClick={() => navigator.clipboard.writeText(wallet.publicKey)}
              title="Copy full address"
            >
              Copy
            </button>
          </div>

          <div className="wallet-field">
            <label>Balance:</label>
            <div className="balance">{balance} coins</div>
          </div>

          <button
            onClick={handleGenerateWallet}
            disabled={loading}
            className="btn-secondary"
          >
            Generate Another Wallet
          </button>
        </div>
      )}

      {error && <div className="error-message">{error}</div>}
    </div>
  );
}

export default Wallet;