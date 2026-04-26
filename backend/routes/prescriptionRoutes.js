const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

// Ensure doctor/patient profile exists for currently logged-in user
async function ensureDoctorProfile(connection, userId) {
    let [docs] = await connection.query('SELECT doctor_id FROM doctors WHERE user_id = ?', [userId]);
    if (docs.length === 0) {
        const [userRes] = await connection.query('SELECT name FROM users WHERE user_id = ?', [userId]);
        const [newDoc] = await connection.query(
            'INSERT INTO doctors (name, specialization, user_id) VALUES (?, ?, ?)',
            [userRes[0]?.name || 'Doctor', 'General Medicine', userId]
        );
        return newDoc.insertId;
    }
    return docs[0].doctor_id;
}

// GET /api/prescriptions
// Doctor → sees prescriptions they wrote
// Patient → sees prescriptions written for them
// Admin/Pharmacist → sees all
router.get('/', auth, async (req, res) => {
    try {
        let baseQuery = `
            SELECT 
                p.prescription_id,
                p.prescription_date,
                p.notes,
                p.status,
                pat.name AS patient_name,
                doc_user.name AS doctor_name,
                m.name AS medicine_name,
                pi.quantity,
                pi.dosage
            FROM prescriptions p
            JOIN patients pat ON p.patient_id = pat.patient_id
            JOIN doctors d ON p.doctor_id = d.doctor_id
            JOIN users doc_user ON d.user_id = doc_user.user_id
            LEFT JOIN prescription_items pi ON p.prescription_id = pi.prescription_id
            LEFT JOIN medicines m ON pi.medicine_id = m.medicine_id
        `;

        const params = [];

        if (req.user.role === 'Doctor') {
            // First ensure their doctor profile exists (for users who registered before the fix)
            const connection = await pool.getConnection();
            try {
                await ensureDoctorProfile(connection, req.user.id);
            } finally {
                connection.release();
            }
            baseQuery += ' WHERE d.user_id = ?';
            params.push(req.user.id);
        } else if (req.user.role === 'Patient') {
            // Patient sees prescriptions written for them — match by user_id on patients table
            baseQuery += ' WHERE pat.user_id = ?';
            params.push(req.user.id);
        }

        baseQuery += ' ORDER BY p.prescription_date DESC';
        const [prescriptions] = await pool.query(baseQuery, params);
        res.json(prescriptions);
    } catch (err) {
        console.error('Prescription GET error:', err.message);
        res.status(500).json({ message: 'Server error fetching prescriptions' });
    }
});

// POST /api/prescriptions — Write prescription (Doctor or Admin)
router.post('/', auth, async (req, res) => {
    const { patient_id, notes, medicines } = req.body;

    if (!patient_id) return res.status(400).json({ message: 'Please select a patient' });
    if (!medicines || medicines.length === 0) return res.status(400).json({ message: 'Add at least one medicine' });
    const hasEmpty = medicines.some(m => !m.medicine_id);
    if (hasEmpty) return res.status(400).json({ message: 'Please select a medicine for each row' });

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        // Auto-ensure doctor profile
        const doctor_id = await ensureDoctorProfile(connection, req.user.id);

        // Verify patient exists
        const [patCheck] = await connection.query('SELECT patient_id, name FROM patients WHERE patient_id = ?', [patient_id]);
        if (patCheck.length === 0) throw new Error('Selected patient not found in database');

        // Create prescription header
        const [pResult] = await connection.query(
            'INSERT INTO prescriptions (patient_id, doctor_id, notes, status) VALUES (?, ?, ?, ?)',
            [patient_id, doctor_id, notes || '', 'Pending']
        );
        const pId = pResult.insertId;

        // Create prescription items
        for (const med of medicines) {
            await connection.query(
                'INSERT INTO prescription_items (prescription_id, medicine_id, quantity, dosage) VALUES (?, ?, ?, ?)',
                [pId, med.medicine_id, med.quantity || 1, med.dosage || '']
            );
        }

        await connection.commit();
        res.json({ message: 'Prescription written successfully', prescription_id: pId });
    } catch (err) {
        await connection.rollback();
        console.error('Prescription POST error:', err.message);
        res.status(400).json({ message: err.message });
    } finally {
        connection.release();
    }
});

// PUT /api/prescriptions/:id/fulfill — Pharmacist marks fulfilled
router.put('/:id/fulfill', auth, async (req, res) => {
    try {
        await pool.query(
            'UPDATE prescriptions SET status = ? WHERE prescription_id = ?',
            ['Fulfilled', req.params.id]
        );
        res.json({ message: 'Prescription marked as Fulfilled' });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
