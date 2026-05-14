const express = require('express');
const { pool } = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// =====================================================
// STUDENT ENDPOINTS
// =====================================================

// Get my contract requests (for students)
router.get('/my-requests', authenticateToken, async (req, res) => {
    try {
        const [requests] = await pool.query(
            `SELECT cr.*, 
                    c.working_hours, c.start_date as contract_start_date, c.end_date as contract_end_date,
                    j.title as job_title, j.department,
                    sup.full_name as supervisor_name,
                    wr.full_name as welfare_reviewer_name,
                    sr.full_name as supervisor_reviewer_name
             FROM contract_requests cr
             JOIN contracts c ON cr.contract_id = c.id
             JOIN jobs j ON c.job_id = j.id
             JOIN users sup ON c.supervisor_id = sup.id
             LEFT JOIN users wr ON cr.welfare_reviewed_by = wr.id
             LEFT JOIN users sr ON cr.supervisor_reviewed_by = sr.id
             WHERE cr.student_id = ?
             ORDER BY cr.submitted_at DESC`,
            [req.user.id]
        );

        res.json({
            success: true,
            requests
        });
    } catch (error) {
        console.error('Get my contract requests error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get contract requests: ' + error.message
        });
    }
});

// Get active contract for student (to submit requests against)
router.get('/my-active-contract', authenticateToken, async (req, res) => {
    try {
        const [contracts] = await pool.query(
            `SELECT c.*, 
                    j.title as job_title, j.department,
                    sup.full_name as supervisor_name
             FROM contracts c
             JOIN jobs j ON c.job_id = j.id
             JOIN users sup ON c.supervisor_id = sup.id
             WHERE c.student_id = ? AND c.status IN ('dsf_approved', 'active')
             ORDER BY c.created_at DESC
             LIMIT 1`,
            [req.user.id]
        );

        if (contracts.length === 0) {
            return res.json({
                success: true,
                contract: null,
                message: 'No active contract found'
            });
        }

        res.json({
            success: true,
            contract: contracts[0]
        });
    } catch (error) {
        console.error('Get active contract error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get active contract: ' + error.message
        });
    }
});

// Submit a contract renewal request
router.post('/renewal', authenticateToken, async (req, res) => {
    try {
        const { 
            contractId, 
            renewalSemester, 
            renewalSchoolYear, 
            preferredSchedule, 
            updatedInformation 
        } = req.body;

        if (!contractId || !renewalSemester || !renewalSchoolYear) {
            return res.status(400).json({
                success: false,
                message: 'Contract ID, semester, and school year are required'
            });
        }

        // Verify the contract belongs to this student and is active
        const [contracts] = await pool.query(
            `SELECT c.* FROM contracts c 
             WHERE c.id = ? AND c.student_id = ? AND c.status IN ('dsf_approved', 'active')`,
            [contractId, req.user.id]
        );

        if (contracts.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Active contract not found or you do not have permission'
            });
        }

        // Check if there's already a pending renewal request
        const [existingRequests] = await pool.query(
            `SELECT id FROM contract_requests 
             WHERE contract_id = ? AND request_type = 'renewal' AND status = 'pending'`,
            [contractId]
        );

        if (existingRequests.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'You already have a pending renewal request for this contract'
            });
        }

        // Create the renewal request
        const [result] = await pool.query(
            `INSERT INTO contract_requests 
             (contract_id, student_id, request_type, renewal_semester, renewal_school_year, preferred_schedule, updated_information)
             VALUES (?, ?, 'renewal', ?, ?, ?, ?)`,
            [contractId, req.user.id, renewalSemester, renewalSchoolYear, preferredSchedule || null, updatedInformation || null]
        );

        res.status(201).json({
            success: true,
            message: 'Contract renewal request submitted successfully. It will be reviewed by Student Welfare.',
            requestId: result.insertId
        });
    } catch (error) {
        console.error('Submit renewal request error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to submit renewal request: ' + error.message
        });
    }
});

