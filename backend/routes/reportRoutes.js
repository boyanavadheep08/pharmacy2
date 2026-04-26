const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

// Get Revenue by Day
router.get('/revenue/daily', auth, async (req, res) => {
    try {
        const [data] = await pool.query(`
            SELECT DATE(sale_date) as date, SUM(total_amount) as total
            FROM sales
            GROUP BY DATE(sale_date)
            ORDER BY date DESC
            LIMIT 30
        `);
        res.json(data);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// Best selling medicines
router.get('/top-medicines', auth, async (req, res) => {
    try {
        const [data] = await pool.query(`
            SELECT m.name, SUM(si.quantity) as qty_sold, SUM(si.total_price) as revenue
            FROM sale_items si
            JOIN medicines m ON si.medicine_id = m.medicine_id
            GROUP BY si.medicine_id
            ORDER BY qty_sold DESC
            LIMIT 10
        `);
        res.json(data);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// Top patients
router.get('/top-patients', auth, async (req, res) => {
    try {
        const [data] = await pool.query(`
            SELECT p.name, p.phone, SUM(s.total_amount) as total_spent, COUNT(s.sale_id) as visits
            FROM sales s
            JOIN patients p ON s.patient_id = p.patient_id
            GROUP BY s.patient_id
            ORDER BY total_spent DESC
            LIMIT 10
        `);
        res.json(data);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

module.exports = router;
