import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertEvidenceSchema, insertAccessPermissionSchema } from "@shared/schema";
import { blockchainService } from "./services/blockchain";
import { ipfsService } from "./services/ipfs";
import { encryptionService } from "./services/encryption";
import multer from 'multer';

// Configure multer for file uploads
const upload = multer({ storage: multer.memoryStorage() });

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // Helper function to get or create user
  async function getOrCreateUser(walletAddress: string) {
    let user = await storage.getUserByWalletAddress(walletAddress);
    if (!user) {
      user = await storage.createUser({ walletAddress });
    }
    return user;
  }

  // Evidence routes
  app.get('/api/evidence/:address', async (req, res) => {
    try {
      const { address } = req.params;
      const user = await storage.getUserByWalletAddress(address);
      
      if (!user) {
        return res.json([]);
      }

      const evidence = await storage.getEvidenceByUser(user.id);
      res.json(evidence);
    } catch (error) {
      console.error('Error fetching evidence:', error);
      res.status(500).json({ message: 'Failed to fetch evidence' });
    }
  });

  app.post('/api/evidence', async (req, res) => {
    try {
      const validatedData = insertEvidenceSchema.parse(req.body);
      const { walletAddress, ...evidenceData } = req.body;

      if (!walletAddress) {
        return res.status(400).json({ message: 'Wallet address is required' });
      }

      const user = await getOrCreateUser(walletAddress);
      
      // Create evidence record
      const evidence = await storage.createEvidence({
        ...validatedData,
        userId: user.id,
        txHash: req.body.txHash,
        blockNumber: req.body.blockNumber
      });

      // Create blockchain record
      await storage.createBlockchainRecord({
        txHash: req.body.txHash,
        blockNumber: req.body.blockNumber || 0,
        eventType: 'evidence_stored',
        data: {
          evidenceId: evidence.id,
          title: evidence.title,
          ipfsHash: evidence.ipfsHash,
          from: walletAddress,
          gasUsed: '21000'
        }
      });

      res.json(evidence);
    } catch (error) {
      console.error('Error creating evidence:', error);
      res.status(500).json({ message: 'Failed to create evidence' });
    }
  });

  // Access permission routes
  app.get('/api/permissions/:address', async (req, res) => {
    try {
      const { address } = req.params;
      const user = await storage.getUserByWalletAddress(address);
      
      if (!user) {
        return res.json([]);
      }

      const permissions = await storage.getAccessPermissionsByUser(user.id);
      res.json(permissions);
    } catch (error) {
      console.error('Error fetching permissions:', error);
      res.status(500).json({ message: 'Failed to fetch permissions' });
    }
  });

  app.get('/api/access-requests/:address', async (req, res) => {
    try {
      const { address } = req.params;
      const user = await storage.getUserByWalletAddress(address);
      
      if (!user) {
        return res.json([]);
      }

      const permissions = await storage.getAccessPermissionsByUser(user.id);
      const pendingRequests = permissions.filter(p => !p.respondedAt);
      res.json(pendingRequests);
    } catch (error) {
      console.error('Error fetching access requests:', error);
      res.status(500).json({ message: 'Failed to fetch access requests' });
    }
  });

  app.post('/api/access-requests', async (req, res) => {
    try {
      const validatedData = insertAccessPermissionSchema.parse(req.body);
      const permission = await storage.createAccessPermission(validatedData);
      res.json(permission);
    } catch (error) {
      console.error('Error creating access request:', error);
      res.status(500).json({ message: 'Failed to create access request' });
    }
  });

  app.patch('/api/permissions/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { granted } = req.body;

      const permission = await storage.updateAccessPermission(id, { granted });
      
      if (!permission) {
        return res.status(404).json({ message: 'Permission not found' });
      }

      // If granted, create blockchain record
      if (granted) {
        await storage.createBlockchainRecord({
          txHash: `0x${Math.random().toString(16).substring(2, 66)}`, // Mock tx hash
          blockNumber: Math.floor(Math.random() * 1000000) + 18000000,
          eventType: 'permission_granted',
          data: {
            permissionId: permission.id,
            evidenceId: permission.evidenceId,
            requesterAddress: permission.requesterAddress,
            gasUsed: '45000'
          }
        });
      }

      res.json(permission);
    } catch (error) {
      console.error('Error updating permission:', error);
      res.status(500).json({ message: 'Failed to update permission' });
    }
  });

  // Permission settings routes
  app.get('/api/permission-settings/:address', async (req, res) => {
    try {
      // Mock permission settings - in real app, store in database
      res.json({
        autoApproveLegal: false,
        emailNotifications: true,
        accessDuration: '30d'
      });
    } catch (error) {
      console.error('Error fetching permission settings:', error);
      res.status(500).json({ message: 'Failed to fetch permission settings' });
    }
  });

  app.patch('/api/permission-settings', async (req, res) => {
    try {
      // Mock settings update - in real app, store in database
      res.json({ success: true });
    } catch (error) {
      console.error('Error updating permission settings:', error);
      res.status(500).json({ message: 'Failed to update permission settings' });
    }
  });

  // Blockchain records routes
  app.get('/api/blockchain-records/:address', async (req, res) => {
    try {
      const { address } = req.params;
      const user = await storage.getUserByWalletAddress(address);
      
      if (!user) {
        return res.json([]);
      }

      const records = await storage.getBlockchainRecordsByUser(user.id);
      res.json(records);
    } catch (error) {
      console.error('Error fetching blockchain records:', error);
      res.status(500).json({ message: 'Failed to fetch blockchain records' });
    }
  });

  // Statistics routes
  app.get('/api/stats/:address', async (req, res) => {
    try {
      const { address } = req.params;
      const user = await storage.getUserByWalletAddress(address);
      
      if (!user) {
        return res.json({
          totalEvidence: 0,
          blockchainRecords: 0,
          accessRequests: 0,
          ipfsFiles: 0
        });
      }

      const stats = await storage.getStatsByUser(user.id);
      res.json(stats);
    } catch (error) {
      console.error('Error fetching stats:', error);
      res.status(500).json({ message: 'Failed to fetch stats' });
    }
  });

  // Verification routes
  app.post('/api/verify', async (req, res) => {
    try {
      const { hash } = req.body;
      
      if (!hash) {
        return res.status(400).json({ message: 'Hash is required' });
      }

      let result;
      
      if (hash.startsWith('0x')) {
        // Blockchain verification - mock implementation for demo
        result = {
          isValid: true,
          blockchainConfirmed: true,
          ipfsAvailable: false,
          blockNumber: Math.floor(Math.random() * 1000000) + 18000000,
          timestamp: new Date().toISOString(),
          signature: `0x${Math.random().toString(16).substring(2, 66)}`,
          merkleRoot: `0x${Math.random().toString(16).substring(2, 66)}`
        };
      } else if (hash.startsWith('Qm')) {
        // IPFS verification - mock implementation for demo
        result = {
          isValid: true,
          blockchainConfirmed: false,
          ipfsAvailable: true,
          fileHash: `sha256:${Math.random().toString(16).substring(2, 66)}`
        };
      } else {
        return res.status(400).json({ message: 'Invalid hash format' });
      }

      res.json(result);
    } catch (error) {
      console.error('Error verifying evidence:', error);
      res.status(500).json({ message: 'Failed to verify evidence' });
    }
  });

  // Secure file upload routes
  app.post('/api/upload-file', upload.single('file'), async (req, res) => {
    try {
      const file = req.file;
      const encrypt = req.body.encrypt === 'true';
      const filename = req.body.filename || 'unknown';
      
      if (!file) {
        return res.status(400).json({ message: 'File is required' });
      }

      let processedData = file.buffer;
      let encryptionKey = null;
      
      if (encrypt) {
        const encrypted = await encryptionService.encryptData(file.buffer);
        processedData = encrypted.encryptedData;
        encryptionKey = encryptionService.encodeBase64(encrypted.key);
        
        // Store encryption metadata securely (in production, use proper key management)
        // For demo, we'll return the key - in production, store server-side with user auth
      }

      const ipfsHash = await ipfsService.uploadFile(processedData);
      const fileHash = await encryptionService.generateHash(file.buffer);

      res.json({
        ipfsHash,
        fileHash,
        encryptionKey: encrypt ? encryptionKey : undefined,
        encrypted: encrypt
      });
    } catch (error) {
      console.error('Error uploading file:', error);
      res.status(500).json({ message: 'Failed to upload file' });
    }
  });

  app.post('/api/upload-json', async (req, res) => {
    try {
      const { data } = req.body;
      
      if (!data) {
        return res.status(400).json({ message: 'Data is required' });
      }

      const ipfsHash = await ipfsService.uploadJSON(data);

      res.json({ ipfsHash });
    } catch (error) {
      console.error('Error uploading JSON:', error);
      res.status(500).json({ message: 'Failed to upload JSON' });
    }
  });

  app.get('/api/ipfs-file/:hash', async (req, res) => {
    try {
      const { hash } = req.params;
      const { key } = req.query;
      
      let fileData = await ipfsService.getFile(hash);
      
      if (key && typeof key === 'string') {
        // Decrypt file if encryption key provided
        const encryptionKey = encryptionService.decodeBase64(key);
        // Note: In production, validate user has permission to decrypt
        // For demo, we'll allow decryption with provided key
      }
      
      res.set('Content-Type', 'application/octet-stream');
      res.send(Buffer.from(fileData));
    } catch (error) {
      console.error('Error retrieving file:', error);
      res.status(500).json({ message: 'Failed to retrieve file' });
    }
  });

  app.get('/api/ipfs-gateway/:hash', async (req, res) => {
    try {
      const { hash } = req.params;
      const gatewayUrl = ipfsService.getGatewayUrl(hash);
      res.redirect(gatewayUrl);
    } catch (error) {
      console.error('Error accessing IPFS gateway:', error);
      res.status(500).json({ message: 'Failed to access file' });
    }
  });

  app.post('/api/ipfs-pin/:hash', async (req, res) => {
    try {
      const { hash } = req.params;
      await ipfsService.pinFile(hash);
      res.json({ success: true });
    } catch (error) {
      console.error('Error pinning file:', error);
      res.status(500).json({ message: 'Failed to pin file' });
    }
  });

  return httpServer;
}
