import { 
  type User, 
  type InsertUser, 
  type Evidence, 
  type InsertEvidence,
  type AccessPermission,
  type InsertAccessPermission,
  type BlockchainRecord
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByWalletAddress(walletAddress: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Evidence methods
  getEvidence(id: string): Promise<Evidence | undefined>;
  getEvidenceByUser(userId: string): Promise<Evidence[]>;
  createEvidence(evidence: InsertEvidence & { userId: string; txHash: string; blockNumber?: number }): Promise<Evidence>;
  updateEvidence(id: string, updates: Partial<Evidence>): Promise<Evidence | undefined>;

  // Access Permission methods
  getAccessPermission(id: string): Promise<AccessPermission | undefined>;
  getAccessPermissionsByEvidence(evidenceId: string): Promise<AccessPermission[]>;
  getAccessPermissionsByUser(userId: string): Promise<AccessPermission[]>;
  createAccessPermission(permission: InsertAccessPermission): Promise<AccessPermission>;
  updateAccessPermission(id: string, updates: Partial<AccessPermission>): Promise<AccessPermission | undefined>;

  // Blockchain Record methods
  getBlockchainRecord(id: string): Promise<BlockchainRecord | undefined>;
  getBlockchainRecordByTxHash(txHash: string): Promise<BlockchainRecord | undefined>;
  getBlockchainRecordsByUser(userId: string): Promise<BlockchainRecord[]>;
  createBlockchainRecord(record: Omit<BlockchainRecord, 'id' | 'createdAt'>): Promise<BlockchainRecord>;

  // Stats methods
  getStatsByUser(userId: string): Promise<{
    totalEvidence: number;
    blockchainRecords: number;
    accessRequests: number;
    ipfsFiles: number;
  }>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private evidence: Map<string, Evidence> = new Map();
  private accessPermissions: Map<string, AccessPermission> = new Map();
  private blockchainRecords: Map<string, BlockchainRecord> = new Map();

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByWalletAddress(walletAddress: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.walletAddress.toLowerCase() === walletAddress.toLowerCase()
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id,
      createdAt: new Date()
    };
    this.users.set(id, user);
    return user;
  }

  async getEvidence(id: string): Promise<Evidence | undefined> {
    return this.evidence.get(id);
  }

  async getEvidenceByUser(userId: string): Promise<Evidence[]> {
    return Array.from(this.evidence.values())
      .filter(evidence => evidence.userId === userId)
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async createEvidence(evidenceData: InsertEvidence & { userId: string; txHash: string; blockNumber?: number }): Promise<Evidence> {
    const id = randomUUID();
    const evidence: Evidence = {
      ...evidenceData,
      id,
      description: evidenceData.description || null,
      blockNumber: evidenceData.blockNumber || null,
      encrypted: evidenceData.encrypted || null,
      createdAt: new Date()
    };
    this.evidence.set(id, evidence);
    return evidence;
  }

  async updateEvidence(id: string, updates: Partial<Evidence>): Promise<Evidence | undefined> {
    const evidence = this.evidence.get(id);
    if (!evidence) return undefined;

    const updatedEvidence = { ...evidence, ...updates };
    this.evidence.set(id, updatedEvidence);
    return updatedEvidence;
  }

  async getAccessPermission(id: string): Promise<AccessPermission | undefined> {
    return this.accessPermissions.get(id);
  }

  async getAccessPermissionsByEvidence(evidenceId: string): Promise<AccessPermission[]> {
    return Array.from(this.accessPermissions.values())
      .filter(permission => permission.evidenceId === evidenceId);
  }

  async getAccessPermissionsByUser(userId: string): Promise<AccessPermission[]> {
    // Get all evidence for this user first
    const userEvidence = await this.getEvidenceByUser(userId);
    const evidenceIds = userEvidence.map(e => e.id);
    
    return Array.from(this.accessPermissions.values())
      .filter(permission => evidenceIds.includes(permission.evidenceId))
      .sort((a, b) => (b.requestedAt?.getTime() || 0) - (a.requestedAt?.getTime() || 0));
  }

  async createAccessPermission(insertPermission: InsertAccessPermission): Promise<AccessPermission> {
    const id = randomUUID();
    const permission: AccessPermission = {
      ...insertPermission,
      id,
      purpose: insertPermission.purpose || null,
      granted: false,
      requestedAt: new Date(),
      respondedAt: null,
      expiresAt: null
    };
    this.accessPermissions.set(id, permission);
    return permission;
  }

  async updateAccessPermission(id: string, updates: Partial<AccessPermission>): Promise<AccessPermission | undefined> {
    const permission = this.accessPermissions.get(id);
    if (!permission) return undefined;

    const updatedPermission = { 
      ...permission, 
      ...updates,
      respondedAt: updates.granted !== undefined ? new Date() : permission.respondedAt
    };
    this.accessPermissions.set(id, updatedPermission);
    return updatedPermission;
  }

  async getBlockchainRecord(id: string): Promise<BlockchainRecord | undefined> {
    return this.blockchainRecords.get(id);
  }

  async getBlockchainRecordByTxHash(txHash: string): Promise<BlockchainRecord | undefined> {
    return Array.from(this.blockchainRecords.values())
      .find(record => record.txHash === txHash);
  }

  async getBlockchainRecordsByUser(userId: string): Promise<BlockchainRecord[]> {
    // Get user evidence to link blockchain records
    const userEvidence = await this.getEvidenceByUser(userId);
    const txHashes = userEvidence.map(e => e.txHash);
    
    return Array.from(this.blockchainRecords.values())
      .filter(record => txHashes.includes(record.txHash))
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async createBlockchainRecord(recordData: Omit<BlockchainRecord, 'id' | 'createdAt'>): Promise<BlockchainRecord> {
    const id = randomUUID();
    const record: BlockchainRecord = {
      ...recordData,
      id,
      createdAt: new Date()
    };
    this.blockchainRecords.set(id, record);
    return record;
  }

  async getStatsByUser(userId: string): Promise<{
    totalEvidence: number;
    blockchainRecords: number;
    accessRequests: number;
    ipfsFiles: number;
  }> {
    const evidence = await this.getEvidenceByUser(userId);
    const accessRequests = await this.getAccessPermissionsByUser(userId);
    const blockchainRecords = await this.getBlockchainRecordsByUser(userId);
    
    return {
      totalEvidence: evidence.length,
      blockchainRecords: blockchainRecords.length,
      accessRequests: accessRequests.filter(req => !req.respondedAt).length,
      ipfsFiles: evidence.length // Each evidence has an IPFS file
    };
  }
}

export const storage = new MemStorage();
