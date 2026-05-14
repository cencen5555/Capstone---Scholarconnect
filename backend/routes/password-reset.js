const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
const { pool } = require('../config/database');

const router = express.Router();

// Configuration
const TOKEN_EXPIRY_MINUTES = 15; // Token expires in 15 minutes
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:8081';

// Email transporter configuration
// In production, use environment variables for SMTP settings
const createTransporter = () => {
    // Check if email config is available
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
        return nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: process.env.SMTP_PORT || 587,
            secure: process.env.SMTP_SECURE === 'true',
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS
            }
        });
    }
    
    // Development: Use Ethereal for testing (logs to console)
    console.log('⚠️  SMTP not configured. Emails will be logged to console.');
    return null;
};

// Generate secure random token
const generateSecureToken = () => {
    return crypto.randomBytes(32).toString('hex');
};

// Hash token for storage (so stored tokens can't be used if DB is compromised)
const hashToken = (token) => {
    return crypto.createHash('sha256').update(token).digest('hex');
};

// Send password reset email
const sendPasswordResetEmail = async (email, fullName, resetToken) => {
    const resetUrl = `${FRONTEND_URL}/(auth)/reset-password?token=${resetToken}`;
    
    const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #0066CC, #004C99); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border: 1px solid #ddd; }
            .button { display: inline-block; background: #0066CC; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; margin: 20px 0; font-weight: bold; }
            .footer { background: #f0f0f0; padding: 20px; text-align: center; font-size: 12px; color: #666; border-radius: 0 0 8px 8px; }
            .warning { background: #FFF3CD; border: 1px solid #FFEEBA; padding: 15px; border-radius: 4px; margin: 20px 0; }
            .expiry { color: #dc3545; font-weight: bold; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>🎓 ScholarConnect</h1>
                <p>Password Reset Request</p>
            </div>
            <div class="content">
                <p>Hello <strong>${fullName || 'User'}</strong>,</p>
                <p>We received a request to reset the password for your ScholarConnect account associated with this email address.</p>
                <p style="text-align: center;">
                    <a href="${resetUrl}" class="button">Reset My Password</a>
                </p>
                <p>Or copy and paste this link into your browser:</p>
                <p style="word-break: break-all; background: #fff; padding: 10px; border: 1px solid #ddd; border-radius: 4px; font-size: 12px;">${resetUrl}</p>
                <div class="warning">
                    <strong>⏰ This link expires in <span class="expiry">${TOKEN_EXPIRY_MINUTES} minutes</span></strong><br>
                    For security reasons, this password reset link can only be used once.
                </div>
                <p>If you did not request a password reset, please ignore this email. Your password will remain unchanged.</p>
            </div>
            <div class="footer">
                <p>This is an automated message from ScholarConnect - AUP Working Student Management System</p>
                <p>© ${new Date().getFullYear()} ScholarConnect. All rights reserved.</p>
            </div>
        </div>
    </body>
    </html>
    `;

    const textContent = `
Hello ${fullName || 'User'},

We received a request to reset the password for your ScholarConnect account.

Click here to reset your password:
${resetUrl}

This link expires in ${TOKEN_EXPIRY_MINUTES} minutes and can only be used once.

If you did not request a password reset, please ignore this email.

- ScholarConnect Team
    `;

    const transporter = createTransporter();
    
    if (transporter) {
        await transporter.sendMail({
            from: process.env.SMTP_FROM || '"ScholarConnect" <noreply@scholarconnect.edu>',
            to: email,
            subject: 'Password Reset Request - ScholarConnect',
            text: textContent,
            html: htmlContent
        });
        console.log(`📧 Password reset email sent to: ${email}`);
    } else {
        // Development mode: Log the reset link to console
        console.log('\n' + '='.repeat(60));
        console.log('📧 PASSWORD RESET EMAIL (Development Mode)');
        console.log('='.repeat(60));
        console.log(`To: ${email}`);
        console.log(`Name: ${fullName}`);
        console.log(`Reset URL: ${resetUrl}`);
        console.log(`Token: ${resetToken}`);
        console.log(`Expires: ${TOKEN_EXPIRY_MINUTES} minutes`);
        console.log('='.repeat(60) + '\n');
    }
};

// Send password change notification email
const sendPasswordChangeNotification = async (email, fullName) => {
    const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #28a745, #1e7e34); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border: 1px solid #ddd; }
            .footer { background: #f0f0f0; padding: 20px; text-align: center; font-size: 12px; color: #666; border-radius: 0 0 8px 8px; }
            .alert { background: #F8D7DA; border: 1px solid #F5C6CB; padding: 15px; border-radius: 4px; margin: 20px 0; color: #721C24; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>🎓 ScholarConnect</h1>
                <p>Password Changed Successfully</p>
            </div>
            <div class="content">
                <p>Hello <strong>${fullName || 'User'}</strong>,</p>
                <p>This email confirms that the password for your ScholarConnect account was successfully changed on <strong>${new Date().toLocaleString()}</strong>.</p>
                <div class="alert">
                    <strong>🚨 If you did not make this change:</strong><br>
                    Please contact our support team immediately as your account may have been compromised.
                    <br><br>
                    📧 Email: <a href="mailto:support@scholarconnect.edu">support@scholarconnect.edu</a>
                </div>
                <p>If you made this change, no further action is required.</p>
            </div>
            <div class="footer">
                <p>This is an automated message from ScholarConnect - AUP Working Student Management System</p>
                <p>© ${new Date().getFullYear()} ScholarConnect. All rights reserved.</p>
            </div>
        </div>
    </body>
    </html>
    `;

    const textContent = `
Hello ${fullName || 'User'},

This email confirms that your ScholarConnect password was changed on ${new Date().toLocaleString()}.

If you did not make this change, please contact support immediately:
Email: support@scholarconnect.edu

Your account may have been compromised.

- ScholarConnect Team
    `;

    const transporter = createTransporter();
    
    if (transporter) {
        await transporter.sendMail({
            from: process.env.SMTP_FROM || '"ScholarConnect" <noreply@scholarconnect.edu>',
            to: email,
            subject: 'Your Password Was Changed - ScholarConnect',
            text: textContent,
            html: htmlContent
        });
        console.log(`📧 Password change notification sent to: ${email}`);
    } else {
        // Development mode: Log to console
        console.log('\n' + '='.repeat(60));
        console.log('📧 PASSWORD CHANGE NOTIFICATION (Development Mode)');
        console.log('='.repeat(60));
        console.log(`To: ${email}`);
        console.log(`Name: ${fullName}`);
        console.log(`Changed At: ${new Date().toLocaleString()}`);
        console.log('='.repeat(60) + '\n');
    }
};

// =====================================================
// REQUEST PASSWORD RESET
// =====================================================
router.post('/request', async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                success: false,
                message: 'Email address is required'
            });
        }

        // Normalize email
        const normalizedEmail = email.toLowerCase().trim();

        // ALWAYS return success message to prevent account enumeration
        const genericSuccessResponse = {
            success: true,
            message: 'If an account exists with this email, a password reset link has been sent.'
        };

        // Find user by email
        const [users] = await pool.query(
            'SELECT id, email, full_name FROM users WHERE email = ?',
            [normalizedEmail]
        );

        // If user doesn't exist, still return success (prevent enumeration)
        if (users.length === 0) {
            console.log(`Password reset requested for non-existent email: ${normalizedEmail}`);
            return res.json(genericSuccessResponse);
        }

        const user = users[0];

        // Invalidate any existing unused tokens for this user
        await pool.query(
            'UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL',
            [user.id]
        );

        // Generate new secure token
        const rawToken = generateSecureToken();
        const tokenHash = hashToken(rawToken);
        const expiresAt = new Date(Date.now() + TOKEN_EXPIRY_MINUTES * 60 * 1000);

        // Store token hash in database
        await pool.query(
            'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
            [user.id, tokenHash, expiresAt]
        );

        // Send password reset email (with raw token, not hash)
        try {
            await sendPasswordResetEmail(user.email, user.full_name, rawToken);
        } catch (emailError) {
            console.error('Failed to send password reset email:', emailError);
            // Don't expose email sending failures to client
        }

        console.log(`Password reset token generated for user: ${user.email} (expires: ${expiresAt.toISOString()})`);

        res.json(genericSuccessResponse);

    } catch (error) {
        console.error('Password reset request error:', error);
        // Still return generic message on error
        res.json({
            success: true,
            message: 'If an account exists with this email, a password reset link has been sent.'
        });
    }
});

