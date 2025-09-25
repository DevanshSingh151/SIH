import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { FileUpload } from '@/components/file-upload';
import { useWallet } from '@/hooks/use-wallet';
import { useBlockchain } from '@/hooks/use-blockchain';
import { ipfsService } from '@/lib/ipfs';
import { cryptoService } from '@/lib/crypto';
import { FileUploadSchema, EvidenceCategory } from '@shared/schema';
import { Shield, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

export default function Upload() {
  const { address, isConnected } = useWallet();
  const { storeEvidence, isLoading: blockchainLoading } = useBlockchain();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const form = useForm({
    resolver: zodResolver(FileUploadSchema),
    defaultValues: {
      title: '',
      description: '',
      category: 'screenshots' as const,
      files: [],
      encrypted: true,
      requirePermission: true,
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async (data: {
      title: string;
      description?: string;
      category: string;
      ipfsHash: string;
      fileHash: string;
      txHash: string;
      encrypted: boolean;
    }) => {
      return await apiRequest('POST', '/api/evidence', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/evidence'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      toast({
        title: 'Success',
        description: 'Evidence stored successfully on blockchain',
      });
      form.reset();
      setSelectedFiles([]);
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to store evidence',
        variant: 'destructive',
      });
    }
  });

  const onSubmit = async (data: any) => {
    if (!isConnected || !address) {
      toast({
        title: 'Error',
        description: 'Please connect your wallet first',
        variant: 'destructive',
      });
      return;
    }

    if (selectedFiles.length === 0) {
      toast({
        title: 'Error',
        description: 'Please select at least one file',
        variant: 'destructive',
      });
      return;
    }

    try {
      setIsUploading(true);

      // Process files using secure server-side IPFS
      const filePromises = selectedFiles.map(async (file) => {
        // Generate file hash locally for verification
        const localFileHash = await cryptoService.generateFileHash(file);
        
        // Upload to IPFS via secure server endpoint
        const uploadResult = await ipfsService.uploadFile(file, data.encrypted);
        
        return { 
          file, 
          localFileHash, 
          ipfsHash: uploadResult.ipfsHash,
          serverFileHash: uploadResult.fileHash,
          encryptionKey: uploadResult.encryptionKey
        };
      });

      const processedFiles = await Promise.all(filePromises);
      
      // Create metadata object
      const metadata = {
        title: data.title,
        description: data.description,
        category: data.category,
        files: processedFiles.map(f => ({
          name: f.file.name,
          size: f.file.size,
          type: f.file.type,
          localHash: f.localFileHash,
          serverHash: f.serverFileHash,
          ipfsHash: f.ipfsHash,
          encryptionKey: f.encryptionKey,
          encrypted: data.encrypted
        })),
        timestamp: Date.now(),
        owner: address,
        encrypted: data.encrypted,
        requirePermission: data.requirePermission,
      };

      // Upload metadata to IPFS
      const metadataHash = await ipfsService.uploadJSON(metadata);
      
      // Generate combined hash for blockchain using server hashes for consistency
      const combinedHash = await cryptoService.generateHash(
        JSON.stringify(processedFiles.map(f => f.serverFileHash).sort())
      );

      // Store on blockchain
      const txHash = await storeEvidence(metadataHash, combinedHash, data.title);

      // Store in database
      await uploadMutation.mutateAsync({
        title: data.title,
        description: data.description,
        category: data.category,
        ipfsHash: metadataHash,
        fileHash: combinedHash,
        txHash,
        encrypted: data.encrypted,
      });

    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to upload evidence',
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
    }
  };

  if (!isConnected) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <h2 className="text-xl font-semibold mb-2">Connect Your Wallet</h2>
            <p className="text-muted-foreground">
              Please connect your MetaMask wallet to upload evidence.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isLoading = isUploading || blockchainLoading || uploadMutation.isPending;

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Upload New Evidence</CardTitle>
            <p className="text-muted-foreground">
              Securely store your evidence on IPFS and Ethereum blockchain
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Title */}
              <div className="space-y-2">
                <Label htmlFor="title">Evidence Title *</Label>
                <Input
                  id="title"
                  placeholder="Enter a descriptive title for your evidence"
                  {...form.register('title')}
                  data-testid="evidence-title-input"
                />
                {form.formState.errors.title && (
                  <p className="text-sm text-destructive">{form.formState.errors.title.message}</p>
                )}
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Provide context and details about this evidence"
                  className="min-h-[100px]"
                  {...form.register('description')}
                  data-testid="evidence-description-input"
                />
              </div>

              {/* Category */}
              <div className="space-y-2">
                <Label>Evidence Category</Label>
                <Select
                  value={form.watch('category')}
                  onValueChange={(value) => form.setValue('category', value as any)}
                >
                  <SelectTrigger data-testid="evidence-category-select">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="text_messages">Text Messages</SelectItem>
                    <SelectItem value="screenshots">Screenshots</SelectItem>
                    <SelectItem value="voice_recordings">Voice Recordings</SelectItem>
                    <SelectItem value="video_evidence">Video Evidence</SelectItem>
                    <SelectItem value="email_communications">Email Communications</SelectItem>
                    <SelectItem value="social_media_posts">Social Media Posts</SelectItem>
                    <SelectItem value="other_digital_evidence">Other Digital Evidence</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* File Upload */}
              <div className="space-y-2">
                <Label>Files *</Label>
                <FileUpload
                  onFilesSelect={setSelectedFiles}
                  maxFiles={5}
                  data-testid="file-upload-component"
                />
              </div>

              {/* Security Settings */}
              <Card className="bg-muted/50">
                <CardContent className="pt-6">
                  <h4 className="font-medium mb-4">Security Settings</h4>
                  <div className="space-y-4">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="encrypt-files"
                        checked={form.watch('encrypted')}
                        onCheckedChange={(checked) => form.setValue('encrypted', !!checked)}
                        data-testid="encrypt-files-checkbox"
                      />
                      <Label htmlFor="encrypt-files" className="text-sm">
                        Encrypt files before IPFS storage
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="require-permission"
                        checked={form.watch('requirePermission')}
                        onCheckedChange={(checked) => form.setValue('requirePermission', !!checked)}
                        data-testid="require-permission-checkbox"
                      />
                      <Label htmlFor="require-permission" className="text-sm">
                        Require your permission for access requests
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox id="immutable-record" checked disabled />
                      <Label htmlFor="immutable-record" className="text-sm text-muted-foreground">
                        Create immutable blockchain record (required)
                      </Label>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Submit Button */}
              <Button
                type="submit"
                className="w-full py-6 text-base"
                disabled={isLoading || selectedFiles.length === 0}
                data-testid="submit-evidence-btn"
              >
                {isLoading && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
                <Shield className="mr-2 h-5 w-5" />
                {isLoading ? 'Storing Evidence...' : 'Securely Store Evidence on Blockchain'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
