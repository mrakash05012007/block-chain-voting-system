const fs = require('fs');
const path = require('path');
const { log, previewSummary } = require('./logger');

const BACKUP_DIR = path.join(__dirname, '..', 'backups');

/**
 * Process an array of items in safe batches.
 * Catches errors per-item so one failure doesn't crash the entire batch.
 *
 * @param {Array} items - Items to process
 * @param {Function} processFn - async function(item, index) => result
 * @param {number} batchSize - Items per batch (default 5)
 * @param {string} operationName - For logging
 * @returns {object} { processed, failed, skipped, errors, results }
 */
async function processBatch(items, processFn, batchSize = 5, operationName = 'BATCH') {
    const state = {
        total: items.length,
        processed: 0,
        failed: 0,
        skipped: 0,
        errors: [],
        results: []
    };

    log(operationName, `Starting batch processing: ${items.length} items, batch size ${batchSize}`);

    for (let i = 0; i < items.length; i += batchSize) {
        const batch = items.slice(i, i + batchSize);
        const batchNum = Math.floor(i / batchSize) + 1;
        const totalBatches = Math.ceil(items.length / batchSize);

        log(operationName, `Batch ${batchNum}/${totalBatches}: Processing ${batch.length} items...`);

        for (let j = 0; j < batch.length; j++) {
            const globalIndex = i + j;
            try {
                const result = await processFn(batch[j], globalIndex);
                if (result === 'SKIPPED') {
                    state.skipped++;
                } else {
                    state.processed++;
                    state.results.push(result);
                }
            } catch (error) {
                state.failed++;
                state.errors.push({
                    index: globalIndex,
                    item: batch[j]?.epicNumber || batch[j]?.id || `Item ${globalIndex}`,
                    error: error.message
                });
                log(operationName, `Item ${globalIndex} failed: ${error.message}`, 'ERROR');
            }
        }

        log(operationName, `Batch ${batchNum} done: ${state.processed} processed, ${state.failed} failed`);
    }

    return previewSummary(operationName, state);
}

/**
 * Backup a MongoDB collection to a JSON file before mutating it.
 * @param {Model} model - Mongoose model
 * @param {string} label - e.g. 'voters', 'booths'
 */
async function backupCollection(model, label) {
    try {
        if (!fs.existsSync(BACKUP_DIR)) {
            fs.mkdirSync(BACKUP_DIR, { recursive: true });
        }

        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const filename = `${label}_backup_${timestamp}.json`;
        const filepath = path.join(BACKUP_DIR, filename);

        const data = await model.find({}).lean();
        fs.writeFileSync(filepath, JSON.stringify(data, null, 2), 'utf-8');

        log('BACKUP', `Backed up ${data.length} ${label} records to ${filename}`, 'SUCCESS');
        return filepath;
    } catch (error) {
        log('BACKUP', `Failed to backup ${label}: ${error.message}`, 'ERROR');
        throw error;
    }
}

/**
 * Check if a record exists before inserting (prevent overwrites).
 * @param {Model} model - Mongoose model
 * @param {object} query - find query
 * @returns {boolean}
 */
async function recordExists(model, query) {
    const existing = await model.findOne(query).lean();
    return !!existing;
}

module.exports = { processBatch, backupCollection, recordExists };
