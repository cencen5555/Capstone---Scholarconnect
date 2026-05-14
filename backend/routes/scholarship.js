const express = require('express');
const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// =====================================================
// PUBLIC ROUTES (No authentication required for application submission)
// =====================================================

// Submit new scholarship application
router.post('/apply', async (req, res) => {
    try {
        const {
            applicantType,
            // Personal Information
            fullName,
            birthday,
            gender,
            contactNumber,
            email,
            permanentAddress,
            religion,
            isBaptized,
            // Educational Information
            courseToTake,
            courseOfStudy,
            numberOfUnits,
            yearLevel,
            cumulativeGpa,
            // Work Experience
            workExperience,
            previousDepartment,
            workSupervisor,
            workResponsibilities,
            willingToWorkHoliday,
            // Skills
            skills,
            // Financial Information (New only)
            receivingOtherAid,
            otherAidDetails,
            whyApplying,
            // Files (filenames)
            files,
            // Requirements acknowledgment (Returning only)
            acknowledgedRequirements,
            // Requirement uploads (Returning only)
            gradesUpload,
            evaluationUpload,
            convocationUpload,
            // Requirement form fields (Returning only)
            hasIncGrades,
            workEvaluationGrade,
            convocationGrade,
            hasMajorInfractions,
            psychTestDate,
        } = req.body;

        // Validate required fields
        if (!applicantType || !fullName || !birthday || !gender || !contactNumber || !email || !permanentAddress || !religion) {
            return res.status(400).json({
                success: false,
                message: 'Missing required personal information fields'
            });
        }

        // Check for existing application with this email (prevent duplicates)
        const [existingApps] = await pool.query(
            'SELECT id, status FROM scholarship_applications WHERE email = ?',
            [email]
        );
        
        if (existingApps.length > 0) {
            const existingApp = existingApps[0];
            return res.status(400).json({
                success: false,
                message: `You have already submitted a scholarship application. Your application status is: ${existingApp.status}. Please contact the Student Welfare Office for any updates.`
            });
        }

        // Get password from request body
        const { password } = req.body;

        // Get user_id if authenticated, or create new user account
        let userId = null;
        try {
            // Check if there's a user with this email
            const [users] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
            if (users.length > 0) {
                userId = users[0].id;
            } else if (password) {
                // Create a new user account for the student
                const hashedPassword = await bcrypt.hash(password, 10);
                const [newUser] = await pool.query(
                    `INSERT INTO users (email, password, full_name, phone_number, role, is_approved) 
                     VALUES (?, ?, ?, ?, 'student', FALSE)`,
                    [email, hashedPassword, fullName, contactNumber]
                );
                userId = newUser.insertId;
                console.log(`Created new student account for ${email} with ID ${userId}`);
            }
        } catch (err) {
            console.log('Error handling user account:', err.message);
        }

        // Build acknowledged requirements from form fields (Returning only)
        let requirementsJson = null;
        if (applicantType === 'returning') {
            requirementsJson = JSON.stringify({
                hasIncGrades: hasIncGrades || null,
                workEvaluationGrade: workEvaluationGrade || null,
                convocationGrade: convocationGrade || null,
                hasMajorInfractions: hasMajorInfractions || null,
                psychTestDate: psychTestDate || null,
                willingToWorkHoliday: willingToWorkHoliday || null,
            });
        }

        // Insert application
        const [result] = await pool.query(
            `INSERT INTO scholarship_applications (
                user_id,
                applicant_type,
                full_name,
                birthday,
                gender,
                contact_number,
                email,
                permanent_address,
                religion,
                is_baptized,
                course_of_study,
                number_of_units,
                year_level,
                cumulative_gpa,
                work_experience,
                previous_department,
                work_supervisor,
                work_responsibilities,
                skills,
                receiving_other_aid,
                other_aid_details,
                why_applying,
                certificate_of_indigency,
                recommendation_letter,
                medical_evaluation,
                psychological_test,
                acknowledged_requirements,
                grades_upload,
                evaluation_form_upload,
                convocation_grade_upload,
                status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'submitted')`,
            [
                userId,
                applicantType,
                fullName,
                birthday,
                gender,
                contactNumber,
                email,
                permanentAddress,
                religion,
                isBaptized || 'N/A',
                courseToTake || courseOfStudy,
                numberOfUnits,
                yearLevel || null,
                cumulativeGpa || null,
                workExperience || null,
                previousDepartment || null,
                workSupervisor || null,
                workResponsibilities || null,
                skills || null,
                receivingOtherAid || null,
                otherAidDetails || null,
                whyApplying || null,
                files?.certificateOfIndigency || null,
                files?.recommendationLetter || null,
                files?.medicalEvaluation || null,
                files?.psychologicalTest || null,
                requirementsJson || (acknowledgedRequirements ? JSON.stringify(acknowledgedRequirements) : null),
                gradesUpload || null,
                evaluationUpload || null,
                convocationUpload || null
            ]
        );

        console.log(`Scholarship application submitted: ID ${result.insertId}, Type: ${applicantType}, Email: ${email}`);

        res.status(201).json({
            success: true,
            message: 'Application submitted successfully',
            applicationId: result.insertId
        });

    } catch (error) {
        console.error('Submit scholarship application error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to submit application: ' + error.message
        });
    }
});