// Submit a department transfer request
router.post('/transfer', authenticateToken, async (req, res) => {
    try {
        const { 
            contractId, 
            currentDepartment, 
            desiredDepartment, 
            transferReason 
        } = req.body;

        if (!contractId || !currentDepartment || !desiredDepartment || !transferReason) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required: contract ID, current department, desired department, and reason'
            });
        }

        // Verify the contract belongs to this student and is active
        const [contracts] = await pool.query(
            `SELECT c.* FROM contracts c 
             WHERE c.id = ? AND c.student_id = ? AND c.status IN ('dsf_approved', 'active')`,
            [contractId, req.user.id]
        );

        if (contracts.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Active contract not found or you do not have permission'
            });
        }

        // Check if there's already a pending transfer request
        const [existingRequests] = await pool.query(
            `SELECT id FROM contract_requests 
             WHERE contract_id = ? AND request_type = 'transfer' AND status = 'pending'`,
            [contractId]
        );

        if (existingRequests.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'You already have a pending transfer request for this contract'
            });
        }

        // Create the transfer request
        const [result] = await pool.query(
            `INSERT INTO contract_requests 
             (contract_id, student_id, request_type, current_department, desired_department, transfer_reason)
             VALUES (?, ?, 'transfer', ?, ?, ?)`,
            [contractId, req.user.id, currentDepartment, desiredDepartment, transferReason]
        );

        res.status(201).json({
            success: true,
            message: 'Department transfer request submitted successfully. It will be reviewed by Student Welfare.',
            requestId: result.insertId
        });
    } catch (error) {
        console.error('Submit transfer request error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to submit transfer request: ' + error.message
        });
    }
});

// Submit a contract stop (termination) request
router.post('/stop', authenticateToken, async (req, res) => {
    try {
        const { 
            contractId, 
            effectiveDate, 
            stopReason 
        } = req.body;

        if (!contractId || !effectiveDate || !stopReason) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required: contract ID, effective date, and reason'
            });
        }

        // Verify the contract belongs to this student and is active
        const [contracts] = await pool.query(
            `SELECT c.* FROM contracts c 
             WHERE c.id = ? AND c.student_id = ? AND c.status IN ('dsf_approved', 'active')`,
            [contractId, req.user.id]
        );

        if (contracts.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Active contract not found or you do not have permission'
            });
        }

        // Check if there's already a pending stop request
        const [existingRequests] = await pool.query(
            `SELECT id FROM contract_requests 
             WHERE contract_id = ? AND request_type = 'stop' AND status = 'pending'`,
            [contractId]
        );

        if (existingRequests.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'You already have a pending stop request for this contract'
            });
        }

        // Create the stop request
        const [result] = await pool.query(
            `INSERT INTO contract_requests 
             (contract_id, student_id, request_type, effective_date, stop_reason)
             VALUES (?, ?, 'stop', ?, ?)`,
            [contractId, req.user.id, effectiveDate, stopReason]
        );

        res.status(201).json({
            success: true,
            message: 'Contract termination request submitted successfully. It will be reviewed by Student Welfare.',
            requestId: result.insertId
        });
    } catch (error) {
        console.error('Submit stop request error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to submit stop request: ' + error.message
        });
    }
});

// =====================================================
// STUDENT WELFARE ENDPOINTS
// =====================================================

// Get all pending contract requests (for Student Welfare review)
router.get('/welfare/pending', authenticateToken, requireRole('student_welfare'), async (req, res) => {
    try {
        const [requests] = await pool.query(
            `SELECT cr.*, 
                    c.working_hours, c.start_date as contract_start_date, c.end_date as contract_end_date,
                    j.title as job_title, j.department,
                    s.full_name as student_name, s.email as student_email, s.student_id as student_number,
                    sup.full_name as supervisor_name, sup.id as supervisor_id
             FROM contract_requests cr
             JOIN contracts c ON cr.contract_id = c.id
             JOIN jobs j ON c.job_id = j.id
             JOIN users s ON cr.student_id = s.id
             JOIN users sup ON c.supervisor_id = sup.id
             WHERE cr.status = 'pending'
             ORDER BY cr.submitted_at ASC`
        );

        res.json({
            success: true,
            requests
        });
    } catch (error) {
        console.error('Get welfare pending requests error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get pending requests: ' + error.message
        });
    }
});

