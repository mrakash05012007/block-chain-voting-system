const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { log } = require('./logger');

const CHAIN_PATH = path.join(__dirname, '..', 'data', 'blockchain.json');

class Block {
    constructor(index, timestamp, data, previousHash = '') {
        this.index = index;
        this.timestamp = timestamp;
        this.data = data;
        this.previousHash = previousHash;
        this.nonce = 0;
        this.hash = this.calculateHash();
    }

    calculateHash() {
        return crypto
            .createHash('sha256')
            .update(
                this.index +
                this.previousHash +
                this.timestamp +
                JSON.stringify(this.data) +
                this.nonce
            )
            .digest('hex');
    }

    // Simple proof-of-work (difficulty 2 for demo speed)
    mineBlock(difficulty = 2) {
        const target = Array(difficulty + 1).join('0');
        while (this.hash.substring(0, difficulty) !== target) {
            this.nonce++;
            this.hash = this.calculateHash();
        }
        log('BLOCKCHAIN', `Block #${this.index} mined: ${this.hash.substring(0, 16)}...`);
    }
}

class Blockchain {
    constructor() {
        this.chain = [];
        this.difficulty = 2;
        this.load();
    }

    createGenesisBlock() {
        const genesis = new Block(0, new Date().toISOString(), {
            type: 'GENESIS',
            message: 'Voter Allocation System - Genesis Block'
        }, '0');
        genesis.mineBlock(this.difficulty);
        return genesis;
    }

    load() {
        try {
            if (fs.existsSync(CHAIN_PATH)) {
                const data = fs.readFileSync(CHAIN_PATH, 'utf-8');
                const parsed = JSON.parse(data);
                this.chain = parsed.map(b =>
                    Object.assign(new Block(b.index, b.timestamp, b.data, b.previousHash), {
                        hash: b.hash,
                        nonce: b.nonce
                    })
                );
                log('BLOCKCHAIN', `Chain loaded: ${this.chain.length} blocks`);
            } else {
                this.chain = [this.createGenesisBlock()];
                this.save();
                log('BLOCKCHAIN', 'New chain created with genesis block');
            }
        } catch (err) {
            log('BLOCKCHAIN', `Error loading chain, creating new: ${err.message}`, 'ERROR');
            this.chain = [this.createGenesisBlock()];
            this.save();
        }
    }

    // Batch-safe write: write to temp file, then rename
    save() {
        try {
            const dir = path.dirname(CHAIN_PATH);
            if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

            const tempPath = CHAIN_PATH + '.tmp';
            fs.writeFileSync(tempPath, JSON.stringify(this.chain, null, 2), 'utf-8');
            fs.renameSync(tempPath, CHAIN_PATH);
            log('BLOCKCHAIN', `Chain saved: ${this.chain.length} blocks`);
        } catch (err) {
            log('BLOCKCHAIN', `Error saving chain: ${err.message}`, 'ERROR');
        }
    }

    getLatestBlock() {
        return this.chain[this.chain.length - 1];
    }

    addBlock(data) {
        const latest = this.getLatestBlock();
        const newBlock = new Block(
            latest.index + 1,
            new Date().toISOString(),
            data,
            latest.hash
        );
        newBlock.mineBlock(this.difficulty);
        this.chain.push(newBlock);
        this.save();
        return newBlock;
    }

    isChainValid() {
        for (let i = 1; i < this.chain.length; i++) {
            const current = this.chain[i];
            const previous = this.chain[i - 1];

            // Recalculate hash from block data
            const recalculated = crypto
                .createHash('sha256')
                .update(
                    current.index +
                    current.previousHash +
                    current.timestamp +
                    JSON.stringify(current.data) +
                    current.nonce
                )
                .digest('hex');

            if (current.hash !== recalculated) {
                log('BLOCKCHAIN', `Invalid hash at block #${current.index}`, 'ERROR');
                return false;
            }
            if (current.previousHash !== previous.hash) {
                log('BLOCKCHAIN', `Broken chain link at block #${current.index}`, 'ERROR');
                return false;
            }
        }
        return true;
    }

    findBlock(predicate) {
        return this.chain.find(b => predicate(b.data));
    }

    getStatus() {
        return {
            length: this.chain.length,
            isValid: this.isChainValid(),
            latestBlock: {
                index: this.getLatestBlock().index,
                hash: this.getLatestBlock().hash.substring(0, 20) + '...',
                timestamp: this.getLatestBlock().timestamp
            },
            genesisHash: this.chain[0].hash.substring(0, 20) + '...'
        };
    }
}

// Singleton instance
const blockchain = new Blockchain();

module.exports = { blockchain, Block, Blockchain };
