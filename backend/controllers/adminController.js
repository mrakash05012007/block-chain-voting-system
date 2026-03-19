const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Voter = require('../models/Voter');
const Booth = require('../models/Booth');
const Allocation = require('../models/Allocation');
const { blockchain } = require('../utils/blockchain');
const { batchAllocate, predictTurnout } = require('../utils/aiAllocator');
const { log, previewSummary } = require('../utils/logger');
const { backupCollection } = require('../utils/batchProcessor');

// Hardcoded admin credentials for demo
const ADMIN_USER = 'admin';
const ADMIN_PASS_HASH = bcrypt.hashSync('admin123', 10);

/**
 * @desc    Admin login
 * @route   POST /api/admin/login
 */
exports.adminLogin = async (req, res, next) => {
    try {
        const { username, password } = req.body;

        if (username !== ADMIN_USER || !bcrypt.compareSync(password, ADMIN_PASS_HASH)) {
            log('ADMIN', `Failed login attempt: ${username}`, 'WARN');
            return res.status(401).json({
                success: false,
                error: 'Invalid credentials'
            });
        }

        const token = jwt.sign(
            { id: 'admin', role: 'admin', username: ADMIN_USER },
            process.env.JWT_SECRET,
            { expiresIn: '8h' }
        );

        log('ADMIN', 'Admin logged in successfully', 'SUCCESS');

        res.json({
            success: true,
            token,
            user: { username: ADMIN_USER, role: 'admin' }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get dashboard data
 * @route   GET /api/admin/dashboard
 */
exports.getDashboard = async (req, res, next) => {
    try {
        // Aggregate statistics
        const [totalVoters, totalBooths, totalAllocations] = await Promise.all([
            Voter.countDocuments(),
            Booth.countDocuments(),
            Allocation.countDocuments()
        ]);

        const votersByStatus = await Voter.aggregate([
            { $group: { _id: '$status', count: { $sum: 1 } } }
        ]);

        const boothsByDistrict = await Booth.aggregate([
            {
                $group: {
                    _id: '$district',
                    count: { $sum: 1 },
                    totalCapacity: { $sum: '$capacity' },
                    totalLoad: { $sum: '$currentLoad' }
                }
            }
        ]);

        const booths = await Booth.find({});
        const turnoutPredictions = booths.map(b => ({
            boothId: b.boothId,
            name: b.name,
            predicted: predictTurnout(b),
            capacity: b.capacity,
            currentLoad: b.currentLoad
        }));

        const allocatedCount = await Voter.countDocuments({ status: { $in: ['allocated', 'verified', 'voted'] } });
        const allocationEfficiency = totalVoters > 0
            ? ((allocatedCount / totalVoters) * 100).toFixed(1)
            : 0;

        const blockchainStatus = blockchain.getStatus();

        log('ADMIN', 'Dashboard data fetched', 'SUCCESS');

        res.json({
            success: true,
            data: {
                overview: {
                    totalVoters,
                    totalBooths,
                    totalAllocations,
                    allocationEfficiency: parseFloat(allocationEfficiency),
                    blockchainBlocks: blockchainStatus.length
                },
                votersByStatus,
                boothsByDistrict,
                turnoutPredictions,
                blockchainStatus
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Trigger AI-based allocation for unallocated voters
 * @route   POST /api/admin/allocate
 */
exports.triggerAllocation = async (req, res, next) => {
    try {
        // Backup before allocation
        await backupCollection(Voter, 'voters');
        await backupCollection(Allocation, 'allocations');

        const unallocated = await Voter.find({ allocatedBooth: null });
        const booths = await Booth.find({});

        if (unallocated.length === 0) {
            return res.json({
                success: true,
                message: 'No unallocated voters found',
                summary: { total: 0, allocated: 0 }
            });
        }

        log('ADMIN', `Starting allocation for ${unallocated.length} unallocated voters`);

        const results = await batchAllocate(unallocated, booths);

        // Persist allocations to DB and blockchain
        let persisted = 0;
        for (const detail of results.details) {
            if (detail.status === 'allocated') {
                const voter = await Voter.findOne({ epicNumber: detail.epicNumber });
                const booth = await Booth.findOne({ boothId: detail.boothId });

                if (voter && booth) {
                    const block = blockchain.addBlock({
                        type: 'ALLOCATION',
                        epicNumber: voter.epicNumber,
                        boothId: booth.boothId,
                        distance: detail.distance,
                        timestamp: new Date().toISOString()
                    });

                    voter.allocatedBooth = booth._id;
                    voter.status = 'allocated';

                    const QRCode = require('qrcode');
                    const qrData = JSON.stringify({
                        epic: voter.epicNumber,
                        booth: booth.boothId,
                        hash: block.hash.substring(0, 16)
                    });
                    voter.qrCode = await QRCode.toDataURL(qrData);
                    await voter.save();

                    await Booth.findByIdAndUpdate(booth._id, { $inc: { currentLoad: 1 } });

                    await Allocation.create({
                        voter: voter._id,
                        booth: booth._id,
                        blockHash: block.hash,
                        previousHash: block.previousHash,
                        blockIndex: block.index,
                        distance: detail.distance
                    });

                    persisted++;
                }
            }
        }

        log('ADMIN', `Allocation complete: ${persisted} persisted to DB`, 'SUCCESS');

        res.json({
            success: true,
            summary: results,
            persisted
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get blockchain status
 * @route   GET /api/admin/blockchain-status
 */
exports.getBlockchainStatus = async (req, res, next) => {
    try {
        res.json({
            success: true,
            data: blockchain.getStatus()
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Export allocations as JSON
 * @route   GET /api/admin/export
 */
exports.exportAllocations = async (req, res, next) => {
    try {
        const allocations = await Allocation.find({})
            .populate('voter', 'name epicNumber age gender')
            .populate('booth', 'boothId name district address')
            .lean();

        log('ADMIN', `Exported ${allocations.length} allocations`);

        res.json({
            success: true,
            count: allocations.length,
            exportedAt: new Date().toISOString(),
            data: allocations
        });
    } catch (error) {
        next(error);
    }
};
