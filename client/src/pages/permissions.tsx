import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useWallet } from "@/hooks/use-wallet";
import { useBlockchain } from "@/hooks/use-blockchain";
import { AccessPermission } from "@shared/schema";
import { User, Clock, CheckCircle, XCircle, Settings } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { format } from "date-fns";

export default function Permissions() {
  const { address, isConnected } = useWallet();
  const { grantAccess, isLoading: blockchainLoading } = useBlockchain();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: permissions, isLoading } = useQuery<AccessPermission[]>({
    queryKey: ['/api/permissions', address],
    enabled: isConnected && !!address,
  });

  const { data: settings } = useQuery({
    queryKey: ['/api/permission-settings', address],
    enabled: isConnected && !!address,
  });

  const updatePermissionMutation = useMutation({
    mutationFn: async ({ requestId, granted }: { requestId: string; granted: boolean }) => {
      return await apiRequest('PATCH', `/api/permissions/${requestId}`, { granted });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/permissions'] });
      queryClient.invalidateQueries({ queryKey: ['/api/access-requests'] });
    }
  });

  const updateSettingsMutation = useMutation({
    mutationFn: async (newSettings: any) => {
      return await apiRequest('PATCH', '/api/permission-settings', newSettings);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/permission-settings'] });
      toast({
        title: 'Settings Updated',
        description: 'Permission settings have been saved successfully',
      });
    }
  });

  const handleApproveRequest = async (request: AccessPermission) => {
    try {
      // Grant access on blockchain if needed
      if (request.evidenceId) {
        await grantAccess(parseInt(request.evidenceId), request.requesterAddress);
      }
      
      // Update permission in database
      await updatePermissionMutation.mutateAsync({
        requestId: request.id,
        granted: true
      });

      toast({
        title: 'Access Approved',
        description: 'The requester now has access to the evidence',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to approve access',
        variant: 'destructive',
      });
    }
  };

  const handleDenyRequest = async (request: AccessPermission) => {
    try {
      await updatePermissionMutation.mutateAsync({
        requestId: request.id,
        granted: false
      });

      toast({
        title: 'Access Denied',
        description: 'The access request has been denied',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to deny access',
        variant: 'destructive',
      });
    }
  };

  const revokeAccess = async (permissionId: string) => {
    try {
      await updatePermissionMutation.mutateAsync({
        requestId: permissionId,
        granted: false
      });

      toast({
        title: 'Access Revoked',
        description: 'Access has been revoked successfully',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to revoke access',
        variant: 'destructive',
      });
    }
  };

  if (!isConnected) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <h2 className="text-xl font-semibold mb-2">Connect Your Wallet</h2>
            <p className="text-muted-foreground">
              Please connect your MetaMask wallet to manage permissions.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const authorizedUsers = permissions?.filter(p => p.granted && p.respondedAt) || [];
  const pendingRequests = permissions?.filter(p => !p.respondedAt) || [];

  return (
    <div className="p-6 space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Access Control & Permissions</h1>
        <p className="text-muted-foreground">Manage who can access your evidence</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Authorized Access */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-accent" />
              Authorized Access
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="animate-pulse bg-muted rounded-lg h-16" />
                ))}
              </div>
            ) : authorizedUsers.length > 0 ? (
              <div className="space-y-3">
                {authorizedUsers.map((permission) => (
                  <div
                    key={permission.id}
                    className="flex items-center justify-between p-3 bg-accent/10 border border-accent/20 rounded-lg"
                    data-testid={`authorized-user-${permission.id}`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-accent/20 rounded-full flex items-center justify-center">
                        <User className="h-4 w-4 text-accent" />
                      </div>
                      <div>
                        <div className="font-medium text-sm">
                          {permission.requesterAddress.slice(0, 6)}...{permission.requesterAddress.slice(-4)}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {permission.purpose || 'No purpose provided'}
                        </div>
                        {permission.respondedAt && (
                          <div className="text-xs text-muted-foreground">
                            Granted {format(new Date(permission.respondedAt), 'MMM dd, yyyy')}
                          </div>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => revokeAccess(permission.id)}
                      data-testid={`revoke-access-${permission.id}`}
                    >
                      Revoke
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No authorized users yet
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pending Requests */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-amber-500" />
              Pending Requests
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[...Array(2)].map((_, i) => (
                  <div key={i} className="animate-pulse bg-muted rounded-lg h-20" />
                ))}
              </div>
            ) : pendingRequests.length > 0 ? (
              <div className="space-y-3">
                {pendingRequests.map((request) => (
                  <div
                    key={request.id}
                    className="p-3 bg-amber-50 border border-amber-200 rounded-lg"
                    data-testid={`pending-request-${request.id}`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-amber-100 rounded-full flex items-center justify-center">
                          <Clock className="h-4 w-4 text-amber-600" />
                        </div>
                        <div>
                          <div className="font-medium text-sm">
                            {request.requesterAddress.slice(0, 6)}...{request.requesterAddress.slice(-4)}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {request.purpose || 'No purpose provided'}
                          </div>
                          {request.requestedAt && (
                            <div className="text-xs text-muted-foreground">
                              Requested {format(new Date(request.requestedAt), 'MMM dd, yyyy')}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        size="sm"
                        onClick={() => handleApproveRequest(request)}
                        disabled={updatePermissionMutation.isPending || blockchainLoading}
                        data-testid={`approve-request-${request.id}`}
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDenyRequest(request)}
                        disabled={updatePermissionMutation.isPending}
                        data-testid={`deny-request-${request.id}`}
                      >
                        <XCircle className="h-4 w-4 mr-1" />
                        Deny
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No pending requests
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Permission Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Default Access Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg border border-border">
            <div>
              <div className="font-medium">Automatic Approval for Legal Authorities</div>
              <div className="text-sm text-muted-foreground">
                Verified legal entities can access evidence without manual approval
              </div>
            </div>
            <Switch
              checked={settings?.autoApproveLegal || false}
              onCheckedChange={(checked) => 
                updateSettingsMutation.mutate({ autoApproveLegal: checked })
              }
              data-testid="auto-approve-legal-switch"
            />
          </div>

          <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg border border-border">
            <div>
              <div className="font-medium">Email Notifications for Access Requests</div>
              <div className="text-sm text-muted-foreground">
                Get notified when someone requests access to your evidence
              </div>
            </div>
            <Switch
              checked={settings?.emailNotifications !== false}
              onCheckedChange={(checked) => 
                updateSettingsMutation.mutate({ emailNotifications: checked })
              }
              data-testid="email-notifications-switch"
            />
          </div>

          <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg border border-border">
            <div>
              <div className="font-medium">Time-Limited Access</div>
              <div className="text-sm text-muted-foreground">
                Automatically revoke access after specified time period
              </div>
            </div>
            <Select
              value={settings?.accessDuration || '30d'}
              onValueChange={(value) => 
                updateSettingsMutation.mutate({ accessDuration: value })
              }
            >
              <SelectTrigger className="w-32" data-testid="access-duration-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="24h">24 Hours</SelectItem>
                <SelectItem value="7d">7 Days</SelectItem>
                <SelectItem value="30d">30 Days</SelectItem>
                <SelectItem value="permanent">Permanent</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
