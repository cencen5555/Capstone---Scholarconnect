const express = require('express');
const { pool } = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// DEBUG: Get all applications in system (for debugging)
router.get('/debug-all', authenticateToken, async (req, res) => {
    try {
        const [applications] = await pool.query(
            `SELECT a.id, a.status, a.user_id, a.job_id, a.applied_at,
                    j.title as job_title, j.created_by as job_creator_id,
                    u.full_name as student_name,
                    sup.full_name as supervisor_name
             FROM applications a
             JOIN jobs j ON a.job_id = j.id
             JOIN users u ON a.user_id = u.id
             LEFT JOIN users sup ON j.created_by = sup.id
             ORDER BY a.applied_at DESC`
        );

        const [jobs] = await pool.query(
            `SELECT id, title, status, created_by, department FROM jobs`
        );

        console.log('=== DEBUG: ALL APPLICATIONS ===');
        console.log('Total applications:', applications.length);
        applications.forEach(app => {
            console.log(`App ${app.id}: status=${app.status}, student=${app.student_name}, job=${app.job_title}, job_creator=${app.job_creator_id}`);
        });
        console.log('=== DEBUG: ALL JOBS ===');
        jobs.forEach(job => {
            console.log(`Job ${job.id}: ${job.title}, status=${job.status}, created_by=${job.created_by}`);
        });

        res.json({
            success: true,
            applications,
            jobs,
            summary: {
                total_applications: applications.length,
                pending: applications.filter(a => a.status === 'pending').length,
                endorsed: applications.filter(a => a.status === 'endorsed').length,
                approved: applications.filter(a => a.status === 'approved').length,
                rejected: applications.filter(a => a.status === 'rejected').length,
                total_jobs: jobs.length
            }
        });

    } catch (error) {
        console.error('Debug all applications error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get debug info: ' + error.message
        });
    }
});

// Get all pending applications (for Student Welfare to interview/endorse)
// Only returns applications that need Student Welfare action - excludes endorsed, approved, rejected
router.get('/pending', authenticateToken, requireRole('student_welfare'), async (req, res) => {
    try {
        console.log('=== FETCHING PENDING APPLICATIONS FOR STUDENT WELFARE ===');
        
        // Include applications that need Student Welfare action:
        // - 'pending': new applications
        // - 'interviewed': interviewed but not yet endorsed  
        // - empty/null: legacy data
        // Exclude: 'endorsed', 'approved', 'rejected' (already processed)
        // Also exclude applications that have an endorsement letter (double-check)
        const [applications] = await pool.query(
            `SELECT a.*, j.title as job_title, j.department, j.created_by as supervisor_id,
                    u.full_name as student_name, u.email as student_email,
                    sup.full_name as supervisor_name
             FROM applications a
             JOIN jobs j ON a.job_id = j.id
             JOIN users u ON a.user_id = u.id
             LEFT JOIN users sup ON j.created_by = sup.id
             LEFT JOIN endorsement_letters el ON a.id = el.application_id
             WHERE (a.status IN ('pending', 'interviewed') OR a.status = '' OR a.status IS NULL)
               AND a.status NOT IN ('endorsed', 'approved', 'rejected', 'cancelled')
               AND el.id IS NULL
             ORDER BY a.applied_at DESC`
        );

        console.log('Pending applications found:', applications.length);
        applications.forEach(app => {
            console.log(`  - App #${app.id}: ${app.student_name}, status="${app.status}"`);
        });
        console.log('=== END PENDING FETCH ===');

        res.json({
            success: true,
            applications
        });

    } catch (error) {
        console.error('Get pending applications error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get applications: ' + error.message
        });
    }
});

