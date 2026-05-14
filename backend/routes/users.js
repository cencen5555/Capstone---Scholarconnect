const express = require('express');
const bcrypt = require('bcryptjs');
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
                    (SELECT COUNT(*) FROM applications a WHERE a.user_id = u.id AND a.status = 'approved') as active_jobs,
                    (SELECT GROUP_CONCAT(DISTINCT j.department SEPARATOR ', ') 
                     FROM applications a2 
                     JOIN jobs j ON a2.job_id = j.id 
                     WHERE a2.user_id = u.id AND a2.status = 'approved') as working_departments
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

// =====================================================
// REGISTRATION APPROVAL (Student Welfare)
// =====================================================

// Get pending registration requests
router.get('/pending-registrations', authenticateToken, requireRole('student_welfare'), async (req, res) => {
    try {
        const [pendingUsers] = await pool.query(
            `SELECT id, email, role, full_name, student_id, major, year_of_study, gpa, 
                    phone_number, department, created_at
             FROM users 
             WHERE is_approved = FALSE OR is_approved IS NULL
             ORDER BY created_at ASC`
        );

        res.json({
            success: true,
            pendingUsers
        });

    } catch (error) {
        console.error('Get pending registrations error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get pending registrations: ' + error.message
        });
    }
});

// Approve user registration
router.patch('/:id/approve', authenticateToken, requireRole('student_welfare'), async (req, res) => {
    try {
        const userId = req.params.id;

        // Check if user exists
        const [users] = await pool.query('SELECT * FROM users WHERE id = ?', [userId]);
        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const user = users[0];

        if (user.is_approved) {
            return res.status(400).json({
                success: false,
                message: 'User is already approved'
            });
        }

        await pool.query(
            `UPDATE users SET is_approved = TRUE, approved_by = ?, approved_at = NOW() WHERE id = ?`,
            [req.user.id, userId]
        );

        res.json({
            success: true,
            message: `${user.full_name}'s registration has been approved`
        });

    } catch (error) {
        console.error('Approve registration error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to approve registration: ' + error.message
        });
    }
});

// Reject user registration (delete account)
router.delete('/:id/reject', authenticateToken, requireRole('student_welfare'), async (req, res) => {
    try {
        const userId = req.params.id;
        const { reason } = req.body;

        // Check if user exists
        const [users] = await pool.query('SELECT * FROM users WHERE id = ?', [userId]);
        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const user = users[0];

        if (user.is_approved) {
            return res.status(400).json({
                success: false,
                message: 'Cannot reject an already approved user'
            });
        }

        // Delete user (cascades to profiles)
        await pool.query('DELETE FROM users WHERE id = ?', [userId]);

        res.json({
            success: true,
            message: `${user.full_name}'s registration has been rejected`
        });

    } catch (error) {
        console.error('Reject registration error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to reject registration: ' + error.message
        });
    }
});

// Get approved users count
router.get('/registration-stats', authenticateToken, requireRole('student_welfare'), async (req, res) => {
    try {
        const [[stats]] = await pool.query(
            `SELECT 
                COUNT(*) as total_users,
                SUM(CASE WHEN is_approved = TRUE OR is_approved IS NULL THEN 1 ELSE 0 END) as approved_users,
                SUM(CASE WHEN is_approved = FALSE THEN 1 ELSE 0 END) as pending_users,
                SUM(CASE WHEN role = 'student' AND (is_approved = FALSE) THEN 1 ELSE 0 END) as pending_students,
                SUM(CASE WHEN role = 'work_supervisor' AND (is_approved = FALSE) THEN 1 ELSE 0 END) as pending_supervisors
             FROM users`
        );

        res.json({
            success: true,
            stats
        });

    } catch (error) {
        console.error('Get registration stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get stats: ' + error.message
        });
    }
});

// Get approved students count (for Finance dashboard)
router.get('/approved-students-count', authenticateToken, async (req, res) => {
    const allowedRoles = ['finance_office', 'dsf', 'student_welfare', 'admin'];
    if (!allowedRoles.includes(req.user.role)) {
        return res.status(403).json({ success: false, message: 'Access denied' });
    }
    
    try {
        const [[stats]] = await pool.query(
            `SELECT 
                COUNT(*) as total_approved_students
             FROM users 
             WHERE role = 'student' AND (is_approved = TRUE OR is_approved IS NULL)`
        );

        res.json({
            success: true,
            count: stats.total_approved_students || 0
        });

    } catch (error) {
        console.error('Get approved students count error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get count: ' + error.message
        });
    }
});

