const request = require('supertest');
const app = require('../server');
const { generateDID, resolveDID } = require('../did');
const { uploadToIPFS, retrieveFromIPFS } = require('../ipfs');
const { verifyZKP } = require('../zkp');

describe('Identity Vault API', () => {
    describe('GET /health', () => {
        it('should return status ok', async () => {
            const res = await request(app).get('/health');
            expect(res.statusCode).toEqual(200);
            expect(res.body).toHaveProperty('status', 'ok');
        });
    });

    describe('POST /did/create', () => {
        it('should return a new DID document when public key is provided', async () => {
            const res = await request(app)
                .post('/did/create')
                .send({ publicKey: 'test_public_key' });

            expect(res.statusCode).toEqual(201);
            expect(res.body).toHaveProperty('id');
            expect(res.body.id).toMatch(/^did:aegis:/);
        });

        it('should return 400 if public key is missing', async () => {
            const res = await request(app)
                .post('/did/create')
                .send({});

            expect(res.statusCode).toEqual(400);
            expect(res.body).toHaveProperty('error');
        });
    });

    describe('GET /did/resolve/:did', () => {
        it('should resolve a valid DID', async () => {
            const res = await request(app).get('/did/resolve/did:aegis:test1234');
            expect(res.statusCode).toEqual(200);
            expect(res.body).toHaveProperty('id', 'did:aegis:test1234');
        });

        it('should return an error for an invalid DID method', async () => {
            const res = await request(app).get('/did/resolve/did:other:test1234');
            expect(res.statusCode).toEqual(500);
        });
    });

    describe('POST /vc/store', () => {
        it('should store a credential and return a CID', async () => {
            const mockVC = { test: 'credential' };
            const res = await request(app)
                .post('/vc/store')
                .send({ credential: mockVC });

            expect(res.statusCode).toEqual(201);
            expect(res.body).toHaveProperty('cid');
            expect(res.body.cid).toMatch(/^Qm/);
        });
    });

    describe('GET /vc/retrieve/:cid', () => {
        it('should retrieve a credential from a valid CID', async () => {
            const res = await request(app).get('/vc/retrieve/QmTest123');
            expect(res.statusCode).toEqual(200);
            expect(res.body).toHaveProperty('@context');
        });

        it('should return an error for an invalid CID format', async () => {
            const res = await request(app).get('/vc/retrieve/InvalidCID');
            expect(res.statusCode).toEqual(500);
        });
    });

    describe('POST /zkp/verify', () => {
        it('should verify a valid proof structure', async () => {
            const mockProof = { pi_a: [], pi_b: [], pi_c: [] };
            const mockSignals = ['1'];

            const res = await request(app)
                .post('/zkp/verify')
                .send({ proof: mockProof, publicSignals: mockSignals });

            expect(res.statusCode).toEqual(200);
            expect(res.body).toHaveProperty('valid', true);
        });

        it('should reject an invalid proof structure', async () => {
            const res = await request(app)
                .post('/zkp/verify')
                .send({ proof: {}, publicSignals: [] });

            expect(res.statusCode).toEqual(200);
            expect(res.body).toHaveProperty('valid', false);
        });

        it('should return 400 if parameters are missing', async () => {
            const res = await request(app)
                .post('/zkp/verify')
                .send({});

            expect(res.statusCode).toEqual(400);
        });
    });
});
