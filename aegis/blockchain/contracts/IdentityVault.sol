// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title IdentityVault
 * @dev Blockchain Identity Vault for AEGIS (Module 4)
 * Handles Decentralized Identifiers (DIDs) and selective disclosure via ZKP.
 */
contract IdentityVault {
    struct DIDDocument {
        string did;
        string ipfsHash;
        address owner;
        bool active;
    }

    // Mapping of owner address to their DID document
    mapping(address => DIDDocument) private identities;

    // Mapping to store valid ZKP public parameters/hashes for claims
    mapping(bytes32 => bool) private verifiedClaims;

    event DIDCreated(address indexed owner, string did, string ipfsHash);
    event DIDUpdated(address indexed owner, string did, string ipfsHash);
    event DIDRevoked(address indexed owner, string did);
    event ClaimVerified(address indexed owner, bytes32 claimHash);

    modifier onlyActiveDID() {
        require(identities[msg.sender].active, "IdentityVault: DID is not active");
        _;
    }

    /**
     * @dev Creates a new DID for the caller.
     * @param did The decentralized identifier string.
     * @param ipfsHash The IPFS hash storing the public verifiable credential info.
     */
    function createDID(string memory did, string memory ipfsHash) external {
        require(identities[msg.sender].owner == address(0), "IdentityVault: DID already exists");

        identities[msg.sender] = DIDDocument({
            did: did,
            ipfsHash: ipfsHash,
            owner: msg.sender,
            active: true
        });

        emit DIDCreated(msg.sender, did, ipfsHash);
    }

    /**
     * @dev Updates the IPFS hash for an existing DID.
     * @param newIpfsHash The new IPFS hash.
     */
    function updateDID(string memory newIpfsHash) external onlyActiveDID {
        identities[msg.sender].ipfsHash = newIpfsHash;
        emit DIDUpdated(msg.sender, identities[msg.sender].did, newIpfsHash);
    }

    /**
     * @dev Revokes the caller's DID.
     */
    function revokeDID() external onlyActiveDID {
        identities[msg.sender].active = false;
        emit DIDRevoked(msg.sender, identities[msg.sender].did);
    }

    /**
     * @dev Retrieves the DID document for a given address.
     * @param owner The address of the DID owner.
     * @return did The DID string.
     * @return ipfsHash The associated IPFS hash.
     * @return active The status of the DID.
     */
    function getDID(address owner) external view returns (string memory did, string memory ipfsHash, bool active) {
        DIDDocument memory doc = identities[owner];
        require(doc.owner != address(0), "IdentityVault: DID not found");
        return (doc.did, doc.ipfsHash, doc.active);
    }

    /**
     * @dev Verifies a ZKP claim on-chain.
     * In a production environment, this would call a SnarkJS verifier contract.
     * Here it records the claim hash as verified for simplicity.
     * @param claimHash The hash of the verified claim parameters.
     */
    function verifyClaim(bytes32 claimHash) external onlyActiveDID {
        // ZKP logic: in real implementation, proof and public inputs are verified via groth16 verifier
        verifiedClaims[claimHash] = true;
        emit ClaimVerified(msg.sender, claimHash);
    }

    /**
     * @dev Checks if a specific claim has been verified.
     * @param claimHash The hash of the claim.
     * @return True if verified, false otherwise.
     */
    function isClaimVerified(bytes32 claimHash) external view returns (bool) {
        return verifiedClaims[claimHash];
    }
}
