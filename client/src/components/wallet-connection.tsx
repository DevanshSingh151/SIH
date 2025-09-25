import { Button } from "@/components/ui/button";
import { useWallet } from "@/hooks/use-wallet";
import { Wallet, Loader2 } from "lucide-react";

export function WalletConnection() {
  const { isConnected, address, balance, isLoading, error, connect } = useWallet();

  if (isConnected && address) {
    return (
      <div className="bg-accent/10 rounded-lg p-4 border border-accent/20" data-testid="wallet-connected">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-accent-foreground">Connected</span>
          <div className="w-3 h-3 bg-accent rounded-full animate-pulse" />
        </div>
        <div className="text-xs text-muted-foreground font-mono break-all" data-testid="wallet-address">
          {address.slice(0, 6)}...{address.slice(-4)}
        </div>
        <div className="text-xs text-muted-foreground mt-1" data-testid="wallet-balance">
          Balance: {balance ? `${parseFloat(balance).toFixed(4)} ETH` : 'Loading...'}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-muted rounded-lg p-4 border border-border" data-testid="wallet-disconnected">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-medium">Wallet Status</span>
        <Wallet className="h-4 w-4 text-muted-foreground" />
      </div>
      
      {error && (
        <div className="text-xs text-destructive mb-3" data-testid="wallet-error">
          {error}
        </div>
      )}
      
      <Button 
        onClick={connect} 
        disabled={isLoading}
        className="w-full"
        data-testid="connect-wallet-btn"
      >
        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Connect MetaMask
      </Button>
    </div>
  );
}