// Get all contract requests with optional filters (for Student Welfare)
router.get('/welfare/all', authenticateToken, requireRole('student_welfare'), async (req, res) => {
    try {
        const { status, type } = req.query;
        let whereClause = '1=1';
        const params = [];

        if (status) {
            whereClause += ' AND cr.status = ?';
            params.push(status);
        }
        if (type) {
            whereClause += ' AND cr.request_type = ?';
            params.push(type);
        }

        const [requests] = await pool.query(
            `SELECT cr.*, 
                    c.working_hours, c.start_date as contract_start_date, c.end_date as contract_end_date,
                    j.title as job_title, j.department,
                    s.full_name as student_name, s.email as student_email, s.student_id as student_number,
                    sup.full_name as supervisor_name,
                    wr.full_name as welfare_reviewer_name,
                    sr.full_name as supervisor_reviewer_name
             FROM contract_requests cr
             JOIN contracts c ON cr.contract_id = c.id
             JOIN jobs j ON c.job_id = j.id
             JOIN users s ON cr.student_id = s.id
             JOIN users sup ON c.supervisor_id = sup.id
             LEFT JOIN users wr ON cr.welfare_reviewed_by = wr.id
             LEFT JOIN users sr ON cr.supervisor_reviewed_by = sr.id
             WHERE ${whereClause}
             ORDER BY cr.submitted_at DESC`,
            params
        );

        res.json({
            success: true,
            requests
        });
    } catch (error) {
        console.error('Get all welfare requests error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get requests: ' + error.message
        });
    }
});

// Student Welfare approve/reject request
router.patch('/welfare/:id/review', authenticateToken, requireRole('student_welfare'), async (req, res) => {
    try {
        const { action, welfareNotes } = req.body;
        const requestId = req.params.id;

        if (!['approve', 'reject'].includes(action)) {
            return res.status(400).json({
                success: false,
                message: 'Action must be either "approve" or "reject"'
            });
        }

        // Verify the request exists and is pending
        const [requests] = await pool.query(
            'SELECT * FROM contract_requests WHERE id = ? AND status = ?',
            [requestId, 'pending']
        );

        if (requests.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Pending request not found'
            });
        }

        const newStatus = action === 'approve' ? 'welfare_approved' : 'welfare_rejected';

        await pool.query(
            `UPDATE contract_requests SET 
                status = ?,
                welfare_reviewed_by = ?,
                welfare_reviewed_at = NOW(),
                welfare_notes = ?,
                updated_at = NOW()
             WHERE id = ?`,
            [newStatus, req.user.id, welfareNotes || null, requestId]
        );

        const message = action === 'approve' 
            ? 'Request approved and endorsed to Work Supervisor for final decision.' 
            : 'Request has been rejected.';

        res.json({
            success: true,
            message
        });
    } catch (error) {
        console.error('Welfare review request error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to process request: ' + error.message
        });
    }
});

// =====================================================
// WORK SUPERVISOR ENDPOINTS
// =====================================================

// Get endorsed requests for supervisor (requests approved by welfare)
router.get('/supervisor/pending', authenticateToken, requireRole('work_supervisor'), async (req, res) => {
    try {
        const [requests] = await pool.query(
            `SELECT cr.*, 
                    c.working_hours, c.start_date as contract_start_date, c.end_date as contract_end_date,
                    j.title as job_title, j.department,
                    s.full_name as student_name, s.email as student_email, s.student_id as student_number,
                    wr.full_name as welfare_reviewer_name
             FROM contract_requests cr
             JOIN contracts c ON cr.contract_id = c.id
             JOIN jobs j ON c.job_id = j.id
             JOIN users s ON cr.student_id = s.id
             LEFT JOIN users wr ON cr.welfare_reviewed_by = wr.id
             WHERE cr.status = 'welfare_approved' AND c.supervisor_id = ?
             ORDER BY cr.welfare_reviewed_at ASC`,
            [req.user.id]
        );

        res.json({
            success: true,
            requests
        });
    } catch (error) {
        console.error('Get supervisor pending requests error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get pending requests: ' + error.message
        });
    }
});