// Get endorsed applications (for Work Supervisors) - includes endorsement letter
router.get('/endorsed', authenticateToken, requireRole('work_supervisor'), async (req, res) => {
    try {
        console.log('=== FETCHING ENDORSED APPLICATIONS ===');
        console.log('Work Supervisor ID:', req.user.id);
        
        // Get endorsed applications for THIS supervisor (jobs they created)
        // Include applications that either have status='endorsed' OR have an endorsement letter
        let applications = [];
        try {
            const [result] = await pool.query(
                `SELECT a.*, j.title as job_title, j.department, j.created_by as job_creator_id,
                        u.full_name as student_name, u.email as student_email,
                        el.id as endorsement_id,
                        el.supervisor_name as endorsement_supervisor_name,
                        el.student_name as endorsement_student_name,
                        el.degree_program as endorsement_degree_program,
                        el.department_name as endorsement_department_name,
                        el.welfare_officer_name as endorsement_welfare_officer_name,
                        el.starting_month as endorsement_starting_month,
                        el.letter_content as endorsement_letter_content,
                        el.created_at as endorsement_created_at
                 FROM applications a
                 JOIN jobs j ON a.job_id = j.id
                 JOIN users u ON a.user_id = u.id
                 LEFT JOIN endorsement_letters el ON a.id = el.application_id
                 WHERE j.created_by = ? 
                   AND (a.status = 'endorsed' OR el.id IS NOT NULL)
                   AND a.status NOT IN ('rejected', 'cancelled')
                 ORDER BY COALESCE(el.created_at, a.updated_at) DESC`,
                [req.user.id]
            );
            applications = result;
            console.log('Endorsed applications for this supervisor:', applications.length);
            
            // Auto-fix: If application has endorsement letter but wrong status, update it
            for (const app of applications) {
                if (app.endorsement_id && app.status !== 'endorsed' && app.status !== 'approved') {
                    console.log(`Auto-fixing application #${app.id} status from '${app.status}' to 'endorsed'`);
                    try {
                        await pool.query(
                            `UPDATE applications SET status = 'endorsed', endorsed_to_supervisor = ?, updated_at = NOW() WHERE id = ?`,
                            [req.user.id, app.id]
                        );
                        app.status = 'endorsed';
                    } catch (fixErr) {
                        console.log('Could not auto-fix status:', fixErr.message);
                    }
                }
            }
        } catch (joinError) {
            console.log('Query error:', joinError.message);
            // Fallback without endorsement_letters join
            const [result] = await pool.query(
                `SELECT a.*, j.title as job_title, j.department,
                        u.full_name as student_name, u.email as student_email
                 FROM applications a
                 JOIN jobs j ON a.job_id = j.id
                 JOIN users u ON a.user_id = u.id
                 WHERE a.status = 'endorsed' AND j.created_by = ?
                 ORDER BY a.updated_at DESC`,
                [req.user.id]
            );
            applications = result;
            console.log('Endorsed applications (fallback):', applications.length);
        }

        // If no applications found for this supervisor, but there are endorsed apps in system,
        // show ALL endorsed applications (temporary fix for testing)
        if (applications.length === 0 && allEndorsed.length > 0) {
            console.log('WARNING: No endorsed apps for this supervisor, fetching all endorsed apps...');
            const [allApps] = await pool.query(
                `SELECT a.*, j.title as job_title, j.department, j.created_by as job_creator_id,
                        u.full_name as student_name, u.email as student_email,
                        el.id as endorsement_id,
                        el.supervisor_name as endorsement_supervisor_name,
                        el.student_name as endorsement_student_name,
                        el.degree_program as endorsement_degree_program,
                        el.department_name as endorsement_department_name,
                        el.welfare_officer_name as endorsement_welfare_officer_name,
                        el.starting_month as endorsement_starting_month,
                        el.letter_content as endorsement_letter_content,
                        el.created_at as endorsement_created_at
                 FROM applications a
                 JOIN jobs j ON a.job_id = j.id
                 JOIN users u ON a.user_id = u.id
                 LEFT JOIN endorsement_letters el ON a.id = el.application_id
                 WHERE a.status = 'endorsed'
                 ORDER BY a.updated_at DESC`
            );
            applications = allApps;
            console.log('Returning ALL endorsed applications:', applications.length);
        }

        console.log('=== ENDORSED FETCH COMPLETE ===');

        res.json({
            success: true,
            applications
        });

    } catch (error) {
        console.error('Get endorsed applications error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get applications: ' + error.message
        });
    }
});

// Get applications by job ID (for work supervisors) - includes endorsement data
router.get('/job/:jobId', authenticateToken, async (req, res) => {
    try {
        // Try to get applications with endorsement letter data
        let applications;
        try {
            const [result] = await pool.query(
                `SELECT a.*, u.full_name as student_name, u.email as student_email, 
                        sp.skills, sp.gpa, sp.phone as student_phone,
                        el.id as endorsement_id,
                        el.supervisor_name as endorsement_supervisor_name,
                        el.student_name as endorsement_student_name,
                        el.degree_program as endorsement_degree_program,
                        el.department_name as endorsement_department_name,
                        el.welfare_officer_name as endorsement_welfare_officer_name,
                        el.starting_month as endorsement_starting_month,
                        el.letter_content as endorsement_letter_content,
                        el.created_at as endorsement_created_at
                 FROM applications a
                 JOIN users u ON a.user_id = u.id
                 LEFT JOIN student_profiles sp ON u.id = sp.user_id
                 LEFT JOIN endorsement_letters el ON a.id = el.application_id
                 WHERE a.job_id = ?
                 ORDER BY 
                    CASE a.status 
                        WHEN 'endorsed' THEN 1 
                        WHEN 'approved' THEN 2 
                        WHEN 'pending' THEN 3 
                        ELSE 4 
                    END,
                    a.applied_at DESC`,
                [req.params.jobId]
            );
            applications = result;
        } catch (joinError) {
            // Fallback without endorsement_letters join
            const [result] = await pool.query(
                `SELECT a.*, u.full_name as student_name, u.email as student_email, 
                        sp.skills, sp.gpa, sp.phone as student_phone
                 FROM applications a
                 JOIN users u ON a.user_id = u.id
                 LEFT JOIN student_profiles sp ON u.id = sp.user_id
                 WHERE a.job_id = ?
                 ORDER BY a.applied_at DESC`,
                [req.params.jobId]
            );
            applications = result;
        }

        res.json({
            success: true,
            applications
        });

    } catch (error) {
        console.error('Get job applications error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get applications: ' + error.message
        });
    }
});

