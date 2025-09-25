import { create, IPFSHTTPClient } from 'ipfs-http-client';

export class IPFSService {
  private client: IPFSHTTPClient;

  constructor() {
    // Using public IPFS gateway - in production, use your own node
    this.client = create({
      host: 'ipfs.infura.io',
      port: 5001,
      protocol: 'https',
      headers: {
        authorization: `Basic ${btoa(`${import.meta.env.VITE_IPFS_PROJECT_ID}:${import.meta.env.VITE_IPFS_PROJECT_SECRET}`)}`
      }
    });
  }

  async uploadFile(file: File, encrypt: boolean = true): Promise<string> {
    try {
      let fileBuffer: ArrayBuffer;
      
      if (encrypt) {
        // Simple encryption using Web Crypto API
        const key = await window.crypto.subtle.generateKey(
          { name: "AES-GCM", length: 256 },
          true,
          ["encrypt", "decrypt"]
        );
        
        const iv = window.crypto.getRandomValues(new Uint8Array(12));
        const fileArrayBuffer = await file.arrayBuffer();
        
        const encrypted = await window.crypto.subtle.encrypt(
          { name: "AES-GCM", iv: iv },
          key,
          fileArrayBuffer
        );
        
        // Store key in localStorage for demo - in production use secure key management
        const exportedKey = await window.crypto.subtle.exportKey("raw", key);
        const keyArray = new Uint8Array(exportedKey);
        localStorage.setItem(`key_${file.name}`, btoa(String.fromCharCode.apply(null, Array.from(keyArray))));
        localStorage.setItem(`iv_${file.name}`, btoa(String.fromCharCode.apply(null, Array.from(iv))));
        
        fileBuffer = encrypted;
      } else {
        fileBuffer = await file.arrayBuffer();
      }

      const result = await this.client.add(new Uint8Array(fileBuffer), {
        progress: (prog) => console.log(`Upload progress: ${prog}`)
      });

      return result.cid.toString();
    } catch (error) {
      console.error('IPFS upload error:', error);
      throw new Error('Failed to upload file to IPFS');
    }
  }

  async uploadJSON(data: any): Promise<string> {
    try {
      const result = await this.client.add(JSON.stringify(data));
      return result.cid.toString();
    } catch (error) {
      console.error('IPFS JSON upload error:', error);
      throw new Error('Failed to upload JSON to IPFS');
    }
  }

  async getFile(hash: string): Promise<Uint8Array> {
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

  getGatewayUrl(hash: string): string {
    return `https://ipfs.infura.io/ipfs/${hash}`;
  }

  async pin(hash: string): Promise<void> {
    try {
      await this.client.pin.add(hash);
    } catch (error) {
      console.error('IPFS pin error:', error);
      throw new Error('Failed to pin file');
    }
  }
}

export const ipfsService = new IPFSService();
