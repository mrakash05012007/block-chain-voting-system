const express = require('express');
const router = express.Router();
const {
    adminLogin,
    getDashboard,
    triggerAllocation,
    getBlockchainStatus,
    exportAllocations
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

// Public
router.post('/login', adminLogin);

// Protected admin routes
router.get('/dashboard', getDashboard);
router.post('/allocate', triggerAllocation);
router.get('/blockchain-status', getBlockchainStatus);
router.get('/export', exportAllocations);

module.exports = router;
