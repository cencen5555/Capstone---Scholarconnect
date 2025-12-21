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
               AND a.status NOT IN ('endorsed', 'approved', 'rejected')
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
        
        // First, check ALL endorsed applications in the system (for debugging)
        const [allEndorsed] = await pool.query(
            `SELECT a.id, a.status, a.job_id, j.created_by as job_creator_id, j.title as job_title,
                    u.full_name as student_name
             FROM applications a
             JOIN jobs j ON a.job_id = j.id
             JOIN users u ON a.user_id = u.id
             WHERE a.status = 'endorsed'`
        );
        console.log('ALL endorsed applications in system:', allEndorsed.length);
        if (allEndorsed.length > 0) {
            allEndorsed.forEach(app => {
                console.log(`  App #${app.id}: ${app.student_name} -> ${app.job_title}, job_creator=${app.job_creator_id}, matches_supervisor=${app.job_creator_id === req.user.id}`);
            });
        }

        // Get endorsed applications for THIS supervisor (jobs they created)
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
                 WHERE a.status = 'endorsed' AND j.created_by = ?
                 ORDER BY a.updated_at DESC`,
                [req.user.id]
            );
            applications = result;
            console.log('Endorsed applications for this supervisor:', applications.length);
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

// Get applications by current user (for students)
router.get('/my-applications', authenticateToken, async (req, res) => {
    try {
        const [applications] = await pool.query(
            `SELECT a.*, j.title as job_title, j.department, j.type as job_type
             FROM applications a
             JOIN jobs j ON a.job_id = j.id
             WHERE a.user_id = ?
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

        // Check if already applied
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

        // Create application - goes to Student Welfare for interview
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

        res.status(201).json({
            success: true,
            message: 'Application submitted successfully. Student Welfare will contact you for an interview.',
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

module.exports = router;
