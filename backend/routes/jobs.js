const express = require('express');
const { pool } = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// Get all approved jobs (for students) - only Finance Office AND Student Welfare approved
router.get('/approved', authenticateToken, async (req, res) => {
    try {
        const [jobs] = await pool.query(
            `SELECT j.*, u.full_name as submitted_by_name,
                    (SELECT COUNT(*) FROM applications WHERE job_id = j.id AND status NOT IN ('rejected')) as current_applicants,
                    (SELECT COUNT(*) FROM contracts WHERE job_id = j.id AND status IN ('dsf_approved', 'active')) as hired_count
             FROM jobs j 
             LEFT JOIN users u ON j.created_by = u.id 
             WHERE j.status = 'approved' 
             ORDER BY j.created_at DESC`
        );

        // Add vacancy info to each job
        const jobsWithVacancy = jobs.map(job => {
            const maxWorkers = job.max_workers ? parseInt(job.max_workers) : null;
            const hiredCount = parseInt(job.hired_count) || 0;
            // Calculate remaining vacancies based on hired students
            const totalVacancies = maxWorkers ? Math.max(0, maxWorkers - hiredCount) : null;
            return {
                ...job,
                max_workers: maxWorkers,
                total_vacancies: totalVacancies,
                slots_available: totalVacancies,
                is_full: maxWorkers ? totalVacancies === 0 : false
            };
        });

        res.json({
            success: true,
            jobs: jobsWithVacancy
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

// Get Finance Office chart statistics (Job Status + Department counts)
router.get('/finance-chart-stats', authenticateToken, requireRole('finance_office'), async (req, res) => {
    try {
        const [statusCounts] = await pool.query(
            `SELECT status, COUNT(*) as count FROM jobs 
             WHERE status IN ('pending', 'approved', 'finance_approved', 'rejected') 
             GROUP BY status`
        );
        const counts = { pendingCount: 0, approvedCount: 0, rejectedCount: 0 };
        statusCounts.forEach(row => {
            if (row.status === 'pending') counts.pendingCount = row.count;
            else if (row.status === 'approved' || row.status === 'finance_approved') counts.approvedCount += row.count;
            else if (row.status === 'rejected') counts.rejectedCount = row.count;
        });

        const [deptRows] = await pool.query(
            `SELECT department, COUNT(*) as count FROM jobs 
             WHERE status IN ('pending', 'approved', 'finance_approved', 'rejected') 
             GROUP BY department ORDER BY count DESC`
        );
        const departmentNames = deptRows.map(r => r.department || 'Unassigned');
        const departmentCounts = deptRows.map(r => r.count);

        res.json({
            success: true,
            ...counts,
            departmentNames,
            departmentCounts
        });
    } catch (error) {
        console.error('Get finance chart stats error:', error);
        res.status(500).json({ success: false, message: 'Failed to get chart stats' });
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
        const { title, description, department, requirements, deadline, jobAnalysis } = req.body;

        if (!title || !department) {
            return res.status(400).json({
                success: false,
                message: 'Title and department are required'
            });
        }

        // Validate Job Analysis is provided
        if (!jobAnalysis || !jobAnalysis.duties || !jobAnalysis.requiredSkills || 
            !jobAnalysis.workSchedule || !jobAnalysis.expectedHours || !jobAnalysis.justification) {
            return res.status(400).json({
                success: false,
                message: 'Job Analysis is required. Please complete all required fields: duties, required skills, work schedule, expected hours, and justification.'
            });
        }

        // Work Scholarship jobs are always Part-time
        const jobType = 'Part-time';

        // Serialize Job Analysis to JSON
        const jobAnalysisJson = JSON.stringify(jobAnalysis);

        // Job starts as 'pending' - needs Finance Office approval first
        const [result] = await pool.query(
            `INSERT INTO jobs (title, type, description, department, requirements, deadline, status, created_by, submitted_by, job_analysis)
             VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)`,
            [title, jobType, description, department, requirements, deadline, req.user.id, req.user.email, jobAnalysisJson]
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
        const { status, rejectionReason, requiredWorkingHours, jobRate } = req.body;
        const jobId = req.params.id;

        if (!['approved', 'rejected'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Status must be either approved or rejected'
            });
        }

        if (status === 'approved') {
            // Get the job to extract max_workers from job_analysis
            const [jobs] = await pool.query('SELECT job_analysis FROM jobs WHERE id = ?', [jobId]);
            let maxWorkers = 1;
            if (jobs.length > 0 && jobs[0].job_analysis) {
                try {
                    const analysis = typeof jobs[0].job_analysis === 'string' 
                        ? JSON.parse(jobs[0].job_analysis) 
                        : jobs[0].job_analysis;
                    maxWorkers = parseInt(analysis.numberOfWorkersNeeded) || 1;
                } catch (e) {
                    console.log('Could not parse job_analysis:', e);
                }
            }

            // Finance Office approval makes job immediately visible to students
            // Also save the required working hours, max_workers, and optional job rate
            await pool.query(
                `UPDATE jobs SET 
                    status = 'approved',
                    required_working_hours = ?,
                    max_workers = ?,
                    job_rate = ?,
                    finance_approved_by = ?,
                    finance_approved_at = NOW(),
                    updated_at = NOW()
                 WHERE id = ?`,
                [requiredWorkingHours || null, maxWorkers, jobRate || null, req.user.id, jobId]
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

// Get job vacancies summary (for Finance dashboard)
router.get('/vacancies/summary', authenticateToken, requireRole('finance_office'), async (req, res) => {
    try {
        // Get all approved jobs with their vacancy status
        const [jobs] = await pool.query(
            `SELECT j.id, j.title, j.department, 
                    COALESCE(j.max_workers, 1) as max_workers,
                    (SELECT COUNT(*) FROM applications a 
                     JOIN contracts c ON a.id = c.application_id 
                     WHERE a.job_id = j.id AND c.status IN ('dsf_approved', 'active')) as hired_count,
                    (SELECT COUNT(*) FROM applications WHERE job_id = j.id AND status NOT IN ('rejected')) as applicant_count
             FROM jobs j 
             WHERE j.status = 'approved' 
             ORDER BY j.department, j.title`
        );

        // Calculate vacancies per job and group by department
        const departmentVacancies = {};
        let totalVacancies = 0;

        jobs.forEach(job => {
            const maxWorkers = parseInt(job.max_workers) || 1;
            const hiredCount = parseInt(job.hired_count) || 0;
            const vacancies = Math.max(0, maxWorkers - hiredCount);
            
            if (!departmentVacancies[job.department]) {
                departmentVacancies[job.department] = {
                    department: job.department,
                    total_jobs: 0,
                    total_vacancies: 0,
                    jobs: []
                };
            }
            
            departmentVacancies[job.department].total_jobs++;
            departmentVacancies[job.department].total_vacancies += vacancies;
            totalVacancies += vacancies;
            
            if (vacancies > 0) {
                departmentVacancies[job.department].jobs.push({
                    id: job.id,
                    title: job.title,
                    max_workers: maxWorkers,
                    hired_count: hiredCount,
                    vacancies: vacancies,
                    applicant_count: parseInt(job.applicant_count) || 0
                });
            }
        });

        res.json({
            success: true,
            totalVacancies,
            departmentBreakdown: Object.values(departmentVacancies).filter(d => d.total_vacancies > 0)
        });

    } catch (error) {
        console.error('Get job vacancies error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get job vacancies: ' + error.message
        });
    }
});

// Get department jobs with vacancy details (for Student Welfare)
router.get('/department-vacancies/:department', authenticateToken, requireRole('student_welfare'), async (req, res) => {
    try {
        const department = decodeURIComponent(req.params.department);
        
        const [jobs] = await pool.query(
            `SELECT j.id, j.title, j.description, j.department, j.status, j.deadline,
                    j.required_working_hours, j.max_workers, j.created_at,
                    u.full_name as supervisor_name,
                    (SELECT COUNT(*) FROM contracts c WHERE c.job_id = j.id AND c.status IN ('dsf_approved', 'active')) as working_count
             FROM jobs j
             LEFT JOIN users u ON j.created_by = u.id
             WHERE j.department = ? AND j.status = 'approved'
             ORDER BY j.created_at DESC`,
            [department]
        );

        // Calculate vacancy info for each job
        const jobsWithVacancy = jobs.map(job => {
            const maxWorkers = parseInt(job.max_workers) || 1;
            const workingCount = parseInt(job.working_count) || 0;
            const vacancies = Math.max(0, maxWorkers - workingCount);
            return {
                ...job,
                max_workers: maxWorkers,
                working_count: workingCount,
                vacancies: vacancies,
                is_full: vacancies === 0
            };
        });

        // Calculate totals
        const totalVacancies = jobsWithVacancy.reduce((sum, j) => sum + j.vacancies, 0);
        const totalWorking = jobsWithVacancy.reduce((sum, j) => sum + j.working_count, 0);

        res.json({
            success: true,
            department,
            jobs: jobsWithVacancy,
            summary: {
                totalJobs: jobs.length,
                totalVacancies,
                totalWorking,
                totalCapacity: jobsWithVacancy.reduce((sum, j) => sum + j.max_workers, 0)
            }
        });
    } catch (error) {
        console.error('Get department vacancies error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get department vacancies: ' + error.message
        });
    }
});

// Get all department vacancy summary (for Student Welfare dashboard)
router.get('/welfare/department-summary', authenticateToken, requireRole('student_welfare'), async (req, res) => {
    try {
        const [departments] = await pool.query(
            `SELECT 
                j.department,
                COUNT(DISTINCT j.id) as total_jobs,
                COALESCE(SUM(COALESCE(j.max_workers, 1)), 0) as total_capacity,
                COALESCE(SUM(
                    (SELECT COUNT(*) FROM contracts c WHERE c.job_id = j.id AND c.status IN ('dsf_approved', 'active'))
                ), 0) as working_count
             FROM jobs j
             WHERE j.status = 'approved'
             GROUP BY j.department
             ORDER BY working_count DESC, j.department`
        );

        const departmentsWithVacancies = departments.map(dept => ({
            ...dept,
            total_capacity: parseInt(dept.total_capacity) || 0,
            working_count: parseInt(dept.working_count) || 0,
            vacancies: Math.max(0, (parseInt(dept.total_capacity) || 0) - (parseInt(dept.working_count) || 0))
        }));

        const totalVacancies = departmentsWithVacancies.reduce((sum, d) => sum + d.vacancies, 0);
        const totalWorking = departmentsWithVacancies.reduce((sum, d) => sum + d.working_count, 0);

        res.json({
            success: true,
            departments: departmentsWithVacancies,
            summary: {
                totalDepartments: departments.length,
                totalVacancies,
                totalWorking,
                totalJobs: departmentsWithVacancies.reduce((sum, d) => sum + parseInt(d.total_jobs), 0)
            }
        });
    } catch (error) {
        console.error('Get department summary error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get department summary: ' + error.message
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

