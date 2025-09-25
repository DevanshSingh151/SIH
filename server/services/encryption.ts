import crypto from 'crypto';

class EncryptionService {
  private algorithm = 'aes-256-gcm';
  private keyLength = 32; // 256 bits

  generateKey(): Buffer {
    return crypto.randomBytes(this.keyLength);
  }

  generateIV(): Buffer {
    return crypto.randomBytes(16); // 128 bits for GCM
  }

  async encryptData(data: string | Buffer, key?: Buffer): Promise<{
    encryptedData: Buffer;
    key: Buffer;
    iv: Buffer;
    tag: Buffer;
  }> {
    const encryptionKey = key || this.generateKey();
    const iv = this.generateIV();
    
    const cipher = crypto.createCipherGCM(this.algorithm, encryptionKey, iv);
    cipher.setAAD(Buffer.from('additional data'));
    
    const dataBuffer = typeof data === 'string' ? Buffer.from(data) : data;
    
    let encrypted = cipher.update(dataBuffer);
    const final = cipher.final();
    encrypted = Buffer.concat([encrypted, final]);
    
    const tag = cipher.getAuthTag();

    return {
      encryptedData: encrypted,
      key: encryptionKey,
      iv,
      tag
    };
  }

  async decryptData(
    encryptedData: Buffer,
    key: Buffer,
    iv: Buffer,
    tag: Buffer
  ): Promise<Buffer> {
    const decipher = crypto.createDecipherGCM(this.algorithm, key, iv);
    decipher.setAAD(Buffer.from('additional data'));
    decipher.setAuthTag(tag);
    
    let decrypted = decipher.update(encryptedData);
    const final = decipher.final();
    decrypted = Buffer.concat([decrypted, final]);
    
    return decrypted;
  }

  async generateHash(data: string | Buffer): Promise<string> {
    const hash = crypto.createHash('sha256');
    const dataBuffer = typeof data === 'string' ? Buffer.from(data) : data;
    hash.update(dataBuffer);
    return hash.digest('hex');
  }

  async generateFileHash(filePath: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const hash = crypto.createHash('sha256');
      const stream = require('fs').createReadStream(filePath);
      
      stream.on('data', (data: Buffer) => hash.update(data));
      stream.on('end', () => resolve(hash.digest('hex')));
      stream.on('error', reject);
    });
  }

  generateSignature(data: string, privateKey: string): string {
    const sign = crypto.createSign('SHA256');
    sign.update(data);
    return sign.sign(privateKey, 'hex');
  }

  verifySignature(data: string, signature: string, publicKey: string): boolean {
    const verify = crypto.createVerify('SHA256');
    verify.update(data);
    return verify.verify(publicKey, signature, 'hex');
  }

  async verifyIntegrity(originalHash: string, currentData: string | Buffer): Promise<boolean> {
    const currentHash = await this.generateHash(currentData);
    return originalHash === currentHash;
  }

  generateSalt(length: number = 32): Buffer {
    return crypto.randomBytes(length);
  }

  async deriveKey(password: string, salt: Buffer): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      crypto.pbkdf2(password, salt, 100000, this.keyLength, 'sha256', (err, derivedKey) => {
        if (err) reject(err);
        else resolve(derivedKey);
      });
    });
  }

  encodeBase64(data: Buffer): string {
    return data.toString('base64');
  }

  decodeBase64(data: string): Buffer {
    return Buffer.from(data, 'base64');
  }

  generateUUID(): string {
    return crypto.randomUUID();
  }

  generateRandomString(length: number): string {
    return crypto.randomBytes(Math.ceil(length / 2)).toString('hex').slice(0, length);
  }
}

export const encryptionService = new EncryptionService();
