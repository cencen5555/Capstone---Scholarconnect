const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { testConnection, pool } = require('./config/database');

// Function to fix applications with endorsement letters but incorrect status
async function fixEndorsedApplicationStatuses() {
    try {
        console.log('🔧 Checking for applications with incorrect endorsement status...');
        
        // Find applications that have endorsement letters but status is not 'endorsed' or 'approved'
        const [brokenApps] = await pool.query(
            `SELECT a.id, a.status, el.id as letter_id, j.created_by as supervisor_id
             FROM applications a
             JOIN endorsement_letters el ON a.id = el.application_id
             JOIN jobs j ON a.job_id = j.id
             WHERE a.status NOT IN ('endorsed', 'approved', 'rejected')`
        );
        
        if (brokenApps.length === 0) {
            console.log('✅ All application statuses are correct');
            return;
        }
        
        console.log(`⚠️  Found ${brokenApps.length} application(s) with incorrect status, fixing...`);
        
        for (const app of brokenApps) {
            console.log(`   Fixing App #${app.id}: "${app.status}" → "endorsed"`);
            try {
                await pool.query(
                    `UPDATE applications SET 
                        status = 'endorsed',
                        endorsed_to_supervisor = ?,
                        endorsed_at = COALESCE(endorsed_at, NOW()),
                        updated_at = NOW()
                     WHERE id = ?`,
                    [app.supervisor_id, app.id]
                );
            } catch (updateErr) {
                // Fallback if columns don't exist
                await pool.query(
                    `UPDATE applications SET status = 'endorsed', updated_at = NOW() WHERE id = ?`,
                    [app.id]
                );
            }
        }
        
        console.log(`✅ Fixed ${brokenApps.length} application(s)`);
    } catch (error) {
        // Table might not exist yet, that's okay
        if (error.code !== 'ER_NO_SUCH_TABLE') {
            console.error('Error fixing endorsement statuses:', error.message);
        }
    }
}

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const jobRoutes = require('./routes/jobs');
const applicationRoutes = require('./routes/applications');
const profileRoutes = require('./routes/profiles');
const contractRoutes = require('./routes/contracts');
const hoursRoutes = require('./routes/hours');
const endorsementRoutes = require('./routes/endorsements');
const chatbotRoutes = require('./routes/chatbot');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/profiles', profileRoutes);
app.use('/api/contracts', contractRoutes);
app.use('/api/hours-requests', hoursRoutes);
app.use('/api/endorsements', endorsementRoutes);
app.use('/api/chatbot', chatbotRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        message: 'ScholarConnect API is running',
        timestamp: new Date().toISOString()
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal server error'
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found'
    });
});

// Start server
async function startServer() {
    // Test database connection
    const dbConnected = await testConnection();
    
    if (!dbConnected) {
        console.log('⚠️  Starting server without database connection...');
        console.log('   Make sure MySQL is running and credentials are correct in .env file');
    } else {
        // Fix any applications with incorrect endorsement status
        await fixEndorsedApplicationStatuses();
    }
    
    app.listen(PORT, () => {
        console.log(`\n🚀 ScholarConnect API Server running on http://localhost:${PORT}`);
        console.log(`📍 Health check: http://localhost:${PORT}/api/health\n`);
    });
}

startServer();

