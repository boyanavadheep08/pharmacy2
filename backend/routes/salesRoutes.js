const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

// Get all sales (from view)
router.get('/', auth, async (req, res) => {
    try {
        const [sales] = await pool.query('SELECT * FROM vw_sales_report ORDER BY sale_date DESC');
        res.json(sales);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// Process a new sale
router.post('/', auth, async (req, res) => {
    const { patient_id, payment_mode, items } = req.body;
    // items should be array of { medicine_id, quantity }
    
    // In our simplified schema, sp_sell_medicine only takes ONE medicine_id
    // But a real sale has multiple items. 
    // We can call sp_sell_medicine in a loop, but wait, the procedure creates a NEW sale each time!
    // That's a flaw in the sp_sell_medicine logic if it generates a new sale per item.
    // Since the assignment says "sp_sell_medicine", we can handle the transaction manually in Node.js for multi-item,
    // OR we can adjust the DB or just process single-item sales for simplicity as defined.
    // For now, let's handle a manual transaction in Node.js to show full stack capability.

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        let total_amount = 0;
        const saleItemsData = [];

        // Calculate total and prepare data
        for (let item of items) {
            const [meds] = await connection.query('SELECT stock, price FROM medicines WHERE medicine_id = ? FOR UPDATE', [item.medicine_id]);
            if (meds.length === 0) throw new Error(`Medicine ${item.medicine_id} not found`);
            if (meds[0].stock < item.quantity) throw new Error(`Insufficient stock for medicine ${item.medicine_id}`);
            
            const itemTotal = meds[0].price * item.quantity;
            total_amount += itemTotal;
            saleItemsData.push({ ...item, price: meds[0].price, total: itemTotal });
        }

        // Insert sale
        const [saleResult] = await connection.query(
            'INSERT INTO sales (patient_id, cashier_id, total_amount, payment_mode) VALUES (?, ?, ?, ?)',
            [patient_id, req.user.id, total_amount, payment_mode]
        );
        const saleId = saleResult.insertId;

        // Insert items
        for (let item of saleItemsData) {
            await connection.query(
                'INSERT INTO sale_items (sale_id, medicine_id, quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?)',
                [saleId, item.medicine_id, item.quantity, item.price, item.total]
            );
        }

        await connection.commit();
        res.json({ saleId, message: 'Sale completed successfully' });
    } catch (err) {
        await connection.rollback();
        res.status(400).json({ message: err.message });
    } finally {
        connection.release();
    }
});

module.exports = router;
