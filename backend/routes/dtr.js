const express = require('express');
const { pool } = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// Get today's date in Asia/Manila (Philippines) to avoid UTC timezone issues
function getLocalDateString() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });
}

// =====================================================
// DAILY TIME RECORDS (DTR) - Work Supervisor
// =====================================================

// Get DTR for all students under supervisor
router.get('/supervisor', authenticateToken, requireRole('work_supervisor'), async (req, res) => {
    try {
        const { startDate, endDate, studentId } = req.query;

        let query = `
            SELECT d.*, 
                   u.full_name as student_name, u.email as student_email, u.student_id as student_number,
                   c.id as contract_id, j.title as job_title
            FROM daily_time_records d
            JOIN users u ON d.student_id = u.id
            JOIN contracts c ON d.contract_id = c.id
            JOIN jobs j ON c.job_id = j.id
            WHERE d.supervisor_id = ?
        `;
        const params = [req.user.id];

        if (startDate) {
            query += ` AND d.record_date >= ?`;
            params.push(startDate);
        }

        if (endDate) {
            query += ` AND d.record_date <= ?`;
            params.push(endDate);
        }

        if (studentId) {
            query += ` AND d.student_id = ?`;
            params.push(studentId);
        }

        query += ` ORDER BY d.record_date DESC, u.full_name ASC`;

        const [records] = await pool.query(query, params);

        res.json({
            success: true,
            records
        });

    } catch (error) {
        console.error('Get DTR error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get time records: ' + error.message
        });
    }
});

// Get DTR for specific student (by contract)
router.get('/contract/:contractId', authenticateToken, requireRole('work_supervisor'), async (req, res) => {
    try {
        const { contractId } = req.params;
        const { month, year, startDate, endDate } = req.query;

        // Verify supervisor owns this contract
        const [contracts] = await pool.query(
            `SELECT c.*, u.full_name as student_name, u.email as student_email, u.student_id as student_number,
                    j.title as job_title
             FROM contracts c
             JOIN users u ON c.student_id = u.id
             JOIN jobs j ON c.job_id = j.id
             WHERE c.id = ? AND c.supervisor_id = ?`,
            [contractId, req.user.id]
        );

        if (contracts.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Contract not found or not authorized'
            });
        }

        const contract = contracts[0];

        let query = `
            SELECT d.*, 
                   CASE WHEN d.approved_by IS NOT NULL THEN 'approved' ELSE 'pending' END as approval_status,
                   u.full_name as job_done_updater_name
            FROM daily_time_records d
            LEFT JOIN users u ON d.job_done_updated_by = u.id
            WHERE d.contract_id = ?
        `;
        const params = [contractId];

        if (startDate && endDate) {
            query += ` AND d.record_date >= ? AND d.record_date <= ?`;
            params.push(startDate, endDate);
        } else if (month && year) {
            query += ` AND MONTH(d.record_date) = ? AND YEAR(d.record_date) = ?`;
            params.push(month, year);
        }

        query += ` ORDER BY d.record_date DESC`;

        const [records] = await pool.query(query, params);

        // Calculate summary
        const totalHours = records.reduce((sum, r) => sum + parseFloat(r.hours_worked || 0), 0);
        const approvedHours = records.filter(r => r.approved_by).reduce((sum, r) => sum + parseFloat(r.hours_worked || 0), 0);
        const presentDays = records.filter(r => r.status === 'present').length;
        const absentDays = records.filter(r => r.status === 'absent').length;
        const lateDays = records.filter(r => r.status === 'late').length;

        res.json({
            success: true,
            contract,
            records,
            summary: {
                totalHours: totalHours.toFixed(2),
                approvedHours: approvedHours.toFixed(2),
                totalDays: records.length,
                presentDays,
                absentDays,
                lateDays
            }
        });

    } catch (error) {
        console.error('Get contract DTR error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get time records: ' + error.message
        });
    }
});

// Get students with active contracts for DTR
router.get('/students', authenticateToken, requireRole('work_supervisor'), async (req, res) => {
    try {
        const [students] = await pool.query(
            `SELECT c.id as contract_id, c.working_hours, c.status as contract_status,
                    u.id as student_id, u.full_name as student_name, u.email as student_email, 
                    u.student_id as student_number,
                    j.title as job_title, j.department,
                    (SELECT SUM(hours_worked) FROM daily_time_records WHERE contract_id = c.id) as total_hours_worked,
                    (SELECT COUNT(*) FROM daily_time_records WHERE contract_id = c.id AND status = 'present') as days_present
             FROM contracts c
             JOIN users u ON c.student_id = u.id
             JOIN jobs j ON c.job_id = j.id
             WHERE c.supervisor_id = ? AND c.status IN ('dsf_approved', 'active')
             ORDER BY u.full_name ASC`,
            [req.user.id]
        );

        res.json({
            success: true,
            students
        });

    } catch (error) {
        console.error('Get DTR students error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get students: ' + error.message
        });
    }
});

