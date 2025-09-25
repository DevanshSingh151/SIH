import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EvidenceCard } from "@/components/evidence-card";
import { useWallet } from "@/hooks/use-wallet";
import { Evidence, AccessPermission } from "@shared/schema";
import { 
  FileText, 
  Blocks, 
  UserCheck, 
  Cloud,
  CheckCircle,
  XCircle
} from "lucide-react";

export default function Dashboard() {
  const { address, isConnected } = useWallet();

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['/api/stats', address],
    enabled: isConnected && !!address,
  });

  const { data: recentEvidence, isLoading: evidenceLoading } = useQuery<Evidence[]>({
    queryKey: ['/api/evidence', address],
    enabled: isConnected && !!address,
  });

  const { data: accessRequests, isLoading: requestsLoading } = useQuery<AccessPermission[]>({
    queryKey: ['/api/access-requests', address],
    enabled: isConnected && !!address,
  });

  const handleApproveRequest = async (requestId: string) => {
    try {
      // TODO: Implement approval logic
      console.log('Approving request:', requestId);
    } catch (error) {
      console.error('Error approving request:', error);
    }
  };

  const handleDenyRequest = async (requestId: string) => {
    try {
      // TODO: Implement denial logic
      console.log('Denying request:', requestId);
    } catch (error) {
      console.error('Error denying request:', error);
    }
  };

  if (!isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <h2 className="text-xl font-semibold mb-2">Connect Your Wallet</h2>
            <p className="text-muted-foreground">
              Please connect your MetaMask wallet to access your evidence dashboard.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Evidence Dashboard</h1>
        <p className="text-muted-foreground">Secure, immutable evidence storage on blockchain</p>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-muted-foreground">Total Evidence</h3>
              <FileText className="h-5 w-5 text-primary" />
            </div>
            <div className="text-2xl font-bold" data-testid="total-evidence">
              {statsLoading ? '...' : stats?.totalEvidence || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-muted-foreground">Blockchain Records</h3>
              <Blocks className="h-5 w-5 text-accent" />
            </div>
            <div className="text-2xl font-bold text-accent" data-testid="blockchain-records">
              {statsLoading ? '...' : stats?.blockchainRecords || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-muted-foreground">Access Requests</h3>
              <UserCheck className="h-5 w-5 text-amber-500" />
            </div>
            <div className="text-2xl font-bold text-amber-500" data-testid="access-requests">
              {requestsLoading ? '...' : accessRequests?.length || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-muted-foreground">IPFS Files</h3>
              <Cloud className="h-5 w-5 text-blue-500" />
            </div>
            <div className="text-2xl font-bold text-blue-500" data-testid="ipfs-files">
              {statsLoading ? '...' : stats?.ipfsFiles || 0}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Evidence */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Evidence</CardTitle>
        </CardHeader>
        <CardContent>
          {evidenceLoading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="animate-pulse bg-muted rounded-lg h-24" />
              ))}
            </div>
          ) : recentEvidence && recentEvidence.length > 0 ? (
            <div className="space-y-4">
              {recentEvidence.slice(0, 5).map((evidence) => (
                <EvidenceCard key={evidence.id} evidence={evidence} />
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No evidence uploaded yet. Start by uploading your first piece of evidence.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pending Access Requests */}
      {accessRequests && accessRequests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Pending Access Requests</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {accessRequests
                .filter(request => !request.granted && !request.respondedAt)
                .map((request) => (
                <Card key={request.id} className="border-amber-200 bg-amber-50/50">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                          <UserCheck className="h-5 w-5 text-amber-600" />
                        </div>
                        <div>
                          <h4 className="font-medium" data-testid="request-address">
                            {request.requesterAddress.slice(0, 6)}...{request.requesterAddress.slice(-4)}
                          </h4>
                          <p className="text-sm text-muted-foreground" data-testid="request-purpose">
                            {request.purpose || 'No purpose provided'}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Requested {request.requestedAt ? new Date(request.requestedAt).toLocaleDateString() : 'Unknown'}
                          </p>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <Button
                          size="sm"
                          onClick={() => handleApproveRequest(request.id)}
                          data-testid={`approve-request-${request.id}`}
                        >
                          <CheckCircle className="h-4 w-4 mr-1" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDenyRequest(request.id)}
                          data-testid={`deny-request-${request.id}`}
                        >
                          <XCircle className="h-4 w-4 mr-1" />
                          Deny
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
