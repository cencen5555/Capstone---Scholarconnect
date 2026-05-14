const express = require('express');
const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// =====================================================
// USER MANAGEMENT
// =====================================================

// Get all users with detailed info
router.get('/users', authenticateToken, requireRole('admin'), async (req, res) => {
    try {
        const { role, status, search, page = 1, limit = 20 } = req.query;
        const offset = (page - 1) * limit;
        
        let query = `
            SELECT u.id, u.email, u.role, u.full_name, u.student_id, u.department,
                   u.phone_number, u.is_approved, u.created_at, u.updated_at,
                   approver.full_name as approved_by_name,
                   u.approved_at
            FROM users u
            LEFT JOIN users approver ON u.approved_by = approver.id
            WHERE 1=1
        `;
        const params = [];

        if (role) {
            query += ` AND u.role = ?`;
            params.push(role);
        }

        if (status === 'active') {
            query += ` AND u.is_approved = TRUE`;
        } else if (status === 'pending') {
            query += ` AND (u.is_approved = FALSE OR u.is_approved IS NULL)`;
        } else if (status === 'deactivated') {
            query += ` AND u.is_approved = FALSE`;
        }

        if (search) {
            query += ` AND (u.full_name LIKE ? OR u.email LIKE ? OR u.student_id LIKE ?)`;
            const searchTerm = `%${search}%`;
            params.push(searchTerm, searchTerm, searchTerm);
        }

        // Get total count
        const countQuery = query.replace(/SELECT.*FROM/, 'SELECT COUNT(*) as total FROM');
        const [[{ total }]] = await pool.query(countQuery, params);

        // Add pagination
        query += ` ORDER BY u.created_at DESC LIMIT ? OFFSET ?`;
        params.push(parseInt(limit), parseInt(offset));

        const [users] = await pool.query(query, params);

        res.json({
            success: true,
            users,
            pagination: {
                total,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ success: false, message: 'Failed to get users: ' + error.message });
    }
});

// Get single user details
router.get('/users/:id', authenticateToken, requireRole('admin'), async (req, res) => {
    try {
        const [users] = await pool.query(
            `SELECT u.*, approver.full_name as approved_by_name
             FROM users u
             LEFT JOIN users approver ON u.approved_by = approver.id
             WHERE u.id = ?`,
            [req.params.id]
        );

        if (users.length === 0) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        // Remove password from response
        const { password, ...userWithoutPassword } = users[0];

        // Get user's active contracts if student
        let activeContracts = [];
        if (users[0].role === 'student') {
            const [contracts] = await pool.query(
                `SELECT c.*, j.title as job_title, j.department,
                        sup.full_name as supervisor_name
                 FROM contracts c
                 JOIN jobs j ON c.job_id = j.id
                 JOIN users sup ON c.supervisor_id = sup.id
                 WHERE c.student_id = ? AND c.status IN ('dsf_approved', 'active')`,
                [req.params.id]
            );
            activeContracts = contracts;
        }

        res.json({
            success: true,
            user: userWithoutPassword,
            activeContracts
        });
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ success: false, message: 'Failed to get user: ' + error.message });
    }
});