// =====================================================
// STUDENT WELFARE ROUTES
// =====================================================

// Get all scholarship applications (Student Welfare)
router.get('/all', authenticateToken, requireRole('student_welfare'), async (req, res) => {
    try {
        const { status, applicantType } = req.query;
        
        let query = `
            SELECT sa.*, 
                   u.full_name as user_full_name,
                   reviewer.full_name as reviewer_name,
                   dsf_approver.full_name as dsf_approver_name
            FROM scholarship_applications sa
            LEFT JOIN users u ON sa.user_id = u.id
            LEFT JOIN users reviewer ON sa.reviewed_by = reviewer.id
            LEFT JOIN users dsf_approver ON sa.dsf_commitment_approved_by = dsf_approver.id
            WHERE 1=1
        `;
        const params = [];

        if (status) {
            query += ' AND sa.status = ?';
            params.push(status);
        }

        if (applicantType) {
            query += ' AND sa.applicant_type = ?';
            params.push(applicantType);
        }

        query += ' ORDER BY sa.submitted_at DESC';

        const [applications] = await pool.query(query, params);

        res.json({
            success: true,
            applications
        });

    } catch (error) {
        console.error('Get scholarship applications error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get applications: ' + error.message
        });
    }
});

// Get pending scholarship applications (Student Welfare)
router.get('/pending', authenticateToken, requireRole('student_welfare'), async (req, res) => {
    try {
        const [applications] = await pool.query(
            `SELECT sa.*, 
                    u.full_name as user_full_name
             FROM scholarship_applications sa
             LEFT JOIN users u ON sa.user_id = u.id
             WHERE sa.status IN ('submitted', 'under_review')
             ORDER BY sa.submitted_at ASC`
        );

        res.json({
            success: true,
            applications
        });

    } catch (error) {
        console.error('Get pending scholarship applications error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get applications: ' + error.message
        });
    }
});

// Get single scholarship application details
router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const [applications] = await pool.query(
            `SELECT sa.*, 
                    u.full_name as user_full_name,
                    reviewer.full_name as reviewer_name,
                    dsf_approver.full_name as dsf_approver_name,
                    interviewer.full_name as interviewer_name
             FROM scholarship_applications sa
             LEFT JOIN users u ON sa.user_id = u.id
             LEFT JOIN users reviewer ON sa.reviewed_by = reviewer.id
             LEFT JOIN users dsf_approver ON sa.dsf_commitment_approved_by = dsf_approver.id
             LEFT JOIN users interviewer ON sa.interviewed_by = interviewer.id
             WHERE sa.id = ?`,
            [req.params.id]
        );

        if (applications.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Application not found'
            });
        }

        // Parse JSON fields
        const application = applications[0];
        if (application.acknowledged_requirements) {
            try {
                application.acknowledged_requirements = JSON.parse(application.acknowledged_requirements);
            } catch (e) {
                // Keep as is if not valid JSON
            }
        }

        res.json({
            success: true,
            application
        });

    } catch (error) {
        console.error('Get scholarship application error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get application: ' + error.message
        });
    }
});

