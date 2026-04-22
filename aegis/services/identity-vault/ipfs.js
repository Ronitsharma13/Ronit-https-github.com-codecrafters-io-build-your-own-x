const { Web3Storage, File } = require('web3.storage');
require('dotenv').config();

function getAccessToken() {
    return process.env.WEB3STORAGE_TOKEN;
}

function makeStorageClient() {
    const token = getAccessToken();
    if (!token) {
        console.warn('A Web3.Storage token is missing. Falling back to local/mocked IPFS for dev environment.');
        return null;
    }
    return new Web3Storage({ token });
}

/**
 * Uploads a Verifiable Credential object to IPFS using web3.storage.
 * @param {object} credential - The JSON credential to store.
 * @returns {Promise<string>} The IPFS CID.
 */
async function uploadToIPFS(credential) {
    const client = makeStorageClient();

    // In absence of actual token for tests, return a deterministic mock
    if (!client) {
        const crypto = require('crypto');
        const contentString = JSON.stringify(credential);
        const hash = crypto.createHash('sha256').update(contentString).digest('hex');
        return `Qm${hash.substring(0, 44)}`;
    }

    const buffer = Buffer.from(JSON.stringify(credential));
    const files = [
        new File([buffer], 'credential.json')
    ];

    const cid = await client.put(files, { wrapWithDirectory: false });
    return cid;
}

/**
 * Retrieves a Verifiable Credential object from IPFS via its CID.
 * @param {string} cid - The IPFS CID to fetch.
 * @returns {Promise<object>} The retrieved credential.
 */
async function retrieveFromIPFS(cid) {
    const client = makeStorageClient();

    if (!client) {
        // Fallback for tests missing tokens
        if (!cid.startsWith('Qm') && !cid.startsWith('bafy')) {
            throw new Error('Invalid CID format');
        }
        return {
            "@context": ["https://www.w3.org/2018/credentials/v1"],
            "type": ["VerifiableCredential", "AgeCredential"],
            "issuer": "did:aegis:mocked_issuer",
            "issuanceDate": new Date().toISOString(),
            "credentialSubject": { "id": "did:aegis:mocked_user", "ageOver18": true },
            "proof": { "type": "MockProof2023", "proofValue": "mock_signature_value" }
        };
    }

    const res = await client.get(cid);
    if (!res.ok) {
        throw new Error(`Failed to get ${cid}`);
    }

    const files = await res.files();
    if (files.length === 0) {
        throw new Error('No files found for CID');
    }

    const file = files[0];
    const text = await file.text();
    return JSON.parse(text);
}

module.exports = {
    uploadToIPFS,
    retrieveFromIPFS
};