// Get all requests for supervisor's contracts
router.get('/supervisor/all', authenticateToken, requireRole('work_supervisor'), async (req, res) => {
    try {
        const { status, type } = req.query;
        let whereClause = 'c.supervisor_id = ?';
        const params = [req.user.id];

        if (status) {
            whereClause += ' AND cr.status = ?';
            params.push(status);
        }
        if (type) {
            whereClause += ' AND cr.request_type = ?';
            params.push(type);
        }

        const [requests] = await pool.query(
            `SELECT cr.*, 
                    c.working_hours, c.start_date as contract_start_date, c.end_date as contract_end_date,
                    j.title as job_title, j.department,
                    s.full_name as student_name, s.email as student_email, s.student_id as student_number,
                    wr.full_name as welfare_reviewer_name,
                    sr.full_name as supervisor_reviewer_name
             FROM contract_requests cr
             JOIN contracts c ON cr.contract_id = c.id
             JOIN jobs j ON c.job_id = j.id
             JOIN users s ON cr.student_id = s.id
             LEFT JOIN users wr ON cr.welfare_reviewed_by = wr.id
             LEFT JOIN users sr ON cr.supervisor_reviewed_by = sr.id
             WHERE ${whereClause}
             ORDER BY cr.submitted_at DESC`,
            params
        );

        res.json({
            success: true,
            requests
        });
    } catch (error) {
        console.error('Get all supervisor requests error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get requests: ' + error.message
        });
    }
});

// Work Supervisor approve/reject request (final decision)
router.patch('/supervisor/:id/decision', authenticateToken, requireRole('work_supervisor'), async (req, res) => {
    try {
        const { action, supervisorNotes } = req.body;
        const requestId = req.params.id;

        if (!['approve', 'reject'].includes(action)) {
            return res.status(400).json({
                success: false,
                message: 'Action must be either "approve" or "reject"'
            });
        }

        // Verify the request exists, was approved by welfare, and belongs to supervisor's contract
        const [requests] = await pool.query(
            `SELECT cr.*, c.supervisor_id, c.id as contract_id
             FROM contract_requests cr
             JOIN contracts c ON cr.contract_id = c.id
             WHERE cr.id = ? AND cr.status = 'welfare_approved' AND c.supervisor_id = ?`,
            [requestId, req.user.id]
        );

        if (requests.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Request not found or not eligible for your review'
            });
        }

        const request = requests[0];
        const newStatus = action === 'approve' ? 'supervisor_approved' : 'supervisor_rejected';

        // Update the request status
        await pool.query(
            `UPDATE contract_requests SET 
                status = ?,
                supervisor_reviewed_by = ?,
                supervisor_reviewed_at = NOW(),
                supervisor_notes = ?,
                updated_at = NOW()
             WHERE id = ?`,
            [newStatus, req.user.id, supervisorNotes || null, requestId]
        );

        // If approved and it's a stop request, update the contract status
        if (action === 'approve' && request.request_type === 'stop') {
            await pool.query(
                `UPDATE contracts SET 
                    status = 'completed',
                    end_date = ?,
                    updated_at = NOW()
                 WHERE id = ?`,
                [request.effective_date, request.contract_id]
            );
        }

        let message;
        if (action === 'approve') {
            switch (request.request_type) {
                case 'renewal':
                    message = 'Contract renewal request approved. The student will continue for the next semester.';
                    break;
                case 'transfer':
                    message = 'Department transfer request approved. Please coordinate the transition.';
                    break;
                case 'stop':
                    message = 'Contract termination acknowledged. The contract has been marked as completed.';
                    break;
                default:
                    message = 'Request approved successfully.';
            }
        } else {
            message = 'Request has been rejected.';
        }

        res.json({
            success: true,
            message
        });
    } catch (error) {
        console.error('Supervisor decision error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to process request: ' + error.message
        });
    }
});

// =====================================================
// SHARED ENDPOINTS
// =====================================================

