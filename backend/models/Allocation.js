const mongoose = require('mongoose');

const allocationSchema = new mongoose.Schema({
    voter: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Voter',
        required: true
    },
    booth: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Booth',
        required: true
    },
    allocatedAt: {
        type: Date,
        default: Date.now
    },
    blockHash: {
        type: String,
        required: true
    },
    previousHash: {
        type: String,
        required: true
    },
    blockIndex: {
        type: Number,
        required: true
    },
    isVerified: {
        type: Boolean,
        default: false
    },
    distance: {
        type: Number,  // in kilometers
        default: 0
    },
    verifiedAt: {
        type: Date,
        default: null
    }
}, {
    timestamps: true
});

allocationSchema.index({ voter: 1 });
allocationSchema.index({ booth: 1 });
allocationSchema.index({ blockHash: 1 });

module.exports = mongoose.model('Allocation', allocationSchema);
