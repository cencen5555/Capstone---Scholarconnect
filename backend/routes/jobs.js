const express = require('express');
const { pool } = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// Get all approved jobs (for students) - only Finance Office AND Student Welfare approved
router.get('/approved', authenticateToken, async (req, res) => {
    try {
        const [jobs] = await pool.query(
            `SELECT j.*, u.full_name as submitted_by_name 
             FROM jobs j 
             LEFT JOIN users u ON j.created_by = u.id 
             WHERE j.status = 'approved' 
             ORDER BY j.created_at DESC`
        );

        res.json({
            success: true,
            jobs
        });

    } catch (error) {
        console.error('Get approved jobs error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get jobs: ' + error.message
        });
    }
});

// Get jobs pending Finance Office approval (for Finance Office)
router.get('/pending-finance', authenticateToken, requireRole('finance_office'), async (req, res) => {
    try {
        const [jobs] = await pool.query(
            `SELECT j.*, u.full_name as submitted_by_name 
             FROM jobs j 
             LEFT JOIN users u ON j.created_by = u.id 
             WHERE j.status = 'pending' 
             ORDER BY j.created_at DESC`
        );

        res.json({
            success: true,
            jobs
        });

    } catch (error) {
        console.error('Get pending finance jobs error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get jobs: ' + error.message
        });
    }
});

// Get Finance approved jobs (for Finance Office dashboard)
router.get('/finance-approved', authenticateToken, requireRole('finance_office'), async (req, res) => {
    try {
        const [jobs] = await pool.query(
            `SELECT j.*, u.full_name as submitted_by_name,
                    (SELECT COUNT(*) FROM applications WHERE job_id = j.id) as applicant_count
             FROM jobs j 
             LEFT JOIN users u ON j.created_by = u.id 
             WHERE j.status IN ('finance_approved', 'approved') 
             ORDER BY j.created_at DESC`
        );

        res.json({
            success: true,
            jobs
        });

    } catch (error) {
        console.error('Get finance approved jobs error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get jobs: ' + error.message
        });
    }
});

// Get pending jobs for Student Welfare (only finance_approved jobs)
router.get('/pending', authenticateToken, requireRole('student_welfare'), async (req, res) => {
    try {
        const [jobs] = await pool.query(
            `SELECT j.*, u.full_name as submitted_by_name 
             FROM jobs j 
             LEFT JOIN users u ON j.created_by = u.id 
             WHERE j.status = 'finance_approved' 
             ORDER BY j.created_at DESC`
        );

        res.json({
            success: true,
            jobs
        });

    } catch (error) {
        console.error('Get pending jobs error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get jobs: ' + error.message
        });
    }
});

// Get jobs by department (for work supervisors)
router.get('/department/:department', authenticateToken, requireRole('work_supervisor'), async (req, res) => {
    try {
        const [jobs] = await pool.query(
            `SELECT j.*, u.full_name as submitted_by_name,
                    (SELECT COUNT(*) FROM applications WHERE job_id = j.id) as applicant_count
             FROM jobs j 
             LEFT JOIN users u ON j.created_by = u.id 
             WHERE j.department = ? 
             ORDER BY j.created_at DESC`,
            [req.params.department]
        );

        res.json({
            success: true,
            jobs
        });

    } catch (error) {
        console.error('Get department jobs error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get jobs: ' + error.message
        });
    }
});

// Get jobs created by current user (for Work Supervisors)
router.get('/my-jobs', authenticateToken, async (req, res) => {
    try {
        const [jobs] = await pool.query(
            `SELECT j.*,
                    (SELECT COUNT(*) FROM applications WHERE job_id = j.id) as applicant_count
             FROM jobs j 
             WHERE j.created_by = ? 
             ORDER BY j.created_at DESC`,
            [req.user.id]
        );

        res.json({
            success: true,
            jobs
        });

    } catch (error) {
        console.error('Get my jobs error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get jobs: ' + error.message
        });
    }
});

// Create new job (Work Supervisor creates job request)
router.post('/', authenticateToken, requireRole('work_supervisor'), async (req, res) => {
    try {
        const { title, description, department, requirements, deadline } = req.body;

        if (!title || !description || !department) {
            return res.status(400).json({
                success: false,
                message: 'Title, description, and department are required'
            });
        }

        // Work Scholarship jobs are always Part-time
        const jobType = 'Part-time';

        // Job starts as 'pending' - needs Finance Office approval first
        const [result] = await pool.query(
            `INSERT INTO jobs (title, type, description, department, requirements, deadline, status, created_by, submitted_by)
             VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
            [title, jobType, description, department, requirements, deadline, req.user.id, req.user.email]
        );

        res.status(201).json({
            success: true,
            message: 'Job request submitted to Finance Office for approval',
            jobId: result.insertId
        });

    } catch (error) {
        console.error('Create job error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create job: ' + error.message
        });
    }
});

// Finance Office: Approve/reject job request (makes job directly visible to students)
router.patch('/:id/finance-approve', authenticateToken, requireRole('finance_office'), async (req, res) => {
    try {
        const { status, rejectionReason } = req.body;
        const jobId = req.params.id;

        if (!['approved', 'rejected'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Status must be either approved or rejected'
            });
        }

        if (status === 'approved') {
            // Finance Office approval makes job immediately visible to students
            await pool.query(
                `UPDATE jobs SET 
                    status = 'approved',
                    finance_approved_by = ?,
                    finance_approved_at = NOW(),
                    updated_at = NOW()
                 WHERE id = ?`,
                [req.user.id, jobId]
            );
        } else {
            await pool.query(
                `UPDATE jobs SET 
                    status = 'rejected',
                    rejection_reason = ?,
                    updated_at = NOW()
                 WHERE id = ?`,
                [rejectionReason, jobId]
            );
        }

        res.json({
            success: true,
            message: status === 'approved' 
                ? 'Job approved! It is now visible to students.'
                : 'Job request rejected'
        });

    } catch (error) {
        console.error('Finance approve job error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update job: ' + error.message
        });
    }
});

// Get single job by ID
router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const [jobs] = await pool.query(
            `SELECT j.*, u.full_name as submitted_by_name,
                    (SELECT COUNT(*) FROM applications WHERE job_id = j.id) as applicant_count
             FROM jobs j 
             LEFT JOIN users u ON j.created_by = u.id 
             WHERE j.id = ?`,
            [req.params.id]
        );

        if (jobs.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Job not found'
            });
        }

        res.json({
            success: true,
            job: jobs[0]
        });

    } catch (error) {
        console.error('Get job error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get job: ' + error.message
        });
    }
});

module.exports = router;

