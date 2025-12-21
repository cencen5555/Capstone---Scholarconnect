const express = require('express');
const { pool } = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// Get pending hours requests (for Finance Office)
router.get('/pending', authenticateToken, requireRole('finance_office'), async (req, res) => {
    try {
        const [requests] = await pool.query(
            `SELECT hr.*, 
                    c.working_hours as current_hours,
                    c.job_id,
                    j.title as job_title,
                    s.full_name as student_name, s.email as student_email,
                    sup.full_name as supervisor_name
             FROM hours_requests hr
             JOIN contracts c ON hr.contract_id = c.id
             JOIN jobs j ON c.job_id = j.id
             JOIN users s ON c.student_id = s.id
             JOIN users sup ON c.supervisor_id = sup.id
             WHERE hr.status = 'pending'
             ORDER BY hr.created_at DESC`
        );

        res.json({
            success: true,
            requests
        });

    } catch (error) {
        console.error('Get pending hours requests error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get requests: ' + error.message
        });
    }
});

// Create hours request (Work Supervisor)
router.post('/', authenticateToken, requireRole('work_supervisor'), async (req, res) => {
    try {
        const { contractId, additionalHours, reason } = req.body;

        if (!contractId || !additionalHours || !reason) {
            return res.status(400).json({
                success: false,
                message: 'Contract ID, additional hours, and reason are required'
            });
        }

        // Verify the supervisor owns this contract
        const [contracts] = await pool.query(
            'SELECT id FROM contracts WHERE id = ? AND supervisor_id = ?',
            [contractId, req.user.id]
        );

        if (contracts.length === 0) {
            return res.status(403).json({
                success: false,
                message: 'You can only request hours for your own contracts'
            });
        }

        const [result] = await pool.query(
            `INSERT INTO hours_requests (contract_id, additional_hours, reason)
             VALUES (?, ?, ?)`,
            [contractId, additionalHours, reason]
        );

        res.status(201).json({
            success: true,
            message: 'Hours request submitted to Finance Office',
            requestId: result.insertId
        });

    } catch (error) {
        console.error('Create hours request error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create request: ' + error.message
        });
    }
});

// Approve/reject hours request (Finance Office)
router.patch('/:id/approve', authenticateToken, requireRole('finance_office'), async (req, res) => {
    try {
        const { status } = req.body;
        const requestId = req.params.id;

        if (!['approved', 'rejected'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Status must be either approved or rejected'
            });
        }

        // Get the request details
        const [requests] = await pool.query(
            'SELECT * FROM hours_requests WHERE id = ?',
            [requestId]
        );

        if (requests.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Request not found'
            });
        }

        // Update request status
        await pool.query(
            `UPDATE hours_requests SET 
                status = ?,
                reviewed_by = ?,
                reviewed_at = NOW(),
                updated_at = NOW()
             WHERE id = ?`,
            [status, req.user.id, requestId]
        );

        // If approved, update the contract's working hours
        if (status === 'approved') {
            await pool.query(
                `UPDATE contracts SET 
                    working_hours = working_hours + ?,
                    updated_at = NOW()
                 WHERE id = ?`,
                [requests[0].additional_hours, requests[0].contract_id]
            );
        }

        res.json({
            success: true,
            message: status === 'approved' 
                ? 'Hours request approved. Contract updated.'
                : 'Hours request rejected'
        });

    } catch (error) {
        console.error('Approve hours request error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update request: ' + error.message
        });
    }
});

module.exports = router;