// Get all applications for reports (for Student Welfare)
router.get('/all', authenticateToken, requireRole('student_welfare'), async (req, res) => {
    try {
        const [applications] = await pool.query(
            `SELECT a.*, j.title as job_title, j.department,
                    u.full_name as student_name, u.email as student_email
             FROM applications a
             JOIN jobs j ON a.job_id = j.id
             JOIN users u ON a.user_id = u.id
             ORDER BY a.applied_at DESC`
        );

        res.json({
            success: true,
            applications
        });

    } catch (error) {
        console.error('Get all applications error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get applications: ' + error.message
        });
    }
});

// Get applications by current user (for students)
router.get('/my-applications', authenticateToken, async (req, res) => {
    try {
        const [applications] = await pool.query(
            `SELECT a.*, j.title as job_title, j.department, j.type as job_type
             FROM applications a
             JOIN jobs j ON a.job_id = j.id
             WHERE a.user_id = ? AND a.status != 'cancelled'
             ORDER BY a.applied_at DESC`,
            [req.user.id]
        );

        res.json({
            success: true,
            applications
        });

    } catch (error) {
        console.error('Get my applications error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get applications: ' + error.message
        });
    }
});

// Cancel/withdraw application (for students)
router.patch('/:id/cancel', authenticateToken, requireRole('student'), async (req, res) => {
    try {
        const applicationId = req.params.id;

        // Verify the application belongs to this student
        const [applications] = await pool.query(
            'SELECT * FROM applications WHERE id = ? AND user_id = ?',
            [applicationId, req.user.id]
        );

        if (applications.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Application not found or you are not authorized to cancel it'
            });
        }

        const application = applications[0];

        // Only allow cancellation of pending, interviewed, or endorsed applications
        // Cannot cancel approved or already rejected applications
        if (['approved', 'rejected', 'cancelled'].includes(application.status)) {
            return res.status(400).json({
                success: false,
                message: `Cannot cancel an application that is already ${application.status}`
            });
        }

        // Update application status to cancelled
        await pool.query(
            `UPDATE applications SET 
                status = 'cancelled',
                updated_at = NOW()
             WHERE id = ?`,
            [applicationId]
        );

        // Decrease applicant count on job
        await pool.query(
            'UPDATE jobs SET applicants = GREATEST(0, applicants - 1) WHERE id = ?',
            [application.job_id]
        );

        console.log(`[APPLICATION] User ${req.user.id} cancelled application ${applicationId}`);

        res.json({
            success: true,
            message: 'Application cancelled successfully'
        });

    } catch (error) {
        console.error('Cancel application error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to cancel application: ' + error.message
        });
    }
});

// Check if student has an active job assignment
router.get('/my-active-job', authenticateToken, async (req, res) => {
    try {
        // Check for active contracts (dsf_approved, active, or pending_dsf status means student is assigned)
        const [activeContracts] = await pool.query(
            `SELECT c.*, 
                    j.title as job_title, j.department,
                    sup.full_name as supervisor_name, sup.email as supervisor_email
             FROM contracts c
             JOIN jobs j ON c.job_id = j.id
             JOIN users sup ON c.supervisor_id = sup.id
             WHERE c.student_id = ? 
               AND c.status IN ('dsf_approved', 'active', 'pending_dsf')
             ORDER BY c.created_at DESC
             LIMIT 1`,
            [req.user.id]
        );

        if (activeContracts.length > 0) {
            return res.json({
                success: true,
                hasActiveJob: true,
                activeJob: activeContracts[0],
                message: 'You currently have an active job assignment. Only one job assignment is allowed at a time.'
            });
        }

        // Also check for applications that are approved but contract not yet created
        const [approvedApps] = await pool.query(
            `SELECT a.*, j.title as job_title, j.department
             FROM applications a
             JOIN jobs j ON a.job_id = j.id
             LEFT JOIN contracts c ON a.id = c.application_id
             WHERE a.user_id = ? 
               AND a.status = 'approved'
               AND c.id IS NULL
             LIMIT 1`,
            [req.user.id]
        );

        if (approvedApps.length > 0) {
            return res.json({
                success: true,
                hasActiveJob: true,
                pendingContract: true,
                activeJob: approvedApps[0],
                message: 'You have an approved application pending contract creation. Only one job assignment is allowed at a time.'
            });
        }

        res.json({
            success: true,
            hasActiveJob: false,
            message: 'No active job assignment. You can apply for jobs.'
        });

    } catch (error) {
        console.error('Check active job error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to check active job status: ' + error.message
        });
    }
});

