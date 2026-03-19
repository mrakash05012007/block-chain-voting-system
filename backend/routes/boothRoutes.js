const express = require('express');
const router = express.Router();
const {
    createBooth,
    getAllBooths,
    getBoothById,
    updateBoothLoad,
    getBoothStats
} = require('../controllers/boothController');

// Stats route must come before :boothId to avoid conflict
router.get('/stats', getBoothStats);
router.post('/', createBooth);
router.get('/', getAllBooths);
router.get('/:boothId', getBoothById);
router.put('/:boothId/load', updateBoothLoad);

module.exports = router;
