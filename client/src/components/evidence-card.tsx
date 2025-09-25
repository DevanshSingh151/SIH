import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, Image, FileText, Video, Music } from "lucide-react";
import { Evidence } from "@shared/schema";
import { format } from "date-fns";

interface EvidenceCardProps {
  evidence: Evidence & { 
    user?: { walletAddress: string };
  };
  onView?: (evidence: Evidence) => void;
}

export function EvidenceCard({ evidence, onView }: EvidenceCardProps) {
  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'screenshots':
        return <Image className="h-5 w-5 text-primary" />;
      case 'voice_recordings':
        return <Music className="h-5 w-5 text-red-600" />;
      case 'video_evidence':
        return <Video className="h-5 w-5 text-blue-600" />;
      default:
        return <FileText className="h-5 w-5 text-green-600" />;
    }
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const formatHash = (hash: string) => {
    return `${hash.slice(0, 10)}...${hash.slice(-10)}`;
  };

  return (
    <Card 
      className="hover:shadow-md transition-all duration-200 cursor-pointer"
      onClick={() => onView?.(evidence)}
      data-testid={`evidence-card-${evidence.id}`}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
              {getCategoryIcon(evidence.category)}
            </div>
            <div>
              <h4 className="font-medium" data-testid="evidence-title">{evidence.title}</h4>
              <p className="text-sm text-muted-foreground" data-testid="evidence-timestamp">
                {evidence.createdAt ? format(new Date(evidence.createdAt), 'MMM dd, yyyy HH:mm') : 'Unknown time'}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Badge variant="secondary" className="bg-accent/10 text-accent" data-testid="evidence-status">
              Verified
            </Badge>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                window.open(`https://etherscan.io/tx/${evidence.txHash}`, '_blank');
              }}
              data-testid="view-on-etherscan"
            >
              <ExternalLink className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {evidence.description && (
          <p className="text-sm text-muted-foreground mb-3" data-testid="evidence-description">
            {evidence.description}
          </p>
        )}

        <div className="space-y-2 text-xs text-muted-foreground">
          <div className="font-mono break-all" data-testid="evidence-tx-hash">
            TX: {formatHash(evidence.txHash)}
          </div>
          <div className="font-mono break-all" data-testid="evidence-ipfs-hash">
            IPFS: {formatHash(evidence.ipfsHash)}
          </div>
          {evidence.blockNumber && (
            <div data-testid="evidence-block-number">
              Block: {evidence.blockNumber.toLocaleString()}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
          <div className="text-xs text-muted-foreground">
            Category: <span className="capitalize">{evidence.category.replace('_', ' ')}</span>
          </div>
          {evidence.encrypted && (
            <Badge variant="outline" className="text-xs" data-testid="encryption-badge">
              🔒 Encrypted
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