// Check if a student can apply (helper endpoint for validation)
router.get('/can-apply', authenticateToken, requireRole('student'), async (req, res) => {
    try {
        // Check for any active contracts
        const [activeContracts] = await pool.query(
            `SELECT c.id, c.status, j.title as job_title 
             FROM contracts c
             JOIN jobs j ON c.job_id = j.id
             WHERE c.student_id = ? 
               AND c.status IN ('dsf_approved', 'active', 'pending_dsf')`,
            [req.user.id]
        );

        // Check for pending/endorsed applications (these also block new applications)
        const [pendingApplications] = await pool.query(
            `SELECT a.id, a.status, j.title as job_title
             FROM applications a
             JOIN jobs j ON a.job_id = j.id
             WHERE a.user_id = ? 
               AND a.status IN ('pending', 'endorsed')`,
            [req.user.id]
        );

        const hasActiveContract = activeContracts.length > 0;
        const hasPendingApplication = pendingApplications.length > 0;
        const canApply = !hasActiveContract && !hasPendingApplication;

        let reason = '';
        let blockingItem = null;

        if (hasActiveContract) {
            reason = `You already have an active job assignment: "${activeContracts[0].job_title}". Complete or terminate your current assignment before applying for new jobs.`;
            blockingItem = { type: 'contract', ...activeContracts[0] };
        } else if (hasPendingApplication) {
            reason = `You have a pending application for "${pendingApplications[0].job_title}". Wait for it to be processed or withdraw it before applying for other jobs.`;
            blockingItem = { type: 'application', ...pendingApplications[0] };
        }

        res.json({
            success: true,
            canApply,
            reason,
            blockingItem
        });

    } catch (error) {
        console.error('Can apply check error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to check application eligibility: ' + error.message
        });
    }
});

// Create new application (apply for job)
router.post('/', authenticateToken, requireRole('student'), async (req, res) => {
    try {
        const { jobId, coverLetter, skills, experience } = req.body;

        if (!jobId) {
            return res.status(400).json({
                success: false,
                message: 'Job ID is required'
            });
        }

        // MULTIPLE JOBS ALLOWED - Students can apply to multiple jobs
        // Only restriction: Cannot apply to the same job twice

        // Check if job exists and is approved (visible to students)
        const [jobs] = await pool.query(
            'SELECT * FROM jobs WHERE id = ? AND status = "approved"',
            [jobId]
        );

        if (jobs.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Job not found or not available'
            });
        }

        // Check if already applied to THIS specific job
        const [existingApplications] = await pool.query(
            'SELECT id FROM applications WHERE job_id = ? AND user_id = ?',
            [jobId, req.user.id]
        );

        if (existingApplications.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'You have already applied for this job'
            });
        }

        // Create application - goes directly to Work Supervisor for review
        const [result] = await pool.query(
            `INSERT INTO applications (job_id, user_id, cover_letter, skills, experience, status)
             VALUES (?, ?, ?, ?, ?, 'pending')`,
            [jobId, req.user.id, coverLetter, skills, experience]
        );

        // Update applicant count on job
        await pool.query(
            'UPDATE jobs SET applicants = applicants + 1 WHERE id = ?',
            [jobId]
        );

        console.log(`[APPLICATION] User ${req.user.id} successfully applied for job ${jobId}`);

        res.status(201).json({
            success: true,
            message: 'Application submitted successfully. The Work Supervisor will review your application.',
            applicationId: result.insertId
        });

    } catch (error) {
        console.error('Create application error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to submit application: ' + error.message
        });
    }
});

