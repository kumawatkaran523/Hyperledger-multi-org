const express = require('express');
const cors = require('cors');
const { Gateway, Wallets } = require('fabric-network');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// API endpoint to get all certificates
app.get('/api/certificates', async (req, res) => {
    try {
        // Connect to the network using existing wallet
        const ccpPath = path.resolve(
            __dirname,
            '..',
            'test-network',
            'organizations',
            'peerOrganizations',
            'org1.example.com',
            'connection-org1.json'
        );
        const ccp = JSON.parse(fs.readFileSync(ccpPath, 'utf8'));

        const walletPath = path.join(process.cwd(), 'wallet');
        const wallet = await Wallets.newFileSystemWallet(walletPath);

        const gateway = new Gateway();
        await gateway.connect(ccp, {
            wallet,
            identity: 'admin',
            discovery: { enabled: true, asLocalhost: true },
        });

        const network = await gateway.getNetwork('certchannel');
        const contract = network.getContract('cert_cc');

        // Query all certificates
        const result = await contract.evaluateTransaction('GetAllCertificates');
        const certificates = JSON.parse(result.toString());

        res.json(certificates);

        gateway.disconnect();
    } catch (error) {
        console.error(`Failed to fetch certificates: ${error}`);
        res.status(500).json({ error: error.message });
    }
});

// Verify certificate
app.get('/api/certificates/verify/:id', async (req, res) => {
    try {
        const ccpPath = path.resolve(
            __dirname,
            '..',
            'test-network',
            'organizations',
            'peerOrganizations',
            'org1.example.com',
            'connection-org1.json'
        );
        const ccp = JSON.parse(fs.readFileSync(ccpPath, 'utf8'));

        const walletPath = path.join(process.cwd(), 'wallet');
        const wallet = await Wallets.newFileSystemWallet(walletPath);

        const gateway = new Gateway();
        await gateway.connect(ccp, {
            wallet,
            identity: 'admin',
            discovery: { enabled: true, asLocalhost: true },
        });

        const network = await gateway.getNetwork('certchannel');
        const contract = network.getContract('cert_cc');

        // Call the verify function
        const result = await contract.evaluateTransaction(
            'VerifyCertificate',
            req.params.id
        );
        const valid = result.toString() === 'true';

        res.json({ valid });

        gateway.disconnect();
    } catch (error) {
        console.error(`Failed to verify certificate: ${error}`);
        res.status(500).json({ error: error.message });
    }
});

// Issue certificate
app.post('/api/certificates', async (req, res) => {
    try {
        const { studentID, certID, certHash, issuer } = req.body;

        const ccpPath = path.resolve(
            __dirname,
            '..',
            'test-network',
            'organizations',
            'peerOrganizations',
            'org1.example.com',
            'connection-org1.json'
        );
        const ccp = JSON.parse(fs.readFileSync(ccpPath, 'utf8'));

        const walletPath = path.join(process.cwd(), 'wallet');
        const wallet = await Wallets.newFileSystemWallet(walletPath);

        const gateway = new Gateway();
        await gateway.connect(ccp, {
            wallet,
            identity: 'admin',
            discovery: { enabled: true, asLocalhost: true },
        });

        const network = await gateway.getNetwork('certchannel');
        const contract = network.getContract('cert_cc');

        // Issue a certificate
        await contract.submitTransaction(
            'IssueCertificate',
            studentID,
            certID,
            certHash,
            issuer
        );

        res.status(201).json({
            success: true,
            message: 'Certificate issued successfully',
        });

        gateway.disconnect();
    } catch (error) {
        console.error(`Failed to issue certificate: ${error}`);
        res.status(500).json({ error: error.message });
    }
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
