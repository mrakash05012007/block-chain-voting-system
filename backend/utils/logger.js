const fs = require('fs');
const path = require('path');

const LOG_DIR = path.join(__dirname, '..', 'logs');
const LOG_FILE = path.join(LOG_DIR, 'operations.log');

function ensureLogDir() {
    if (!fs.existsSync(LOG_DIR)) {
        fs.mkdirSync(LOG_DIR, { recursive: true });
    }
}

/**
 * Log an operation with timestamp to console and file.
 * @param {string} category - e.g. 'VOTER', 'BLOCKCHAIN', 'ALLOCATION'
 * @param {string} message  - description of the operation
 * @param {string} level    - 'INFO' | 'WARN' | 'ERROR' | 'SUCCESS'
 */
function log(category, message, level = 'INFO') {
    const timestamp = new Date().toISOString();
    const entry = `[${timestamp}] [${level}] [${category}] ${message}`;

    // Console output with colors
    const colors = {
        INFO: '\x1b[36m',    // cyan
        WARN: '\x1b[33m',    // yellow
        ERROR: '\x1b[31m',   // red
        SUCCESS: '\x1b[32m'  // green
    };
    const reset = '\x1b[0m';
    const color = colors[level] || colors.INFO;
    console.log(`${color}${entry}${reset}`);

    // File output
    try {
        ensureLogDir();
        fs.appendFileSync(LOG_FILE, entry + '\n', 'utf-8');
    } catch (err) {
        console.error(`Failed to write log: ${err.message}`);
    }
}

/**
 * Generate a preview summary for batch operations.
 * @param {string} operation - e.g. 'BATCH_REGISTER', 'BATCH_ALLOCATE'
 * @param {object} details  - { total, processed, failed, skipped }
 * @returns {object} summary object
 */
function previewSummary(operation, details) {
    const summary = {
        operation,
        timestamp: new Date().toISOString(),
        total: details.total || 0,
        processed: details.processed || 0,
        failed: details.failed || 0,
        skipped: details.skipped || 0,
        successRate: details.total
            ? ((details.processed / details.total) * 100).toFixed(1) + '%'
            : '0%',
        errors: details.errors || []
    };

    log(operation, `Summary: ${summary.processed}/${summary.total} processed, ` +
        `${summary.failed} failed, ${summary.skipped} skipped (${summary.successRate} success)`,
        summary.failed > 0 ? 'WARN' : 'SUCCESS'
    );

    return summary;
}

module.exports = { log, previewSummary };
