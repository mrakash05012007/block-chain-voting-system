const mongoose = require('mongoose');

const boothSchema = new mongoose.Schema({
    boothId: {
        type: String,
        required: [true, 'Booth ID is required'],
        unique: true,
        uppercase: true,
        trim: true
    },
    name: {
        type: String,
        required: [true, 'Booth name is required'],
        trim: true
    },
    location: {
        lat: { type: Number, required: true },
        lng: { type: Number, required: true }
    },
    capacity: {
        type: Number,
        required: true,
        min: 50,
        max: 2000,
        default: 500
    },
    currentLoad: {
        type: Number,
        default: 0,
        min: 0
    },
    isAccessible: {
        type: Boolean,
        default: true
    },
    address: {
        street: String,
        city: String,
        district: String,
        state: String,
        pincode: String
    },
    district: {
        type: String,
        required: true,
        trim: true
    },
    facilities: {
        ramp: { type: Boolean, default: false },
        wheelchairAccess: { type: Boolean, default: false },
        drinkingWater: { type: Boolean, default: true },
        shade: { type: Boolean, default: true }
    },
    predictedTurnout: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
    }
}, {
    timestamps: true
});

boothSchema.index({ boothId: 1 });
boothSchema.index({ district: 1 });

module.exports = mongoose.model('Booth', boothSchema);
