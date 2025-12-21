const express = require('express');
const { pool } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get student profile by email
router.get('/email/:email', authenticateToken, async (req, res) => {
    try {
        const [profiles] = await pool.query(
            'SELECT * FROM student_profiles WHERE email = ?',
            [req.params.email]
        );

        if (profiles.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Profile not found'
            });
        }

        // Parse JSON fields
        const profile = profiles[0];
        try {
            profile.skills = profile.skills ? JSON.parse(profile.skills) : [];
            profile.experience = profile.experience ? JSON.parse(profile.experience) : [];
            profile.education = profile.education ? JSON.parse(profile.education) : [];
            profile.projects = profile.projects ? JSON.parse(profile.projects) : [];
            profile.certifications = profile.certifications ? JSON.parse(profile.certifications) : [];
            profile.resumeData = profile.resume_data ? JSON.parse(profile.resume_data) : null;
        } catch (e) {
            // If parsing fails, use empty arrays
            profile.skills = [];
            profile.experience = [];
            profile.education = [];
            profile.projects = [];
            profile.certifications = [];
            profile.resumeData = null;
        }

        res.json({
            success: true,
            profile
        });

    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get profile: ' + error.message
        });
    }
});

// Get current user's profile
router.get('/me', authenticateToken, async (req, res) => {
    try {
        const [profiles] = await pool.query(
            'SELECT * FROM student_profiles WHERE user_id = ?',
            [req.user.id]
        );

        if (profiles.length === 0) {
            return res.json({
                success: true,
                profile: null
            });
        }

        // Parse JSON fields
        const profile = profiles[0];
        try {
            profile.skills = profile.skills ? JSON.parse(profile.skills) : [];
            profile.experience = profile.experience ? JSON.parse(profile.experience) : [];
            profile.education = profile.education ? JSON.parse(profile.education) : [];
            profile.projects = profile.projects ? JSON.parse(profile.projects) : [];
            profile.certifications = profile.certifications ? JSON.parse(profile.certifications) : [];
            profile.resumeData = profile.resume_data ? JSON.parse(profile.resume_data) : null;
        } catch (e) {
            profile.skills = [];
            profile.experience = [];
            profile.education = [];
            profile.projects = [];
            profile.certifications = [];
            profile.resumeData = null;
        }

        res.json({
            success: true,
            profile
        });

    } catch (error) {
        console.error('Get my profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get profile: ' + error.message
        });
    }
});

// Create or update student profile
router.put('/', authenticateToken, async (req, res) => {
    try {
        const {
            name,
            phone,
            studentId,
            major,
            graduationYear,
            gpa,
            bio,
            skills,
            experience,
            education,
            projects,
            certifications,
            linkedin,
            github,
            portfolio,
            profileImage,
            resumeData
        } = req.body;

        // Convert arrays to JSON strings for storage
        const skillsJson = JSON.stringify(skills || []);
        const experienceJson = JSON.stringify(experience || []);
        const educationJson = JSON.stringify(education || []);
        const projectsJson = JSON.stringify(projects || []);
        const certificationsJson = JSON.stringify(certifications || []);
        const resumeDataJson = JSON.stringify(resumeData || null);

        // Check if profile exists
        const [existingProfiles] = await pool.query(
            'SELECT id FROM student_profiles WHERE user_id = ?',
            [req.user.id]
        );

        if (existingProfiles.length > 0) {
            // Update existing profile - use dynamic query to handle missing columns
            try {
                await pool.query(
                    `UPDATE student_profiles SET
                        name = ?,
                        phone = ?,
                        student_id = ?,
                        major = ?,
                        graduation_year = ?,
                        gpa = ?,
                        bio = ?,
                        skills = ?,
                        experience = ?,
                        education = ?,
                        projects = ?,
                        certifications = ?,
                        linkedin = ?,
                        github = ?,
                        portfolio = ?,
                        profile_image = ?,
                        resume_data = ?,
                        updated_at = NOW()
                     WHERE user_id = ?`,
                    [name, phone, studentId, major, graduationYear, gpa, bio, 
                     skillsJson, experienceJson, educationJson, projectsJson, certificationsJson,
                     linkedin, github, portfolio, profileImage, resumeDataJson, req.user.id]
                );
            } catch (updateError) {
                // Fallback if certifications/resume_data columns don't exist
                console.log('Using fallback update without certifications column');
                await pool.query(
                    `UPDATE student_profiles SET
                        name = ?,
                        phone = ?,
                        student_id = ?,
                        major = ?,
                        graduation_year = ?,
                        gpa = ?,
                        bio = ?,
                        skills = ?,
                        experience = ?,
                        education = ?,
                        projects = ?,
                        linkedin = ?,
                        github = ?,
                        portfolio = ?,
                        profile_image = ?,
                        updated_at = NOW()
                     WHERE user_id = ?`,
                    [name, phone, studentId, major, graduationYear, gpa, bio, 
                     skillsJson, experienceJson, educationJson, projectsJson,
                     linkedin, github, portfolio, profileImage, req.user.id]
                );
            }

            res.json({
                success: true,
                message: 'Profile updated successfully'
            });
        } else {
            // Create new profile
            try {
                await pool.query(
                    `INSERT INTO student_profiles 
                     (user_id, email, name, phone, student_id, major, graduation_year, gpa, bio,
                      skills, experience, education, projects, certifications, linkedin, github, portfolio, profile_image, resume_data)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [req.user.id, req.user.email, name, phone, studentId, major, graduationYear, gpa, bio,
                     skillsJson, experienceJson, educationJson, projectsJson, certificationsJson,
                     linkedin, github, portfolio, profileImage, resumeDataJson]
                );
            } catch (insertError) {
                // Fallback if certifications/resume_data columns don't exist
                console.log('Using fallback insert without certifications column');
                await pool.query(
                    `INSERT INTO student_profiles 
                     (user_id, email, name, phone, student_id, major, graduation_year, gpa, bio,
                      skills, experience, education, projects, linkedin, github, portfolio, profile_image)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [req.user.id, req.user.email, name, phone, studentId, major, graduationYear, gpa, bio,
                     skillsJson, experienceJson, educationJson, projectsJson,
                     linkedin, github, portfolio, profileImage]
                );
            }

            res.status(201).json({
                success: true,
                message: 'Profile created successfully'
            });
        }

    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update profile: ' + error.message
        });
    }
});

module.exports = router;