// Create/Update DTR entry - with job_done and transparency logging
router.post('/', authenticateToken, requireRole('work_supervisor'), async (req, res) => {
    try {
        const { contractId, recordDate, timeIn, timeOut, status = 'present', remarks, jobDone } = req.body;

        if (!contractId || !recordDate) {
            return res.status(400).json({
                success: false,
                message: 'Contract ID and date are required'
            });
        }

        // Verify supervisor owns this contract
        const [contracts] = await pool.query(
            'SELECT * FROM contracts WHERE id = ? AND supervisor_id = ?',
            [contractId, req.user.id]
        );

        if (contracts.length === 0) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to manage this contract'
            });
        }

        const contract = contracts[0];

        // Calculate hours worked if both time_in and time_out provided
        let hoursWorked = 0;
        if (timeIn && timeOut) {
            const timeInDate = new Date(`2000-01-01 ${timeIn}`);
            const timeOutDate = new Date(`2000-01-01 ${timeOut}`);
            hoursWorked = (timeOutDate - timeInDate) / (1000 * 60 * 60);
            if (hoursWorked < 0) hoursWorked = 0;
        }

        // Upsert - update if exists, insert if not
        const [existing] = await pool.query(
            'SELECT * FROM daily_time_records WHERE contract_id = ? AND record_date = ?',
            [contractId, recordDate]
        );

        if (existing.length > 0) {
            const oldRecord = existing[0];
            
            // Update existing record
            await pool.query(
                `UPDATE daily_time_records 
                 SET time_in = ?, time_out = ?, hours_worked = ?, status = ?, remarks = ?,
                     job_done = COALESCE(?, job_done), 
                     job_done_updated_by = CASE WHEN ? IS NOT NULL THEN ? ELSE job_done_updated_by END,
                     job_done_updated_at = CASE WHEN ? IS NOT NULL THEN NOW() ELSE job_done_updated_at END
                 WHERE id = ?`,
                [timeIn || null, timeOut || null, hoursWorked, status, remarks || null, 
                 jobDone, jobDone, req.user.id, jobDone, oldRecord.id]
            );

            // Log the edit for transparency if hours changed
            try {
                if (oldRecord.hours_worked !== hoursWorked || oldRecord.time_in !== timeIn || oldRecord.time_out !== timeOut) {
                    await pool.query(
                        `INSERT INTO dtr_edit_logs (dtr_id, contract_id, student_id, edited_by, action_type, field_changed, old_value, new_value, notes)
                         VALUES (?, ?, ?, ?, 'edit_time', 'time_in/time_out/hours', ?, ?, ?)`,
                        [oldRecord.id, contract.id, contract.student_id, req.user.id,
                         JSON.stringify({ time_in: oldRecord.time_in, time_out: oldRecord.time_out, hours: oldRecord.hours_worked }),
                         JSON.stringify({ time_in: timeIn, time_out: timeOut, hours: hoursWorked }),
                         `Updated DTR for ${recordDate}`]
                    );
                }
            } catch (logError) {
                console.log('Edit log insert skipped:', logError.message);
            }

            res.json({
                success: true,
                message: 'Time record updated successfully',
                recordId: oldRecord.id
            });
        } else {
            // Create new record
            const [result] = await pool.query(
                `INSERT INTO daily_time_records 
                 (contract_id, student_id, supervisor_id, record_date, time_in, time_out, hours_worked, status, remarks, job_done, job_done_updated_by, job_done_updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ${jobDone ? 'NOW()' : 'NULL'})`,
                [contractId, contract.student_id, req.user.id, recordDate, timeIn || null, timeOut || null, hoursWorked, status, remarks || null,
                 jobDone || null, jobDone ? req.user.id : null]
            );

            // Log the creation for transparency
            try {
                await pool.query(
                    `INSERT INTO dtr_edit_logs (dtr_id, contract_id, student_id, edited_by, action_type, field_changed, old_value, new_value, notes)
                     VALUES (?, ?, ?, ?, 'create', 'new_record', NULL, ?, ?)`,
                    [result.insertId, contract.id, contract.student_id, req.user.id,
                     JSON.stringify({ time_in: timeIn, time_out: timeOut, hours: hoursWorked, status }),
                     `Created DTR entry for ${recordDate}`]
                );
            } catch (logError) {
                console.log('Edit log insert skipped:', logError.message);
            }

            res.status(201).json({
                success: true,
                message: 'Time record created successfully',
                recordId: result.insertId
            });
        }

    } catch (error) {
        console.error('Create/Update DTR error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to save time record: ' + error.message
        });
    }
});

