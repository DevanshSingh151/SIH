import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useWallet } from "@/hooks/use-wallet";
import { BlockchainRecord } from "@shared/schema";
import { Blocks, ExternalLink, Key, Database } from "lucide-react";
import { format } from "date-fns";

export default function Blockchain() {
  const { address, isConnected } = useWallet();

  const { data: records, isLoading } = useQuery<BlockchainRecord[]>({
    queryKey: ['/api/blockchain-records', address],
    enabled: isConnected && !!address,
  });

  const getEventIcon = (eventType: string) => {
    switch (eventType) {
      case 'evidence_stored':
        return <Database className="h-5 w-5 text-primary" />;
      case 'permission_granted':
        return <Key className="h-5 w-5 text-green-600" />;
      case 'permission_revoked':
        return <Key className="h-5 w-5 text-red-600" />;
      default:
        return <Blocks className="h-5 w-5 text-muted-foreground" />;
    }
  };

  const getEventTitle = (eventType: string) => {
    switch (eventType) {
      case 'evidence_stored':
        return 'Evidence Storage Transaction';
      case 'permission_granted':
        return 'Access Permission Granted';
      case 'permission_revoked':
        return 'Access Permission Revoked';
      default:
        return 'Blockchain Transaction';
    }
  };

  const formatHash = (hash: string) => {
    return `${hash.slice(0, 10)}...${hash.slice(-10)}`;
  };

  if (!isConnected) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <h2 className="text-xl font-semibold mb-2">Connect Your Wallet</h2>
            <p className="text-muted-foreground">
              Please connect your MetaMask wallet to view blockchain records.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Blockchain Transaction Records</h1>
        <p className="text-muted-foreground">
          Complete history of your evidence on the blockchain
        </p>
      </div>

      {/* Transaction List */}
      <div className="space-y-6">
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <div className="animate-pulse space-y-4">
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 bg-muted rounded-lg" />
                      <div className="space-y-2 flex-1">
                        <div className="h-4 bg-muted rounded w-1/4" />
                        <div className="h-3 bg-muted rounded w-1/2" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="h-3 bg-muted rounded w-full" />
                      <div className="h-3 bg-muted rounded w-3/4" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : records && records.length > 0 ? (
          records.map((record) => (
            <Card
              key={record.id}
              className="hover:shadow-md transition-all duration-200"
              data-testid={`blockchain-record-${record.id}`}
            >
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start space-x-4">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                      {getEventIcon(record.eventType)}
                    </div>
                    <div>
                      <h4 className="font-semibold" data-testid="record-title">
                        {getEventTitle(record.eventType)}
                      </h4>
                      <p className="text-sm text-muted-foreground" data-testid="record-description">
                        {record.data?.description || `${record.eventType.replace('_', ' ')} event`}
                      </p>
                      <div className="flex items-center space-x-4 mt-2 text-xs text-muted-foreground">
                        <span data-testid="record-timestamp">
                          {record.createdAt ? format(new Date(record.createdAt), 'MMM dd, yyyy HH:mm') : 'Unknown time'}
                        </span>
                        <span>•</span>
                        <span data-testid="record-block-number">
                          Block: {record.blockNumber.toLocaleString()}
                        </span>
                        <span>•</span>
                        <span data-testid="record-gas-used">
                          Gas Used: {record.data?.gasUsed || 'Unknown'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant="secondary" className="bg-accent/10 text-accent">
                      Confirmed
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => window.open(`https://etherscan.io/tx/${record.txHash}`, '_blank')}
                      data-testid={`view-on-etherscan-${record.id}`}
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="space-y-3">
                  {/* Transaction Hash */}
                  <div>
                    <label className="block text-xs font-medium text-muted-foreground mb-1">
                      Transaction Hash
                    </label>
                    <div className="bg-muted p-2 rounded text-xs font-mono break-all" data-testid="record-tx-hash">
                      {record.txHash}
                    </div>
                  </div>

                  {/* Additional Data */}
                  {record.data && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {record.data.from && (
                        <div>
                          <label className="block text-xs font-medium text-muted-foreground mb-1">
                            From Address
                          </label>
                          <div className="bg-muted p-2 rounded text-xs font-mono break-all">
                            {record.data.from}
                          </div>
                        </div>
                      )}
                      
                      {record.data.to && (
                        <div>
                          <label className="block text-xs font-medium text-muted-foreground mb-1">
                            Contract Address
                          </label>
                          <div className="bg-muted p-2 rounded text-xs font-mono break-all">
                            {record.data.to}
                          </div>
                        </div>
                      )}

                      {record.data.ipfsHash && (
                        <div className="md:col-span-2">
                          <label className="block text-xs font-medium text-muted-foreground mb-1">
                            IPFS Hash
                          </label>
                          <div className="bg-muted p-2 rounded text-xs font-mono break-all">
                            {record.data.ipfsHash}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Event-specific information */}
                {record.eventType === 'evidence_stored' && record.data && (
                  <div className="mt-4 pt-4 border-t border-border">
                    <div className="text-sm text-muted-foreground">
                      Evidence titled "{record.data.title}" has been permanently stored on the blockchain
                    </div>
                  </div>
                )}

                {record.eventType === 'permission_granted' && record.data && (
                  <div className="mt-4 pt-4 border-t border-border">
                    <div className="text-sm text-muted-foreground">
                      Access permission granted to {formatHash(record.data.requesterAddress || '')}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        ) : (
          <Card>
            <CardContent className="p-8 text-center">
              <Blocks className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Blockchain Records</h3>
              <p className="text-muted-foreground">
                Your blockchain transactions will appear here once you start uploading evidence.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
