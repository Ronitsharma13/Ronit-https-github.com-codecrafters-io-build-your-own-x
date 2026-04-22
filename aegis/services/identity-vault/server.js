const express = require('express');
const cors = require('cors');
const { generateDID, resolveDID } = require('./did');
const { uploadToIPFS, retrieveFromIPFS } = require('./ipfs');
const { verifyZKP } = require('./zkp');

const app = express();
app.use(express.json());
app.use(cors());

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok', module: 'Identity Vault (Module 4)' });
});

// DID Endpoints
app.post('/did/create', async (req, res) => {
    try {
        const { publicKey } = req.body;
        if (!publicKey) return res.status(400).json({ error: 'publicKey is required' });

        const didDocument = await generateDID(publicKey);
        res.status(201).json(didDocument);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/did/resolve/:did', async (req, res) => {
    try {
        const { did } = req.params;
        const didDocument = await resolveDID(did);
        res.json(didDocument);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Verifiable Credentials / IPFS Endpoints
app.post('/vc/store', async (req, res) => {
    try {
        const { credential } = req.body;
        if (!credential) return res.status(400).json({ error: 'credential object is required' });

        const cid = await uploadToIPFS(credential);
        res.status(201).json({ cid });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/vc/retrieve/:cid', async (req, res) => {
    try {
        const { cid } = req.params;
        const credential = await retrieveFromIPFS(cid);
        res.json(credential);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ZKP Endpoints
app.post('/zkp/verify', async (req, res) => {
    try {
        const { proof, publicSignals } = req.body;
        if (!proof || !publicSignals) {
            return res.status(400).json({ error: 'proof and publicSignals are required' });
        }

        const isValid = await verifyZKP(proof, publicSignals);
        res.json({ valid: isValid });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

const PORT = process.env.PORT || 3004;

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Identity Vault microservice listening on port ${PORT}`);
    });
}

module.exports = app;
