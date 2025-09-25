import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { blockchainService } from '@/lib/blockchain';

interface WalletContextType {
  isConnected: boolean;
  address: string | null;
  balance: string | null;
  isLoading: boolean;
  error: string | null;
  connect: () => Promise<void>;
  disconnect: () => void;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [isConnected, setIsConnected] = useState(false);
  const [address, setAddress] = useState<string | null>(null);
  const [balance, setBalance] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const connect = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const walletAddress = await blockchainService.connect();
      const walletBalance = await blockchainService.getBalance();
      
      setAddress(walletAddress);
      setBalance(walletBalance);
      setIsConnected(true);
      
      // Store connection state
      localStorage.setItem('wallet_connected', 'true');
      localStorage.setItem('wallet_address', walletAddress);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect wallet');
      console.error('Wallet connection error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const disconnect = () => {
    blockchainService.disconnect();
    setIsConnected(false);
    setAddress(null);
    setBalance(null);
    setError(null);
    localStorage.removeItem('wallet_connected');
    localStorage.removeItem('wallet_address');
  };

  useEffect(() => {
    // Auto-reconnect if previously connected
    const wasConnected = localStorage.getItem('wallet_connected');
    const savedAddress = localStorage.getItem('wallet_address');
    
    if (wasConnected && savedAddress && window.ethereum) {
      connect().catch(console.error);
    }

    // Listen for account changes
    const handleAccountsChanged = (accounts: string[]) => {
      if (accounts.length === 0) {
        disconnect();
      } else if (accounts[0] !== address) {
        connect().catch(console.error);
      }
    };

    // Listen for chain changes
    const handleChainChanged = () => {
      window.location.reload();
    };

    if (window.ethereum) {
      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', handleChainChanged);
    }

    return () => {
      if (window.ethereum) {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener('chainChanged', handleChainChanged);
      }
    };
  }, []);

  return (
    <WalletContext.Provider value={{
      isConnected,
      address,
      balance,
      isLoading,
      error,
      connect,
      disconnect
    }}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
}