// Bulk create DTR entries (for multiple days)
router.post('/bulk', authenticateToken, requireRole('work_supervisor'), async (req, res) => {
    try {
        const { contractId, records } = req.body;

        if (!contractId || !records || !Array.isArray(records) || records.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Contract ID and records array are required'
            });
        }

        // Verify supervisor owns this contract
        const [contracts] = await pool.query(
            'SELECT * FROM contracts WHERE id = ? AND supervisor_id = ?',
            [contractId, req.user.id]
        );

        if (contracts.length === 0) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to manage this contract'
            });
        }

        const contract = contracts[0];

        let created = 0;
        let updated = 0;

        for (const record of records) {
            const { recordDate, timeIn, timeOut, status = 'present', remarks } = record;

            let hoursWorked = 0;
            if (timeIn && timeOut) {
                const timeInDate = new Date(`2000-01-01 ${timeIn}`);
                const timeOutDate = new Date(`2000-01-01 ${timeOut}`);
                hoursWorked = (timeOutDate - timeInDate) / (1000 * 60 * 60);
                if (hoursWorked < 0) hoursWorked = 0;
            }

            const [existing] = await pool.query(
                'SELECT id FROM daily_time_records WHERE contract_id = ? AND record_date = ?',
                [contractId, recordDate]
            );

            if (existing.length > 0) {
                await pool.query(
                    `UPDATE daily_time_records 
                     SET time_in = ?, time_out = ?, hours_worked = ?, status = ?, remarks = ?
                     WHERE id = ?`,
                    [timeIn || null, timeOut || null, hoursWorked, status, remarks || null, existing[0].id]
                );
                updated++;
            } else {
                await pool.query(
                    `INSERT INTO daily_time_records 
                     (contract_id, student_id, supervisor_id, record_date, time_in, time_out, hours_worked, status, remarks)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [contractId, contract.student_id, req.user.id, recordDate, timeIn || null, timeOut || null, hoursWorked, status, remarks || null]
                );
                created++;
            }
        }

        res.json({
            success: true,
            message: `${created} records created, ${updated} records updated`,
            created,
            updated
        });

    } catch (error) {
        console.error('Bulk create DTR error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to save time records: ' + error.message
        });
    }
});

// Work Supervisor updates job_done for a DTR record
router.patch('/:id/supervisor-job-done', authenticateToken, requireRole('work_supervisor'), async (req, res) => {
    try {
        const recordId = req.params.id;
        const { jobDone } = req.body;

        // Verify supervisor owns this record
        const [records] = await pool.query(
            'SELECT * FROM daily_time_records WHERE id = ? AND supervisor_id = ?',
            [recordId, req.user.id]
        );

        if (records.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Record not found or not authorized'
            });
        }

        const oldValue = records[0].job_done;

        // Update job_done
        await pool.query(
            `UPDATE daily_time_records 
             SET job_done = ?, job_done_updated_by = ?, job_done_updated_at = NOW()
             WHERE id = ?`,
            [jobDone, req.user.id, recordId]
        );

        // Log the edit for transparency
        try {
            await pool.query(
                `INSERT INTO dtr_edit_logs (dtr_id, contract_id, student_id, edited_by, action_type, field_changed, old_value, new_value, notes)
                 VALUES (?, ?, ?, ?, 'edit_job_done', 'job_done', ?, ?, ?)`,
                [recordId, records[0].contract_id, records[0].student_id, req.user.id, oldValue, jobDone, 'Supervisor updated job done']
            );
        } catch (logError) {
            console.log('Edit log insert skipped:', logError.message);
        }

        res.json({
            success: true,
            message: 'Job done updated successfully'
        });

    } catch (error) {
        console.error('Supervisor update job done error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update job done: ' + error.message
        });
    }
});

// Get edit logs for a specific contract (for transparency - supervisor view)
router.get('/contract/:contractId/edit-logs', authenticateToken, requireRole('work_supervisor'), async (req, res) => {
    try {
        const { contractId } = req.params;
        const { limit = 100 } = req.query;

        // Verify supervisor owns this contract
        const [contracts] = await pool.query(
            'SELECT * FROM contracts WHERE id = ? AND supervisor_id = ?',
            [contractId, req.user.id]
        );

        if (contracts.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Contract not found or not authorized'
            });
        }

        const [logs] = await pool.query(
            `SELECT el.*, 
                    d.record_date,
                    editor.full_name as editor_name
             FROM dtr_edit_logs el
             JOIN daily_time_records d ON el.dtr_id = d.id
             JOIN users editor ON el.edited_by = editor.id
             WHERE el.contract_id = ?
             ORDER BY el.created_at DESC
             LIMIT ?`,
            [contractId, parseInt(limit)]
        );

        res.json({
            success: true,
            logs
        });

    } catch (error) {
        console.error('Get contract edit logs error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get edit logs: ' + error.message
        });
    }
});

// Update DTR entry (edit time_in, time_out, break_out, break_in)
router.patch('/:id', authenticateToken, requireRole('work_supervisor'), async (req, res) => {
    try {
        const recordId = req.params.id;
        const { time_in, time_out, break_out, break_in, status, remarks } = req.body;

        // Verify supervisor owns this record
        const [records] = await pool.query(
            'SELECT * FROM daily_time_records WHERE id = ? AND supervisor_id = ?',
            [recordId, req.user.id]
        );

        if (records.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Record not found or not authorized'
            });
        }

        const oldRecord = records[0];
        
        // Build update query dynamically
        const updates = [];
        const values = [];
        
        if (time_in !== undefined) { updates.push('time_in = ?'); values.push(time_in); }
        if (time_out !== undefined) { updates.push('time_out = ?'); values.push(time_out); }
        if (break_out !== undefined) { updates.push('break_out = ?'); values.push(break_out); }
        if (break_in !== undefined) { updates.push('break_in = ?'); values.push(break_in); }
        if (status !== undefined) { updates.push('status = ?'); values.push(status); }
        if (remarks !== undefined) { updates.push('remarks = ?'); values.push(remarks); }

        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No fields to update'
            });
        }

        // Calculate hours worked
        const newTimeIn = time_in !== undefined ? time_in : oldRecord.time_in;
        const newTimeOut = time_out !== undefined ? time_out : oldRecord.time_out;
        const newBreakOut = break_out !== undefined ? break_out : oldRecord.break_out;
        const newBreakIn = break_in !== undefined ? break_in : oldRecord.break_in;
        
        let hoursWorked = 0;
        let breakDuration = 0;
        
        if (newTimeIn && newTimeOut) {
            const timeInDate = new Date(`2000-01-01 ${newTimeIn}`);
            const timeOutDate = new Date(`2000-01-01 ${newTimeOut}`);
            hoursWorked = (timeOutDate - timeInDate) / (1000 * 60 * 60);
        }
        
        if (newBreakOut && newBreakIn) {
            const breakOutDate = new Date(`2000-01-01 ${newBreakOut}`);
            const breakInDate = new Date(`2000-01-01 ${newBreakIn}`);
            breakDuration = (breakInDate - breakOutDate) / (1000 * 60 * 60);
            hoursWorked -= breakDuration; // Subtract break time
        }
        
        if (hoursWorked < 0) hoursWorked = 0;
        if (breakDuration < 0) breakDuration = 0;
        
        updates.push('hours_worked = ?');
        values.push(hoursWorked.toFixed(2));
        updates.push('break_duration = ?');
        values.push(breakDuration.toFixed(2));

        values.push(recordId);

        await pool.query(
            `UPDATE daily_time_records SET ${updates.join(', ')} WHERE id = ?`,
            values
        );

        // Log the edit for transparency
        try {
            const changedFields = [];
            if (time_in !== undefined && time_in !== oldRecord.time_in) changedFields.push('time_in');
            if (time_out !== undefined && time_out !== oldRecord.time_out) changedFields.push('time_out');
            if (break_out !== undefined && break_out !== oldRecord.break_out) changedFields.push('break_out');
            if (break_in !== undefined && break_in !== oldRecord.break_in) changedFields.push('break_in');

            if (changedFields.length > 0) {
                await pool.query(
                    `INSERT INTO dtr_edit_logs (dtr_id, contract_id, student_id, edited_by, action_type, field_changed, old_value, new_value, notes)
                     VALUES (?, ?, ?, ?, 'edit_time', ?, ?, ?, ?)`,
                    [recordId, oldRecord.contract_id, oldRecord.student_id, req.user.id,
                     changedFields.join(', '),
                     JSON.stringify({ time_in: oldRecord.time_in, time_out: oldRecord.time_out, break_out: oldRecord.break_out, break_in: oldRecord.break_in, hours: oldRecord.hours_worked }),
                     JSON.stringify({ time_in: newTimeIn, time_out: newTimeOut, break_out: newBreakOut, break_in: newBreakIn, hours: hoursWorked.toFixed(2) }),
                     `Edited DTR record`]
                );
            }
        } catch (logError) {
            console.log('Edit log insert skipped:', logError.message);
        }

        res.json({
            success: true,
            message: 'Time record updated successfully',
            hoursWorked: hoursWorked.toFixed(2)
        });

    } catch (error) {
        console.error('Update DTR error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update record: ' + error.message
        });
    }
});

// Delete DTR entry
router.delete('/:id', authenticateToken, requireRole('work_supervisor'), async (req, res) => {
    try {
        const recordId = req.params.id;

        // Verify supervisor owns this record
        const [records] = await pool.query(
            'SELECT * FROM daily_time_records WHERE id = ? AND supervisor_id = ?',
            [recordId, req.user.id]
        );

        if (records.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Record not found or not authorized'
            });
        }

        await pool.query('DELETE FROM daily_time_records WHERE id = ?', [recordId]);

        res.json({
            success: true,
            message: 'Time record deleted successfully'
        });

    } catch (error) {
        console.error('Delete DTR error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete record: ' + error.message
        });
    }
});

// Approve DTR entry (Supervisor approves hours) - with transparency logging
router.patch('/:id/approve', authenticateToken, requireRole('work_supervisor'), async (req, res) => {
    try {
        const recordId = req.params.id;

        // Verify supervisor owns this record
        const [records] = await pool.query(
            'SELECT * FROM daily_time_records WHERE id = ? AND supervisor_id = ?',
            [recordId, req.user.id]
        );

        if (records.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Record not found or not authorized'
            });
        }

        const record = records[0];
        const wasApproved = record.approved_by !== null;

        // Update the record to mark as approved
        await pool.query(
            `UPDATE daily_time_records 
             SET approved_by = ?, approved_at = NOW() 
             WHERE id = ?`,
            [req.user.id, recordId]
        );

        // Log the approval for transparency
        try {
            await pool.query(
                `INSERT INTO dtr_edit_logs (dtr_id, contract_id, student_id, edited_by, action_type, field_changed, old_value, new_value, notes)
                 VALUES (?, ?, ?, ?, 'approve', 'approved_by', ?, ?, ?)`,
                [recordId, record.contract_id, record.student_id, req.user.id, 
                 wasApproved ? 'already_approved' : 'not_approved', 
                 'approved',
                 `Approved ${record.hours_worked} hours for ${record.record_date}`]
            );
        } catch (logError) {
            console.log('Edit log insert skipped:', logError.message);
        }

        res.json({
            success: true,
            message: 'Hours approved successfully'
        });

    } catch (error) {
        console.error('Approve DTR error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to approve hours: ' + error.message
        });
    }
});

// Get my DTR (for students) - includes job_done and edit logs for transparency
router.get('/my-records', authenticateToken, async (req, res) => {
    try {
        const { month, year } = req.query;

        let query = `
            SELECT d.*, j.title as job_title, j.department,
                   sup.full_name as supervisor_name,
                   d.job_done, d.job_done_updated_by, d.job_done_updated_at,
                   CASE WHEN d.approved_by IS NOT NULL THEN 'approved' ELSE 'pending' END as approval_status
            FROM daily_time_records d
            JOIN contracts c ON d.contract_id = c.id
            JOIN jobs j ON c.job_id = j.id
            JOIN users sup ON d.supervisor_id = sup.id
            WHERE d.student_id = ?
        `;
        const params = [req.user.id];

        if (month && year) {
            query += ` AND MONTH(d.record_date) = ? AND YEAR(d.record_date) = ?`;
            params.push(month, year);
        }

        query += ` ORDER BY d.record_date DESC`;

        const [records] = await pool.query(query, params);

        // Calculate summary - separate approved and total hours
        const totalHours = records.reduce((sum, r) => sum + parseFloat(r.hours_worked || 0), 0);
        const approvedHours = records
            .filter(r => r.approved_by)
            .reduce((sum, r) => sum + parseFloat(r.hours_worked || 0), 0);

        res.json({
            success: true,
            records,
            summary: {
                totalHours: totalHours.toFixed(2),
                approvedHours: approvedHours.toFixed(2),
                pendingHours: (totalHours - approvedHours).toFixed(2),
                totalDays: records.length,
                presentDays: records.filter(r => r.status === 'present').length,
                absentDays: records.filter(r => r.status === 'absent').length
            }
        });

    } catch (error) {
        console.error('Get my DTR error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get time records: ' + error.message
        });
    }
});

// Get edit logs for student's DTR records (transparency)
router.get('/my-edit-logs', authenticateToken, async (req, res) => {
    try {
        const { month, year, limit = 50 } = req.query;

        let query = `
            SELECT el.*, 
                   d.record_date,
                   sup.full_name as editor_name,
                   j.title as job_title
            FROM dtr_edit_logs el
            JOIN daily_time_records d ON el.dtr_id = d.id
            JOIN users sup ON el.edited_by = sup.id
            JOIN contracts c ON el.contract_id = c.id
            JOIN jobs j ON c.job_id = j.id
            WHERE el.student_id = ?
        `;
        const params = [req.user.id];

        if (month && year) {
            query += ` AND MONTH(d.record_date) = ? AND YEAR(d.record_date) = ?`;
            params.push(month, year);
        }

        query += ` ORDER BY el.created_at DESC LIMIT ?`;
        params.push(parseInt(limit));

        const [logs] = await pool.query(query, params);

        res.json({
            success: true,
            logs
        });

    } catch (error) {
        console.error('Get my edit logs error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get edit logs: ' + error.message
        });
    }
});

// Student updates job_done for their own DTR record
router.patch('/:id/job-done', authenticateToken, async (req, res) => {
    try {
        const recordId = req.params.id;
        const { jobDone } = req.body;

        // Verify this record belongs to the student
        const [records] = await pool.query(
            'SELECT * FROM daily_time_records WHERE id = ? AND student_id = ?',
            [recordId, req.user.id]
        );

        if (records.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Record not found or not authorized'
            });
        }

        const oldValue = records[0].job_done;

        // Update job_done
        await pool.query(
            `UPDATE daily_time_records 
             SET job_done = ?, job_done_updated_by = ?, job_done_updated_at = NOW()
             WHERE id = ?`,
            [jobDone, req.user.id, recordId]
        );

        // Log the edit for transparency
        try {
            await pool.query(
                `INSERT INTO dtr_edit_logs (dtr_id, contract_id, student_id, edited_by, action_type, field_changed, old_value, new_value)
                 VALUES (?, ?, ?, ?, 'edit_job_done', 'job_done', ?, ?)`,
                [recordId, records[0].contract_id, req.user.id, req.user.id, oldValue, jobDone]
            );
        } catch (logError) {
            console.log('Edit log insert skipped:', logError.message);
        }

        res.json({
            success: true,
            message: 'Job done updated successfully'
        });

    } catch (error) {
        console.error('Update job done error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update job done: ' + error.message
        });
    }
});

// =====================================================
// DSF DASHBOARD - Work Hours Overview
// =====================================================

// Get all students' work hours for DSF dashboard
router.get('/dsf/all-students', authenticateToken, requireRole('dsf'), async (req, res) => {
    try {
        const { month, year, search } = req.query;
        const currentMonth = month || new Date().getMonth() + 1;
        const currentYear = year || new Date().getFullYear();

        // Get start and end dates for the week and month
        const today = new Date();
        const weekStart = new Date(today);
        weekStart.setDate(today.getDate() - today.getDay()); // Start of week (Sunday)
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6); // End of week (Saturday)

        let query = `
            SELECT 
                c.id as contract_id,
                c.working_hours as required_hours_per_week,
                c.status as contract_status,
                u.id as student_id,
                u.full_name as student_name,
                u.email as student_email,
                u.student_id as student_number,
                j.title as job_title,
                j.department,
                j.job_rate,
                sup.full_name as supervisor_name,
                
                -- Monthly hours (total submitted)
                COALESCE((
                    SELECT SUM(hours_worked) 
                    FROM daily_time_records 
                    WHERE contract_id = c.id 
                    AND MONTH(record_date) = ? 
                    AND YEAR(record_date) = ?
                ), 0) as monthly_hours,
                
                -- Approved hours (only hours approved by supervisor)
                COALESCE((
                    SELECT SUM(hours_worked) 
                    FROM daily_time_records 
                    WHERE contract_id = c.id 
                    AND MONTH(record_date) = ? 
                    AND YEAR(record_date) = ?
                    AND approved_by IS NOT NULL
                ), 0) as approved_hours,
                
                -- Weekly hours (current week)
                COALESCE((
                    SELECT SUM(hours_worked) 
                    FROM daily_time_records 
                    WHERE contract_id = c.id 
                    AND record_date >= ? 
                    AND record_date <= ?
                ), 0) as weekly_hours,
                
                -- Total hours all time
                COALESCE((
                    SELECT SUM(hours_worked) 
                    FROM daily_time_records 
                    WHERE contract_id = c.id
                ), 0) as total_hours,
                
                -- Days present this month
                COALESCE((
                    SELECT COUNT(*) 
                    FROM daily_time_records 
                    WHERE contract_id = c.id 
                    AND status = 'present'
                    AND MONTH(record_date) = ? 
                    AND YEAR(record_date) = ?
                ), 0) as days_present_month,
                
                -- Days late this month
                COALESCE((
                    SELECT COUNT(*) 
                    FROM daily_time_records 
                    WHERE contract_id = c.id 
                    AND status = 'late'
                    AND MONTH(record_date) = ? 
                    AND YEAR(record_date) = ?
                ), 0) as days_late_month,
                
                -- Days absent this month
                COALESCE((
                    SELECT COUNT(*) 
                    FROM daily_time_records 
                    WHERE contract_id = c.id 
                    AND status = 'absent'
                    AND MONTH(record_date) = ? 
                    AND YEAR(record_date) = ?
                ), 0) as days_absent_month

            FROM contracts c
            JOIN users u ON c.student_id = u.id
            JOIN jobs j ON c.job_id = j.id
            JOIN users sup ON c.supervisor_id = sup.id
            WHERE c.status IN ('dsf_approved', 'active')
        `;

        const params = [
            currentMonth, currentYear,  // monthly_hours
            currentMonth, currentYear,  // approved_hours
            weekStart.toISOString().split('T')[0], weekEnd.toISOString().split('T')[0],  // weekly_hours
            currentMonth, currentYear,  // days_present_month
            currentMonth, currentYear,  // days_late_month
            currentMonth, currentYear   // days_absent_month
        ];

        if (search) {
            query += ` AND (u.full_name LIKE ? OR u.student_id LIKE ? OR u.email LIKE ? OR j.title LIKE ? OR j.department LIKE ?)`;
            const searchTerm = `%${search}%`;
            params.push(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);
        }

        query += ` ORDER BY u.full_name ASC`;

        const [students] = await pool.query(query, params);

        // Calculate overall summary
        const totalStudents = students.length;
        const totalWeeklyHours = students.reduce((sum, s) => sum + parseFloat(s.weekly_hours || 0), 0);
        const totalMonthlyHours = students.reduce((sum, s) => sum + parseFloat(s.monthly_hours || 0), 0);
        const totalApprovedHours = students.reduce((sum, s) => sum + parseFloat(s.approved_hours || 0), 0);
        const totalPendingHours = Math.max(0, totalMonthlyHours - totalApprovedHours);
        const avgWeeklyHours = totalStudents > 0 ? totalWeeklyHours / totalStudents : 0;
        const avgMonthlyHours = totalStudents > 0 ? totalMonthlyHours / totalStudents : 0;

        res.json({
            success: true,
            students,
            summary: {
                totalStudents,
                totalWeeklyHours: totalWeeklyHours.toFixed(2),
                totalMonthlyHours: totalMonthlyHours.toFixed(2),
                totalApprovedHours: totalApprovedHours.toFixed(2),
                totalPendingHours: totalPendingHours.toFixed(2),
                avgWeeklyHours: avgWeeklyHours.toFixed(2),
                avgMonthlyHours: avgMonthlyHours.toFixed(2),
                month: currentMonth,
                year: currentYear,
                weekStart: weekStart.toISOString().split('T')[0],
                weekEnd: weekEnd.toISOString().split('T')[0]
            }
        });

    } catch (error) {
        console.error('Get DSF students DTR error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get students data: ' + error.message
        });
    }
});

// Get detailed DTR for a specific student (DSF view)
router.get('/dsf/student/:studentId', authenticateToken, requireRole('dsf'), async (req, res) => {
    try {
        const { studentId } = req.params;
        const { month, year } = req.query;
        const currentMonth = month || new Date().getMonth() + 1;
        const currentYear = year || new Date().getFullYear();

        // Get student info with contract
        const [students] = await pool.query(`
            SELECT c.id as contract_id, c.working_hours, c.status as contract_status,
                   u.id as student_id, u.full_name as student_name, u.email as student_email, u.student_id as student_number,
                   j.title as job_title, j.department,
                   sup.full_name as supervisor_name
            FROM contracts c
            JOIN users u ON c.student_id = u.id
            JOIN jobs j ON c.job_id = j.id
            JOIN users sup ON c.supervisor_id = sup.id
            WHERE c.student_id = ? AND c.status IN ('dsf_approved', 'active')
        `, [studentId]);

        if (students.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Student not found or no active contract'
            });
        }

        const student = students[0];

        // Get DTR records for the month
        const [records] = await pool.query(`
            SELECT * FROM daily_time_records 
            WHERE contract_id = ? AND MONTH(record_date) = ? AND YEAR(record_date) = ?
            ORDER BY record_date DESC
        `, [student.contract_id, currentMonth, currentYear]);

        // Calculate weekly breakdown
        const weeklyBreakdown = [];
        const groupedByWeek = {};
        
        records.forEach(record => {
            const date = new Date(record.record_date);
            const weekStart = new Date(date);
            weekStart.setDate(date.getDate() - date.getDay());
            const weekKey = weekStart.toISOString().split('T')[0];
            
            if (!groupedByWeek[weekKey]) {
                groupedByWeek[weekKey] = { hours: 0, days: 0, weekStart: weekKey };
            }
            groupedByWeek[weekKey].hours += parseFloat(record.hours_worked || 0);
            groupedByWeek[weekKey].days += 1;
        });

        Object.values(groupedByWeek).forEach(week => {
            weeklyBreakdown.push(week);
        });

        // Sort by week start date descending
        weeklyBreakdown.sort((a, b) => new Date(b.weekStart) - new Date(a.weekStart));

        const totalHours = records.reduce((sum, r) => sum + parseFloat(r.hours_worked || 0), 0);

        res.json({
            success: true,
            student,
            records,
            weeklyBreakdown,
            summary: {
                totalHours: totalHours.toFixed(2),
                totalDays: records.length,
                presentDays: records.filter(r => r.status === 'present').length,
                absentDays: records.filter(r => r.status === 'absent').length,
                lateDays: records.filter(r => r.status === 'late').length
            }
        });

    } catch (error) {
        console.error('Get DSF student DTR error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get student data: ' + error.message
        });
    }
});

// =====================================================
// RFID SCANNING SYSTEM
// =====================================================

// Get students with RFID cards assigned to this supervisor
router.get('/rfid/students', authenticateToken, requireRole('work_supervisor'), async (req, res) => {
    try {
        const [students] = await pool.query(
            `SELECT c.id as contract_id, c.working_hours, c.status as contract_status,
                    u.id as student_id, u.full_name as student_name, u.email as student_email, 
                    u.student_id as student_number,
                    j.title as job_title, j.department,
                    rc.id as rfid_card_id, rc.rfid_uid, rc.card_status
             FROM contracts c
             JOIN users u ON c.student_id = u.id
             JOIN jobs j ON c.job_id = j.id
             LEFT JOIN student_rfid_cards rc ON rc.student_id = u.id AND rc.card_status = 'active'
             WHERE c.supervisor_id = ? AND c.status IN ('dsf_approved', 'active')
             ORDER BY u.full_name ASC`,
            [req.user.id]
        );

        res.json({
            success: true,
            students
        });

    } catch (error) {
        console.error('Get RFID students error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get students: ' + error.message
        });
    }
});

// Assign RFID card to student
router.post('/rfid/assign', authenticateToken, requireRole('work_supervisor'), async (req, res) => {
    try {
        const { studentId, rfidUid, notes } = req.body;

        if (!studentId || !rfidUid) {
            return res.status(400).json({
                success: false,
                message: 'Student ID and RFID UID are required'
            });
        }

        // Verify student is under this supervisor
        const [contracts] = await pool.query(
            `SELECT c.* FROM contracts c
             WHERE c.student_id = ? AND c.supervisor_id = ? AND c.status IN ('dsf_approved', 'active')`,
            [studentId, req.user.id]
        );

        if (contracts.length === 0) {
            return res.status(403).json({
                success: false,
                message: 'Student is not assigned to this supervisor'
            });
        }

        // Check if RFID is already assigned to someone else
        const [existingRfid] = await pool.query(
            `SELECT * FROM student_rfid_cards WHERE rfid_uid = ? AND card_status = 'active'`,
            [rfidUid]
        );

        if (existingRfid.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'This RFID card is already assigned to another student'
            });
        }

        // Deactivate any existing active cards for this student
        await pool.query(
            `UPDATE student_rfid_cards SET card_status = 'replaced', deactivated_at = NOW() 
             WHERE student_id = ? AND card_status = 'active'`,
            [studentId]
        );

        // Assign new card
        const [result] = await pool.query(
            `INSERT INTO student_rfid_cards (student_id, rfid_uid, assigned_by, notes) VALUES (?, ?, ?, ?)`,
            [studentId, rfidUid.trim(), req.user.id, notes || null]
        );

        res.status(201).json({
            success: true,
            message: 'RFID card assigned successfully',
            cardId: result.insertId
        });

    } catch (error) {
        console.error('Assign RFID card error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to assign RFID card: ' + error.message
        });
    }
});

// RFID Scan - Process Time In/Out/Break
router.post('/rfid/scan', authenticateToken, requireRole('work_supervisor'), async (req, res) => {
    try {
        const { rfidUid } = req.body;
        const supervisorId = req.user.id;

        if (!rfidUid) {
            return res.status(400).json({
                success: false,
                message: 'RFID UID is required',
                scanResult: 'error'
            });
        }

        // Find the RFID card
        const [rfidCards] = await pool.query(
            `SELECT rc.*, u.id as student_id, u.full_name as student_name, u.email as student_email
             FROM student_rfid_cards rc
             JOIN users u ON rc.student_id = u.id
             WHERE rc.rfid_uid = ? AND rc.card_status = 'active'`,
            [rfidUid.trim()]
        );

        if (rfidCards.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'RFID not recognized. Card is not registered in the system.',
                scanResult: 'not_recognized'
            });
        }

        const rfidCard = rfidCards[0];

        // Check if student has an active contract with this supervisor
        const [contracts] = await pool.query(
            `SELECT c.*, j.title as job_title, j.department
             FROM contracts c
             JOIN jobs j ON c.job_id = j.id
             WHERE c.student_id = ? AND c.supervisor_id = ? AND c.status IN ('dsf_approved', 'active')`,
            [rfidCard.student_id, supervisorId]
        );

        if (contracts.length === 0) {
            return res.status(403).json({
                success: false,
                message: `Student "${rfidCard.student_name}" is not assigned to this supervisor.`,
                scanResult: 'not_assigned',
                studentName: rfidCard.student_name
            });
        }

        const contract = contracts[0];
        const today = getLocalDateString();
        const currentTime = new Date().toTimeString().split(' ')[0].slice(0, 5);

        // Get today's DTR record
        const [existingRecords] = await pool.query(
            `SELECT * FROM daily_time_records WHERE contract_id = ? AND record_date = ?`,
            [contract.id, today]
        );

        // Get today's scan logs to determine next action
        const [scanLogs] = await pool.query(
            `SELECT * FROM dtr_scan_logs 
             WHERE contract_id = ? AND record_date = ? 
             ORDER BY scan_timestamp DESC`,
            [contract.id, today]
        );

        let scanType = '';
        let message = '';
        let existingRecord = existingRecords.length > 0 ? existingRecords[0] : null;

        // Determine scan type based on existing logs
        const hasTimeIn = scanLogs.some(log => log.scan_type === 'time_in');
        const hasTimeOut = scanLogs.some(log => log.scan_type === 'time_out');
        const hasBreakOut = scanLogs.some(log => log.scan_type === 'break_out');
        const hasBreakIn = scanLogs.some(log => log.scan_type === 'break_in');
        const lastScan = scanLogs.length > 0 ? scanLogs[0] : null;

        if (!hasTimeIn) {
            // First scan of the day - Time In
            scanType = 'time_in';
            message = `Time In recorded for ${rfidCard.student_name}`;
        } else if (hasTimeIn && !hasBreakOut && !hasTimeOut) {
            // Already timed in, next could be Break Out or Time Out
            // For simplicity, we'll use Break Out next (supervisor can manually adjust)
            scanType = 'break_out';
            message = `Break Out recorded for ${rfidCard.student_name}`;
        } else if (hasTimeIn && hasBreakOut && !hasBreakIn) {
            // On break - returning from break
            scanType = 'break_in';
            message = `Break In recorded for ${rfidCard.student_name}`;
        } else if (hasTimeIn && ((!hasBreakOut && !hasTimeOut) || (hasBreakOut && hasBreakIn && !hasTimeOut))) {
            // Ready to Time Out
            scanType = 'time_out';
            message = `Time Out recorded for ${rfidCard.student_name}`;
        } else if (hasTimeOut) {
            // Already timed out today
            return res.status(400).json({
                success: false,
                message: `${rfidCard.student_name} has already completed their shift today.`,
                scanResult: 'already_completed',
                studentName: rfidCard.student_name
            });
        } else {
            // Default to time_out if in ambiguous state after break_in
            scanType = 'time_out';
            message = `Time Out recorded for ${rfidCard.student_name}`;
        }

        // Insert scan log
        await pool.query(
            `INSERT INTO dtr_scan_logs (contract_id, student_id, supervisor_id, rfid_card_id, record_date, scan_type, scan_time, scanned_rfid)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [contract.id, rfidCard.student_id, supervisorId, rfidCard.id, today, scanType, currentTime, rfidUid]
        );

        // Update or create daily_time_records
        if (existingRecord) {
            // Update existing record
            let updateFields = {};
            if (scanType === 'time_in') updateFields.time_in = currentTime;
            if (scanType === 'time_out') updateFields.time_out = currentTime;
            if (scanType === 'break_out') updateFields.break_out = currentTime;
            if (scanType === 'break_in') updateFields.break_in = currentTime;

            const setClauses = Object.keys(updateFields).map(key => `${key} = ?`).join(', ');
            const values = [...Object.values(updateFields), existingRecord.id];

            if (setClauses) {
                await pool.query(`UPDATE daily_time_records SET ${setClauses}, is_rfid_scanned = TRUE WHERE id = ?`, values);
            }

            // Recalculate hours if time_out is set
            if (scanType === 'time_out' || scanType === 'break_in') {
                await recalculateDtrHours(existingRecord.id);
            }
        } else {
            // Create new record
            const [result] = await pool.query(
                `INSERT INTO daily_time_records 
                 (contract_id, student_id, supervisor_id, record_date, time_in, rfid_card_id, is_rfid_scanned, status)
                 VALUES (?, ?, ?, ?, ?, ?, TRUE, 'present')`,
                [contract.id, rfidCard.student_id, supervisorId, today, currentTime, rfidCard.id]
            );
            existingRecord = { id: result.insertId };
        }

        // Get updated record for response
        const [updatedRecords] = await pool.query(
            `SELECT dtr.*, u.full_name as student_name, u.email as student_email, j.title as job_title
             FROM daily_time_records dtr
             JOIN users u ON dtr.student_id = u.id
             JOIN contracts c ON dtr.contract_id = c.id
             JOIN jobs j ON c.job_id = j.id
             WHERE dtr.id = ?`,
            [existingRecord.id]
        );

        res.json({
            success: true,
            message,
            scanResult: scanType,
            scanTime: currentTime,
            studentName: rfidCard.student_name,
            studentEmail: rfidCard.student_email,
            jobTitle: contract.job_title,
            record: updatedRecords[0] || null
        });

    } catch (error) {
        console.error('RFID scan error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to process RFID scan: ' + error.message,
            scanResult: 'error'
        });
    }
});

