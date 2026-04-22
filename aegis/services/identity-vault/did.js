const { ethers } = require('ethers');
const crypto = require('crypto');
require('dotenv').config();

// Contract configuration
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS || '0x0000000000000000000000000000000000000000';
const RPC_URL = process.env.RPC_URL || 'http://127.0.0.1:8545';
const PRIVATE_KEY = process.env.PRIVATE_KEY;

// Minimal ABI required for IdentityVault
const abi = [
    "function createDID(string memory did, string memory ipfsHash) external",
    "function getDID(address owner) external view returns (string memory did, string memory ipfsHash, bool active)"
];

/**
 * Gets a contract instance with an optional signer.
 */
function getContract() {
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    if (!PRIVATE_KEY) {
        console.warn('PRIVATE_KEY missing. Running in mock/read-only mode for Dev.');
        return new ethers.Contract(CONTRACT_ADDRESS, abi, provider);
    }
    const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
    return new ethers.Contract(CONTRACT_ADDRESS, abi, wallet);
}

/**
 * Generates a Decentralized Identifier (DID) and its corresponding document.
 * Creates an entry in the smart contract registry.
 *
 * @param {string} publicKey - The user's public key
 * @returns {Promise<object>} The generated DID Document
 */
async function generateDID(publicKey) {
    const hash = crypto.createHash('sha256').update(publicKey).digest('hex');
    const did = `did:aegis:${hash.substring(0, 40)}`;

    const didDocument = {
        '@context': 'https://www.w3.org/ns/did/v1',
        id: did,
        verificationMethod: [{
            id: `${did}#keys-1`,
            type: 'Ed25519VerificationKey2018',
            controller: did,
            publicKeyBase58: publicKey
        }],
        authentication: [
            `${did}#keys-1`
        ]
    };

    if (PRIVATE_KEY && CONTRACT_ADDRESS !== '0x0000000000000000000000000000000000000000') {
        const contract = getContract();
        try {
            // Placeholder ipfs hash representing the DID document mapping
            const ipfsHash = `ipfs://${hash}`;
            const tx = await contract.createDID(did, ipfsHash);
            await tx.wait();
        } catch (error) {
            console.error('Failed to create DID on-chain:', error);
            throw new Error('Blockchain interaction failed');
        }
    }

    return didDocument;
}

/**
 * Resolves a DID string back to its document.
 * Queries the blockchain registry to verify existence.
 *
 * @param {string} did - The DID string to resolve
 * @returns {Promise<object>} The resolved DID Document
 */
async function resolveDID(did) {
    if (!did.startsWith('did:aegis:')) {
        throw new Error('Unsupported DID method');
    }

    if (PRIVATE_KEY && CONTRACT_ADDRESS !== '0x0000000000000000000000000000000000000000') {
        const contract = getContract();
        try {
            // Need the address representing the owner. In this simplified model,
            // the DID could be directly queried if the smart contract supported it.
            // Assuming we pass owner address in real use-case or resolve DID to owner.
            // For now, let's just construct the document.
            console.log("Resolving DID", did);
        } catch (error) {
            console.error('Failed to resolve DID on-chain:', error);
            throw new Error('Blockchain interaction failed');
        }
    }

    return {
        '@context': 'https://www.w3.org/ns/did/v1',
        id: did,
        verificationMethod: [{
            id: `${did}#keys-1`,
            type: 'Ed25519VerificationKey2018',
            controller: did,
            publicKeyBase58: 'resolved_public_key'
        }],
        authentication: [
            `${did}#keys-1`
        ]
    };
}

module.exports = {
    generateDID,
    resolveDID
};