// Update application status (Student Welfare)
router.patch('/:id/status', authenticateToken, requireRole('student_welfare'), async (req, res) => {
    try {
        const { status, reviewNotes } = req.body;
        const applicationId = req.params.id;

        const validStatuses = ['submitted', 'under_review', 'verified', 'incomplete', 'rejected', 
                              'interview_scheduled', 'interviewed', 'accepted', 'orientation_pending', 'completed'];
        
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid status'
            });
        }

        await pool.query(
            `UPDATE scholarship_applications 
             SET status = ?, 
                 reviewed_by = ?,
                 reviewed_at = NOW(),
                 review_notes = COALESCE(?, review_notes),
                 updated_at = NOW()
             WHERE id = ?`,
            [status, req.user.id, reviewNotes, applicationId]
        );

        // If status is 'accepted', approve the user account so they can login
        if (status === 'accepted') {
            // Get the user_id from the scholarship application
            const [appData] = await pool.query(
                'SELECT user_id, email FROM scholarship_applications WHERE id = ?',
                [applicationId]
            );
            
            if (appData.length > 0) {
                const userId = appData[0].user_id;
                const email = appData[0].email;
                
                // Update user's is_approved status
                if (userId) {
                    await pool.query(
                        'UPDATE users SET is_approved = 1 WHERE id = ?',
                        [userId]
                    );
                } else if (email) {
                    await pool.query(
                        'UPDATE users SET is_approved = 1 WHERE email = ?',
                        [email]
                    );
                }
                console.log(`User account approved for scholarship application ${applicationId}`);
            }
        }

        console.log(`Scholarship application ${applicationId} status updated to ${status} by user ${req.user.id}`);

        res.json({
            success: true,
            message: `Application ${status === 'verified' ? 'verified' : status === 'rejected' ? 'rejected' : status === 'accepted' ? 'accepted - student can now login' : 'updated'} successfully`
        });

    } catch (error) {
        console.error('Update scholarship application status error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update application: ' + error.message
        });
    }
});

// Schedule interview (Student Welfare)
router.patch('/:id/schedule-interview', authenticateToken, requireRole('student_welfare'), async (req, res) => {
    try {
        const { interviewDate, notes } = req.body;
        const applicationId = req.params.id;

        await pool.query(
            `UPDATE scholarship_applications 
             SET status = 'interview_scheduled',
                 interview_scheduled_at = ?,
                 review_notes = COALESCE(?, review_notes),
                 reviewed_by = ?,
                 reviewed_at = NOW(),
                 updated_at = NOW()
             WHERE id = ?`,
            [interviewDate, notes, req.user.id, applicationId]
        );

        res.json({
            success: true,
            message: 'Interview scheduled successfully'
        });

    } catch (error) {
        console.error('Schedule interview error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to schedule interview: ' + error.message
        });
    }
});

// Record interview result (Student Welfare)
router.patch('/:id/interview-result', authenticateToken, requireRole('student_welfare'), async (req, res) => {
    try {
        const { interviewNotes, passed } = req.body;
        const applicationId = req.params.id;

        const newStatus = passed ? 'accepted' : 'rejected';

        await pool.query(
            `UPDATE scholarship_applications 
             SET status = ?,
                 interview_notes = ?,
                 interviewed_by = ?,
                 interviewed_at = NOW(),
                 final_decision_by = ?,
                 final_decision_at = NOW(),
                 final_decision_notes = ?,
                 updated_at = NOW()
             WHERE id = ?`,
            [newStatus, interviewNotes, req.user.id, req.user.id, interviewNotes, applicationId]
        );

        res.json({
            success: true,
            message: passed ? 'Applicant accepted into the program' : 'Application rejected'
        });

    } catch (error) {
        console.error('Record interview result error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to record interview result: ' + error.message
        });
    }
});

