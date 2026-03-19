const jwt = require('jsonwebtoken');
const { log } = require('../utils/logger');

/**
 * Protect routes - verify JWT token.
 */
const protect = (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
        log('AUTH', 'Unauthorized access attempt - No token', 'WARN');
        return res.status(401).json({
            success: false,
            error: 'Not authorized - no token provided'
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        log('AUTH', `Invalid token: ${error.message}`, 'ERROR');
        return res.status(401).json({
            success: false,
            error: 'Not authorized - invalid token'
        });
    }
};

/**
 * Role-based authorization.
 * @param  {...string} roles - Allowed roles
 */
const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            log('AUTH', `Forbidden: User role ${req.user?.role} not in [${roles}]`, 'WARN');
            return res.status(403).json({
                success: false,
                error: `Role '${req.user?.role}' is not authorized`
            });
        }
        next();
    };
};

module.exports = { protect, authorize };
