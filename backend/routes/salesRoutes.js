const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

// Get all sales — Admin/Pharmacist see all, Patient sees own via /my
router.get('/', auth, async (req, res) => {
    try {
        const [sales] = await pool.query(`
            SELECT s.sale_id, s.sale_date, s.total_amount, s.payment_mode,
                   u.name AS cashier_name,
                   COALESCE(pat.name, 'Walk-in') AS patient_name
            FROM sales s
            JOIN users u ON s.cashier_id = u.user_id
            LEFT JOIN users pat ON s.patient_user_id = pat.user_id
            ORDER BY s.sale_date DESC
        `);
        res.json(sales);
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// Get ONLY the logged-in patient's own bills
router.get('/my', auth, async (req, res) => {
    try {
        const [sales] = await pool.query(`
            SELECT s.sale_id, s.sale_date, s.total_amount, s.payment_mode,
                   u.name AS cashier_name
            FROM sales s
            JOIN users u ON s.cashier_id = u.user_id
            WHERE s.patient_user_id = ?
            ORDER BY s.sale_date DESC
        `, [req.user.id]);
        res.json(sales);
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// Process a new sale (multi-item, with DB transaction)
router.post('/', auth, async (req, res) => {
    const { patient_user_id, payment_mode, items } = req.body;
    if (!items || items.length === 0) {
        return res.status(400).json({ message: 'No items in cart' });
    }

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        let total_amount = 0;
        const saleItemsData = [];

        for (let item of items) {
            const [meds] = await connection.query('SELECT stock, price FROM medicines WHERE medicine_id = ? FOR UPDATE', [item.medicine_id]);
            if (meds.length === 0) throw new Error(`Medicine not found`);
            if (meds[0].stock < item.quantity) throw new Error(`Insufficient stock for: ${item.name || 'medicine'}`);
            const itemTotal = parseFloat(meds[0].price) * item.quantity;
            total_amount += itemTotal;
            saleItemsData.push({ ...item, price: meds[0].price, total: itemTotal });
        }

        // Insert sale record — patient_user_id can be NULL (walk-in)
        const [saleResult] = await connection.query(
            'INSERT INTO sales (patient_user_id, cashier_id, total_amount, payment_mode) VALUES (?, ?, ?, ?)',
            [patient_user_id || null, req.user.id, total_amount, payment_mode || 'Cash']
        );
        const saleId = saleResult.insertId;

        for (let item of saleItemsData) {
            await connection.query(
                'INSERT INTO sale_items (sale_id, medicine_id, quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?)',
                [saleId, item.medicine_id, item.quantity, item.price, item.total]
            );
            // Deduct stock manually (trigger handles this, but let's ensure)
        }

        await connection.commit();
        res.json({ saleId, total: total_amount, message: 'Sale completed successfully' });
    } catch (err) {
        await connection.rollback();
        console.error(err);
        res.status(400).json({ message: err.message });
    } finally {
        connection.release();
    }
});

module.exports = router;
