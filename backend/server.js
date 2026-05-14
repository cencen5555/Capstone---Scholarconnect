const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { testConnection, pool } = require('./config/database');

// Function to ensure interview tables exist
async function ensureInterviewTables() {
    try {
        console.log('🔧 Checking interview tables...');
        
        // Create interview_slots table if it doesn't exist
        await pool.query(`
            CREATE TABLE IF NOT EXISTS interview_slots (
                id INT PRIMARY KEY AUTO_INCREMENT,
                slot_date DATE NOT NULL,
                start_time TIME NOT NULL,
                end_time TIME NOT NULL,
                max_appointments INT DEFAULT 1,
                is_available BOOLEAN DEFAULT TRUE,
                created_by INT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_slot_date (slot_date),
                INDEX idx_available (is_available)
            )
        `);
        
        // Create interview_appointments table if it doesn't exist
        await pool.query(`
            CREATE TABLE IF NOT EXISTS interview_appointments (
                id INT PRIMARY KEY AUTO_INCREMENT,
                slot_id INT NOT NULL,
                student_id INT NOT NULL,
                application_id INT NULL,
                status ENUM('scheduled', 'completed', 'cancelled', 'no_show', 'rescheduled') DEFAULT 'scheduled',
                notes TEXT,
                reschedule_reason TEXT,
                scheduled_by INT NOT NULL,
                cancelled_by INT NULL,
                cancelled_at TIMESTAMP NULL,
                completed_at TIMESTAMP NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_student (student_id),
                INDEX idx_status (status),
                INDEX idx_slot (slot_id)
            )
        `);
        
        console.log('✅ Interview tables ready');
    } catch (error) {
        console.error('Error ensuring interview tables:', error.message);
    }
}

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
const passwordResetRoutes = require('./routes/password-reset');
const interviewRoutes = require('./routes/interviews');
const dtrRoutes = require('./routes/dtr');
const scholarshipRoutes = require('./routes/scholarship');
const contractRequestRoutes = require('./routes/contract-requests');
const uploadRoutes = require('./routes/uploads');
const adminRoutes = require('./routes/admin');
const ssoRoutes = require('./routes/sso');

const app = express();
const PORT = process.env.PORT || 3000;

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
app.use('/api/password-reset', passwordResetRoutes);
app.use('/api/interviews', interviewRoutes);
app.use('/api/dtr', dtrRoutes);
app.use('/api/scholarship', scholarshipRoutes);
app.use('/api/contract-requests', contractRequestRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/sso', ssoRoutes);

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
        // Ensure interview tables exist
        await ensureInterviewTables();
        // Fix any applications with incorrect endorsement status
        await fixEndorsedApplicationStatuses();
    }
    
    app.listen(PORT, () => {
        console.log(`\n🚀 ScholarConnect API Server running on http://localhost:${PORT}`);
        console.log(`📍 Health check: http://localhost:${PORT}/api/health\n`);
    });
}

startServer();

