const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

// @route GET /api/appointments
// @desc Get appointments based on user role (Patient sees own, Doctor sees own, Admin sees all)
router.get('/', auth, async (req, res) => {
    try {
        let query = `
            SELECT a.appointment_id, a.appointment_date, a.status, a.notes,
                   pat.name AS patient_name, pat.email AS patient_email,
                   doc.name AS doctor_name, doc.email AS doctor_email
            FROM appointments a
            JOIN users pat ON a.patient_user_id = pat.user_id
            JOIN users doc ON a.doctor_user_id = doc.user_id
        `;
        let params = [];

        if (req.user.role === 'Patient') {
            query += ' WHERE a.patient_user_id = ?';
            params.push(req.user.id);
        } else if (req.user.role === 'Doctor') {
            query += ' WHERE a.doctor_user_id = ?';
            params.push(req.user.id);
        }

        query += ' ORDER BY a.appointment_date DESC';

        const [appointments] = await pool.query(query, params);
        res.json(appointments);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route POST /api/appointments
// @desc Book a new appointment
router.post('/', auth, async (req, res) => {
    const { doctor_user_id, appointment_date, notes } = req.body;
    
    // Default to the logged-in user if they are a Patient booking it
    // Or allow Admin/Pharmacist to specify patient_user_id
    const patient_user_id = req.user.role === 'Patient' ? req.user.id : req.body.patient_user_id;

    if (!patient_user_id || !doctor_user_id || !appointment_date) {
        return res.status(400).json({ message: 'Please provide patient, doctor, and date' });
    }

    try {
        await pool.query(
            'INSERT INTO appointments (patient_user_id, doctor_user_id, appointment_date, notes, status) VALUES (?, ?, ?, ?, ?)',
            [patient_user_id, doctor_user_id, appointment_date, notes || '', 'Scheduled']
        );
        res.json({ message: 'Appointment booked successfully' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route PUT /api/appointments/:id/status
// @desc Update appointment status (Doctor/Admin)
router.put('/:id/status', auth, async (req, res) => {
    const { status } = req.body;
    if (!['Scheduled', 'Completed', 'Cancelled'].includes(status)) {
        return res.status(400).json({ message: 'Invalid status' });
    }

    try {
        await pool.query('UPDATE appointments SET status = ? WHERE appointment_id = ?', [status, req.params.id]);
        res.json({ message: `Appointment marked as ${status}` });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