// Helper function to recalculate DTR hours
async function recalculateDtrHours(recordId) {
    try {
        const [records] = await pool.query(`SELECT * FROM daily_time_records WHERE id = ?`, [recordId]);
        if (records.length === 0) return;

        const record = records[0];
        let hoursWorked = 0;
        let breakDuration = 0;

        // Calculate main work hours
        if (record.time_in && record.time_out) {
            const timeIn = new Date(`2000-01-01 ${record.time_in}`);
            const timeOut = new Date(`2000-01-01 ${record.time_out}`);
            hoursWorked = (timeOut - timeIn) / (1000 * 60 * 60);
        }

        // Calculate break duration
        if (record.break_out && record.break_in) {
            const breakOut = new Date(`2000-01-01 ${record.break_out}`);
            const breakIn = new Date(`2000-01-01 ${record.break_in}`);
            breakDuration = (breakIn - breakOut) / (1000 * 60 * 60);
            hoursWorked -= breakDuration; // Subtract break time from total
        }

        if (hoursWorked < 0) hoursWorked = 0;
        if (breakDuration < 0) breakDuration = 0;

        await pool.query(
            `UPDATE daily_time_records SET hours_worked = ?, break_duration = ? WHERE id = ?`,
            [hoursWorked.toFixed(2), breakDuration.toFixed(2), recordId]
        );
    } catch (error) {
        console.error('Recalculate DTR hours error:', error);
    }
}