// =====================================================
// DSF ROUTES (Director of Student Finance)
// =====================================================

// Get applications pending DSF approval (returning students)
router.get('/dsf/pending', authenticateToken, requireRole('dsf'), async (req, res) => {
    try {
        const [applications] = await pool.query(
            `SELECT sa.*, 
                    u.full_name as user_full_name
             FROM scholarship_applications sa
             LEFT JOIN users u ON sa.user_id = u.id
             WHERE sa.applicant_type = 'returning' 
               AND sa.dsf_commitment_status = 'pending'
               AND sa.status NOT IN ('rejected', 'completed')
             ORDER BY sa.submitted_at ASC`
        );

        res.json({
            success: true,
            applications
        });

    } catch (error) {
        console.error('Get DSF pending applications error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get applications: ' + error.message
        });
    }
});

// DSF approve/reject commitment (Only DSF can do this)
router.patch('/:id/dsf-commitment', authenticateToken, requireRole('dsf'), async (req, res) => {
    try {
        const { approved, notes } = req.body;
        const applicationId = req.params.id;

        // Verify this is a returning student application
        const [applications] = await pool.query(
            'SELECT applicant_type FROM scholarship_applications WHERE id = ?',
            [applicationId]
        );

        if (applications.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Application not found'
            });
        }

        if (applications[0].applicant_type !== 'returning') {
            return res.status(400).json({
                success: false,
                message: 'DSF commitment approval is only for returning students'
            });
        }

        const newStatus = approved ? 'approved' : 'rejected';

        await pool.query(
            `UPDATE scholarship_applications 
             SET dsf_commitment_status = ?,
                 dsf_commitment_approved_by = ?,
                 dsf_commitment_approved_at = NOW(),
                 dsf_commitment_notes = ?,
                 updated_at = NOW()
             WHERE id = ?`,
            [newStatus, req.user.id, notes, applicationId]
        );

        console.log(`DSF commitment for application ${applicationId} ${newStatus} by user ${req.user.id}`);

        res.json({
            success: true,
            message: `Commitment ${approved ? 'approved' : 'rejected'} successfully`
        });

    } catch (error) {
        console.error('DSF commitment approval error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to process commitment: ' + error.message
        });
    }
});

// =====================================================
// STATISTICS ROUTES
// =====================================================

// Get scholarship application statistics (Student Welfare)
router.get('/stats/overview', authenticateToken, requireRole('student_welfare', 'dsf'), async (req, res) => {
    try {
        // Get counts by status
        const [statusCounts] = await pool.query(
            `SELECT status, COUNT(*) as count 
             FROM scholarship_applications 
             GROUP BY status`
        );

        // Get counts by applicant type
        const [typeCounts] = await pool.query(
            `SELECT applicant_type, COUNT(*) as count 
             FROM scholarship_applications 
             GROUP BY applicant_type`
        );

        // Get recent applications (last 7 days)
        const [recentApps] = await pool.query(
            `SELECT COUNT(*) as count 
             FROM scholarship_applications 
             WHERE submitted_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)`
        );

        // Get pending DSF approvals count
        const [pendingDsf] = await pool.query(
            `SELECT COUNT(*) as count 
             FROM scholarship_applications 
             WHERE applicant_type = 'returning' 
               AND dsf_commitment_status = 'pending'
               AND status NOT IN ('rejected', 'completed')`
        );

        res.json({
            success: true,
            stats: {
                byStatus: statusCounts,
                byType: typeCounts,
                recentApplications: recentApps[0].count,
                pendingDsfApprovals: pendingDsf[0].count
            }
        });

    } catch (error) {
        console.error('Get scholarship stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get statistics: ' + error.message
        });
    }
});

