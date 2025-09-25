// Client-side IPFS service - now uses server-side endpoints for security
export class IPFSService {
  private baseUrl: string;

  constructor() {
    // Use server endpoints instead of direct IPFS access to protect credentials
    this.baseUrl = '/api';
  }

  async uploadFile(file: File, encrypt: boolean = true): Promise<{ ipfsHash: string; fileHash: string; encryptionKey?: string }> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('encrypt', encrypt.toString());
      formData.append('filename', file.name);
      
      const response = await fetch(`${this.baseUrl}/upload-file`, {
        method: 'POST',
        body: formData
      });
      
      if (!response.ok) {
        throw new Error(`Upload failed: ${response.statusText}`);
      }
      
      const result = await response.json();
      return {
        ipfsHash: result.ipfsHash,
        fileHash: result.fileHash,
        encryptionKey: result.encryptionKey // Server provides secure key storage
      };
    } catch (error) {
      console.error('IPFS upload error:', error);
      throw new Error('Failed to upload file to IPFS');
    }
  }

  async uploadJSON(data: any): Promise<string> {
    try {
      const response = await fetch(`${this.baseUrl}/upload-json`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ data })
      });
      
      if (!response.ok) {
        throw new Error(`JSON upload failed: ${response.statusText}`);
      }
      
      const result = await response.json();
      return result.ipfsHash;
    } catch (error) {
      console.error('IPFS JSON upload error:', error);
      throw new Error('Failed to upload JSON to IPFS');
    }
  }

  async getFile(hash: string, encryptionKey?: string): Promise<{ data: Uint8Array; decrypted: boolean }> {
    try {
      const url = new URL(`${this.baseUrl}/ipfs-file/${hash}`, window.location.origin);
      if (encryptionKey) {
        url.searchParams.set('key', encryptionKey);
      }
      
      const response = await fetch(url.toString());
      
      if (!response.ok) {
        throw new Error(`Failed to retrieve file: ${response.statusText}`);
      }
      
      const arrayBuffer = await response.arrayBuffer();
      return {
        data: new Uint8Array(arrayBuffer),
        decrypted: !!encryptionKey
      };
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

  getGatewayUrl(hash: string): string {
    return `${this.baseUrl}/ipfs-gateway/${hash}`;
  }

  async pin(hash: string): Promise<void> {
    try {
      const response = await fetch(`${this.baseUrl}/ipfs-pin/${hash}`, {
        method: 'POST'
      });
      
      if (!response.ok) {
        throw new Error(`Failed to pin file: ${response.statusText}`);
      }
    } catch (error) {
      console.error('IPFS pin error:', error);
      throw new Error('Failed to pin file');
    }
  }
}

export const ipfsService = new IPFSService();
