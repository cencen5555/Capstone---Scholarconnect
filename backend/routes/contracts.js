const express = require('express');
const { pool } = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// Get contracts pending DSF approval
router.get('/pending-dsf', authenticateToken, requireRole('dsf'), async (req, res) => {
    try {
        const [contracts] = await pool.query(
            `SELECT c.*, 
                    j.title as job_title, j.department,
                    s.full_name as student_name, s.email as student_email, s.student_id,
                    sup.full_name as supervisor_name, sup.email as supervisor_email
             FROM contracts c
             JOIN jobs j ON c.job_id = j.id
             JOIN users s ON c.student_id = s.id
             JOIN users sup ON c.supervisor_id = sup.id
             WHERE c.status = 'pending_dsf'
             ORDER BY c.created_at DESC`
        );

        res.json({
            success: true,
            contracts
        });

    } catch (error) {
        console.error('Get pending DSF contracts error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get contracts: ' + error.message
        });
    }
});

// Get contracts by supervisor (for Work Supervisors)
router.get('/my-contracts', authenticateToken, requireRole('work_supervisor'), async (req, res) => {
    try {
        const [contracts] = await pool.query(
            `SELECT c.*, 
                    j.title as job_title, j.department,
                    s.full_name as student_name, s.email as student_email, s.student_id
             FROM contracts c
             JOIN jobs j ON c.job_id = j.id
             JOIN users s ON c.student_id = s.id
             WHERE c.supervisor_id = ?
             ORDER BY c.created_at DESC`,
            [req.user.id]
        );

        res.json({
            success: true,
            contracts
        });

    } catch (error) {
        console.error('Get my contracts error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get contracts: ' + error.message
        });
    }
});

// Get contracts for a student
router.get('/student/:studentId', authenticateToken, async (req, res) => {
    try {
        const [contracts] = await pool.query(
            `SELECT c.*, 
                    j.title as job_title, j.department,
                    sup.full_name as supervisor_name
             FROM contracts c
             JOIN jobs j ON c.job_id = j.id
             JOIN users sup ON c.supervisor_id = sup.id
             WHERE c.student_id = ?
             ORDER BY c.created_at DESC`,
            [req.params.studentId]
        );

        res.json({
            success: true,
            contracts
        });

    } catch (error) {
        console.error('Get student contracts error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get contracts: ' + error.message
        });
    }
});

// Get all approved/active contracts (for DSF dashboard)
router.get('/approved', authenticateToken, requireRole('dsf'), async (req, res) => {
    try {
        const [contracts] = await pool.query(
            `SELECT c.*, 
                    j.title as job_title, j.department,
                    s.full_name as student_name, s.email as student_email,
                    sup.full_name as supervisor_name
             FROM contracts c
             JOIN jobs j ON c.job_id = j.id
             JOIN users s ON c.student_id = s.id
             JOIN users sup ON c.supervisor_id = sup.id
             WHERE c.status IN ('dsf_approved', 'active')
             ORDER BY c.dsf_approved_at DESC`
        );

        res.json({
            success: true,
            contracts
        });

    } catch (error) {
        console.error('Get approved contracts error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get contracts: ' + error.message
        });
    }
});

// Create contract (Work Supervisor only - direct from application)
router.post('/', authenticateToken, requireRole('work_supervisor'), async (req, res) => {
    try {
        const { 
            applicationId, 
            workingHours,
            workSchedule,
            tasks, 
            additionalTerms, 
            unitLoad,
            startDate,
            endDate,
            supervisorSignature  // Base64 e-signature image
        } = req.body;

        if (!applicationId || !workingHours || !tasks) {
            return res.status(400).json({
                success: false,
                message: 'Application ID, working hours, and tasks are required'
            });
        }

        if (!supervisorSignature) {
            return res.status(400).json({
                success: false,
                message: 'Supervisor e-signature is required'
            });
        }

        // Get application details - supervisor can create contract directly for any pending application
        const [applications] = await pool.query(
            `SELECT a.*, j.id as job_id, j.title as job_title, j.created_by as supervisor_id
             FROM applications a
             JOIN jobs j ON a.job_id = j.id
             WHERE a.id = ? AND a.status IN ('pending', 'endorsed', 'interviewed')`,
            [applicationId]
        );

        if (applications.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Application not found or not available for contract creation.'
            });
        }

        const application = applications[0];

        // Verify the supervisor is the one creating the contract
        if (application.supervisor_id !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'You can only create contracts for your own job postings'
            });
        }

        // Check if contract already exists for this application
        const [existingContracts] = await pool.query(
            'SELECT id FROM contracts WHERE application_id = ?',
            [applicationId]
        );

        if (existingContracts.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'A contract already exists for this application'
            });
        }

        // Create the contract with supervisor signature
        const [result] = await pool.query(
            `INSERT INTO contracts 
             (application_id, job_id, student_id, supervisor_id, working_hours, work_schedule, tasks, additional_terms, unit_load, start_date, end_date, supervisor_signature, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_dsf')`,
            [applicationId, application.job_id, application.user_id, req.user.id, workingHours, workSchedule, tasks, additionalTerms, unitLoad, startDate, endDate, supervisorSignature]
        );

        // Update application status to 'contract_created'
        await pool.query(
            `UPDATE applications SET status = 'contract_created', updated_at = NOW() WHERE id = ?`,
            [applicationId]
        );

        res.status(201).json({
            success: true,
            message: 'Contract created and submitted to DSF for unit load approval',
            contractId: result.insertId
        });

    } catch (error) {
        console.error('Create contract error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create contract: ' + error.message
        });
    }
});