// Get today's RFID scan logs for supervisor
router.get('/rfid/today-logs', authenticateToken, requireRole('work_supervisor'), async (req, res) => {
    try {
        const today = getLocalDateString();

        const [logs] = await pool.query(
            `SELECT sl.*, u.full_name as student_name, u.email as student_email, 
                    j.title as job_title, rc.rfid_uid
             FROM dtr_scan_logs sl
             JOIN users u ON sl.student_id = u.id
             JOIN contracts c ON sl.contract_id = c.id
             JOIN jobs j ON c.job_id = j.id
             LEFT JOIN student_rfid_cards rc ON sl.rfid_card_id = rc.id
             WHERE sl.supervisor_id = ? AND sl.record_date = ?
             ORDER BY sl.scan_timestamp DESC`,
            [req.user.id, today]
        );

        // Get today's DTR summary
        const [dtrRecords] = await pool.query(
            `SELECT dtr.*, u.full_name as student_name, u.email as student_email, j.title as job_title
             FROM daily_time_records dtr
             JOIN users u ON dtr.student_id = u.id
             JOIN contracts c ON dtr.contract_id = c.id
             JOIN jobs j ON c.job_id = j.id
             WHERE dtr.supervisor_id = ? AND dtr.record_date = ?
             ORDER BY dtr.time_in ASC`,
            [req.user.id, today]
        );

        res.json({
            success: true,
            scanLogs: logs,
            todayRecords: dtrRecords,
            date: today
        });

    } catch (error) {
        console.error('Get today logs error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get scan logs: ' + error.message
        });
    }
});

