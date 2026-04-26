const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

// Get all prescriptions (vw_prescription_details)
router.get('/', auth, async (req, res) => {
    try {
        const [prescriptions] = await pool.query('SELECT * FROM vw_prescription_details ORDER BY prescription_date DESC');
        res.json(prescriptions);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// Create new prescription
router.post('/', auth, async (req, res) => {
    const { patient_id, notes, medicines } = req.body;
    // medicines: [{ medicine_id, quantity, dosage }]
    
    // We should get doctor_id from user's id (req.user.id) assuming doctor creates it
    // Wait, the doctor_id in the table references doctors(doctor_id), not users.
    // So we need to look up doctor_id from users table.
    
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        
        const [docs] = await connection.query('SELECT doctor_id FROM doctors WHERE user_id = ?', [req.user.id]);
        if (docs.length === 0) {
            // Provide a dummy doctor if not found, or throw error
            // For real world, we require the user to be a linked doctor.
            throw new Error('User is not linked to a doctor profile');
        }
        const doctor_id = docs[0].doctor_id;

        const [pResult] = await connection.query(
            'INSERT INTO prescriptions (patient_id, doctor_id, notes) VALUES (?, ?, ?)',
            [patient_id, doctor_id, notes]
        );
        const pId = pResult.insertId;

        for (let med of medicines) {
            await connection.query(
                'INSERT INTO prescription_items (prescription_id, medicine_id, quantity, dosage) VALUES (?, ?, ?, ?)',
                [pId, med.medicine_id, med.quantity, med.dosage]
            );
        }

        await connection.commit();
        res.json({ message: 'Prescription created successfully' });
    } catch (err) {
        await connection.rollback();
        res.status(400).json({ message: err.message });
    } finally {
        connection.release();
    }
});

module.exports = router;
