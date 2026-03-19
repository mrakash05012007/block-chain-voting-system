const mongoose = require('mongoose');
const crypto = require('crypto');
require('dotenv').config();

const Voter = require('./models/Voter');
const Booth = require('./models/Booth');
const { log } = require('./utils/logger');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/voter-allocation';

// ─── Sample Booths (Tamil Nadu / Indian locations) ───
const sampleBooths = [
    {
        boothId: 'BTH001', name: 'Government Higher Secondary School',
        location: { lat: 13.0827, lng: 80.2707 }, capacity: 600,
        district: 'Chennai', isAccessible: true,
        address: { street: 'Anna Salai', city: 'Chennai', district: 'Chennai', state: 'Tamil Nadu', pincode: '600002' },
        facilities: { ramp: true, wheelchairAccess: true, drinkingWater: true, shade: true }
    },
    {
        boothId: 'BTH002', name: 'Community Hall - T Nagar',
        location: { lat: 13.0418, lng: 80.2341 }, capacity: 500,
        district: 'Chennai', isAccessible: true,
        address: { street: 'Usman Road', city: 'Chennai', district: 'Chennai', state: 'Tamil Nadu', pincode: '600017' },
        facilities: { ramp: true, wheelchairAccess: false, drinkingWater: true, shade: true }
    },
    {
        boothId: 'BTH003', name: 'Panchayat Union School',
        location: { lat: 12.9716, lng: 80.1924 }, capacity: 400,
        district: 'Kancheepuram', isAccessible: false,
        address: { street: 'Main Road', city: 'Sriperumbudur', district: 'Kancheepuram', state: 'Tamil Nadu', pincode: '602105' },
        facilities: { ramp: false, wheelchairAccess: false, drinkingWater: true, shade: false }
    },
    {
        boothId: 'BTH004', name: 'Municipal Community Center',
        location: { lat: 13.1257, lng: 80.2920 }, capacity: 700,
        district: 'Tiruvallur', isAccessible: true,
        address: { street: 'Gandhi Nagar', city: 'Ambattur', district: 'Tiruvallur', state: 'Tamil Nadu', pincode: '600053' },
        facilities: { ramp: true, wheelchairAccess: true, drinkingWater: true, shade: true }
    },
    {
        boothId: 'BTH005', name: 'Government Primary School',
        location: { lat: 12.9352, lng: 80.1276 }, capacity: 350,
        district: 'Kancheepuram', isAccessible: true,
        address: { street: 'Temple Street', city: 'Kancheepuram', district: 'Kancheepuram', state: 'Tamil Nadu', pincode: '631501' },
        facilities: { ramp: true, wheelchairAccess: false, drinkingWater: true, shade: true }
    },
    {
        boothId: 'BTH006', name: 'Town Hall Assembly',
        location: { lat: 11.0168, lng: 76.9558 }, capacity: 800,
        district: 'Coimbatore', isAccessible: true,
        address: { street: 'Avinashi Road', city: 'Coimbatore', district: 'Coimbatore', state: 'Tamil Nadu', pincode: '641018' },
        facilities: { ramp: true, wheelchairAccess: true, drinkingWater: true, shade: true }
    },
    {
        boothId: 'BTH007', name: 'Rural Panchayat Office',
        location: { lat: 10.7905, lng: 79.1378 }, capacity: 250,
        district: 'Thanjavur', isAccessible: false,
        address: { street: 'Village Road', city: 'Thanjavur', district: 'Thanjavur', state: 'Tamil Nadu', pincode: '613001' },
        facilities: { ramp: false, wheelchairAccess: false, drinkingWater: true, shade: false }
    },
    {
        boothId: 'BTH008', name: 'District Collectorate Hall',
        location: { lat: 9.9252, lng: 78.1198 }, capacity: 900,
        district: 'Madurai', isAccessible: true,
        address: { street: 'Collector Office Road', city: 'Madurai', district: 'Madurai', state: 'Tamil Nadu', pincode: '625020' },
        facilities: { ramp: true, wheelchairAccess: true, drinkingWater: true, shade: true }
    }
];