// =====================================================
// PROFILE MANAGEMENT
// =====================================================

// Get current user profile
router.get('/profile', authenticateToken, async (req, res) => {
    try {
        const [users] = await pool.query(
            `SELECT id, email, role, full_name, student_id, major, year_of_study, 
                    gpa, phone_number, department, created_at, updated_at
             FROM users WHERE id = ?`,
            [req.user.id]
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.json({
            success: true,
            profile: users[0]
        });

    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get profile: ' + error.message
        });
    }
});

// Update current user profile
router.put('/profile', authenticateToken, async (req, res) => {
    try {
        const { fullName, phoneNumber, department, major, yearOfStudy, gpa } = req.body;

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
            [fullName, phoneNumber, department, major, yearOfStudy, gpa, req.user.id]
        );

        // Fetch updated profile
        const [users] = await pool.query(
            `SELECT id, email, role, full_name, student_id, major, year_of_study, 
                    gpa, phone_number, department, created_at, updated_at
             FROM users WHERE id = ?`,
            [req.user.id]
        );

        res.json({
            success: true,
            message: 'Profile updated successfully',
            profile: users[0]
        });

    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update profile: ' + error.message
        });
    }
});

// Change password
router.post('/change-password', authenticateToken, async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: 'Current password and new password are required'
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'New password must be at least 6 characters long'
            });
        }

        // Get current user with password
        const [users] = await pool.query(
            'SELECT * FROM users WHERE id = ?',
            [req.user.id]
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const user = users[0];

        // Verify current password
        const isValidPassword = await bcrypt.compare(currentPassword, user.password);

        if (!isValidPassword) {
            return res.status(401).json({
                success: false,
                message: 'Current password is incorrect'
            });
        }

        // Hash new password
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

        // Update password
        await pool.query(
            'UPDATE users SET password = ?, updated_at = NOW() WHERE id = ?',
            [hashedPassword, req.user.id]
        );

        res.json({
            success: true,
            message: 'Password changed successfully'
        });

    } catch (error) {
        console.error('Change password error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to change password: ' + error.message
        });
    }
});

// =====================================================
// GLOBAL SEARCH
// =====================================================

