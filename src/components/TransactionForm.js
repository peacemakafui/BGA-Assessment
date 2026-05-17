import React, { useState } from 'react';
import './TransactionForm.css';
import { addTransaction } from '../api/blockchain.api';
import { signTransaction } from '../utils/cryptoUtils';

const TransactionForm = ({ onTransactionAdded, wallet }) => {
  const [toAddress, setToAddress] = useState('');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    if (!wallet) {
      setMessageType('error');
      setMessage('Please generate a wallet first');
      setLoading(false);
      return;
    }

    try {
      // Fix the timestamp before signing so both sides hash the same value
      const timestamp = Date.now();
      const parsedAmount = parseFloat(amount);

      const signature = await signTransaction(
        wallet.privateKey,
        wallet.publicKey,
        toAddress,
        parsedAmount,
        timestamp
      );

      const data = await addTransaction(
        wallet.publicKey,
        toAddress,
        parsedAmount,
        signature,
        timestamp
      );

      if (!data.success) {
        throw new Error(data.error || 'Failed to add transaction');
      }

      setMessageType('success');
      setMessage('Transaction signed and submitted successfully!');
      setToAddress('');
      setAmount('');

      if (onTransactionAdded) {
        onTransactionAdded();
      }
    } catch (err) {
      setMessageType('error');
      setMessage(err.message || 'Failed to add transaction');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="transaction-form">
      <h2 className="panel-title">Create Signed Transaction</h2>

      {!wallet ? (
        <div className="wallet-required">
          <p>Please generate a wallet first to create transactions</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="fromAddress">From Address (Your Wallet)</label>
            <input
              type="text"
              id="fromAddress"
              value={wallet.publicKey.substring(0, 40) + '...'}
              disabled
              className="readonly"
            />
          </div>

          <div className="form-group">
            <label htmlFor="toAddress">To Address</label>
            <input
              type="text"
              id="toAddress"
              value={toAddress}
              onChange={(e) => setToAddress(e.target.value)}
              placeholder="Enter recipient's public key"
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="amount">Amount</label>
            <input
              type="number"
              id="amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g., 50"
              step="0.01"
              min="0"
              required
              disabled={loading}
            />
          </div>

          {message && (
            <div className={`form-message ${messageType}`}>
              {message}
            </div>
          )}

          <button type="submit" className="submit-button" disabled={loading}>
            {loading ? 'Signing & Submitting...' : 'Sign & Submit Transaction'}
          </button>
        </form>
      )}
    </div>
  );
};

export default TransactionForm;
