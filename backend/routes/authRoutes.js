const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// @route POST /api/auth/login
// @desc Authenticate user & get token
router.post('/login', async (req, res) => {
    const { email, password, role } = req.body;

    try {
        const [users] = await pool.query('SELECT * FROM users WHERE email = ? AND role = ?', [email, role]);
        
        if (users.length === 0) {
            return res.status(401).json({ message: 'Invalid credentials or role' });
        }

        const user = users[0];
        
        if (!user.is_active) {
            return res.status(401).json({ message: 'Account is deactivated' });
        }

        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        const payload = {
            user: {
                id: user.user_id,
                role: user.role,
                name: user.name
            }
        };

        jwt.sign(
            payload,
            process.env.JWT_SECRET,
            { expiresIn: '10h' },
            (err, token) => {
                if (err) throw err;
                res.json({ token, user: payload.user });
            }
        );
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// @route POST /api/auth/register
// @desc Register user — auto-creates linked profile rows for Patient/Doctor roles
router.post('/register', async (req, res) => {
    const { email, password, role, name } = req.body;

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        const [existing] = await connection.query('SELECT * FROM users WHERE email = ?', [email]);
        if (existing.length > 0) {
            await connection.rollback();
            return res.status(400).json({ message: 'Email already registered. Please sign in.' });
        }

        const salt = await bcrypt.genSalt(10);
        const hash = await bcrypt.hash(password, salt);
        
        const [result] = await connection.query(
            "INSERT INTO users (email, password_hash, role, name) VALUES (?, ?, ?, ?)",
            [email, hash, role, name]
        );
        const newUserId = result.insertId;

        // Auto-create role-specific profile so foreign key references work immediately
        if (role === 'Patient') {
            await connection.query(
                'INSERT INTO patients (name, user_id) VALUES (?, ?)',
                [name, newUserId]
            );
        } else if (role === 'Doctor') {
            await connection.query(
                'INSERT INTO doctors (name, specialization, user_id) VALUES (?, ?, ?)',
                [name, 'General Medicine', newUserId]
            );
        }

        await connection.commit();
        res.json({ message: 'Registration successful! Please sign in.' });
    } catch (err) {
        await connection.rollback();
        console.error(err);
        res.status(500).json({ message: 'Server error during registration' });
    } finally {
        connection.release();
    }
});

// @route POST /api/auth/setup
// @desc Temporary route to create initial admin user
router.post('/setup', async (req, res) => {
    try {
        const salt = await bcrypt.genSalt(10);
        const hash = await bcrypt.hash('admin123', salt);
        await pool.query(
            "INSERT IGNORE INTO users (email, password_hash, role, name) VALUES (?, ?, ?, ?)",
            ['admin@pharmacy.com', hash, 'Admin', 'Super Admin']
        );
        res.json({ message: 'Admin setup complete. Password: admin123' });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server error');
    }
});

module.exports = router;