// Search across students, jobs, departments
router.get('/search', authenticateToken, async (req, res) => {
    try {
        const { query, type } = req.query;
        const userRole = req.user.role;

        if (!query || query.trim().length < 2) {
            return res.json({
                success: true,
                results: { students: [], jobs: [], supervisors: [] }
            });
        }

        const searchTerm = `%${query.trim()}%`;
        const results = { students: [], jobs: [], supervisors: [] };

        // Search students (available to welfare, dsf, supervisors)
        if (['student_welfare', 'dsf', 'work_supervisor', 'finance_office', 'admin'].includes(userRole)) {
            if (!type || type === 'students') {
                let studentQuery = `
                    SELECT u.id, u.email, u.full_name, u.student_id, u.major, u.department, u.phone_number,
                           (SELECT COUNT(*) FROM contracts c WHERE c.student_id = u.id AND c.status IN ('dsf_approved', 'active')) as active_contracts
                    FROM users u
                    WHERE u.role = 'student' AND (u.is_approved = TRUE OR u.is_approved IS NULL)
                    AND (u.full_name LIKE ? OR u.student_id LIKE ? OR u.email LIKE ? OR u.major LIKE ?)
                `;
                const studentParams = [searchTerm, searchTerm, searchTerm, searchTerm];

                // Work supervisors can only see their students
                if (userRole === 'work_supervisor') {
                    studentQuery = `
                        SELECT DISTINCT u.id, u.email, u.full_name, u.student_id, u.major, u.department, u.phone_number,
                               (SELECT COUNT(*) FROM contracts c WHERE c.student_id = u.id AND c.status IN ('dsf_approved', 'active')) as active_contracts
                        FROM users u
                        JOIN contracts c ON u.id = c.student_id
                        WHERE c.supervisor_id = ? AND c.status IN ('dsf_approved', 'active')
                        AND (u.full_name LIKE ? OR u.student_id LIKE ? OR u.email LIKE ? OR u.major LIKE ?)
                    `;
                    studentParams.unshift(req.user.id);
                }

                studentQuery += ' ORDER BY u.full_name LIMIT 20';
                const [students] = await pool.query(studentQuery, studentParams);
                results.students = students;
            }
        }

        // Search jobs (available to all roles)
        if (!type || type === 'jobs') {
            let jobQuery = `
                SELECT j.id, j.title, j.department, j.type, j.status, j.applicants,
                       u.full_name as supervisor_name
                FROM jobs j
                LEFT JOIN users u ON j.created_by = u.id
                WHERE (j.title LIKE ? OR j.department LIKE ? OR j.description LIKE ?)
            `;
            const jobParams = [searchTerm, searchTerm, searchTerm];

            // Work supervisors only see their own jobs
            if (userRole === 'work_supervisor') {
                jobQuery += ' AND j.created_by = ?';
                jobParams.push(req.user.id);
            }

            jobQuery += ' ORDER BY j.created_at DESC LIMIT 20';
            const [jobs] = await pool.query(jobQuery, jobParams);
            results.jobs = jobs;
        }

        // Search supervisors (available to welfare, dsf, finance)
        if (['student_welfare', 'dsf', 'finance_office', 'admin'].includes(userRole)) {
            if (!type || type === 'supervisors') {
                const [supervisors] = await pool.query(
                    `SELECT u.id, u.email, u.full_name, u.department,
                            (SELECT COUNT(*) FROM jobs j WHERE j.created_by = u.id) as total_jobs,
                            (SELECT COUNT(*) FROM contracts c WHERE c.supervisor_id = u.id AND c.status IN ('dsf_approved', 'active')) as active_students
                     FROM users u
                     WHERE u.role = 'work_supervisor' AND (u.is_approved = TRUE OR u.is_approved IS NULL)
                     AND (u.full_name LIKE ? OR u.department LIKE ? OR u.email LIKE ?)
                     ORDER BY u.full_name LIMIT 20`,
                    [searchTerm, searchTerm, searchTerm]
                );
                results.supervisors = supervisors;
            }
        }

        res.json({
            success: true,
            query: query.trim(),
            results
        });

    } catch (error) {
        console.error('Search error:', error);
        res.status(500).json({
            success: false,
            message: 'Search failed: ' + error.message
        });
    }
});

// =====================================================
// WORK REQUIREMENTS (Finance Dashboard)
// =====================================================

// Get work requirements settings
router.get('/work-requirements', authenticateToken, async (req, res) => {
    const allowedRoles = ['finance_office', 'dsf', 'student_welfare', 'admin'];
    if (!allowedRoles.includes(req.user.role)) {
        return res.status(403).json({ success: false, message: 'Access denied' });
    }
    try {
        // Try to get from settings table, or return defaults
        const [settings] = await pool.query(
            `SELECT * FROM work_requirements WHERE id = 1`
        );

        if (settings.length === 0) {
            // Return defaults if no settings exist
            return res.json({
                success: true,
                requirements: {
                    target_working_students: 100,
                    required_hours_per_student: 20,
                    max_hours_per_week: 40,
                    min_hours_per_week: 10,
                    updated_at: null,
                    updated_by: null
                }
            });
        }

        res.json({
            success: true,
            requirements: settings[0]
        });

    } catch (error) {
        // If table doesn't exist, return defaults
        if (error.code === 'ER_NO_SUCH_TABLE') {
            return res.json({
                success: true,
                requirements: {
                    target_working_students: 100,
                    required_hours_per_student: 20,
                    max_hours_per_week: 40,
                    min_hours_per_week: 10,
                    updated_at: null,
                    updated_by: null
                }
            });
        }
        
        console.error('Get work requirements error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get work requirements: ' + error.message
        });
    }
});

