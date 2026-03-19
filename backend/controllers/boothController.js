const Booth = require('../models/Booth');
const Voter = require('../models/Voter');
const { predictTurnout } = require('../utils/aiAllocator');
const { log } = require('../utils/logger');

/**
 * @desc    Create a new booth
 * @route   POST /api/booths
 */
exports.createBooth = async (req, res, next) => {
    try {
        const booth = await Booth.create(req.body);

        // Calculate predicted turnout
        booth.predictedTurnout = predictTurnout(booth);
        await booth.save();

        log('BOOTH', `Created booth: ${booth.boothId} - ${booth.name}`, 'SUCCESS');

        res.status(201).json({ success: true, data: booth });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get all booths
 * @route   GET /api/booths
 */
exports.getAllBooths = async (req, res, next) => {
    try {
        const booths = await Booth.find({}).sort({ boothId: 1 });

        log('BOOTH', `Fetched ${booths.length} booths`);
        res.json({ success: true, count: booths.length, data: booths });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get booth by ID
 * @route   GET /api/booths/:boothId
 */
exports.getBoothById = async (req, res, next) => {
    try {
        const booth = await Booth.findOne({ boothId: req.params.boothId.toUpperCase() });
        if (!booth) {
            return res.status(404).json({ success: false, error: 'Booth not found' });
        }

        // Count allocated voters
        const voterCount = await Voter.countDocuments({ allocatedBooth: booth._id });

        res.json({
            success: true,
            data: {
                ...booth.toObject(),
                allocatedVoters: voterCount
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Update booth load (for real-time crowd monitoring)
 * @route   PUT /api/booths/:boothId/load
 */
exports.updateBoothLoad = async (req, res, next) => {
    try {
        const { load } = req.body;
        const booth = await Booth.findOneAndUpdate(
            { boothId: req.params.boothId.toUpperCase() },
            { currentLoad: load },
            { new: true }
        );

        if (!booth) {
            return res.status(404).json({ success: false, error: 'Booth not found' });
        }

        log('BOOTH', `Updated load for ${booth.boothId}: ${load}/${booth.capacity}`);

        res.json({ success: true, data: booth });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get booth statistics for crowd monitoring
 * @route   GET /api/booths/stats
 */
exports.getBoothStats = async (req, res, next) => {
    try {
        const booths = await Booth.find({});
        const stats = booths.map(booth => {
            const turnout = predictTurnout(booth);
            return {
                boothId: booth.boothId,
                name: booth.name,
                district: booth.district,
                capacity: booth.capacity,
                currentLoad: booth.currentLoad,
                loadPercentage: ((booth.currentLoad / booth.capacity) * 100).toFixed(1),
                predictedTurnout: turnout,
                isAccessible: booth.isAccessible,
                status: booth.currentLoad >= booth.capacity ? 'full'
                    : booth.currentLoad >= booth.capacity * 0.8 ? 'high'
                        : booth.currentLoad >= booth.capacity * 0.5 ? 'moderate'
                            : 'low'
            };
        });

        const overview = {
            totalBooths: booths.length,
            totalCapacity: booths.reduce((sum, b) => sum + b.capacity, 0),
            totalLoad: booths.reduce((sum, b) => sum + b.currentLoad, 0),
            averageTurnout: stats.length > 0
                ? (stats.reduce((sum, s) => sum + s.predictedTurnout, 0) / stats.length).toFixed(1)
                : 0,
            fullBooths: stats.filter(s => s.status === 'full').length,
            highLoadBooths: stats.filter(s => s.status === 'high').length
        };

        res.json({ success: true, overview, data: stats });
    } catch (error) {
        next(error);
    }
};
