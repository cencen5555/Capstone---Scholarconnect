const express = require('express');
const { pool } = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// Create endorsement letter (Student Welfare only)
router.post('/', authenticateToken, requireRole('student_welfare'), async (req, res) => {
    try {
        console.log('=== ENDORSEMENT CREATION START ===');
        console.log('Request body:', JSON.stringify(req.body, null, 2));
        console.log('User ID:', req.user.id);
        
        const { 
            applicationId, 
            supervisorName, 
            studentName, 
            degreeProgram, 
            departmentName, 
            welfareOfficerName, 
            startingMonth 
        } = req.body;

        // Validate required fields
        if (!applicationId || !supervisorName || !studentName || !degreeProgram || 
            !departmentName || !welfareOfficerName || !startingMonth) {
            console.log('Validation failed - missing fields');
            return res.status(400).json({
                success: false,
                message: 'All fields are required'
            });
        }

        // Check if application exists - allow any status except 'rejected'
        const [applications] = await pool.query(
            `SELECT a.*, j.created_by as supervisor_id, j.title as job_title, j.department,
                    u.full_name as applicant_name, u.major as applicant_major
             FROM applications a
             JOIN jobs j ON a.job_id = j.id
             JOIN users u ON a.user_id = u.id
             WHERE a.id = ? AND (a.status IS NULL OR a.status != 'rejected')`,
            [applicationId]
        );

        console.log('Found applications:', applications.length);
        if (applications.length > 0) {
            console.log('Application supervisor_id:', applications[0].supervisor_id);
            console.log('Application current status:', applications[0].status);
            console.log('Applicant name:', applications[0].applicant_name);
        } else {
            // Try to find application without status filter to give better error
            const [anyApp] = await pool.query(
                `SELECT a.*, j.created_by as supervisor_id FROM applications a JOIN jobs j ON a.job_id = j.id WHERE a.id = ?`,
                [applicationId]
            );
            if (anyApp.length > 0) {
                console.log('Application found but status is:', anyApp[0].status);
                return res.status(400).json({
                    success: false,
                    message: `Cannot endorse this application - current status is '${anyApp[0].status}'`
                });
            }
        }

        if (applications.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Application not found. It may have been deleted or does not exist.'
            });
        }

        // Generate the letter content
        const letterContent = `Dear ${supervisorName},

I am endorsing ${studentName}, a student taking Bachelor of ${degreeProgram} this semester. She/He has passed all necessary requirements from the Work Scholarship Program and is ready to report to your department starting in ${startingMonth}.

I trust that she/he will contribute positively to the ${departmentName} Department under your supervision. You may give her/him a contract to sign.

Should there be any concern or guidance needed during the training period or deployment, please feel free to coordinate with me.

Thank you for supporting our Work Scholarship Program.

Sincerely,

${welfareOfficerName}
Student Welfare Officer`;

        // Check if endorsement letter already exists for this application
        const [existingLetters] = await pool.query(
            `SELECT el.*, u.full_name as student_name_from_app
             FROM endorsement_letters el
             LEFT JOIN applications a ON el.application_id = a.id
             LEFT JOIN users u ON a.user_id = u.id
             WHERE el.application_id = ?`,
            [applicationId]
        );

        if (existingLetters.length > 0) {
            // Endorsement already exists - but make sure the application status is 'endorsed'
            // This fixes cases where the letter was created but status wasn't updated
            console.log('Endorsement already exists, ensuring application status is endorsed...');
            
            try {
                // Get the application to find the supervisor_id
                const [appForUpdate] = await pool.query(
                    `SELECT a.id, a.status, j.created_by as supervisor_id 
                     FROM applications a
                     JOIN jobs j ON a.job_id = j.id
                     WHERE a.id = ?`,
                    [applicationId]
                );
                
                if (appForUpdate.length > 0 && appForUpdate[0].status !== 'endorsed') {
                    console.log('Application status was:', appForUpdate[0].status, '- updating to endorsed');
                    try {
                        await pool.query(
                            `UPDATE applications SET 
                                status = 'endorsed',
                                endorsed_to_supervisor = ?,
                                endorsed_at = NOW(),
                                updated_at = NOW()
                             WHERE id = ?`,
                            [appForUpdate[0].supervisor_id, applicationId]
                        );
                    } catch (updateErr) {
                        // Fallback if columns don't exist
                        await pool.query(
                            `UPDATE applications SET status = 'endorsed', updated_at = NOW() WHERE id = ?`,
                            [applicationId]
                        );
                    }
                    console.log('Application status updated to endorsed');
                }
            } catch (fixErr) {
                console.error('Error fixing application status:', fixErr.message);
            }
            
            // Return the existing letter so Student Welfare can view it
            return res.status(200).json({
                success: true,
                exists: true,
                message: 'An endorsement letter already exists for this application',
                endorsement: existingLetters[0]
            });
        }

        // Create the endorsement letter
        console.log('Inserting endorsement letter into database...');
        console.log('User ID for created_by:', req.user.id, 'Type:', typeof req.user.id);
        
        // Ensure we have a valid integer user ID
        let creatorId = req.user.id;
        if (typeof creatorId !== 'number' || isNaN(creatorId)) {
            // If user ID is not a valid number, try to get a real welfare user ID from database
            console.log('Invalid user ID detected, fetching real welfare user ID...');
            try {
                const [welfareUsers] = await pool.query(
                    `SELECT id FROM users WHERE role = 'student_welfare' LIMIT 1`
                );
                if (welfareUsers.length > 0) {
                    creatorId = welfareUsers[0].id;
                    console.log('Using welfare user ID from database:', creatorId);
                } else {
                    // Create a default welfare user if none exists
                    console.log('No welfare user found, creating one...');
                    const [insertResult] = await pool.query(
                        `INSERT INTO users (email, password, role, full_name, department, is_approved) 
                         VALUES ('welfare@aup.edu.ph', '$2b$10$defaulthashforwelfareuser123456', 'student_welfare', 'Student Welfare Officer', 'Student Welfare Office', TRUE)
                         ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id)`
                    );
                    creatorId = insertResult.insertId;
                    console.log('Created/found welfare user with ID:', creatorId);
                }
            } catch (idErr) {
                console.error('Error getting/creating welfare user:', idErr.message);
                return res.status(500).json({
                    success: false,
                    message: 'Failed to get valid user ID for endorsement creation'
                });
            }
        }
        
        let endorsementId;
        try {
            const [result] = await pool.query(
                `INSERT INTO endorsement_letters 
                 (application_id, supervisor_name, student_name, degree_program, department_name, welfare_officer_name, starting_month, letter_content, created_by)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [applicationId, supervisorName, studentName, degreeProgram, departmentName, welfareOfficerName, startingMonth, letterContent, creatorId]
            );
            endorsementId = result.insertId;
            console.log('Endorsement letter created with ID:', endorsementId);
        } catch (insertError) {
            console.error('Failed to insert endorsement letter:', insertError.message);
            // If table doesn't exist, create it
            if (insertError.code === 'ER_NO_SUCH_TABLE') {
                console.log('Creating endorsement_letters table...');
                await pool.query(`
                    CREATE TABLE IF NOT EXISTS endorsement_letters (
                        id INT PRIMARY KEY AUTO_INCREMENT,
                        application_id INT NOT NULL UNIQUE,
                        supervisor_name VARCHAR(255) NOT NULL,
                        student_name VARCHAR(255) NOT NULL,
                        degree_program VARCHAR(255) NOT NULL,
                        department_name VARCHAR(255) NOT NULL,
                        welfare_officer_name VARCHAR(255) NOT NULL,
                        starting_month VARCHAR(20) NOT NULL,
                        letter_content TEXT NOT NULL,
                        created_by INT NOT NULL,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                        FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
                        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
                        INDEX idx_application (application_id)
                    )
                `);
                // Retry insert
                const [result] = await pool.query(
                    `INSERT INTO endorsement_letters 
                     (application_id, supervisor_name, student_name, degree_program, department_name, welfare_officer_name, starting_month, letter_content, created_by)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [applicationId, supervisorName, studentName, degreeProgram, departmentName, welfareOfficerName, startingMonth, letterContent, req.user.id]
                );
                endorsementId = result.insertId;
                console.log('Endorsement letter created after table creation, ID:', endorsementId);
            } else {
                throw insertError;
            }
        }

        // Update application status to 'endorsed'
        console.log('Updating application status to endorsed...');
        console.log('Setting endorsed_to_supervisor to:', applications[0].supervisor_id);
        
        // First, try the full update
        try {
            await pool.query(
                `UPDATE applications SET 
                    status = 'endorsed',
                    endorsed_to_supervisor = ?,
                    endorsed_at = NOW(),
                    interview_notes = 'Student interviewed and endorsed with formal letter',
                    interviewed_by = ?,
                    interviewed_at = NOW(),
                    updated_at = NOW()
                 WHERE id = ?`,
                [applications[0].supervisor_id, req.user.id, applicationId]
            );
            console.log('Application updated with full fields');
        } catch (updateError) {
            console.log('Full update failed, trying fallback:', updateError.message);
            // Fallback: update only the status if other columns don't exist
            await pool.query(
                `UPDATE applications SET status = 'endorsed', updated_at = NOW() WHERE id = ?`,
                [applicationId]
            );
            console.log('Application updated with fallback (status only)');
        }

        // Verify the update
        const [verifyResult] = await pool.query(
            'SELECT status, endorsed_to_supervisor FROM applications WHERE id = ?',
            [applicationId]
        );
        console.log('Verification - Application after update:', verifyResult[0]);
        console.log('=== ENDORSEMENT CREATION COMPLETE ===');

        res.status(201).json({
            success: true,
            message: 'Endorsement letter created and sent to Work Supervisor',
            endorsementId: endorsementId,
            supervisorId: applications[0].supervisor_id
        });

    } catch (error) {
        console.error('Create endorsement letter error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create endorsement letter: ' + error.message
        });
    }
});