// Update work requirements settings
router.put('/work-requirements', authenticateToken, requireRole('finance_office'), async (req, res) => {
    try {
        const { targetWorkingStudents, requiredHoursPerStudent, maxHoursPerWeek, minHoursPerWeek } = req.body;

        // Create or update settings
        await pool.query(`
            INSERT INTO work_requirements (id, target_working_students, required_hours_per_student, max_hours_per_week, min_hours_per_week, updated_by, updated_at)
            VALUES (1, ?, ?, ?, ?, ?, NOW())
            ON DUPLICATE KEY UPDATE
                target_working_students = VALUES(target_working_students),
                required_hours_per_student = VALUES(required_hours_per_student),
                max_hours_per_week = VALUES(max_hours_per_week),
                min_hours_per_week = VALUES(min_hours_per_week),
                updated_by = VALUES(updated_by),
                updated_at = NOW()
        `, [targetWorkingStudents || 100, requiredHoursPerStudent || 20, maxHoursPerWeek || 40, minHoursPerWeek || 10, req.user.id]);

        // Get updated settings
        const [settings] = await pool.query(`SELECT * FROM work_requirements WHERE id = 1`);

        res.json({
            success: true,
            message: 'Work requirements updated successfully',
            requirements: settings[0]
        });

    } catch (error) {
        console.error('Update work requirements error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update work requirements: ' + error.message
        });
    }
});

// Get work statistics for Finance dashboard
router.get('/work-statistics', authenticateToken, async (req, res) => {
    const allowedRoles = ['finance_office', 'dsf', 'student_welfare', 'admin'];
    if (!allowedRoles.includes(req.user.role)) {
        return res.status(403).json({ success: false, message: 'Access denied' });
    }
    try {
        const { month, year } = req.query;
        const currentMonth = month || new Date().getMonth() + 1;
        const currentYear = year || new Date().getFullYear();

        // Get active students count
        const [[activeStudents]] = await pool.query(`
            SELECT COUNT(DISTINCT c.student_id) as count
            FROM contracts c
            WHERE c.status IN ('dsf_approved', 'active')
        `);

        // Get total hours this month
        const [[monthlyHours]] = await pool.query(`
            SELECT COALESCE(SUM(hours_worked), 0) as total_hours
            FROM daily_time_records
            WHERE MONTH(record_date) = ? AND YEAR(record_date) = ?
        `, [currentMonth, currentYear]);

        // Get students meeting requirements (e.g., 20 hours/week = 80 hours/month minimum)
        const [[meetingRequirements]] = await pool.query(`
            SELECT COUNT(DISTINCT d.student_id) as count
            FROM daily_time_records d
            JOIN contracts c ON d.contract_id = c.id
            WHERE c.status IN ('dsf_approved', 'active')
            AND MONTH(d.record_date) = ? AND YEAR(d.record_date) = ?
            GROUP BY d.student_id
            HAVING SUM(d.hours_worked) >= 20
        `, [currentMonth, currentYear]);

        // Get departments with working students and required hours
        const [departmentBreakdown] = await pool.query(`
            SELECT j.department, 
                   COUNT(DISTINCT c.student_id) as student_count,
                   COALESCE(SUM(d.hours_worked), 0) as total_hours,
                   COALESCE(SUM(DISTINCT COALESCE(c.working_hours, j.required_working_hours, 0)), 0) as required_hours
            FROM contracts c
            JOIN jobs j ON c.job_id = j.id
            LEFT JOIN daily_time_records d ON c.id = d.contract_id 
                AND MONTH(d.record_date) = ? AND YEAR(d.record_date) = ?
            WHERE c.status IN ('dsf_approved', 'active')
            GROUP BY j.department
            ORDER BY student_count DESC
        `, [currentMonth, currentYear]);

        res.json({
            success: true,
            statistics: {
                activeStudents: activeStudents.count || 0,
                totalMonthlyHours: parseFloat(monthlyHours.total_hours || 0).toFixed(2),
                studentsMeetingRequirements: meetingRequirements?.count || 0,
                departmentBreakdown,
                month: currentMonth,
                year: currentYear
            }
        });

    } catch (error) {
        console.error('Get work statistics error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get statistics: ' + error.message
        });
    }
});

