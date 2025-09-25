import { useState, useCallback } from 'react';
import { blockchainService } from '@/lib/blockchain';
import { useWallet } from './use-wallet';

export function useBlockchain() {
  const { isConnected } = useWallet();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const storeEvidence = useCallback(async (
    ipfsHash: string, 
    fileHash: string, 
    title: string
  ): Promise<string> => {
    if (!isConnected) {
      throw new Error('Wallet not connected');
    }

    try {
      setIsLoading(true);
      setError(null);
      const txHash = await blockchainService.storeEvidence(ipfsHash, fileHash, title);
      return txHash;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to store evidence';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [isConnected]);

  const grantAccess = useCallback(async (
    evidenceId: number, 
    requesterAddress: string
  ): Promise<string> => {
    if (!isConnected) {
      throw new Error('Wallet not connected');
    }

    try {
      setIsLoading(true);
      setError(null);
      const txHash = await blockchainService.grantAccess(evidenceId, requesterAddress);
      return txHash;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to grant access';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [isConnected]);

  const verifyTransaction = useCallback(async (txHash: string) => {
    try {
      setIsLoading(true);
      setError(null);
      const result = await blockchainService.verifyTransaction(txHash);
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to verify transaction';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const checkAccess = useCallback(async (evidenceId: number, requesterAddress: string) => {
    try {
      return await blockchainService.hasAccess(evidenceId, requesterAddress);
    } catch (err) {
      console.error('Error checking access:', err);
      return false;
    }
  }, []);

  return {
    storeEvidence,
    grantAccess,
    verifyTransaction,
    checkAccess,
    isLoading,
    error
  };
}