// Create new user
router.post('/users', authenticateToken, requireRole('admin'), async (req, res) => {
    try {
        const { email, password, role, fullName, studentId, major, yearOfStudy, gpa, phoneNumber, department, isApproved = true } = req.body;

        if (!email || !password || !fullName || !role) {
            return res.status(400).json({
                success: false,
                message: 'Email, password, full name, and role are required'
            });
        }

        // Check if user exists
        const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
        if (existing.length > 0) {
            return res.status(400).json({ success: false, message: 'Email already exists' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        const [result] = await pool.query(
            `INSERT INTO users (email, password, role, full_name, student_id, major, year_of_study, 
                               gpa, phone_number, department, is_approved, approved_by, approved_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
            [email, hashedPassword, role, fullName, studentId, major, yearOfStudy, 
             gpa, phoneNumber, department, isApproved, isApproved ? req.user.id : null]
        );

        // Log the action
        await logAdminAction(req.user.id, 'CREATE_USER', 'users', result.insertId, null, { email, role, fullName });

        res.status(201).json({
            success: true,
            message: 'User created successfully',
            userId: result.insertId
        });
    } catch (error) {
        console.error('Create user error:', error);
        res.status(500).json({ success: false, message: 'Failed to create user: ' + error.message });
    }
});

// Update user
router.put('/users/:id', authenticateToken, requireRole('admin'), async (req, res) => {
    try {
        const userId = req.params.id;
        const { email, role, fullName, studentId, major, yearOfStudy, gpa, phoneNumber, department, isApproved } = req.body;

        // Get current user data for audit log
        const [currentUsers] = await pool.query('SELECT * FROM users WHERE id = ?', [userId]);
        if (currentUsers.length === 0) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }
        const currentUser = currentUsers[0];

        // Check for email uniqueness if changing
        if (email && email !== currentUser.email) {
            const [existing] = await pool.query('SELECT id FROM users WHERE email = ? AND id != ?', [email, userId]);
            if (existing.length > 0) {
                return res.status(400).json({ success: false, message: 'Email already in use' });
            }
        }

        let updateFields = [];
        let updateParams = [];

        if (email) { updateFields.push('email = ?'); updateParams.push(email); }
        if (role) { updateFields.push('role = ?'); updateParams.push(role); }
        if (fullName) { updateFields.push('full_name = ?'); updateParams.push(fullName); }
        if (studentId !== undefined) { updateFields.push('student_id = ?'); updateParams.push(studentId); }
        if (major !== undefined) { updateFields.push('major = ?'); updateParams.push(major); }
        if (yearOfStudy !== undefined) { updateFields.push('year_of_study = ?'); updateParams.push(yearOfStudy); }
        if (gpa !== undefined) { updateFields.push('gpa = ?'); updateParams.push(gpa); }
        if (phoneNumber !== undefined) { updateFields.push('phone_number = ?'); updateParams.push(phoneNumber); }
        if (department !== undefined) { updateFields.push('department = ?'); updateParams.push(department); }
        if (isApproved !== undefined) { 
            updateFields.push('is_approved = ?'); 
            updateParams.push(isApproved);
            if (isApproved && !currentUser.is_approved) {
                updateFields.push('approved_by = ?', 'approved_at = NOW()');
                updateParams.push(req.user.id);
            }
        }

        if (updateFields.length === 0) {
            return res.status(400).json({ success: false, message: 'No fields to update' });
        }

        updateFields.push('updated_at = NOW()');
        updateParams.push(userId);

        await pool.query(
            `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`,
            updateParams
        );

        // Log the action
        await logAdminAction(req.user.id, 'UPDATE_USER', 'users', userId, 
            { email: currentUser.email, role: currentUser.role },
            { email, role, fullName }
        );

        res.json({ success: true, message: 'User updated successfully' });
    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({ success: false, message: 'Failed to update user: ' + error.message });
    }
});

// Deactivate user (soft delete)
router.patch('/users/:id/deactivate', authenticateToken, requireRole('admin'), async (req, res) => {
    try {
        const userId = req.params.id;
        const { reason } = req.body;

        // Can't deactivate yourself
        if (parseInt(userId) === req.user.id) {
            return res.status(400).json({ success: false, message: 'Cannot deactivate your own account' });
        }

        const [users] = await pool.query('SELECT * FROM users WHERE id = ?', [userId]);
        if (users.length === 0) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        await pool.query(
            'UPDATE users SET is_approved = FALSE, updated_at = NOW() WHERE id = ?',
            [userId]
        );

        await logAdminAction(req.user.id, 'DEACTIVATE_USER', 'users', userId, 
            { is_approved: users[0].is_approved },
            { is_approved: false, reason }
        );

        res.json({ success: true, message: 'User deactivated successfully' });
    } catch (error) {
        console.error('Deactivate user error:', error);
        res.status(500).json({ success: false, message: 'Failed to deactivate user: ' + error.message });
    }
});

// Reactivate user
router.patch('/users/:id/reactivate', authenticateToken, requireRole('admin'), async (req, res) => {
    try {
        const userId = req.params.id;

        const [users] = await pool.query('SELECT * FROM users WHERE id = ?', [userId]);
        if (users.length === 0) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        await pool.query(
            'UPDATE users SET is_approved = TRUE, approved_by = ?, approved_at = NOW(), updated_at = NOW() WHERE id = ?',
            [req.user.id, userId]
        );

        await logAdminAction(req.user.id, 'REACTIVATE_USER', 'users', userId,
            { is_approved: users[0].is_approved },
            { is_approved: true }
        );

        res.json({ success: true, message: 'User reactivated successfully' });
    } catch (error) {
        console.error('Reactivate user error:', error);
        res.status(500).json({ success: false, message: 'Failed to reactivate user: ' + error.message });
    }
});

// Reset user password
router.post('/users/:id/reset-password', authenticateToken, requireRole('admin'), async (req, res) => {
    try {
        const userId = req.params.id;
        const { newPassword } = req.body;

        if (!newPassword || newPassword.length < 6) {
            return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
        }

        const [users] = await pool.query('SELECT id, email FROM users WHERE id = ?', [userId]);
        if (users.length === 0) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await pool.query('UPDATE users SET password = ?, updated_at = NOW() WHERE id = ?', [hashedPassword, userId]);

        await logAdminAction(req.user.id, 'RESET_PASSWORD', 'users', userId, null, { email: users[0].email });

        res.json({ success: true, message: 'Password reset successfully' });
    } catch (error) {
        console.error('Reset password error:', error);
        res.status(500).json({ success: false, message: 'Failed to reset password: ' + error.message });
    }
});

// =====================================================
// APPROVAL OVERSIGHT
// =====================================================

// Get all pending approvals across system
router.get('/pending-approvals', authenticateToken, requireRole('admin'), async (req, res) => {
    try {
        // Get pending registrations (only non-students - work supervisors, etc.)
        // Students go through scholarship application process
        const [pendingRegistrations] = await pool.query(
            `SELECT 'registration' as type, id, full_name as title, email as subtitle, 
                    role, role as status, created_at FROM users 
             WHERE (is_approved = FALSE OR is_approved IS NULL)
               AND role != 'student'`
        );

        // Get pending job requests
        const [pendingJobs] = await pool.query(
            `SELECT 'job' as type, id, title, department as subtitle, 
                    status, created_at FROM jobs 
             WHERE status = 'pending'`
        );

        // Get pending contracts (DSF approval)
        const [pendingContracts] = await pool.query(
            `SELECT 'contract' as type, c.id, j.title, u.full_name as subtitle,
                    c.status, c.created_at
             FROM contracts c
             JOIN jobs j ON c.job_id = j.id
             JOIN users u ON c.student_id = u.id
             WHERE c.status = 'pending_dsf'`
        );

        // Get pending scholarship applications
        const [pendingScholarships] = await pool.query(
            `SELECT 'scholarship' as type, id, full_name as title, 
                    applicant_type as subtitle, status, created_at
             FROM scholarship_applications
             WHERE status IN ('submitted', 'under_review')`
        );

        res.json({
            success: true,
            pendingApprovals: {
                registrations: pendingRegistrations,
                jobs: pendingJobs,
                contracts: pendingContracts,
                scholarships: pendingScholarships,
                totals: {
                    registrations: pendingRegistrations.length,
                    jobs: pendingJobs.length,
                    contracts: pendingContracts.length,
                    scholarships: pendingScholarships.length,
                    total: pendingRegistrations.length + pendingJobs.length + pendingContracts.length + pendingScholarships.length
                }
            }
        });
    } catch (error) {
        console.error('Get pending approvals error:', error);
        res.status(500).json({ success: false, message: 'Failed to get pending approvals: ' + error.message });
    }
});

// Override approval (approve any pending item)
router.post('/override-approval', authenticateToken, requireRole('admin'), async (req, res) => {
    try {
        const { type, id, action, reason } = req.body;

        if (!type || !id || !action || !reason) {
            return res.status(400).json({
                success: false,
                message: 'Type, ID, action, and reason are required for override'
            });
        }

        let previousData = null;
        let newData = { status: action === 'approve' ? 'approved' : 'rejected', overridden_by: req.user.id };

        switch (type) {
            case 'registration':
                const [users] = await pool.query('SELECT * FROM users WHERE id = ?', [id]);
                if (users.length === 0) throw new Error('User not found');
                previousData = { is_approved: users[0].is_approved };
                
                await pool.query(
                    `UPDATE users SET is_approved = ?, approved_by = ?, approved_at = NOW() WHERE id = ?`,
                    [action === 'approve', req.user.id, id]
                );
                break;

            case 'job':
                const [jobs] = await pool.query('SELECT * FROM jobs WHERE id = ?', [id]);
                if (jobs.length === 0) throw new Error('Job not found');
                previousData = { status: jobs[0].status };
                
                await pool.query(
                    `UPDATE jobs SET status = ?, finance_approved_by = ?, finance_approved_at = NOW() WHERE id = ?`,
                    [action === 'approve' ? 'approved' : 'rejected', req.user.id, id]
                );
                break;

            case 'contract':
                const [contracts] = await pool.query('SELECT * FROM contracts WHERE id = ?', [id]);
                if (contracts.length === 0) throw new Error('Contract not found');
                previousData = { status: contracts[0].status };
                
                await pool.query(
                    `UPDATE contracts SET status = ?, dsf_approved_by = ?, dsf_approved_at = NOW() WHERE id = ?`,
                    [action === 'approve' ? 'dsf_approved' : 'rejected', req.user.id, id]
                );
                break;

            case 'scholarship':
                const [scholarships] = await pool.query('SELECT * FROM scholarship_applications WHERE id = ?', [id]);
                if (scholarships.length === 0) throw new Error('Scholarship application not found');
                previousData = { status: scholarships[0].status };
                
                await pool.query(
                    `UPDATE scholarship_applications SET status = ?, reviewed_by = ?, reviewed_at = NOW() WHERE id = ?`,
                    [action === 'approve' ? 'verified' : 'rejected', req.user.id, id]
                );
                break;

            default:
                return res.status(400).json({ success: false, message: 'Invalid type' });
        }

        // Log the override action
        await logAdminAction(req.user.id, 'OVERRIDE_APPROVAL', type, id, previousData, { ...newData, reason });

        res.json({
            success: true,
            message: `${type} ${action === 'approve' ? 'approved' : 'rejected'} successfully via admin override`
        });
    } catch (error) {
        console.error('Override approval error:', error);
        res.status(500).json({ success: false, message: 'Failed to override approval: ' + error.message });
    }
});

// =====================================================
// AUDIT TRAIL
// =====================================================

// Get audit logs
router.get('/audit-logs', authenticateToken, requireRole('admin'), async (req, res) => {
    try {
        const { action, targetType, startDate, endDate, userId, page = 1, limit = 50 } = req.query;
        const offset = (page - 1) * limit;

        // Ensure table exists
        await ensureAuditLogsTableExists();

        let query = `
            SELECT al.*, u.full_name as admin_name, u.email as admin_email
            FROM admin_audit_logs al
            JOIN users u ON al.admin_id = u.id
            WHERE 1=1
        `;
        const params = [];

        if (action) {
            query += ` AND al.action = ?`;
            params.push(action);
        }
        if (targetType) {
            query += ` AND al.target_type = ?`;
            params.push(targetType);
        }
        if (startDate) {
            query += ` AND al.created_at >= ?`;
            params.push(startDate);
        }
        if (endDate) {
            query += ` AND al.created_at <= ?`;
            params.push(endDate);
        }
        if (userId) {
            query += ` AND al.admin_id = ?`;
            params.push(userId);
        }

        // Get total count
        const countQuery = query.replace(/SELECT.*FROM/, 'SELECT COUNT(*) as total FROM');
        const [[{ total }]] = await pool.query(countQuery, params);

        query += ` ORDER BY al.created_at DESC LIMIT ? OFFSET ?`;
        params.push(parseInt(limit), parseInt(offset));

        const [logs] = await pool.query(query, params);

        res.json({
            success: true,
            logs,
            pagination: {
                total,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Get audit logs error:', error);
        res.status(500).json({ success: false, message: 'Failed to get audit logs: ' + error.message });
    }
});

// =====================================================
// DASHBOARD STATISTICS
// =====================================================

// Get admin dashboard statistics
router.get('/statistics', authenticateToken, requireRole('admin'), async (req, res) => {
    try {
        // User statistics
        const [[userStats]] = await pool.query(`
            SELECT 
                COUNT(*) as total_users,
                SUM(CASE WHEN role = 'student' THEN 1 ELSE 0 END) as students,
                SUM(CASE WHEN role = 'work_supervisor' THEN 1 ELSE 0 END) as supervisors,
                SUM(CASE WHEN role = 'student_welfare' THEN 1 ELSE 0 END) as welfare,
                SUM(CASE WHEN role = 'finance_office' THEN 1 ELSE 0 END) as finance,
                SUM(CASE WHEN role = 'dsf' THEN 1 ELSE 0 END) as dsf,
                SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) as admins,
                SUM(CASE WHEN is_approved = TRUE THEN 1 ELSE 0 END) as active_users,
                SUM(CASE WHEN is_approved = FALSE OR is_approved IS NULL THEN 1 ELSE 0 END) as pending_users
            FROM users
        `);

        // Job statistics
        const [[jobStats]] = await pool.query(`
            SELECT 
                COUNT(*) as total_jobs,
                SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved_jobs,
                SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_jobs,
                SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected_jobs
            FROM jobs
        `);

        // Contract statistics
        const [[contractStats]] = await pool.query(`
            SELECT 
                COUNT(*) as total_contracts,
                SUM(CASE WHEN status IN ('dsf_approved', 'active') THEN 1 ELSE 0 END) as active_contracts,
                SUM(CASE WHEN status = 'pending_dsf' THEN 1 ELSE 0 END) as pending_contracts,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_contracts
            FROM contracts
        `);

        // Recent activities (last 7 days)
        let recentActivities = [];
        try {
            const [activities] = await pool.query(`
                SELECT al.*, u.full_name as admin_name
                FROM admin_audit_logs al
                JOIN users u ON al.admin_id = u.id
                ORDER BY al.created_at DESC
                LIMIT 10
            `);
            recentActivities = activities;
        } catch (activityError) {
            // If table doesn't exist, create it
            if (activityError.code === 'ER_NO_SUCH_TABLE') {
                console.log('Creating admin_audit_logs table...');
                await pool.query(`
                    CREATE TABLE IF NOT EXISTS admin_audit_logs (
                        id INT PRIMARY KEY AUTO_INCREMENT,
                        admin_id INT NOT NULL,
                        action VARCHAR(50) NOT NULL,
                        target_type VARCHAR(50) NOT NULL,
                        target_id INT NOT NULL,
                        previous_data JSON NULL,
                        new_data JSON NULL,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE CASCADE,
                        INDEX idx_action (action),
                        INDEX idx_target (target_type, target_id),
                        INDEX idx_admin (admin_id),
                        INDEX idx_created (created_at)
                    )
                `);
                console.log('admin_audit_logs table created successfully');
            } else {
                console.error('Error fetching recent activities:', activityError);
            }
        }

        res.json({
            success: true,
            statistics: {
                users: userStats,
                jobs: jobStats,
                contracts: contractStats,
                recentActivities
            }
        });
    } catch (error) {
        console.error('Get statistics error:', error);
        res.status(500).json({ success: false, message: 'Failed to get statistics: ' + error.message });
    }
});

// =====================================================
// HELPER FUNCTIONS
// =====================================================

// Ensure admin_audit_logs table exists
async function ensureAuditLogsTableExists() {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS admin_audit_logs (
                id INT PRIMARY KEY AUTO_INCREMENT,
                admin_id INT NOT NULL,
                action VARCHAR(50) NOT NULL,
                target_type VARCHAR(50) NOT NULL,
                target_id INT NOT NULL,
                previous_data JSON NULL,
                new_data JSON NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE CASCADE,
                INDEX idx_action (action),
                INDEX idx_target (target_type, target_id),
                INDEX idx_admin (admin_id),
                INDEX idx_created (created_at)
            )
        `);
    } catch (error) {
        console.error('Error ensuring audit logs table exists:', error);
    }
}

async function logAdminAction(adminId, action, targetType, targetId, previousData, newData) {
    try {
        // Ensure table exists first
        await ensureAuditLogsTableExists();
        
        await pool.query(
            `INSERT INTO admin_audit_logs (admin_id, action, target_type, target_id, previous_data, new_data)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [adminId, action, targetType, targetId, 
             previousData ? JSON.stringify(previousData) : null,
             newData ? JSON.stringify(newData) : null]
        );
        console.log(`Admin action logged: ${action} on ${targetType}:${targetId}`);
    } catch (error) {
        console.error('Failed to log admin action:', error);
    }
}

module.exports = router;