// Get my scholarship application (for students)
router.get('/my-application', authenticateToken, async (req, res) => {
    try {
        const [applications] = await pool.query(
            `SELECT sa.*
             FROM scholarship_applications sa
             WHERE sa.user_id = ? OR sa.email = ?
             ORDER BY sa.submitted_at DESC
             LIMIT 1`,
            [req.user.id, req.user.email]
        );

        if (applications.length === 0) {
            return res.json({
                success: true,
                application: null,
                message: 'No application found'
            });
        }

        // Parse JSON fields
        const application = applications[0];
        if (application.acknowledged_requirements) {
            try {
                application.acknowledged_requirements = JSON.parse(application.acknowledged_requirements);
            } catch (e) {
                // Keep as is if not valid JSON
            }
        }

        res.json({
            success: true,
            application
        });

    } catch (error) {
        console.error('Get my scholarship application error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get application: ' + error.message
        });
    }
});

// Update my scholarship application (for students)
router.put('/my-application', authenticateToken, async (req, res) => {
    try {
        const {
            fullName,
            birthday,
            gender,
            contactNumber,
            permanentAddress,
            religion,
            isBaptized,
            courseToTake,
            courseOfStudy,
            numberOfUnits,
            yearLevel,
            cumulativeGpa,
            workExperience,
            workResponsibilities,
            previousDepartment,
            workSupervisor,
            skills
        } = req.body;

        // Get the user's application first
        const [applications] = await pool.query(
            `SELECT id, applicant_type FROM scholarship_applications 
             WHERE user_id = ? OR email = ?
             ORDER BY submitted_at DESC
             LIMIT 1`,
            [req.user.id, req.user.email]
        );

        if (applications.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'No application found to update'
            });
        }

        const applicationId = applications[0].id;
        const applicantType = applications[0].applicant_type;

        // Build update query based on applicant type
        let updateFields = [];
        let updateValues = [];

        if (fullName !== undefined) {
            updateFields.push('full_name = ?');
            updateValues.push(fullName);
        }
        if (birthday !== undefined) {
            updateFields.push('birthday = ?');
            updateValues.push(birthday);
        }
        if (gender !== undefined) {
            updateFields.push('gender = ?');
            updateValues.push(gender);
        }
        if (contactNumber !== undefined) {
            updateFields.push('contact_number = ?');
            updateValues.push(contactNumber);
        }
        if (permanentAddress !== undefined) {
            updateFields.push('permanent_address = ?');
            updateValues.push(permanentAddress);
        }
        if (religion !== undefined) {
            updateFields.push('religion = ?');
            updateValues.push(religion);
        }
        if (isBaptized !== undefined) {
            updateFields.push('is_baptized = ?');
            updateValues.push(isBaptized);
        }
        if (numberOfUnits !== undefined) {
            updateFields.push('number_of_units = ?');
            updateValues.push(numberOfUnits);
        }
        if (skills !== undefined) {
            updateFields.push('skills = ?');
            updateValues.push(skills);
        }

        // Handle course field based on applicant type
        if (applicantType === 'new' && courseToTake !== undefined) {
            updateFields.push('course_to_take = ?');
            updateValues.push(courseToTake);
        } else if (applicantType === 'returning') {
            if (courseOfStudy !== undefined) {
                updateFields.push('course_of_study = ?');
                updateValues.push(courseOfStudy);
            }
            if (yearLevel !== undefined) {
                updateFields.push('year_level = ?');
                updateValues.push(yearLevel);
            }
            if (cumulativeGpa !== undefined) {
                updateFields.push('cumulative_gpa = ?');
                updateValues.push(cumulativeGpa);
            }
            if (previousDepartment !== undefined) {
                updateFields.push('previous_department = ?');
                updateValues.push(previousDepartment);
            }
            if (workSupervisor !== undefined) {
                updateFields.push('work_supervisor = ?');
                updateValues.push(workSupervisor);
            }
            if (workResponsibilities !== undefined) {
                updateFields.push('work_responsibilities = ?');
                updateValues.push(workResponsibilities);
            }
        }

        // Handle work experience for new applicants
        if (applicantType === 'new' && workExperience !== undefined) {
            updateFields.push('work_experience = ?');
            updateValues.push(workExperience);
        }

        if (updateFields.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No fields to update'
            });
        }

        updateFields.push('updated_at = NOW()');
        updateValues.push(applicationId);

        await pool.query(
            `UPDATE scholarship_applications 
             SET ${updateFields.join(', ')}
             WHERE id = ?`,
            updateValues
        );

        // Get updated application
        const [updatedApp] = await pool.query(
            'SELECT * FROM scholarship_applications WHERE id = ?',
            [applicationId]
        );

        res.json({
            success: true,
            message: 'Application updated successfully',
            application: updatedApp[0]
        });

    } catch (error) {
        console.error('Update scholarship application error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update application: ' + error.message
        });
    }
});

