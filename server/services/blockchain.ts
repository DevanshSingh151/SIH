import { ethers } from 'ethers';

export interface TransactionVerification {
  confirmed: boolean;
  blockNumber?: number;
  timestamp?: string;
  signature?: string;
  merkleRoot?: string;
  from?: string;
  to?: string;
  gasUsed?: string;
}

class BlockchainService {
  private provider: ethers.JsonRpcProvider | null = null;

  constructor() {
    // Initialize provider with Ethereum mainnet or testnet
    const rpcUrl = process.env.ETHEREUM_RPC_URL || 'https://mainnet.infura.io/v3/' + (process.env.INFURA_PROJECT_ID || '');
    
    if (rpcUrl && rpcUrl !== 'https://mainnet.infura.io/v3/') {
      this.provider = new ethers.JsonRpcProvider(rpcUrl);
    }
  }

  async verifyTransaction(txHash: string): Promise<TransactionVerification> {
    if (!this.provider) {
      throw new Error('Blockchain provider not configured');
    }

    try {
      const tx = await this.provider.getTransaction(txHash);
      const receipt = await this.provider.getTransactionReceipt(txHash);

      if (!tx || !receipt) {
        return {
          confirmed: false
        };
      }

      const block = await this.provider.getBlock(receipt.blockNumber);

      return {
        confirmed: receipt.status === 1,
        blockNumber: receipt.blockNumber,
        timestamp: block?.timestamp ? new Date(block.timestamp * 1000).toISOString() : undefined,
        signature: tx.signature ? JSON.stringify(tx.signature) : undefined,
        merkleRoot: block?.stateRoot,
        from: tx.from,
        to: tx.to || undefined,
        gasUsed: receipt.gasUsed.toString()
      };
    } catch (error) {
      console.error('Error verifying transaction:', error);
      return {
        confirmed: false
      };
    }
  }

  async getBlockByNumber(blockNumber: number) {
    if (!this.provider) {
      throw new Error('Blockchain provider not configured');
    }

    return await this.provider.getBlock(blockNumber);
  }

  async getCurrentBlockNumber(): Promise<number> {
    if (!this.provider) {
      throw new Error('Blockchain provider not configured');
    }

    return await this.provider.getBlockNumber();
  }

  async getTransactionCount(address: string): Promise<number> {
    if (!this.provider) {
      throw new Error('Blockchain provider not configured');
    }

    return await this.provider.getTransactionCount(address);
  }

  isValidAddress(address: string): boolean {
    return ethers.isAddress(address);
  }

  isValidTransactionHash(hash: string): boolean {
    return /^0x[a-fA-F0-9]{64}$/.test(hash);
  }
}

export const blockchainService = new BlockchainService();
