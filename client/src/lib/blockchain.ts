import { ethers } from "ethers";

// Smart contract ABI for evidence storage
export const EVIDENCE_CONTRACT_ABI = [
  {
    "inputs": [
      {"internalType": "string", "name": "_ipfsHash", "type": "string"},
      {"internalType": "string", "name": "_fileHash", "type": "string"},
      {"internalType": "string", "name": "_title", "type": "string"}
    ],
    "name": "storeEvidence",
    "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {"internalType": "uint256", "name": "_evidenceId", "type": "uint256"},
      {"internalType": "address", "name": "_requester", "type": "address"}
    ],
    "name": "grantAccess",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {"internalType": "uint256", "name": "_evidenceId", "type": "uint256"},
      {"internalType": "address", "name": "_requester", "type": "address"}
    ],
    "name": "hasAccess",
    "outputs": [{"internalType": "bool", "name": "", "type": "bool"}],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
    "name": "evidence",
    "outputs": [
      {"internalType": "address", "name": "owner", "type": "address"},
      {"internalType": "string", "name": "ipfsHash", "type": "string"},
      {"internalType": "string", "name": "fileHash", "type": "string"},
      {"internalType": "string", "name": "title", "type": "string"},
      {"internalType": "uint256", "name": "timestamp", "type": "uint256"}
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "anonymous": false,
    "inputs": [
      {"indexed": true, "internalType": "uint256", "name": "evidenceId", "type": "uint256"},
      {"indexed": true, "internalType": "address", "name": "owner", "type": "address"},
      {"indexed": false, "internalType": "string", "name": "ipfsHash", "type": "string"}
    ],
    "name": "EvidenceStored",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {"indexed": true, "internalType": "uint256", "name": "evidenceId", "type": "uint256"},
      {"indexed": true, "internalType": "address", "name": "requester", "type": "address"}
    ],
    "name": "AccessGranted",
    "type": "event"
  }
];

// Contract address on Ethereum mainnet (placeholder - should be deployed contract)
export const EVIDENCE_CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || "0x742d35Cc6dC3f3A3B4e12a8F9c7B3E6d4A2B1f8C";

export class BlockchainService {
  private provider: ethers.BrowserProvider | null = null;
  private signer: ethers.JsonRpcSigner | null = null;
  private contract: ethers.Contract | null = null;

  async connect() {
    if (!window.ethereum) {
      throw new Error("MetaMask is not installed");
    }

    this.provider = new ethers.BrowserProvider(window.ethereum);
    await this.provider.send("eth_requestAccounts", []);
    this.signer = await this.provider.getSigner();
    
    this.contract = new ethers.Contract(
      EVIDENCE_CONTRACT_ADDRESS,
      EVIDENCE_CONTRACT_ABI,
      this.signer
    );

    return await this.signer.getAddress();
  }

  async getAccount(): Promise<string> {
    if (!this.signer) {
      throw new Error("Wallet not connected");
    }
    return await this.signer.getAddress();
  }

  async getBalance(): Promise<string> {
    if (!this.provider || !this.signer) {
      throw new Error("Wallet not connected");
    }
    const balance = await this.provider.getBalance(await this.signer.getAddress());
    return ethers.formatEther(balance);
  }

  async storeEvidence(ipfsHash: string, fileHash: string, title: string): Promise<string> {
    if (!this.contract) {
      throw new Error("Contract not initialized");
    }

    const tx = await this.contract.storeEvidence(ipfsHash, fileHash, title);
    const receipt = await tx.wait();
    return receipt.hash;
  }

  async grantAccess(evidenceId: number, requesterAddress: string): Promise<string> {
    if (!this.contract) {
      throw new Error("Contract not initialized");
    }

    const tx = await this.contract.grantAccess(evidenceId, requesterAddress);
    const receipt = await tx.wait();
    return receipt.hash;
  }

  async hasAccess(evidenceId: number, requesterAddress: string): Promise<boolean> {
    if (!this.contract) {
      throw new Error("Contract not initialized");
    }

    return await this.contract.hasAccess(evidenceId, requesterAddress);
  }

  async getEvidence(evidenceId: number) {
    if (!this.contract) {
      throw new Error("Contract not initialized");
    }

    return await this.contract.evidence(evidenceId);
  }

  async verifyTransaction(txHash: string) {
    if (!this.provider) {
      throw new Error("Provider not initialized");
    }

    const tx = await this.provider.getTransaction(txHash);
    const receipt = await this.provider.getTransactionReceipt(txHash);
    
    return {
      transaction: tx,
      receipt: receipt,
      confirmed: receipt?.status === 1
    };
  }

  onEvidenceStored(callback: (evidenceId: number, owner: string, ipfsHash: string) => void) {
    if (!this.contract) return;

    this.contract.on("EvidenceStored", callback);
  }

  onAccessGranted(callback: (evidenceId: number, requester: string) => void) {
    if (!this.contract) return;

    this.contract.on("AccessGranted", callback);
  }

  disconnect() {
    if (this.contract) {
      this.contract.removeAllListeners();
    }
    this.provider = null;
    this.signer = null;
    this.contract = null;
  }
}

export const blockchainService = new BlockchainService();
