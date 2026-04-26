const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

// Get all medicines
router.get('/', auth, async (req, res) => {
    try {
        const [medicines] = await pool.query(`
            SELECT m.*, 
            CASE 
                WHEN m.expiry_date < CURDATE() THEN 'Expired'
                WHEN m.stock <= m.reorder_level THEN 'Low Stock'
                ELSE 'In Stock'
            END as status_badge
            FROM medicines m
        `);
        res.json(medicines);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Get low stock medicines
router.get('/low-stock', auth, async (req, res) => {
    try {
        const [medicines] = await pool.query('SELECT * FROM vw_low_stock');
        res.json(medicines);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// Get expired medicines
router.get('/expired', auth, async (req, res) => {
    try {
        const [medicines] = await pool.query('SELECT * FROM vw_expired_medicines ORDER BY expiry_date ASC');
        res.json(medicines);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// Add medicine (Admin & Pharmacist)
router.post('/', auth, async (req, res) => {
    const { name, brand, category, price, stock, expiry_date, reorder_level, supplier_id } = req.body;
    try {
        const [result] = await pool.query(
            'INSERT INTO medicines (name, brand, category, price, stock, expiry_date, reorder_level, supplier_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [name, brand, category, price, stock, expiry_date, reorder_level, supplier_id]
        );
        res.json({ id: result.insertId, msg: 'Medicine added successfully' });
    } catch (err) {
        if (err.code === '45000') {
            return res.status(400).json({ message: err.sqlMessage });
        }
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Update medicine
router.put('/:id', auth, async (req, res) => {
    const { name, brand, category, price, stock, expiry_date, reorder_level } = req.body;
    try {
        await pool.query(
            'UPDATE medicines SET name=?, brand=?, category=?, price=?, stock=?, expiry_date=?, reorder_level=? WHERE medicine_id=?',
            [name, brand, category, price, stock, expiry_date, reorder_level, req.params.id]
        );
        res.json({ msg: 'Medicine updated' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Delete medicine
router.delete('/:id', auth, async (req, res) => {
    try {
        await pool.query('DELETE FROM medicines WHERE medicine_id=?', [req.params.id]);
        res.json({ msg: 'Medicine deleted' });
    } catch (err) {
        if (err.code === '45000') {
            return res.status(400).json({ message: err.sqlMessage }); // Trigger blocked deletion
        }
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