// =====================================================
// RETURNING STUDENT REQUIREMENTS WORKFLOW
// =====================================================

// Get returning application progress for a student
router.get('/returning/progress', authenticateToken, async (req, res) => {
    try {
        const [applications] = await pool.query(
            `SELECT id, applicant_type, requirements_step, 
                    dsf_commitment_status, dsf_sent_at, dsf_commitment_approved_at, dsf_commitment_notes,
                    grades_upload, evaluation_form_upload, convocation_grade_upload, psych_test_upload,
                    sso_approval_status, sso_sent_at, sso_approved_at, sso_notes,
                    status, submitted_at, created_at
             FROM scholarship_applications 
             WHERE user_id = ? AND applicant_type = 'returning'
             ORDER BY created_at DESC LIMIT 1`,
            [req.user.id]
        );

        if (applications.length === 0) {
            return res.json({
                success: true,
                hasApplication: false,
                application: null
            });
        }

        res.json({
            success: true,
            hasApplication: true,
            application: applications[0]
        });
    } catch (error) {
        console.error('Get returning progress error:', error);
        res.status(500).json({ success: false, message: 'Failed to get progress: ' + error.message });
    }
});

// Step 1: Send DSF commitment request
router.post('/returning/send-dsf', authenticateToken, async (req, res) => {
    try {
        // Get or create application
        const [applications] = await pool.query(
            `SELECT id, requirements_step, dsf_sent_at FROM scholarship_applications 
             WHERE user_id = ? AND applicant_type = 'returning'
             ORDER BY created_at DESC LIMIT 1`,
            [req.user.id]
        );

        if (applications.length === 0) {
            return res.status(404).json({ success: false, message: 'No returning application found' });
        }

        const app = applications[0];
        
        if (app.dsf_sent_at) {
            return res.status(400).json({ 
                success: false, 
                message: 'DSF commitment request already sent. Please wait for approval.' 
            });
        }

        await pool.query(
            `UPDATE scholarship_applications 
             SET dsf_sent_at = NOW(), requirements_step = 1 
             WHERE id = ?`,
            [app.id]
        );

        res.json({
            success: true,
            message: 'DSF commitment request sent successfully. Please wait for DSF approval.'
        });
    } catch (error) {
        console.error('Send DSF commitment error:', error);
        res.status(500).json({ success: false, message: 'Failed to send DSF request: ' + error.message });
    }
});

