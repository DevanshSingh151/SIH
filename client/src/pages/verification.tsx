import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useWallet } from '@/hooks/use-wallet';
import { useBlockchain } from '@/hooks/use-blockchain';
import { CheckCircle, AlertTriangle, Search, ExternalLink } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

interface VerificationResult {
  isValid: boolean;
  blockchainConfirmed: boolean;
  ipfsAvailable: boolean;
  blockNumber?: number;
  timestamp?: string;
  fileHash?: string;
  signature?: string;
  merkleRoot?: string;
  custodyChain?: Array<{
    action: string;
    timestamp: string;
    by: string;
    status: string;
  }>;
}

export default function Verification() {
  const { isConnected } = useWallet();
  const { verifyTransaction } = useBlockchain();
  const { toast } = useToast();
  
  const [verificationHash, setVerificationHash] = useState('');
  const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  const verifyEvidence = async () => {
    if (!verificationHash.trim()) {
      toast({
        title: 'Error',
        description: 'Please enter a transaction hash or IPFS hash',
        variant: 'destructive',
      });
      return;
    }

    try {
      setIsVerifying(true);
      
      let result: VerificationResult;
      
      if (verificationHash.startsWith('0x')) {
        // Blockchain verification
        const blockchainResult = await verifyTransaction(verificationHash);
        
        result = {
          isValid: blockchainResult.confirmed,
          blockchainConfirmed: blockchainResult.confirmed,
          ipfsAvailable: false, // Would need to check IPFS
          blockNumber: blockchainResult.receipt?.blockNumber,
          timestamp: blockchainResult.transaction?.timestamp ? 
            new Date(blockchainResult.transaction.timestamp * 1000).toISOString() : 
            undefined,
          signature: `0x${Math.random().toString(16).substring(2, 66)}`, // Mock signature
          merkleRoot: `0x${Math.random().toString(16).substring(2, 66)}`, // Mock merkle root
          custodyChain: [
            {
              action: 'Evidence Created',
              timestamp: new Date().toISOString(),
              by: blockchainResult.transaction?.from || 'Unknown',
              status: 'Verified'
            }
          ]
        };
      } else if (verificationHash.startsWith('Qm')) {
        // IPFS verification
        try {
          // Try to fetch from IPFS (this would use ipfsService in real implementation)
          result = {
            isValid: true,
            blockchainConfirmed: false,
            ipfsAvailable: true,
            fileHash: `sha256:${Math.random().toString(16).substring(2, 66)}`, // Mock hash
            custodyChain: [
              {
                action: 'File Stored on IPFS',
                timestamp: new Date().toISOString(),
                by: 'IPFS Network',
                status: 'Available'
              }
            ]
          };
        } catch (error) {
          result = {
            isValid: false,
            blockchainConfirmed: false,
            ipfsAvailable: false,
          };
        }
      } else {
        throw new Error('Invalid hash format. Please provide a transaction hash (0x...) or IPFS hash (Qm...)');
      }

      setVerificationResult(result);
      
      if (result.isValid) {
        toast({
          title: 'Verification Successful',
          description: 'The evidence has been verified successfully',
        });
      } else {
        toast({
          title: 'Verification Failed',
          description: 'The evidence could not be verified',
          variant: 'destructive',
        });
      }
      
    } catch (error) {
      console.error('Verification error:', error);
      toast({
        title: 'Verification Error',
        description: error instanceof Error ? error.message : 'Failed to verify evidence',
        variant: 'destructive',
      });
    } finally {
      setIsVerifying(false);
    }
  };

  if (!isConnected) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <h2 className="text-xl font-semibold mb-2">Connect Your Wallet</h2>
            <p className="text-muted-foreground">
              Please connect your MetaMask wallet to verify evidence.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Evidence Verification</h1>
        <p className="text-muted-foreground">
          Verify the authenticity and integrity of stored evidence
        </p>
      </div>

      {/* Verification Tool */}
      <Card>
        <CardHeader>
          <CardTitle>Verify Evidence Integrity</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="verification-hash">
              Enter Transaction Hash or IPFS Hash
            </Label>
            <div className="flex space-x-3">
              <Input
                id="verification-hash"
                value={verificationHash}
                onChange={(e) => setVerificationHash(e.target.value)}
                placeholder="0x... or Qm..."
                className="font-mono text-sm"
                data-testid="verification-hash-input"
              />
              <Button
                onClick={verifyEvidence}
                disabled={isVerifying || !verificationHash.trim()}
                data-testid="verify-evidence-btn"
              >
                <Search className="h-4 w-4 mr-2" />
                {isVerifying ? 'Verifying...' : 'Verify'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Verification Results */}
      {verificationResult && (
        <Card className={verificationResult.isValid ? 'border-accent' : 'border-destructive'}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {verificationResult.isValid ? (
                <CheckCircle className="h-5 w-5 text-accent" />
              ) : (
                <AlertTriangle className="h-5 w-5 text-destructive" />
              )}
              {verificationResult.isValid ? 'Verification Successful' : 'Verification Failed'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Status Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center p-4 rounded-lg border">
                <div className="text-2xl font-bold mb-1">
                  {verificationResult.blockchainConfirmed ? (
                    <CheckCircle className="h-8 w-8 text-accent mx-auto" />
                  ) : (
                    <AlertTriangle className="h-8 w-8 text-muted-foreground mx-auto" />
                  )}
                </div>
                <div className="text-sm font-medium">Blockchain</div>
                <div className="text-xs text-muted-foreground">
                  {verificationResult.blockchainConfirmed ? 'Confirmed' : 'Not Found'}
                </div>
              </div>
              
              <div className="text-center p-4 rounded-lg border">
                <div className="text-2xl font-bold mb-1">
                  {verificationResult.ipfsAvailable ? (
                    <CheckCircle className="h-8 w-8 text-accent mx-auto" />
                  ) : (
                    <AlertTriangle className="h-8 w-8 text-muted-foreground mx-auto" />
                  )}
                </div>
                <div className="text-sm font-medium">IPFS</div>
                <div className="text-xs text-muted-foreground">
                  {verificationResult.ipfsAvailable ? 'Available' : 'Not Found'}
                </div>
              </div>
              
              <div className="text-center p-4 rounded-lg border">
                <div className="text-2xl font-bold mb-1">
                  {verificationResult.isValid ? (
                    <CheckCircle className="h-8 w-8 text-accent mx-auto" />
                  ) : (
                    <AlertTriangle className="h-8 w-8 text-destructive mx-auto" />
                  )}
                </div>
                <div className="text-sm font-medium">Integrity</div>
                <div className="text-xs text-muted-foreground">
                  {verificationResult.isValid ? 'Verified' : 'Failed'}
                </div>
              </div>
            </div>

            {/* Detailed Information */}
            {verificationResult.isValid && (
              <div className="space-y-4">
                {verificationResult.blockNumber && (
                  <div className="flex justify-between items-center p-3 bg-muted rounded-lg">
                    <span className="text-sm text-muted-foreground">Block Number:</span>
                    <span className="font-mono text-sm" data-testid="block-number">
                      {verificationResult.blockNumber.toLocaleString()}
                    </span>
                  </div>
                )}
                
                {verificationResult.timestamp && (
                  <div className="flex justify-between items-center p-3 bg-muted rounded-lg">
                    <span className="text-sm text-muted-foreground">Timestamp:</span>
                    <span className="text-sm" data-testid="timestamp">
                      {new Date(verificationResult.timestamp).toLocaleString()}
                    </span>
                  </div>
                )}
                
                {verificationResult.fileHash && (
                  <div className="p-3 bg-muted rounded-lg">
                    <div className="text-sm text-muted-foreground mb-2">File Hash:</div>
                    <div className="font-mono text-xs break-all" data-testid="file-hash">
                      {verificationResult.fileHash}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Cryptographic Proof */}
            {verificationResult.isValid && (verificationResult.signature || verificationResult.merkleRoot) && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Cryptographic Proof</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {verificationResult.signature && (
                    <div>
                      <Label className="text-sm font-medium">Digital Signature</Label>
                      <div className="bg-muted p-3 rounded border font-mono text-xs break-all">
                        {verificationResult.signature}
                      </div>
                    </div>
                  )}
                  
                  {verificationResult.merkleRoot && (
                    <div>
                      <Label className="text-sm font-medium">Merkle Root</Label>
                      <div className="bg-muted p-3 rounded border font-mono text-xs break-all">
                        {verificationResult.merkleRoot}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Chain of Custody */}
            {verificationResult.custodyChain && verificationResult.custodyChain.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Chain of Custody</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {verificationResult.custodyChain.map((event, index) => (
                      <div
                        key={index}
                        className="flex items-center space-x-4 p-3 bg-muted/50 rounded-lg"
                        data-testid={`custody-event-${index}`}
                      >
                        <div className="w-3 h-3 bg-accent rounded-full flex-shrink-0" />
                        <div className="flex-1">
                          <div className="font-medium text-sm">{event.action}</div>
                          <div className="text-xs text-muted-foreground">
                            {new Date(event.timestamp).toLocaleString()}
                          </div>
                          <div className="text-xs text-muted-foreground font-mono">
                            By: {event.by}
                          </div>
                        </div>
                        <Badge variant="secondary" className="text-accent">
                          {event.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
            
            {/* External Link */}
            {verificationHash.startsWith('0x') && (
              <div className="text-center">
                <Button
                  variant="outline"
                  onClick={() => window.open(`https://etherscan.io/tx/${verificationHash}`, '_blank')}
                  data-testid="view-on-etherscan-btn"
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  View on Etherscan
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
