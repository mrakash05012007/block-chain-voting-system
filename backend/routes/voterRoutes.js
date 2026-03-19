const express = require('express');
const router = express.Router();
const {
    registerVoter,
    getVoterAllocation,
    verifyVoterQR,
    batchRegisterVoters
} = require('../controllers/voterController');

router.post('/register', registerVoter);
router.get('/:epicNumber', getVoterAllocation);
router.post('/verify-qr', verifyVoterQR);
router.post('/batch-register', batchRegisterVoters);

module.exports = router;
