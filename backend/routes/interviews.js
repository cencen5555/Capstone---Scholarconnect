const express = require('express');
const { pool } = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// =====================================================
// INTERVIEW SLOTS MANAGEMENT (Student Welfare)
// =====================================================

// Get all available interview slots
router.get('/slots', authenticateToken, async (req, res) => {
    try {
        const { upcoming } = req.query;
        let query = `
            SELECT s.*, u.full_name as created_by_name,
                   (SELECT COUNT(*) FROM interview_appointments WHERE slot_id = s.id AND status != 'cancelled') as booked_count
            FROM interview_slots s
            JOIN users u ON s.created_by = u.id
            WHERE s.is_available = TRUE
        `;
        
        if (upcoming === 'true') {
            query += ` AND s.slot_date >= CURDATE()`;
        }
        
        query += ` ORDER BY s.slot_date ASC, s.start_time ASC`;
        
        const [slots] = await pool.query(query);
        
        // Calculate available spots
        const slotsWithAvailability = slots.map(slot => ({
            ...slot,
            available_spots: slot.max_appointments - slot.booked_count,
            is_fully_booked: slot.booked_count >= slot.max_appointments
        }));

        res.json({
            success: true,
            slots: slotsWithAvailability
        });

    } catch (error) {
        console.error('Get slots error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get interview slots: ' + error.message
        });
    }
});

// Create interview slot (Student Welfare only)
router.post('/slots', authenticateToken, requireRole('student_welfare'), async (req, res) => {
    try {
        const { slotDate, startTime, endTime, maxAppointments = 1 } = req.body;

        if (!slotDate || !startTime || !endTime) {
            return res.status(400).json({
                success: false,
                message: 'Date, start time, and end time are required'
            });
        }

        const [result] = await pool.query(
            `INSERT INTO interview_slots (slot_date, start_time, end_time, max_appointments, created_by)
             VALUES (?, ?, ?, ?, ?)`,
            [slotDate, startTime, endTime, maxAppointments, req.user.id]
        );

        res.status(201).json({
            success: true,
            message: 'Interview slot created successfully',
            slotId: result.insertId
        });

    } catch (error) {
        console.error('Create slot error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create slot: ' + error.message
        });
    }
});

// Create multiple slots at once (bulk creation)
router.post('/slots/bulk', authenticateToken, requireRole('student_welfare'), async (req, res) => {
    try {
        const { slots } = req.body;

        if (!slots || !Array.isArray(slots) || slots.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Slots array is required'
            });
        }

        const values = slots.map(slot => [
            slot.slotDate,
            slot.startTime,
            slot.endTime,
            slot.maxAppointments || 1,
            req.user.id
        ]);

        const [result] = await pool.query(
            `INSERT INTO interview_slots (slot_date, start_time, end_time, max_appointments, created_by)
             VALUES ?`,
            [values]
        );

        res.status(201).json({
            success: true,
            message: `${result.affectedRows} slots created successfully`,
            createdCount: result.affectedRows
        });

    } catch (error) {
        console.error('Bulk create slots error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create slots: ' + error.message
        });
    }
});

// Update slot availability
router.patch('/slots/:id', authenticateToken, requireRole('student_welfare'), async (req, res) => {
    try {
        const { isAvailable, maxAppointments } = req.body;
        const slotId = req.params.id;

        const updates = [];
        const values = [];

        if (isAvailable !== undefined) {
            updates.push('is_available = ?');
            values.push(isAvailable);
        }
        if (maxAppointments !== undefined) {
            updates.push('max_appointments = ?');
            values.push(maxAppointments);
        }

        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No updates provided'
            });
        }

        values.push(slotId);

        await pool.query(
            `UPDATE interview_slots SET ${updates.join(', ')} WHERE id = ?`,
            values
        );

        res.json({
            success: true,
            message: 'Slot updated successfully'
        });

    } catch (error) {
        console.error('Update slot error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update slot: ' + error.message
        });
    }
});

// Delete slot
router.delete('/slots/:id', authenticateToken, requireRole('student_welfare'), async (req, res) => {
    try {
        const slotId = req.params.id;

        // Check if there are any appointments
        const [appointments] = await pool.query(
            `SELECT COUNT(*) as count FROM interview_appointments WHERE slot_id = ? AND status = 'scheduled'`,
            [slotId]
        );

        if (appointments[0].count > 0) {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete slot with active appointments. Cancel appointments first.'
            });
        }

        await pool.query('DELETE FROM interview_slots WHERE id = ?', [slotId]);

        res.json({
            success: true,
            message: 'Slot deleted successfully'
        });

    } catch (error) {
        console.error('Delete slot error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete slot: ' + error.message
        });
    }
});

// =====================================================
// INTERVIEW APPOINTMENTS
// =====================================================