// Student Welfare: Interview and endorse student to Work Supervisor
router.patch('/:id/interview', authenticateToken, requireRole('student_welfare'), async (req, res) => {
    try {
        const { status, interviewNotes } = req.body;
        const applicationId = req.params.id;

        if (!['endorsed', 'rejected'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Status must be either endorsed or rejected'
            });
        }

        // Get application details to find the supervisor
        const [applications] = await pool.query(
            `SELECT a.*, j.created_by as supervisor_id 
             FROM applications a 
             JOIN jobs j ON a.job_id = j.id 
             WHERE a.id = ?`,
            [applicationId]
        );

        if (applications.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Application not found'
            });
        }

        // Simple update that works even if optional columns don't exist
        await pool.query(
            `UPDATE applications SET 
                status = ?,
                updated_at = NOW()
             WHERE id = ?`,
            [status, applicationId]
        );

        res.json({
            success: true,
            message: status === 'endorsed' 
                ? 'Student endorsed to Work Supervisor for contract creation'
                : 'Application rejected'
        });

    } catch (error) {
        console.error('Interview application error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update application: ' + error.message
        });
    }
});

// Work Supervisor or Student Welfare: Update application status
router.patch('/:id/status', authenticateToken, requireRole('work_supervisor', 'student_welfare'), async (req, res) => {
    try {
        const { status } = req.body;
        const applicationId = req.params.id;

        if (!['approved', 'rejected', 'pending'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid status'
            });
        }

        await pool.query(
            'UPDATE applications SET status = ?, updated_at = NOW() WHERE id = ?',
            [status, applicationId]
        );

        res.json({
            success: true,
            message: `Application ${status} successfully`
        });

    } catch (error) {
        console.error('Update application status error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update application: ' + error.message
        });
    }
});

// Fix data: Sync application statuses with endorsement letters
// This endpoint updates applications that have endorsement letters but incorrect status
router.post('/fix-endorsed-status', authenticateToken, requireRole('student_welfare', 'admin'), async (req, res) => {
    try {
        console.log('=== FIXING ENDORSED APPLICATION STATUSES ===');
        
        // Find applications that have endorsement letters but status is not 'endorsed'
        const [brokenApps] = await pool.query(
            `SELECT a.id, a.status, el.id as letter_id, j.created_by as supervisor_id
             FROM applications a
             JOIN endorsement_letters el ON a.id = el.application_id
             JOIN jobs j ON a.job_id = j.id
             WHERE a.status != 'endorsed' AND a.status != 'approved'`
        );
        
        console.log('Found', brokenApps.length, 'applications with incorrect status');
        
        let fixed = 0;
        for (const app of brokenApps) {
            console.log(`Fixing App #${app.id}: status was "${app.status}"`);
            try {
                await pool.query(
                    `UPDATE applications SET 
                        status = 'endorsed',
                        endorsed_to_supervisor = ?,
                        endorsed_at = NOW(),
                        updated_at = NOW()
                     WHERE id = ?`,
                    [app.supervisor_id, app.id]
                );
            } catch (updateErr) {
                await pool.query(
                    `UPDATE applications SET status = 'endorsed', updated_at = NOW() WHERE id = ?`,
                    [app.id]
                );
            }
            fixed++;
        }
        
        console.log('Fixed', fixed, 'applications');
        console.log('=== FIX COMPLETE ===');
        
        res.json({
            success: true,
            message: `Fixed ${fixed} application(s) with incorrect status`,
            fixedCount: fixed
        });
        
    } catch (error) {
        console.error('Fix endorsed status error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fix statuses: ' + error.message
        });
    }
});

// Delete application (for work supervisors - only rejected/cancelled applications)
router.delete('/:id', authenticateToken, requireRole('work_supervisor'), async (req, res) => {
    try {
        const applicationId = req.params.id;

        // Get the application
        const [applications] = await pool.query(
            `SELECT a.*, j.supervisor_id 
             FROM applications a
             JOIN jobs j ON a.job_id = j.id
             WHERE a.id = ?`,
            [applicationId]
        );

        if (applications.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Application not found'
            });
        }

        const application = applications[0];

        // Verify the supervisor owns this job
        if (application.supervisor_id !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete this application'
            });
        }

        // Only allow deletion of rejected or cancelled applications
        if (!['rejected', 'cancelled'].includes(application.status)) {
            return res.status(400).json({
                success: false,
                message: 'Can only delete rejected or cancelled applications'
            });
        }

        // Delete the application
        await pool.query('DELETE FROM applications WHERE id = ?', [applicationId]);

        res.json({
            success: true,
            message: 'Application deleted successfully'
        });

    } catch (error) {
        console.error('Delete application error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete application: ' + error.message
        });
    }
});

module.exports = router;
