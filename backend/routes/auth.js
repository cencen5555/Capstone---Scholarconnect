const express = require('express');
const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');
const { generateToken, authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Register new user
router.post('/register', async (req, res) => {
    try {
        const { 
            email, 
            password, 
            role = 'student',
            fullName,
            studentId,
            major,
            yearOfStudy,
            gpa,
            phoneNumber,
            department
        } = req.body;

        // Validate required fields
        if (!email || !password || !fullName) {
            return res.status(400).json({
                success: false,
                message: 'Email, password, and full name are required'
            });
        }

        // Check if user already exists
        const [existingUsers] = await pool.query(
            'SELECT id FROM users WHERE email = ?',
            [email]
        );

        if (existingUsers.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'User with this email already exists'
            });
        }

        // Hash password
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // Student Welfare and hardcoded system accounts are auto-approved
        // Students and Work Supervisors need approval from Student Welfare
        const autoApprovedRoles = ['student_welfare', 'finance_office', 'dsf', 'admin'];
        const isAutoApproved = autoApprovedRoles.includes(role);

        // Insert user into database with approval status
        const [result] = await pool.query(
            `INSERT INTO users (email, password, role, full_name, student_id, major, year_of_study, gpa, phone_number, department, is_approved)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [email, hashedPassword, role, fullName, studentId, major, yearOfStudy, gpa, phoneNumber, department, isAutoApproved]
        );

        // If student, create initial profile
        if (role === 'student') {
            await pool.query(
                `INSERT INTO student_profiles (user_id, email, name, phone, student_id, major, gpa)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [result.insertId, email, fullName, phoneNumber, studentId, major, gpa]
            );
        }

        const responseMessage = isAutoApproved 
            ? 'Registration successful'
            : 'Registration submitted! Your account is pending approval from the Student Welfare Office. You will be notified once approved.';

        res.status(201).json({
            success: true,
            message: responseMessage,
            userId: result.insertId,
            pendingApproval: !isAutoApproved
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({
            success: false,
            message: 'Registration failed: ' + error.message
        });
    }
});

// Login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email and password are required'
            });
        }

        // Find user by email
        const [users] = await pool.query(
            'SELECT * FROM users WHERE email = ?',
            [email]
        );

        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        const user = users[0];

        // Verify password
        const isValidPassword = await bcrypt.compare(password, user.password);

        if (!isValidPassword) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        // Check if account is approved (only for students and work_supervisors)
        const requiresApproval = ['student', 'work_supervisor'].includes(user.role);
        if (requiresApproval && user.is_approved === 0) {
            // Check scholarship application status for more specific message
            const [scholarshipApps] = await pool.query(
                `SELECT status, interview_scheduled_at FROM scholarship_applications 
                 WHERE user_id = ? OR email = ?
                 ORDER BY submitted_at DESC LIMIT 1`,
                [user.id, email]
            );
            
            if (scholarshipApps.length > 0) {
                const appStatus = scholarshipApps[0].status;
                const interviewDate = scholarshipApps[0].interview_scheduled_at;
                
                if (appStatus === 'interview_scheduled') {
                    return res.status(403).json({
                        success: false,
                        message: 'Pending for Interview. Please check your email for the schedule of your interview.',
                        pendingInterview: true,
                        interviewDate: interviewDate
                    });
                }
            }
            
            return res.status(403).json({
                success: false,
                message: 'Your account is pending approval from the Student Welfare Office. Please wait for approval before logging in.',
                pendingApproval: true
            });
        }

        // Generate token
        const token = generateToken(user);

        // Return user data (without password)
        const { password: _, ...userWithoutPassword } = user;

        res.json({
            success: true,
            message: 'Login successful',
            token,
            user: userWithoutPassword
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Login failed: ' + error.message
        });
    }
});

// Get current user
router.get('/me', authenticateToken, async (req, res) => {
    try {
        const [users] = await pool.query(
            'SELECT id, email, role, full_name, student_id, major, year_of_study, gpa, phone_number, department, created_at FROM users WHERE id = ?',
            [req.user.id]
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.json({
            success: true,
            user: users[0]
        });

    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get user: ' + error.message
        });
    }
});

// Logout (client-side should remove token)
router.post('/logout', authenticateToken, (req, res) => {
    res.json({
        success: true,
        message: 'Logout successful'
    });
});

module.exports = router;