// Get single request by ID
router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const [requests] = await pool.query(
            `SELECT cr.*, 
                    c.working_hours, c.start_date as contract_start_date, c.end_date as contract_end_date,
                    j.title as job_title, j.department,
                    s.full_name as student_name, s.email as student_email, s.student_id as student_number,
                    sup.full_name as supervisor_name,
                    wr.full_name as welfare_reviewer_name,
                    sr.full_name as supervisor_reviewer_name
             FROM contract_requests cr
             JOIN contracts c ON cr.contract_id = c.id
             JOIN jobs j ON c.job_id = j.id
             JOIN users s ON cr.student_id = s.id
             JOIN users sup ON c.supervisor_id = sup.id
             LEFT JOIN users wr ON cr.welfare_reviewed_by = wr.id
             LEFT JOIN users sr ON cr.supervisor_reviewed_by = sr.id
             WHERE cr.id = ?`,
            [req.params.id]
        );

        if (requests.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Request not found'
            });
        }

        const request = requests[0];
        const userId = parseInt(req.user.id);
        const isStudent = userId === parseInt(request.student_id);
        const isWelfare = req.user.role === 'student_welfare';
        const isSupervisor = req.user.role === 'work_supervisor';
        const isAdmin = req.user.role === 'admin' || req.user.role === 'dsf';

        if (!isStudent && !isWelfare && !isSupervisor && !isAdmin) {
            return res.status(403).json({
                success: false,
                message: 'You do not have permission to view this request'
            });
        }

        res.json({
            success: true,
            request
        });
    } catch (error) {
        console.error('Get request by ID error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get request: ' + error.message
        });
    }
});

// Get request statistics
router.get('/stats/overview', authenticateToken, async (req, res) => {
    try {
        const isWelfare = req.user.role === 'student_welfare';
        const isSupervisor = req.user.role === 'work_supervisor';
        const isAdmin = req.user.role === 'admin' || req.user.role === 'dsf';

        if (!isWelfare && !isSupervisor && !isAdmin) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        let query;
        let params = [];

        if (isSupervisor) {
            query = `
                SELECT 
                    COUNT(*) as total,
                    SUM(CASE WHEN cr.status = 'welfare_approved' THEN 1 ELSE 0 END) as pending_decision,
                    SUM(CASE WHEN cr.status = 'supervisor_approved' THEN 1 ELSE 0 END) as approved,
                    SUM(CASE WHEN cr.status = 'supervisor_rejected' THEN 1 ELSE 0 END) as rejected,
                    SUM(CASE WHEN cr.request_type = 'renewal' THEN 1 ELSE 0 END) as renewal_count,
                    SUM(CASE WHEN cr.request_type = 'transfer' THEN 1 ELSE 0 END) as transfer_count,
                    SUM(CASE WHEN cr.request_type = 'stop' THEN 1 ELSE 0 END) as stop_count
                FROM contract_requests cr
                JOIN contracts c ON cr.contract_id = c.id
                WHERE c.supervisor_id = ?
            `;
            params.push(req.user.id);
        } else {
            query = `
                SELECT 
                    COUNT(*) as total,
                    SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_welfare,
                    SUM(CASE WHEN status = 'welfare_approved' THEN 1 ELSE 0 END) as pending_supervisor,
                    SUM(CASE WHEN status IN ('supervisor_approved', 'welfare_rejected', 'supervisor_rejected') THEN 1 ELSE 0 END) as completed,
                    SUM(CASE WHEN request_type = 'renewal' THEN 1 ELSE 0 END) as renewal_count,
                    SUM(CASE WHEN request_type = 'transfer' THEN 1 ELSE 0 END) as transfer_count,
                    SUM(CASE WHEN request_type = 'stop' THEN 1 ELSE 0 END) as stop_count
                FROM contract_requests
            `;
        }

        const [stats] = await pool.query(query, params);

        res.json({
            success: true,
            stats: stats[0]
        });
    } catch (error) {
        console.error('Get request stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get statistics: ' + error.message
        });
    }
});

module.exports = router;