// Get students in a department with their work hours
router.get('/department-students-hours', authenticateToken, async (req, res) => {
    const allowedRoles = ['finance_office', 'dsf', 'student_welfare', 'admin'];
    if (!allowedRoles.includes(req.user.role)) {
        return res.status(403).json({ success: false, message: 'Access denied' });
    }
    
    try {
        const { department, month, year } = req.query;
        const currentMonth = month || new Date().getMonth() + 1;
        const currentYear = year || new Date().getFullYear();
        
        if (!department) {
            return res.status(400).json({ 
                success: false, 
                message: 'Department is required' 
            });
        }

        // Get students in the department with their total hours for the period
        // Also include required working hours from the job (set by finance) or contract
        const [students] = await pool.query(`
            SELECT 
                u.id,
                u.full_name,
                u.student_id,
                j.title as job_title,
                COALESCE(c.working_hours, j.required_working_hours, 0) as required_hours,
                COALESCE(SUM(d.hours_worked), 0) as total_hours
            FROM contracts c
            JOIN users u ON c.student_id = u.id
            JOIN jobs j ON c.job_id = j.id
            LEFT JOIN daily_time_records d ON c.id = d.contract_id 
                AND MONTH(d.record_date) = ? AND YEAR(d.record_date) = ?
            WHERE c.status IN ('dsf_approved', 'active')
                AND j.department = ?
            GROUP BY u.id, u.full_name, u.student_id, j.title, c.working_hours, j.required_working_hours
            ORDER BY total_hours DESC, u.full_name ASC
        `, [currentMonth, currentYear, department]);

        // Calculate total required hours for the department
        const totalRequiredHours = students.reduce((sum, s) => sum + (parseFloat(s.required_hours) || 0), 0);

        res.json({
            success: true,
            students,
            department,
            month: currentMonth,
            year: currentYear,
            totalRequiredHours
        });

    } catch (error) {
        console.error('Get department students error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get department students: ' + error.message
        });
    }
});

// =====================================================
// RATE PER HOUR (Finance Dashboard - Semester Setting)
// =====================================================

// Get rate per hour
router.get('/rate-per-hour', authenticateToken, async (req, res) => {
    try {
        const [settings] = await pool.query(
            `SELECT rate_per_hour FROM work_requirements WHERE id = 1`
        );

        if (settings.length === 0 || settings[0].rate_per_hour === null) {
            return res.json({
                success: true,
                rate: 0
            });
        }

        res.json({
            success: true,
            rate: parseFloat(settings[0].rate_per_hour) || 0
        });

    } catch (error) {
        // If column doesn't exist, try to add it
        if (error.code === 'ER_BAD_FIELD_ERROR') {
            try {
                await pool.query(`ALTER TABLE work_requirements ADD COLUMN rate_per_hour DECIMAL(10,2) DEFAULT 0`);
                return res.json({ success: true, rate: 0 });
            } catch (alterError) {
                console.log("Could not add rate_per_hour column:", alterError);
            }
        }
        
        console.error('Get rate per hour error:', error);
        res.json({ success: true, rate: 0 });
    }
});

// Update rate per hour
router.post('/rate-per-hour', authenticateToken, requireRole('finance_office'), async (req, res) => {
    try {
        const { rate } = req.body;

        if (rate === undefined || rate === null || isNaN(parseFloat(rate))) {
            return res.status(400).json({
                success: false,
                message: 'Invalid rate value'
            });
        }

        // Try to update the rate_per_hour column
        try {
            await pool.query(
                `UPDATE work_requirements SET rate_per_hour = ?, updated_by = ?, updated_at = NOW() WHERE id = 1`,
                [parseFloat(rate), req.user.id]
            );
        } catch (updateError) {
            // If column doesn't exist, add it first
            if (updateError.code === 'ER_BAD_FIELD_ERROR') {
                await pool.query(`ALTER TABLE work_requirements ADD COLUMN rate_per_hour DECIMAL(10,2) DEFAULT 0`);
                await pool.query(
                    `UPDATE work_requirements SET rate_per_hour = ?, updated_by = ?, updated_at = NOW() WHERE id = 1`,
                    [parseFloat(rate), req.user.id]
                );
            } else {
                throw updateError;
            }
        }

        console.log(`Rate per hour updated to ${rate} by user ${req.user.id}`);

        res.json({
            success: true,
            message: 'Rate per hour saved successfully',
            rate: parseFloat(rate)
        });

    } catch (error) {
        console.error('Update rate per hour error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update rate per hour: ' + error.message
        });
    }
});

module.exports = router;

