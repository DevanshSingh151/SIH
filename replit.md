# SecureEvidence Platform

## Overview

SecureEvidence Platform is a blockchain-based evidence storage system that provides secure, immutable storage for digital evidence using IPFS and Ethereum smart contracts. The platform enables users to upload, encrypt, and manage access to digital evidence while maintaining a verifiable chain of custody. It features a React frontend with shadcn/ui components, an Express.js backend, and integrates with MetaMask for wallet functionality.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript, built using Vite
- **UI Library**: shadcn/ui components based on Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens and CSS variables
- **State Management**: TanStack Query for server state, React Context for wallet state
- **Routing**: Wouter for client-side routing
- **Form Handling**: React Hook Form with Zod validation

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Storage Layer**: Abstracted storage interface with in-memory implementation for development
- **API Design**: RESTful endpoints for evidence management, permissions, and blockchain records
- **File Processing**: Server-side encryption and IPFS integration for secure file storage

### Database Schema
- **Users**: Wallet address-based user identification
- **Evidence**: Core evidence records with IPFS and blockchain references
- **Access Permissions**: Granular permission system for evidence access
- **Blockchain Records**: Transaction history and verification records

### Authentication & Authorization
- **Wallet-Based Authentication**: MetaMask integration for Web3 authentication
- **Address-Based Sessions**: User identification through Ethereum wallet addresses
- **Permission System**: Role-based access control for evidence viewing and management

### Blockchain Integration
- **Smart Contracts**: Ethereum-based evidence storage and access control contracts
- **Transaction Management**: Automated transaction signing and verification
- **IPFS Integration**: Decentralized file storage with content addressing
- **Verification System**: On-chain verification of evidence integrity and authenticity

### File Management
- **Encryption**: Client-side and server-side AES-GCM encryption
- **IPFS Storage**: Distributed file storage with content hashing
- **File Types**: Support for images, videos, audio, and document files
- **Upload Processing**: Multi-file upload with progress tracking and validation

## External Dependencies

### Blockchain Services
- **Ethereum Network**: Primary blockchain for smart contract deployment
- **MetaMask**: Wallet provider for user authentication and transaction signing
- **Infura**: Ethereum RPC provider for blockchain connectivity
- **ethers.js**: Ethereum interaction library for smart contract operations

### Storage & Infrastructure
- **IPFS**: InterPlanetary File System for decentralized file storage
- **Neon Database**: PostgreSQL hosting for production database
- **PostgreSQL**: Primary database for application data

### Development & Build Tools
- **Vite**: Build tool and development server with HMR
- **TypeScript**: Type safety across frontend and backend
- **Drizzle Kit**: Database schema management and migrations
- **ESBuild**: Fast bundling for production builds

### UI & Design
- **Radix UI**: Headless component primitives for accessibility
- **Tailwind CSS**: Utility-first CSS framework
- **Lucide React**: Icon library for consistent iconography
- **date-fns**: Date manipulation and formatting utilities

### Cryptography & Security
- **Web Crypto API**: Browser-native encryption for client-side security
- **Node.js Crypto**: Server-side cryptographic operations
- **SHA-256**: File integrity hashing and verification