// DSF approve/reject contract with unit load decision
router.patch('/:id/dsf-approve', authenticateToken, requireRole('dsf'), async (req, res) => {
    try {
        const { status, allowedUnits, dsfNotes } = req.body;
        const contractId = req.params.id;

        if (!['dsf_approved', 'rejected'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Status must be either dsf_approved or rejected'
            });
        }

        if (status === 'dsf_approved') {
            // Try to update with all fields first
            try {
                await pool.query(
                    `UPDATE contracts SET 
                        status = 'dsf_approved',
                        allowed_units = ?,
                        dsf_notes = ?,
                        dsf_approved_by = ?,
                        dsf_approved_at = NOW(),
                        updated_at = NOW()
                     WHERE id = ?`,
                    [allowedUnits, dsfNotes || null, req.user.id, contractId]
                );
            } catch (updateError) {
                // Fallback if some columns don't exist
                console.log('Full DSF update failed, trying fallback:', updateError.message);
                await pool.query(
                    `UPDATE contracts SET 
                        status = 'dsf_approved',
                        updated_at = NOW()
                     WHERE id = ?`,
                    [contractId]
                );
            }

            // Also update the application status to approved
            const [contracts] = await pool.query(
                'SELECT application_id FROM contracts WHERE id = ?',
                [contractId]
            );
            
            if (contracts.length > 0) {
                await pool.query(
                    'UPDATE applications SET status = "approved", updated_at = NOW() WHERE id = ?',
                    [contracts[0].application_id]
                );
            }
        } else {
            await pool.query(
                `UPDATE contracts SET 
                    status = 'rejected',
                    dsf_notes = ?,
                    updated_at = NOW()
                 WHERE id = ?`,
                [dsfNotes || null, contractId]
            );
        }

        res.json({
            success: true,
            message: status === 'dsf_approved' 
                ? `Contract approved. Student allowed to take ${allowedUnits || 'the requested'} units while working.`
                : 'Contract rejected'
        });

    } catch (error) {
        console.error('DSF approve contract error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update contract: ' + error.message
        });
    }
});

// Get contract by application ID (for students to view their approved contract)
router.get('/application/:applicationId', authenticateToken, async (req, res) => {
    try {
        // First, get the application to verify ownership
        const [applications] = await pool.query(
            'SELECT user_id FROM applications WHERE id = ?',
            [req.params.applicationId]
        );

        if (applications.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Application not found'
            });
        }

        const [contracts] = await pool.query(
            `SELECT c.*, 
                    j.title as job_title, j.department,
                    s.full_name as student_name, s.email as student_email, s.student_id,
                    sup.full_name as supervisor_name, sup.email as supervisor_email,
                    dsf.full_name as dsf_approved_by_name
             FROM contracts c
             JOIN jobs j ON c.job_id = j.id
             JOIN users s ON c.student_id = s.id
             JOIN users sup ON c.supervisor_id = sup.id
             LEFT JOIN users dsf ON c.dsf_approved_by = dsf.id
             WHERE c.application_id = ?`,
            [req.params.applicationId]
        );

        if (contracts.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Contract not found for this application'
            });
        }

        // Verify the requesting user is the student or has appropriate role
        const contract = contracts[0];
        const application = applications[0];
        
        // Convert to numbers for proper comparison
        const userId = parseInt(req.user.id);
        const contractStudentId = parseInt(contract.student_id);
        const applicationUserId = parseInt(application.user_id);
        const contractSupervisorId = parseInt(contract.supervisor_id);
        
        // Check if user is the student (via contract or application)
        const isContractStudent = userId === contractStudentId;
        const isApplicationOwner = userId === applicationUserId;
        const isStudent = isContractStudent || isApplicationOwner;
        
        const isSupervisor = userId === contractSupervisorId;
        const isAuthorized = ['dsf', 'admin', 'student_welfare'].includes(req.user.role);

        console.log('Contract access check:', {
            userId,
            contractStudentId,
            applicationUserId,
            isContractStudent,
            isApplicationOwner,
            isStudent,
            isSupervisor,
            isAuthorized,
            userRole: req.user.role
        });

        if (!isStudent && !isSupervisor && !isAuthorized) {
            return res.status(403).json({
                success: false,
                message: 'You do not have permission to view this contract'
            });
        }

        res.json({
            success: true,
            contract
        });

    } catch (error) {
        console.error('Get contract by application error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get contract: ' + error.message
        });
    }
});

// Get single contract by ID
router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const [contracts] = await pool.query(
            `SELECT c.*, 
                    j.title as job_title, j.department,
                    s.full_name as student_name, s.email as student_email, s.student_id,
                    sup.full_name as supervisor_name, sup.email as supervisor_email,
                    dsf.full_name as dsf_approved_by_name
             FROM contracts c
             JOIN jobs j ON c.job_id = j.id
             JOIN users s ON c.student_id = s.id
             JOIN users sup ON c.supervisor_id = sup.id
             LEFT JOIN users dsf ON c.dsf_approved_by = dsf.id
             WHERE c.id = ?`,
            [req.params.id]
        );

        if (contracts.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Contract not found'
            });
        }

        res.json({
            success: true,
            contract: contracts[0]
        });

    } catch (error) {
        console.error('Get contract error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get contract: ' + error.message
        });
    }
});

module.exports = router;

