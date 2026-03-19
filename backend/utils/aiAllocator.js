const { log } = require('./logger');
const { findNearestBooths, haversineDistance, accessibilityScore } = require('./geoMapping');

/**
 * Predict voter turnout for a booth based on multiple factors.
 * Returns a percentage (0-100).
 * @param {object} booth - Booth document
 * @returns {number} predicted turnout percentage
 */
function predictTurnout(booth) {
    // Weighted factors for turnout prediction
    const weights = {
        loadRatio: 0.3,       // current load vs capacity
        accessibility: 0.2,   // accessible booths attract more voters
        urbanFactor: 0.15,    // urban areas have different patterns
        capacityFactor: 0.15, // larger booths tend to have higher turnout
        facilityScore: 0.2    // better facilities = higher turnout
    };

    const loadRatio = booth.currentLoad / (booth.capacity || 1);
    const accessFactor = booth.isAccessible ? 0.75 : 0.5;

    // Simulate urban vs rural factor based on capacity
    const urbanFactor = booth.capacity > 800 ? 0.65 : booth.capacity > 400 ? 0.7 : 0.8;

    // Capacity factor (normalized)
    const capFactor = Math.min(booth.capacity / 1000, 1);

    // Facility score
    let facilityScore = 0.5;
    if (booth.facilities) {
        const facs = booth.facilities;
        facilityScore = (
            (facs.ramp ? 0.25 : 0) +
            (facs.wheelchairAccess ? 0.25 : 0) +
            (facs.drinkingWater ? 0.25 : 0) +
            (facs.shade ? 0.25 : 0)
        );
    }

    // Weighted sum
    const turnout = (
        (1 - loadRatio) * weights.loadRatio +
        accessFactor * weights.accessibility +
        urbanFactor * weights.urbanFactor +
        capFactor * weights.capacityFactor +
        facilityScore * weights.facilityScore
    ) * 100;

    // Clamp between 30-95%
    const predicted = Math.max(30, Math.min(95, Math.round(turnout)));

    log('AI', `Booth ${booth.boothId}: Predicted turnout ${predicted}%`);
    return predicted;
}

/**
 * Allocate a single voter to the best booth.
 * Considers distance, capacity, and accessibility.
 * @param {object} voter - Voter document
 * @param {Array} booths - All booth documents
 * @returns {object|null} { booth, distance, score }
 */
function allocateVoterToBooth(voter, booths) {
    // Find nearest booths
    const nearest = findNearestBooths(voter.location, booths, 10);

    // Filter booths with remaining capacity
    const available = nearest.filter(
        ({ booth }) => booth.currentLoad < booth.capacity
    );

    if (available.length === 0) {
        log('AI', `No available booths for voter ${voter.epicNumber}`, 'WARN');
        return null;
    }

    // Score each booth: lower = better
    const scored = available.map(({ booth, distance }) => {
        // Distance penalty (closer is better)
        const distScore = distance * 10;

        // Load penalty (emptier is better)
        const loadScore = (booth.currentLoad / booth.capacity) * 30;

        // Accessibility bonus for disabled/elderly voters
        const accessBonus = (voter.isDisabled || voter.isElderly)
            ? -accessibilityScore(booth, voter) * 0.5
            : 0;

        // Rural bonus (prioritize closer booths for rural voters)
        const ruralBonus = voter.isRural ? -5 : 0;

        const totalScore = distScore + loadScore + accessBonus + ruralBonus;

        return { booth, distance, score: totalScore };
    });

    // Sort by score (lower is better)
    scored.sort((a, b) => a.score - b.score);

    const best = scored[0];
    log('AI', `Voter ${voter.epicNumber} → Booth ${best.booth.boothId} (${best.distance} km, score: ${best.score.toFixed(2)})`);
    return best;
}

/**
 * Batch allocate voters to booths with safety controls.
 * Processes in batches of 5, logs after each batch.
 * @param {Array} voters - Unallocated voter documents
 * @param {Array} booths - All booth documents
 * @returns {object} summary { total, allocated, failed, results }
 */
async function batchAllocate(voters, booths, batchSize = 5) {
    const results = {
        total: voters.length,
        allocated: 0,
        failed: 0,
        skipped: 0,
        details: []
    };

    log('AI', `Starting batch allocation: ${voters.length} voters, batch size ${batchSize}`);

    for (let i = 0; i < voters.length; i += batchSize) {
        const batch = voters.slice(i, i + batchSize);
        const batchNum = Math.floor(i / batchSize) + 1;
        const totalBatches = Math.ceil(voters.length / batchSize);

        log('AI', `Processing batch ${batchNum}/${totalBatches} (${batch.length} voters)`);

        for (const voter of batch) {
            try {
                if (voter.allocatedBooth) {
                    results.skipped++;
                    results.details.push({
                        epicNumber: voter.epicNumber,
                        status: 'skipped',
                        reason: 'Already allocated'
                    });
                    continue;
                }

                const allocation = allocateVoterToBooth(voter, booths);

                if (allocation) {
                    results.allocated++;
                    results.details.push({
                        epicNumber: voter.epicNumber,
                        boothId: allocation.booth.boothId,
                        distance: allocation.distance,
                        score: allocation.score,
                        status: 'allocated'
                    });

                    // Update booth load in memory
                    allocation.booth.currentLoad++;
                } else {
                    results.failed++;
                    results.details.push({
                        epicNumber: voter.epicNumber,
                        status: 'failed',
                        reason: 'No available booth'
                    });
                }
            } catch (error) {
                results.failed++;
                results.details.push({
                    epicNumber: voter.epicNumber,
                    status: 'error',
                    reason: error.message
                });
                log('AI', `Error allocating voter ${voter.epicNumber}: ${error.message}`, 'ERROR');
            }
        }

        log('AI', `Batch ${batchNum} complete: ${results.allocated} allocated, ${results.failed} failed`, 'SUCCESS');
    }

    log('AI', `Allocation complete: ${results.allocated}/${results.total} allocated`, 'SUCCESS');
    return results;
}

module.exports = { predictTurnout, allocateVoterToBooth, batchAllocate };
