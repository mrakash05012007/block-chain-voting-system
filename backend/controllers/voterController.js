const crypto = require('crypto');
const QRCode = require('qrcode');
const Voter = require('../models/Voter');
const Booth = require('../models/Booth');
const Allocation = require('../models/Allocation');
const { blockchain } = require('../utils/blockchain');
const { allocateVoterToBooth } = require('../utils/aiAllocator');
const { getRouteUrl } = require('../utils/geoMapping');
const { log, previewSummary } = require('../utils/logger');
const { processBatch, backupCollection, recordExists } = require('../utils/batchProcessor');

/**
 * @desc    Register a new voter
 * @route   POST /api/voters/register
 */
exports.registerVoter = async (req, res, next) => {
    try {
        const { name, epicNumber, aadhaar, age, gender, address, location, isDisabled, isElderly, isRural } = req.body;

        // Check for duplicate EPIC
        if (await recordExists(Voter, { epicNumber: epicNumber.toUpperCase() })) {
            log('VOTER', `Duplicate registration attempt: ${epicNumber}`, 'WARN');
            return res.status(409).json({
                success: false,
                error: 'Voter with this EPIC number already exists'
            });
        }

        // Check blockchain for duplicate
        const blockchainDup = blockchain.findBlock(d => d.epicNumber === epicNumber.toUpperCase());
        if (blockchainDup) {
            log('VOTER', `Blockchain duplicate found: ${epicNumber}`, 'WARN');
            return res.status(409).json({
                success: false,
                error: 'Voter already recorded on blockchain'
            });
        }

        // Hash Aadhaar for privacy
        const aadhaarHash = crypto.createHash('sha256').update(aadhaar).digest('hex');

        // Create voter
        const voter = await Voter.create({
            name,
            epicNumber: epicNumber.toUpperCase(),
            aadhaarHash,
            age,
            gender,
            address,
            location,
            isDisabled: isDisabled || false,
            isElderly: isElderly || (age >= 65),
            isRural: isRural || false
        });

        // Auto-allocate to nearest booth
        const booths = await Booth.find({});
        let allocationResult = null;

        if (booths.length > 0) {
            const bestBooth = allocateVoterToBooth(voter, booths);

            if (bestBooth) {
                // Record allocation on blockchain
                const blockData = {
                    type: 'ALLOCATION',
                    epicNumber: voter.epicNumber,
                    voterId: voter._id.toString(),
                    boothId: bestBooth.booth.boothId,
                    distance: bestBooth.distance,
                    timestamp: new Date().toISOString()
                };
                const block = blockchain.addBlock(blockData);

                // Update voter
                voter.allocatedBooth = bestBooth.booth._id;
                voter.status = 'allocated';

                // Generate QR code
                const qrData = JSON.stringify({
                    epic: voter.epicNumber,
                    booth: bestBooth.booth.boothId,
                    hash: block.hash.substring(0, 16)
                });
                voter.qrCode = await QRCode.toDataURL(qrData);
                await voter.save();

                // Update booth load
                await Booth.findByIdAndUpdate(bestBooth.booth._id, {
                    $inc: { currentLoad: 1 }
                });

                // Save allocation record
                allocationResult = await Allocation.create({
                    voter: voter._id,
                    booth: bestBooth.booth._id,
                    blockHash: block.hash,
                    previousHash: block.previousHash,
                    blockIndex: block.index,
                    distance: bestBooth.distance
                });

                log('VOTER', `Registered & allocated: ${epicNumber} → ${bestBooth.booth.boothId}`, 'SUCCESS');
            }
        }

        res.status(201).json({
            success: true,
            data: {
                voter: {
                    id: voter._id,
                    name: voter.name,
                    epicNumber: voter.epicNumber,
                    status: voter.status,
                    qrCode: voter.qrCode
                },
                allocation: allocationResult ? {
                    boothId: allocationResult.booth,
                    blockHash: allocationResult.blockHash.substring(0, 20) + '...',
                    distance: allocationResult.distance
                } : null
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get voter allocation by EPIC number
 * @route   GET /api/voters/:epicNumber
 */
exports.getVoterAllocation = async (req, res, next) => {
    try {
        const { epicNumber } = req.params;

        const voter = await Voter.findOne({ epicNumber: epicNumber.toUpperCase() })
            .populate('allocatedBooth');

        if (!voter) {
            return res.status(404).json({
                success: false,
                error: 'Voter not found'
            });
        }

        let routeUrl = null;
        if (voter.allocatedBooth) {
            routeUrl = getRouteUrl(voter.location, voter.allocatedBooth.location);
        }

        log('VOTER', `Lookup: ${epicNumber} → ${voter.allocatedBooth?.boothId || 'Not allocated'}`);

        res.json({
            success: true,
            data: {
                voter: {
                    name: voter.name,
                    epicNumber: voter.epicNumber,
                    age: voter.age,
                    gender: voter.gender,
                    status: voter.status,
                    qrCode: voter.qrCode
                },
                booth: voter.allocatedBooth ? {
                    boothId: voter.allocatedBooth.boothId,
                    name: voter.allocatedBooth.name,
                    address: voter.allocatedBooth.address,
                    location: voter.allocatedBooth.location,
                    facilities: voter.allocatedBooth.facilities
                } : null,
                routeUrl
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Verify voter via QR code data
 * @route   POST /api/voters/verify-qr
 */
exports.verifyVoterQR = async (req, res, next) => {
    try {
        const { epic, booth, hash } = req.body;

        // Find voter
        const voter = await Voter.findOne({ epicNumber: epic }).populate('allocatedBooth');
        if (!voter) {
            return res.status(404).json({ success: false, error: 'Voter not found' });
        }

        // Verify against blockchain
        const block = blockchain.findBlock(d =>
            d.epicNumber === epic && d.boothId === booth
        );

        if (!block) {
            log('VERIFY', `QR verification failed for ${epic}: Not on blockchain`, 'ERROR');
            return res.status(400).json({
                success: false,
                error: 'Allocation not found on blockchain',
                verified: false
            });
        }

        const hashMatch = block.hash.substring(0, 16) === hash;
        if (!hashMatch) {
            log('VERIFY', `QR verification failed for ${epic}: Hash mismatch`, 'ERROR');
            return res.status(400).json({
                success: false,
                error: 'Blockchain hash mismatch — possible tampering',
                verified: false
            });
        }

        // Update verification status
        voter.status = 'verified';
        await voter.save();
        await Allocation.findOneAndUpdate(
            { voter: voter._id },
            { isVerified: true, verifiedAt: new Date() }
        );

        log('VERIFY', `Voter ${epic} verified successfully at booth ${booth}`, 'SUCCESS');

        res.json({
            success: true,
            verified: true,
            data: {
                voterName: voter.name,
                epicNumber: voter.epicNumber,
                booth: voter.allocatedBooth?.boothId,
                verifiedAt: new Date().toISOString()
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Batch register voters (max 10 per call)
 * @route   POST /api/voters/batch-register
 */
exports.batchRegisterVoters = async (req, res, next) => {
    try {
        const { voters } = req.body;

        if (!voters || !Array.isArray(voters) || voters.length === 0) {
            return res.status(400).json({ success: false, error: 'Provide an array of voters' });
        }

        if (voters.length > 10) {
            return res.status(400).json({
                success: false,
                error: 'Maximum 10 voters per batch. Split into smaller batches.'
            });
        }

        // Backup before batch operation
        await backupCollection(Voter, 'voters');

        const booths = await Booth.find({});
        const results = await processBatch(voters, async (voterData) => {
            // Check duplicate
            if (await recordExists(Voter, { epicNumber: voterData.epicNumber.toUpperCase() })) {
                return 'SKIPPED';
            }

            const aadhaarHash = crypto.createHash('sha256').update(voterData.aadhaar).digest('hex');
            const voter = await Voter.create({
                ...voterData,
                epicNumber: voterData.epicNumber.toUpperCase(),
                aadhaarHash,
                isElderly: voterData.isElderly || (voterData.age >= 65)
            });

            // Auto-allocate
            if (booths.length > 0) {
                const best = allocateVoterToBooth(voter, booths);
                if (best) {
                    const block = blockchain.addBlock({
                        type: 'ALLOCATION',
                        epicNumber: voter.epicNumber,
                        boothId: best.booth.boothId,
                        distance: best.distance,
                        timestamp: new Date().toISOString()
                    });

                    voter.allocatedBooth = best.booth._id;
                    voter.status = 'allocated';
                    const qrData = JSON.stringify({
                        epic: voter.epicNumber,
                        booth: best.booth.boothId,
                        hash: block.hash.substring(0, 16)
                    });
                    voter.qrCode = await QRCode.toDataURL(qrData);
                    await voter.save();

                    await Booth.findByIdAndUpdate(best.booth._id, { $inc: { currentLoad: 1 } });
                    await Allocation.create({
                        voter: voter._id,
                        booth: best.booth._id,
                        blockHash: block.hash,
                        previousHash: block.previousHash,
                        blockIndex: block.index,
                        distance: best.distance
                    });
                }
            }

            return { epicNumber: voter.epicNumber, status: voter.status };
        }, 5, 'BATCH_REGISTER');

        res.status(201).json({ success: true, summary: results });
    } catch (error) {
        next(error);
    }
};