// ─── Sample Voters ───
const sampleVoters = [
    { name: 'Rajesh Kumar', epicNumber: 'ABC1234567', aadhaar: '123456789012', age: 35, gender: 'Male', location: { lat: 13.0800, lng: 80.2700 }, address: { city: 'Chennai', district: 'Chennai', state: 'Tamil Nadu' } },
    { name: 'Priya Sharma', epicNumber: 'DEF2345678', aadhaar: '234567890123', age: 28, gender: 'Female', location: { lat: 13.0450, lng: 80.2350 }, address: { city: 'Chennai', district: 'Chennai', state: 'Tamil Nadu' } },
    { name: 'Muthu Krishnan', epicNumber: 'GHI3456789', aadhaar: '345678901234', age: 72, gender: 'Male', location: { lat: 12.9700, lng: 80.1900 }, isElderly: true, address: { city: 'Sriperumbudur', district: 'Kancheepuram', state: 'Tamil Nadu' } },
    { name: 'Lakshmi Devi', epicNumber: 'JKL4567890', aadhaar: '456789012345', age: 45, gender: 'Female', location: { lat: 13.1200, lng: 80.2900 }, isDisabled: true, address: { city: 'Ambattur', district: 'Tiruvallur', state: 'Tamil Nadu' } },
    { name: 'Arjun Reddy', epicNumber: 'MNO5678901', aadhaar: '567890123456', age: 55, gender: 'Male', location: { lat: 12.9400, lng: 80.1300 }, isRural: true, address: { city: 'Kancheepuram', district: 'Kancheepuram', state: 'Tamil Nadu' } },
    { name: 'Kavitha Bai', epicNumber: 'PQR6789012', aadhaar: '678901234567', age: 30, gender: 'Female', location: { lat: 11.0100, lng: 76.9500 }, address: { city: 'Coimbatore', district: 'Coimbatore', state: 'Tamil Nadu' } },
    { name: 'Senthil Murugan', epicNumber: 'STU7890123', aadhaar: '789012345678', age: 40, gender: 'Male', location: { lat: 10.7900, lng: 79.1400 }, isRural: true, address: { city: 'Thanjavur', district: 'Thanjavur', state: 'Tamil Nadu' } },
    { name: 'Anitha Rani', epicNumber: 'VWX8901234', aadhaar: '890123456789', age: 68, gender: 'Female', location: { lat: 9.9200, lng: 78.1200 }, isElderly: true, address: { city: 'Madurai', district: 'Madurai', state: 'Tamil Nadu' } },
    { name: 'Karthik Subramanian', epicNumber: 'YZA9012345', aadhaar: '901234567890', age: 25, gender: 'Male', location: { lat: 13.0600, lng: 80.2500 }, address: { city: 'Chennai', district: 'Chennai', state: 'Tamil Nadu' } },
    { name: 'Deepa Lakshmi', epicNumber: 'BCD0123456', aadhaar: '012345678901', age: 50, gender: 'Female', location: { lat: 13.0900, lng: 80.2800 }, address: { city: 'Chennai', district: 'Chennai', state: 'Tamil Nadu' } }
];

async function seed() {
    try {
        await mongoose.connect(MONGO_URI);
        log('SEED', 'Connected to MongoDB', 'SUCCESS');

        // Clear existing data
        await Voter.deleteMany({});
        await Booth.deleteMany({});
        log('SEED', 'Cleared existing data');

        // Insert booths
        const booths = await Booth.insertMany(sampleBooths);
        log('SEED', `Inserted ${booths.length} booths`, 'SUCCESS');

        // Insert voters with hashed Aadhaar
        for (const v of sampleVoters) {
            const aadhaarHash = crypto.createHash('sha256').update(v.aadhaar).digest('hex');
            await Voter.create({
                ...v,
                aadhaarHash,
                isElderly: v.isElderly || (v.age >= 65),
                isRural: v.isRural || false,
                isDisabled: v.isDisabled || false
            });
        }
        log('SEED', `Inserted ${sampleVoters.length} voters`, 'SUCCESS');

        log('SEED', '✅ Seed complete! Run `npm start` and then POST /api/admin/allocate to allocate voters.', 'SUCCESS');
        process.exit(0);
    } catch (err) {
        log('SEED', `Error: ${err.message}`, 'ERROR');
        process.exit(1);
    }
}

seed();
