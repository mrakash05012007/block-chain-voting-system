const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const { errorHandler } = require('./middleware/errorHandler');
const { log } = require('./utils/logger');

// Route imports
const voterRoutes = require('./routes/voterRoutes');
const boothRoutes = require('./routes/boothRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

// ─── Middleware ───
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logger
app.use((req, res, next) => {
    log('HTTP', `${req.method} ${req.originalUrl}`);
    next();
});

// ─── Ensure data directories exist ───
const dirs = ['data', 'logs', 'backups'];
dirs.forEach(dir => {
    const fullPath = path.join(__dirname, dir);
    if (!fs.existsSync(fullPath)) {
        fs.mkdirSync(fullPath, { recursive: true });
        log('SETUP', `Created directory: ${dir}`);
    }
});

// ─── Routes ───
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        message: 'Voter Allocation System API is running',
        timestamp: new Date().toISOString(),
        version: '1.0.0'
    });
});

app.use('/api/voters', voterRoutes);
app.use('/api/booths', boothRoutes);
app.use('/api/admin', adminRoutes);

// ─── Error Handler ───
app.use(errorHandler);

// ─── Database & Server ───
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/voter-allocation';

mongoose
    .connect(MONGO_URI)
    .then(() => {
        log('DB', `MongoDB connected: ${MONGO_URI}`, 'SUCCESS');
        app.listen(PORT, () => {
            log('SERVER', `🚀 Server running on port ${PORT}`, 'SUCCESS');
            log('SERVER', `   Health: http://localhost:${PORT}/api/health`);
            log('SERVER', `   Voters: http://localhost:${PORT}/api/voters`);
            log('SERVER', `   Booths: http://localhost:${PORT}/api/booths`);
            log('SERVER', `   Admin:  http://localhost:${PORT}/api/admin`);
        });
    })
    .catch(err => {
        log('DB', `MongoDB connection error: ${err.message}`, 'ERROR');
        // Start server anyway for demo (APIs will fail gracefully)
        app.listen(PORT, () => {
            log('SERVER', `⚠️ Server running on port ${PORT} (NO DATABASE)`, 'WARN');
        });
    });

module.exports = app;
