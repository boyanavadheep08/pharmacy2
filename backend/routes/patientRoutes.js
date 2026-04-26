const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

// Get all patients
router.get('/', auth, async (req, res) => {
    try {
        const [patients] = await pool.query('SELECT * FROM patients');
        res.json(patients);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// Add patient
router.post('/', auth, async (req, res) => {
    const { name, age, gender, phone, address, blood_group } = req.body;
    try {
        const [result] = await pool.query(
            'INSERT INTO patients (name, age, gender, phone, address, blood_group) VALUES (?, ?, ?, ?, ?, ?)',
            [name, age, gender, phone, address, blood_group]
        );
        res.json({ id: result.insertId, msg: 'Patient added' });
    } catch (err) {
        if(err.code === 'ER_CHECK_CONSTRAINT_VIOLATED') return res.status(400).json({ message: 'Age must be > 0' });
        res.status(500).send('Server Error');
    }
});

module.exports = router;
