import { create, IPFSHTTPClient } from 'ipfs-http-client';

export interface FileVerification {
  exists: boolean;
  hash?: string;
  size?: number;
}

class IPFSService {
  private client: IPFSHTTPClient | null = null;

  constructor() {
    const ipfsHost = process.env.IPFS_HOST || 'ipfs.infura.io';
    const ipfsPort = parseInt(process.env.IPFS_PORT || '5001');
    const ipfsProtocol = process.env.IPFS_PROTOCOL || 'https';
    const ipfsProjectId = process.env.IPFS_PROJECT_ID;
    const ipfsProjectSecret = process.env.IPFS_PROJECT_SECRET;

    if (ipfsProjectId && ipfsProjectSecret) {
      this.client = create({
        host: ipfsHost,
        port: ipfsPort,
        protocol: ipfsProtocol,
        headers: {
          authorization: `Basic ${Buffer.from(`${ipfsProjectId}:${ipfsProjectSecret}`).toString('base64')}`
        }
      });
    }
  }

  async uploadFile(fileData: Buffer | Uint8Array): Promise<string> {
    if (!this.client) {
      throw new Error('IPFS client not configured');
    }

    try {
      const result = await this.client.add(fileData, {
        pin: true,
        progress: (prog) => console.log(`IPFS upload progress: ${prog}`)
      });

      return result.cid.toString();
    } catch (error) {
      console.error('IPFS upload error:', error);
      throw new Error('Failed to upload file to IPFS');
    }
  }

  async uploadJSON(data: any): Promise<string> {
    if (!this.client) {
      throw new Error('IPFS client not configured');
    }

    try {
      const jsonData = JSON.stringify(data);
      const result = await this.client.add(jsonData, { pin: true });
      return result.cid.toString();
    } catch (error) {
      console.error('IPFS JSON upload error:', error);
      throw new Error('Failed to upload JSON to IPFS');
    }
  }

  async getFile(hash: string): Promise<Uint8Array> {
    if (!this.client) {
      throw new Error('IPFS client not configured');
    }

    try {
      const chunks = [];
      for await (const chunk of this.client.cat(hash)) {
        chunks.push(chunk);
      }
      
      const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
      const result = new Uint8Array(totalLength);
      let offset = 0;
      
      for (const chunk of chunks) {
        result.set(chunk, offset);
        offset += chunk.length;
      }
      
      return result;
    } catch (error) {
      console.error('IPFS get file error:', error);
      throw new Error('Failed to retrieve file from IPFS');
    }
  }

  async getJSON(hash: string): Promise<any> {
    try {
      const data = await this.getFile(hash);
      const text = new TextDecoder().decode(data);
      return JSON.parse(text);
    } catch (error) {
      console.error('IPFS get JSON error:', error);
      throw new Error('Failed to retrieve JSON from IPFS');
    }
  }

  async verifyFile(hash: string): Promise<FileVerification> {
    if (!this.client) {
      throw new Error('IPFS client not configured');
    }

    try {
      // Try to get file stats
      const stat = await this.client.files.stat(`/ipfs/${hash}`);
      
      return {
        exists: true,
        hash: hash,
        size: stat.size
      };
    } catch (error) {
      // File doesn't exist or other error
      return {
        exists: false
      };
    }
  }

  async pinFile(hash: string): Promise<void> {
    if (!this.client) {
      throw new Error('IPFS client not configured');
    }

    try {
      await this.client.pin.add(hash);
    } catch (error) {
      console.error('IPFS pin error:', error);
      throw new Error('Failed to pin file');
    }
  }

  async unpinFile(hash: string): Promise<void> {
    if (!this.client) {
      throw new Error('IPFS client not configured');
    }

    try {
      await this.client.pin.rm(hash);
    } catch (error) {
      console.error('IPFS unpin error:', error);
      throw new Error('Failed to unpin file');
    }
  }

  getGatewayUrl(hash: string): string {
    const gateway = process.env.IPFS_GATEWAY || 'https://ipfs.infura.io/ipfs';
    return `${gateway}/${hash}`;
  }

  isValidIPFSHash(hash: string): boolean {
    // Basic IPFS hash validation (CID v0 and v1)
    return /^Qm[1-9A-HJ-NP-Za-km-z]{44,}$/.test(hash) || 
           /^b[A-Za-z2-7]{58,}$/.test(hash) ||
           /^z[1-9A-HJ-NP-Za-km-z]{48,}$/.test(hash);
  }
}

export const ipfsService = new IPFSService();
