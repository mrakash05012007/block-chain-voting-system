const mongoose = require('mongoose');

const voterSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: 100
  },
  epicNumber: {
    type: String,
    required: [true, 'EPIC number is required'],
    unique: true,
    uppercase: true,
    trim: true,
    match: [/^[A-Z]{3}[0-9]{7}$/, 'EPIC format: 3 letters + 7 digits (e.g., ABC1234567)']
  },
  aadhaarHash: {
    type: String,
    required: [true, 'Aadhaar hash is required']
  },
  age: {
    type: Number,
    required: true,
    min: 18,
    max: 150
  },
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Other'],
    required: true
  },
  address: {
    street: String,
    city: String,
    district: String,
    state: String,
    pincode: String
  },
  location: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true }
  },
  isDisabled: { type: Boolean, default: false },
  isElderly: { type: Boolean, default: false },
  isRural: { type: Boolean, default: false },
  allocatedBooth: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booth',
    default: null
  },
  qrCode: { type: String, default: null },
  status: {
    type: String,
    enum: ['registered', 'allocated', 'verified', 'voted'],
    default: 'registered'
  }
}, {
  timestamps: true
});

// Index for fast EPIC lookups
voterSchema.index({ epicNumber: 1 });
voterSchema.index({ 'location.lat': 1, 'location.lng': 1 });

module.exports = mongoose.model('Voter', voterSchema);
