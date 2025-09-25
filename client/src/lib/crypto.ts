export class CryptoService {
  async generateHash(data: string | ArrayBuffer): Promise<string> {
    const encoder = new TextEncoder();
    const dataBuffer = typeof data === 'string' ? encoder.encode(data) : data;
    const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
    const hashArray = new Uint8Array(hashBuffer);
    return Array.prototype.map.call(hashArray, (b: number) => b.toString(16).padStart(2, '0')).join('');
  }

  async generateFileHash(file: File): Promise<string> {
    const arrayBuffer = await file.arrayBuffer();
    return this.generateHash(arrayBuffer);
  }

  async encryptFile(file: File, password?: string): Promise<{ 
    encryptedData: ArrayBuffer; 
    key: CryptoKey; 
    iv: Uint8Array 
  }> {
    const key = await crypto.subtle.generateKey(
      { name: "AES-GCM", length: 256 },
      true,
      ["encrypt", "decrypt"]
    );

    const iv = crypto.getRandomValues(new Uint8Array(12));
    const fileData = await file.arrayBuffer();
    
    const encryptedData = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: iv },
      key,
      fileData
    );

    return { encryptedData, key, iv };
  }

  async decryptFile(
    encryptedData: ArrayBuffer, 
    key: CryptoKey, 
    iv: Uint8Array
  ): Promise<ArrayBuffer> {
    return await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: iv },
      key,
      encryptedData
    );
  }

  async exportKey(key: CryptoKey): Promise<string> {
    const exported = await crypto.subtle.exportKey("raw", key);
    return btoa(String.fromCharCode(...new Uint8Array(exported)));
  }

  async importKey(keyString: string): Promise<CryptoKey> {
    const keyData = Uint8Array.from(atob(keyString), c => c.charCodeAt(0));
    return await crypto.subtle.importKey(
      "raw",
      keyData,
      { name: "AES-GCM" },
      true,
      ["encrypt", "decrypt"]
    );
  }

  async generateSignature(data: string, privateKey: string): Promise<string> {
    // Simple signature generation for demo
    // In production, use proper cryptographic signatures
    const hash = await this.generateHash(data + privateKey);
    return hash.substring(0, 64);
  }

  async verifyIntegrity(originalHash: string, currentData: string | ArrayBuffer): Promise<boolean> {
    const currentHash = await this.generateHash(currentData);
    return originalHash === currentHash;
  }
}

export const cryptoService = new CryptoService();