// =====================================================
// VERIFY TOKEN (Check if token is valid)
// =====================================================
router.get('/verify/:token', async (req, res) => {
    try {
        const { token } = req.params;

        if (!token) {
            return res.status(400).json({
                success: false,
                message: 'Reset token is required'
            });
        }

        const tokenHash = hashToken(token);

        // Find valid token
        const [tokens] = await pool.query(
            `SELECT prt.*, u.email, u.full_name 
             FROM password_reset_tokens prt
             JOIN users u ON prt.user_id = u.id
             WHERE prt.token_hash = ? 
             AND prt.expires_at > NOW() 
             AND prt.used_at IS NULL`,
            [tokenHash]
        );

        if (tokens.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired reset link. Please request a new password reset.'
            });
        }

        res.json({
            success: true,
            message: 'Token is valid',
            email: tokens[0].email // Show email so user knows which account they're resetting
        });

    } catch (error) {
        console.error('Token verification error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to verify reset token'
        });
    }
});

// =====================================================
// RESET PASSWORD
// =====================================================
router.post('/reset', async (req, res) => {
    try {
        const { token, newPassword, confirmPassword } = req.body;

        // Validate inputs
        if (!token || !newPassword || !confirmPassword) {
            return res.status(400).json({
                success: false,
                message: 'Token, new password, and confirmation are required'
            });
        }

        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: 'Passwords do not match'
            });
        }

        // Password strength validation
        if (newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 8 characters long'
            });
        }

        const tokenHash = hashToken(token);

        // Find and validate token
        const [tokens] = await pool.query(
            `SELECT prt.*, u.email, u.full_name 
             FROM password_reset_tokens prt
             JOIN users u ON prt.user_id = u.id
             WHERE prt.token_hash = ? 
             AND prt.expires_at > NOW() 
             AND prt.used_at IS NULL`,
            [tokenHash]
        );

        if (tokens.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired reset link. Please request a new password reset.'
            });
        }

        const resetToken = tokens[0];

        // Hash the new password
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

        // Update password and mark token as used (in transaction)
        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();

            // Update user's password
            await connection.query(
                'UPDATE users SET password = ?, updated_at = NOW() WHERE id = ?',
                [hashedPassword, resetToken.user_id]
            );

            // Mark token as used
            await connection.query(
                'UPDATE password_reset_tokens SET used_at = NOW() WHERE id = ?',
                [resetToken.id]
            );

            // Also invalidate any other unused tokens for this user
            await connection.query(
                'UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = ? AND id != ? AND used_at IS NULL',
                [resetToken.user_id, resetToken.id]
            );

            await connection.commit();

            console.log(`Password successfully reset for user: ${resetToken.email}`);

            // Send password change notification email
            try {
                await sendPasswordChangeNotification(resetToken.email, resetToken.full_name);
            } catch (emailError) {
                console.error('Failed to send password change notification:', emailError);
                // Don't fail the request if notification email fails
            }

            res.json({
                success: true,
                message: 'Password has been reset successfully. You can now log in with your new password.'
            });

        } catch (txError) {
            await connection.rollback();
            throw txError;
        } finally {
            connection.release();
        }

    } catch (error) {
        console.error('Password reset error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to reset password. Please try again.'
        });
    }
});

module.exports = router;

