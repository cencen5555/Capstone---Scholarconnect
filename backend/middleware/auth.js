const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'your_secret_key';

// Cache for welfare user ID - will be populated on first use
let cachedWelfareUserId = null;

// Initialize welfare user ID from database (call this at server startup)
const initWelfareUserId = async () => {
    try {
        const [users] = await pool.query(
            `SELECT id FROM users WHERE role = 'student_welfare' LIMIT 1`
        );
        if (users.length > 0) {
            cachedWelfareUserId = users[0].id;
            console.log('✅ Cached welfare user ID:', cachedWelfareUserId);
        } else {
            console.log('⚠️ No student_welfare user found, will use fallback');
        }
    } catch (err) {
        console.error('Error initializing welfare user ID:', err.message);
    }
};

// Call init immediately
initWelfareUserId();

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Access denied. No token provided.'
        });
    }

    // Check for hardcoded Student Welfare token
    if (token.startsWith('welfare-hardcoded-token-')) {
        // Use cached ID or fallback to 1
        const welfareId = cachedWelfareUserId || 1;
        console.log('Using welfare user ID:', welfareId);
        req.user = {
            id: welfareId,
            email: 'welfare@aup.edu.ph',
            role: 'student_welfare',
            full_name: 'Student Welfare Officer',
            department: 'Student Welfare Office'
        };
        return next();
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(403).json({
            success: false,
            message: 'Invalid or expired token.'
        });
    }
};

// Middleware to check user role
const requireRole = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required.'
            });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Insufficient permissions.'
            });
        }

        next();
    };
};

// Generate JWT token
const generateToken = (user) => {
    return jwt.sign(
        {
            id: user.id,
            email: user.email,
            role: user.role
        },
        JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
};

module.exports = { authenticateToken, requireRole, generateToken };