// Upload requirement document (grades, evaluation, convocation, psych test)
router.post('/returning/upload-requirement', authenticateToken, async (req, res) => {
    try {
        const { requirementType, filePath } = req.body;

        if (!requirementType || !filePath) {
            return res.status(400).json({ success: false, message: 'Requirement type and file path are required' });
        }

        const validTypes = ['grades', 'evaluation', 'convocation', 'psych_test'];
        if (!validTypes.includes(requirementType)) {
            return res.status(400).json({ success: false, message: 'Invalid requirement type' });
        }

        const [applications] = await pool.query(
            `SELECT id, requirements_step, dsf_commitment_status, sso_approval_status 
             FROM scholarship_applications 
             WHERE user_id = ? AND applicant_type = 'returning'
             ORDER BY created_at DESC LIMIT 1`,
            [req.user.id]
        );

        if (applications.length === 0) {
            return res.status(404).json({ success: false, message: 'No returning application found' });
        }

        const app = applications[0];

        // Check prerequisites based on requirement type
        if (['grades', 'evaluation', 'convocation'].includes(requirementType)) {
            if (app.dsf_commitment_status !== 'approved') {
                return res.status(400).json({ 
                    success: false, 
                    message: 'DSF must approve work-hour commitment before uploading this requirement' 
                });
            }
        }

        if (requirementType === 'psych_test') {
            if (app.sso_approval_status !== 'approved') {
                return res.status(400).json({ 
                    success: false, 
                    message: 'SSO must approve policy adherence before uploading psychological test' 
                });
            }
        }

        // Update the specific requirement field
        const fieldMap = {
            'grades': 'grades_upload',
            'evaluation': 'evaluation_form_upload',
            'convocation': 'convocation_grade_upload',
            'psych_test': 'psych_test_upload'
        };

        await pool.query(
            `UPDATE scholarship_applications SET ${fieldMap[requirementType]} = ? WHERE id = ?`,
            [filePath, app.id]
        );

        // Check if all requirements are complete
        const [updated] = await pool.query(
            `SELECT grades_upload, evaluation_form_upload, convocation_grade_upload, psych_test_upload,
                    dsf_commitment_status, sso_approval_status
             FROM scholarship_applications WHERE id = ?`,
            [app.id]
        );

        const updatedApp = updated[0];
        
        // Update step and possibly submit to welfare
        let newStep = app.requirements_step;
        let message = 'Requirement uploaded successfully';
        
        if (requirementType === 'psych_test' && 
            updatedApp.dsf_commitment_status === 'approved' &&
            updatedApp.sso_approval_status === 'approved' &&
            updatedApp.grades_upload &&
            updatedApp.evaluation_form_upload &&
            updatedApp.convocation_grade_upload &&
            updatedApp.psych_test_upload) {
            // All requirements complete - submit to Student Welfare
            await pool.query(
                `UPDATE scholarship_applications SET requirements_step = 7, status = 'under_review' WHERE id = ?`,
                [app.id]
            );
            message = 'All requirements complete! Your application has been submitted to Student Welfare for final approval.';
        }

        res.json({
            success: true,
            message
        });
    } catch (error) {
        console.error('Upload requirement error:', error);
        res.status(500).json({ success: false, message: 'Failed to upload requirement: ' + error.message });
    }
});

// Step 5: Send SSO request for policy adherence
router.post('/returning/send-sso', authenticateToken, async (req, res) => {
    try {
        const [applications] = await pool.query(
            `SELECT id, requirements_step, dsf_commitment_status, sso_sent_at,
                    grades_upload, evaluation_form_upload, convocation_grade_upload
             FROM scholarship_applications 
             WHERE user_id = ? AND applicant_type = 'returning'
             ORDER BY created_at DESC LIMIT 1`,
            [req.user.id]
        );

        if (applications.length === 0) {
            return res.status(404).json({ success: false, message: 'No returning application found' });
        }

        const app = applications[0];

        // Check prerequisites
        if (app.dsf_commitment_status !== 'approved') {
            return res.status(400).json({ 
                success: false, 
                message: 'DSF must approve work-hour commitment first' 
            });
        }

        if (!app.grades_upload || !app.evaluation_form_upload || !app.convocation_grade_upload) {
            return res.status(400).json({ 
                success: false, 
                message: 'Please upload all required documents (grades, evaluation, convocation) before sending to SSO' 
            });
        }

        if (app.sso_sent_at) {
            return res.status(400).json({ 
                success: false, 
                message: 'SSO request already sent. Please wait for approval.' 
            });
        }

        await pool.query(
            `UPDATE scholarship_applications 
             SET sso_sent_at = NOW(), requirements_step = 5 
             WHERE id = ?`,
            [app.id]
        );

        res.json({
            success: true,
            message: 'Policy adherence request sent to Student Success Office. Please wait for SSO approval.'
        });
    } catch (error) {
        console.error('Send SSO request error:', error);
        res.status(500).json({ success: false, message: 'Failed to send SSO request: ' + error.message });
    }
});

module.exports = router;

