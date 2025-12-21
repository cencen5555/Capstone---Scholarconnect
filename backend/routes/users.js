const express = require('express');
const { pool } = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// Get user by email
router.get('/email/:email', authenticateToken, async (req, res) => {
    try {
        const [users] = await pool.query(
            'SELECT id, email, role, full_name, student_id, major, year_of_study, gpa, phone_number, department, created_at FROM users WHERE email = ?',
            [req.params.email]
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.json({
            success: true,
            user: users[0]
        });

    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get user: ' + error.message
        });
    }
});

// Update user
router.put('/:id', authenticateToken, async (req, res) => {
    try {
        const { fullName, phoneNumber, department, major, yearOfStudy, gpa } = req.body;
        const userId = req.params.id;

        // Users can only update their own profile
        if (req.user.id !== parseInt(userId)) {
            return res.status(403).json({
                success: false,
                message: 'You can only update your own profile'
            });
        }

        await pool.query(
            `UPDATE users SET 
                full_name = COALESCE(?, full_name),
                phone_number = COALESCE(?, phone_number),
                department = COALESCE(?, department),
                major = COALESCE(?, major),
                year_of_study = COALESCE(?, year_of_study),
                gpa = COALESCE(?, gpa),
                updated_at = NOW()
             WHERE id = ?`,
            [fullName, phoneNumber, department, major, yearOfStudy, gpa, userId]
        );

        res.json({
            success: true,
            message: 'User updated successfully'
        });

    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update user: ' + error.message
        });
    }
});

// Get all users (admin only - for future use)
router.get('/', authenticateToken, requireRole('admin'), async (req, res) => {
    try {
        const [users] = await pool.query(
            'SELECT id, email, role, full_name, created_at FROM users ORDER BY created_at DESC'
        );

        res.json({
            success: true,
            users
        });

    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get users: ' + error.message
        });
    }
});

// Get all students (for student welfare)
router.get('/students', authenticateToken, requireRole('student_welfare'), async (req, res) => {
    try {
        const [students] = await pool.query(
            `SELECT u.id, u.email, u.full_name, u.student_id, u.major, u.year_of_study, u.gpa, u.phone_number, u.created_at,
                    (SELECT COUNT(*) FROM applications a WHERE a.user_id = u.id AND a.status = 'approved') as active_jobs
             FROM users u 
             WHERE u.role = 'student' 
             ORDER BY u.created_at DESC`
        );

        res.json({
            success: true,
            students
        });

    } catch (error) {
        console.error('Get students error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get students: ' + error.message
        });
    }
});

// Get department statistics (for student welfare)
router.get('/department-stats', authenticateToken, requireRole('student_welfare'), async (req, res) => {
    try {
        // Get count of working students per department
        const [departmentStats] = await pool.query(
            `SELECT 
                j.department,
                COUNT(DISTINCT CASE WHEN a.status = 'approved' THEN a.user_id END) as working_students,
                COUNT(DISTINCT j.id) as total_jobs,
                COUNT(DISTINCT CASE WHEN j.status = 'approved' THEN j.id END) as approved_jobs,
                COUNT(DISTINCT CASE WHEN a.status = 'pending' THEN a.id END) as pending_applications
             FROM jobs j
             LEFT JOIN applications a ON j.id = a.job_id
             GROUP BY j.department
             ORDER BY working_students DESC`
        );

        res.json({
            success: true,
            departmentStats
        });

    } catch (error) {
        console.error('Get department stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get department stats: ' + error.message
        });
    }
});

module.exports = router;