// Manual scan type override (for corrections)
router.post('/rfid/manual-scan', authenticateToken, requireRole('work_supervisor'), async (req, res) => {
    try {
        const { rfidUid, scanType, time } = req.body;
        const supervisorId = req.user.id;

        if (!rfidUid || !scanType) {
            return res.status(400).json({
                success: false,
                message: 'RFID UID and scan type are required'
            });
        }

        if (!['time_in', 'time_out', 'break_out', 'break_in'].includes(scanType)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid scan type'
            });
        }

        // Find the RFID card
        const [rfidCards] = await pool.query(
            `SELECT rc.*, u.id as student_id, u.full_name as student_name
             FROM student_rfid_cards rc
             JOIN users u ON rc.student_id = u.id
             WHERE rc.rfid_uid = ? AND rc.card_status = 'active'`,
            [rfidUid.trim()]
        );

        if (rfidCards.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'RFID not recognized'
            });
        }

        const rfidCard = rfidCards[0];

        // Check contract
        const [contracts] = await pool.query(
            `SELECT c.*, j.title as job_title FROM contracts c
             JOIN jobs j ON c.job_id = j.id
             WHERE c.student_id = ? AND c.supervisor_id = ? AND c.status IN ('dsf_approved', 'active')`,
            [rfidCard.student_id, supervisorId]
        );

        if (contracts.length === 0) {
            return res.status(403).json({
                success: false,
                message: 'Student not assigned to this supervisor'
            });
        }

        const contract = contracts[0];
        const today = getLocalDateString();
        const scanTime = time || new Date().toTimeString().split(' ')[0].slice(0, 5);

        // Insert scan log
        await pool.query(
            `INSERT INTO dtr_scan_logs (contract_id, student_id, supervisor_id, rfid_card_id, record_date, scan_type, scan_time, scanned_rfid, notes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Manual entry')`,
            [contract.id, rfidCard.student_id, supervisorId, rfidCard.id, today, scanType, scanTime, rfidUid]
        );

        // Update DTR record
        const [existingRecords] = await pool.query(
            `SELECT * FROM daily_time_records WHERE contract_id = ? AND record_date = ?`,
            [contract.id, today]
        );

        if (existingRecords.length > 0) {
            const columnMap = {
                'time_in': 'time_in',
                'time_out': 'time_out',
                'break_out': 'break_out',
                'break_in': 'break_in'
            };
            await pool.query(
                `UPDATE daily_time_records SET ${columnMap[scanType]} = ?, is_rfid_scanned = TRUE WHERE id = ?`,
                [scanTime, existingRecords[0].id]
            );
            await recalculateDtrHours(existingRecords[0].id);
        } else {
            const insertData = {
                contract_id: contract.id,
                student_id: rfidCard.student_id,
                supervisor_id: supervisorId,
                record_date: today,
                rfid_card_id: rfidCard.id,
                is_rfid_scanned: true,
                status: 'present'
            };
            insertData[scanType === 'time_in' ? 'time_in' : scanType] = scanTime;

            await pool.query(
                `INSERT INTO daily_time_records (contract_id, student_id, supervisor_id, record_date, ${scanType}, rfid_card_id, is_rfid_scanned, status)
                 VALUES (?, ?, ?, ?, ?, ?, TRUE, 'present')`,
                [contract.id, rfidCard.student_id, supervisorId, today, scanTime, rfidCard.id]
            );
        }

        res.json({
            success: true,
            message: `${scanType.replace('_', ' ')} manually recorded for ${rfidCard.student_name}`,
            scanType,
            scanTime,
            studentName: rfidCard.student_name
        });

    } catch (error) {
        console.error('Manual scan error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to process manual scan: ' + error.message
        });
    }
});

// Deactivate RFID card
router.patch('/rfid/:cardId/deactivate', authenticateToken, requireRole('work_supervisor'), async (req, res) => {
    try {
        const { cardId } = req.params;
        const { reason } = req.body;

        // Verify card belongs to a student under this supervisor
        const [cards] = await pool.query(
            `SELECT rc.*, c.supervisor_id FROM student_rfid_cards rc
             JOIN contracts c ON rc.student_id = c.student_id
             WHERE rc.id = ? AND c.supervisor_id = ? AND c.status IN ('dsf_approved', 'active')`,
            [cardId, req.user.id]
        );

        if (cards.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'RFID card not found or not authorized'
            });
        }

        await pool.query(
            `UPDATE student_rfid_cards SET card_status = 'inactive', deactivated_at = NOW(), notes = CONCAT(COALESCE(notes, ''), ' Deactivated: ', ?)
             WHERE id = ?`,
            [reason || 'Manual deactivation', cardId]
        );

        res.json({
            success: true,
            message: 'RFID card deactivated successfully'
        });

    } catch (error) {
        console.error('Deactivate RFID error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to deactivate RFID card: ' + error.message
        });
    }
});

module.exports = router;

