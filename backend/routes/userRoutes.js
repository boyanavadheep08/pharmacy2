const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');
const bcrypt = require('bcrypt');

// Middleware to check admin
const adminAuth = (req, res, next) => {
    if (req.user.role !== 'Admin') return res.status(403).json({ message: 'Access denied' });
    next();
};

// Get all users (Needed by all roles for dropdowns: Doctors, Patients, Suppliers)
router.get('/', auth, async (req, res) => {
    try {
        const [users] = await pool.query('SELECT user_id, email, role, name, is_active, created_at FROM users');
        res.json(users);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// Create user
router.post('/', [auth, adminAuth], async (req, res) => {
    const { email, password, role, name } = req.body;
    try {
        const salt = await bcrypt.genSalt(10);
        const hash = await bcrypt.hash(password, salt);
        await pool.query(
            'INSERT INTO users (email, password_hash, role, name) VALUES (?, ?, ?, ?)',
            [email, hash, role, name]
        );
        res.json({ msg: 'User created' });
    } catch (err) {
        if(err.code === 'ER_DUP_ENTRY') return res.status(400).json({ message: 'Email already exists' });
        res.status(500).send('Server Error');
    }
});

// Toggle user activation
router.put('/:id/toggle-active', [auth, adminAuth], async (req, res) => {
    const { is_active } = req.body;
    try {
        await pool.query('UPDATE users SET is_active = ? WHERE user_id = ?', [is_active, req.params.id]);
        res.json({ msg: 'User status updated' });
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

module.exports = router;