// Get all appointments (Student Welfare)
router.get('/appointments', authenticateToken, requireRole('student_welfare'), async (req, res) => {
    try {
        const { status, date } = req.query;

        let query = `
            SELECT a.*, 
                   s.slot_date, s.start_time, s.end_time,
                   u.full_name as student_name, u.email as student_email, u.student_id,
                   app.id as application_id, j.title as job_title
            FROM interview_appointments a
            JOIN interview_slots s ON a.slot_id = s.id
            JOIN users u ON a.student_id = u.id
            LEFT JOIN applications app ON a.application_id = app.id
            LEFT JOIN jobs j ON app.job_id = j.id
            WHERE 1=1
        `;
        const params = [];

        if (status) {
            query += ` AND a.status = ?`;
            params.push(status);
        }

        if (date) {
            query += ` AND s.slot_date = ?`;
            params.push(date);
        }

        query += ` ORDER BY s.slot_date ASC, s.start_time ASC`;

        const [appointments] = await pool.query(query, params);

        res.json({
            success: true,
            appointments
        });

    } catch (error) {
        console.error('Get appointments error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get appointments: ' + error.message
        });
    }
});

// Get my appointments (Student)
router.get('/my-appointments', authenticateToken, async (req, res) => {
    try {
        const [appointments] = await pool.query(
            `SELECT a.*, 
                    s.slot_date, s.start_time, s.end_time,
                    app.id as application_id, j.title as job_title
             FROM interview_appointments a
             JOIN interview_slots s ON a.slot_id = s.id
             LEFT JOIN applications app ON a.application_id = app.id
             LEFT JOIN jobs j ON app.job_id = j.id
             WHERE a.student_id = ?
             ORDER BY s.slot_date DESC, s.start_time DESC`,
            [req.user.id]
        );

        res.json({
            success: true,
            appointments
        });

    } catch (error) {
        console.error('Get my appointments error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get appointments: ' + error.message
        });
    }
});

// Schedule an interview (Student)
router.post('/appointments', authenticateToken, async (req, res) => {
    try {
        const { slotId, applicationId } = req.body;

        if (!slotId) {
            return res.status(400).json({
                success: false,
                message: 'Slot ID is required'
            });
        }

        // Check if slot exists and is available
        const [slots] = await pool.query(
            `SELECT s.*, 
                    (SELECT COUNT(*) FROM interview_appointments WHERE slot_id = s.id AND status != 'cancelled') as booked_count
             FROM interview_slots s
             WHERE s.id = ? AND s.is_available = TRUE AND s.slot_date >= CURDATE()`,
            [slotId]
        );

        if (slots.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Interview slot not found or not available'
            });
        }

        const slot = slots[0];

        if (slot.booked_count >= slot.max_appointments) {
            return res.status(400).json({
                success: false,
                message: 'This interview slot is fully booked'
            });
        }

        // Check if student already has an appointment for this slot
        const [existing] = await pool.query(
            `SELECT id FROM interview_appointments 
             WHERE slot_id = ? AND student_id = ? AND status != 'cancelled'`,
            [slotId, req.user.id]
        );

        if (existing.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'You already have an appointment for this slot'
            });
        }

        // Create appointment
        const [result] = await pool.query(
            `INSERT INTO interview_appointments (slot_id, student_id, application_id, scheduled_by)
             VALUES (?, ?, ?, ?)`,
            [slotId, req.user.id, applicationId || null, req.user.id]
        );

        res.status(201).json({
            success: true,
            message: 'Interview scheduled successfully',
            appointmentId: result.insertId
        });

    } catch (error) {
        console.error('Schedule appointment error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to schedule interview: ' + error.message
        });
    }
});

// Update appointment status (Student Welfare)
router.patch('/appointments/:id', authenticateToken, requireRole('student_welfare'), async (req, res) => {
    try {
        const { status, notes } = req.body;
        const appointmentId = req.params.id;

        const validStatuses = ['scheduled', 'completed', 'cancelled', 'no_show', 'rescheduled'];
        if (status && !validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid status'
            });
        }

        const updates = [];
        const values = [];

        if (status) {
            updates.push('status = ?');
            values.push(status);

            if (status === 'completed') {
                updates.push('completed_at = NOW()');
            } else if (status === 'cancelled') {
                updates.push('cancelled_by = ?', 'cancelled_at = NOW()');
                values.push(req.user.id);
            }
        }

        if (notes !== undefined) {
            updates.push('notes = ?');
            values.push(notes);
        }

        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No updates provided'
            });
        }

        values.push(appointmentId);

        await pool.query(
            `UPDATE interview_appointments SET ${updates.join(', ')} WHERE id = ?`,
            values
        );

        res.json({
            success: true,
            message: 'Appointment updated successfully'
        });

    } catch (error) {
        console.error('Update appointment error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update appointment: ' + error.message
        });
    }
});

// Cancel appointment (Student - their own, or Student Welfare - any)
router.delete('/appointments/:id', authenticateToken, async (req, res) => {
    try {
        const appointmentId = req.params.id;
        const { reason } = req.body;

        // Get appointment
        const [appointments] = await pool.query(
            'SELECT * FROM interview_appointments WHERE id = ?',
            [appointmentId]
        );

        if (appointments.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Appointment not found'
            });
        }

        const appointment = appointments[0];

        // Check permission
        if (req.user.role !== 'student_welfare' && appointment.student_id !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to cancel this appointment'
            });
        }

        await pool.query(
            `UPDATE interview_appointments 
             SET status = 'cancelled', cancelled_by = ?, cancelled_at = NOW(), reschedule_reason = ?
             WHERE id = ?`,
            [req.user.id, reason || null, appointmentId]
        );

        res.json({
            success: true,
            message: 'Appointment cancelled successfully'
        });

    } catch (error) {
        console.error('Cancel appointment error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to cancel appointment: ' + error.message
        });
    }
});

module.exports = router;