// Get endorsement letter by application ID (for Work Supervisors and Student Welfare)
router.get('/application/:applicationId', authenticateToken, requireRole('work_supervisor', 'student_welfare'), async (req, res) => {
    try {
        const [letters] = await pool.query(
            `SELECT el.*, 
                    a.status as application_status,
                    u.full_name as created_by_name
             FROM endorsement_letters el
             JOIN applications a ON el.application_id = a.id
             JOIN users u ON el.created_by = u.id
             WHERE el.application_id = ?`,
            [req.params.applicationId]
        );

        if (letters.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Endorsement letter not found'
            });
        }

        res.json({
            success: true,
            letter: letters[0]
        });

    } catch (error) {
        console.error('Get endorsement letter error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get endorsement letter: ' + error.message
        });
    }
});

// Get all endorsement letters for supervisor's endorsed applications
router.get('/my-endorsements', authenticateToken, requireRole('work_supervisor'), async (req, res) => {
    try {
        const [letters] = await pool.query(
            `SELECT el.*, 
                    a.id as application_id,
                    a.status as application_status,
                    j.title as job_title,
                    j.department as job_department,
                    u.full_name as student_full_name,
                    u.email as student_email
             FROM endorsement_letters el
             JOIN applications a ON el.application_id = a.id
             JOIN jobs j ON a.job_id = j.id
             JOIN users u ON a.user_id = u.id
             WHERE j.created_by = ?
             ORDER BY el.created_at DESC`,
            [req.user.id]
        );

        res.json({
            success: true,
            letters
        });

    } catch (error) {
        console.error('Get my endorsements error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get endorsement letters: ' + error.message
        });
    }
});

module.exports = router;

