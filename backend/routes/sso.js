const express = require('express');
const { pool } = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// =====================================================
// SSO DASHBOARD - Get pending policy adherence approvals
// =====================================================

// Get applications pending SSO approval (requirement #5)
router.get('/pending', authenticateToken, requireRole('sso'), async (req, res) => {
    try {
        const [applications] = await pool.query(
            `SELECT sa.id, sa.full_name, sa.email, sa.course_of_study, sa.year_level,
                    sa.previous_department, sa.work_supervisor, sa.applicant_type,
                    sa.sso_approval_status, sa.sso_sent_at, sa.submitted_at,
                    sa.dsf_commitment_status, sa.grades_upload, sa.evaluation_form_upload,
                    sa.convocation_grade_upload, sa.requirements_step
             FROM scholarship_applications sa
             WHERE sa.applicant_type = 'returning'
               AND sa.sso_sent_at IS NOT NULL
               AND sa.sso_approval_status = 'pending'
             ORDER BY sa.sso_sent_at ASC`
        );

        res.json({
            success: true,
            applications
        });
    } catch (error) {
        console.error('Get SSO pending error:', error);
        res.status(500).json({ success: false, message: 'Failed to get pending applications: ' + error.message });
    }
});

// Get all applications for SSO review
router.get('/all', authenticateToken, requireRole('sso'), async (req, res) => {
    try {
        const { status } = req.query;
        
        let query = `
            SELECT sa.id, sa.full_name, sa.email, sa.course_of_study, sa.year_level,
                   sa.previous_department, sa.work_supervisor, sa.applicant_type,
                   sa.sso_approval_status, sa.sso_sent_at, sa.submitted_at,
                   sa.dsf_commitment_status, sa.status as application_status,
                   u.full_name as sso_reviewer_name
            FROM scholarship_applications sa
            LEFT JOIN users u ON sa.sso_approved_by = u.id
            WHERE sa.applicant_type = 'returning'
        `;
        const params = [];

        if (status) {
            query += ` AND sa.sso_approval_status = ?`;
            params.push(status);
        }

        query += ` ORDER BY sa.submitted_at DESC`;

        const [applications] = await pool.query(query, params);

        res.json({
            success: true,
            applications
        });
    } catch (error) {
        console.error('Get SSO all applications error:', error);
        res.status(500).json({ success: false, message: 'Failed to get applications: ' + error.message });
    }
});

// Get single application details
router.get('/application/:id', authenticateToken, requireRole('sso'), async (req, res) => {
    try {
        const [applications] = await pool.query(
            `SELECT sa.*, u.full_name as sso_reviewer_name
             FROM scholarship_applications sa
             LEFT JOIN users u ON sa.sso_approved_by = u.id
             WHERE sa.id = ?`,
            [req.params.id]
        );

        if (applications.length === 0) {
            return res.status(404).json({ success: false, message: 'Application not found' });
        }

        res.json({
            success: true,
            application: applications[0]
        });
    } catch (error) {
        console.error('Get application error:', error);
        res.status(500).json({ success: false, message: 'Failed to get application: ' + error.message });
    }
});

// SSO approve/reject policy adherence (requirement #5)
router.patch('/approve/:id', authenticateToken, requireRole('sso'), async (req, res) => {
    try {
        const { action, notes } = req.body;
        const applicationId = req.params.id;

        if (!['approve', 'reject'].includes(action)) {
            return res.status(400).json({ success: false, message: 'Action must be approve or reject' });
        }

        // Get application
        const [apps] = await pool.query('SELECT * FROM scholarship_applications WHERE id = ?', [applicationId]);
        if (apps.length === 0) {
            return res.status(404).json({ success: false, message: 'Application not found' });
        }

        const newStatus = action === 'approve' ? 'approved' : 'rejected';
        
        // Update SSO approval status and move to next step if approved
        let updateQuery = `
            UPDATE scholarship_applications 
            SET sso_approval_status = ?,
                sso_approved_by = ?,
                sso_approved_at = NOW(),
                sso_notes = ?
        `;
        const params = [newStatus, req.user.id, notes || null];

        // If approved, move to step 6 (psychological test upload)
        if (action === 'approve') {
            updateQuery += `, requirements_step = 6`;
        }

        updateQuery += ` WHERE id = ?`;
        params.push(applicationId);

        await pool.query(updateQuery, params);

        res.json({
            success: true,
            message: action === 'approve' 
                ? 'Policy adherence approved. Student can now upload psychological test.'
                : 'Policy adherence rejected.'
        });
    } catch (error) {
        console.error('SSO approve error:', error);
        res.status(500).json({ success: false, message: 'Failed to process approval: ' + error.message });
    }
});

// Get SSO dashboard statistics
router.get('/statistics', authenticateToken, requireRole('sso'), async (req, res) => {
    try {
        const [[stats]] = await pool.query(`
            SELECT 
                COUNT(*) as total_applications,
                SUM(CASE WHEN sso_approval_status = 'pending' AND sso_sent_at IS NOT NULL THEN 1 ELSE 0 END) as pending_approval,
                SUM(CASE WHEN sso_approval_status = 'approved' THEN 1 ELSE 0 END) as approved,
                SUM(CASE WHEN sso_approval_status = 'rejected' THEN 1 ELSE 0 END) as rejected
            FROM scholarship_applications
            WHERE applicant_type = 'returning'
        `);

        res.json({
            success: true,
            statistics: stats
        });
    } catch (error) {
        console.error('Get SSO statistics error:', error);
        res.status(500).json({ success: false, message: 'Failed to get statistics: ' + error.message });
    }
});

module.exports = router;

