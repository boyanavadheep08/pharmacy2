const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

// Get all purchase orders
router.get('/', auth, async (req, res) => {
    try {
        // If supplier, only return their orders
        let query = `
            SELECT o.order_id, o.order_date, o.status, s.name as supplier_name, u.name as pharmacist_name
            FROM purchase_orders o
            JOIN suppliers s ON o.supplier_id = s.supplier_id
            JOIN users u ON o.pharmacist_id = u.user_id
        `;
        let params = [];

        if (req.user.role === 'Supplier') {
            query += ' WHERE s.user_id = ?';
            params.push(req.user.id);
        }

        query += ' ORDER BY o.order_date DESC';
        const [orders] = await pool.query(query, params);
        res.json(orders);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// Create Purchase Order (Pharmacist)
router.post('/', auth, async (req, res) => {
    const { supplier_id, medicines } = req.body;
    // medicines: [{ medicine_id, quantity, unit_cost }]
    
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        let total = 0;
        for (let med of medicines) {
            total += (med.quantity * med.unit_cost);
        }

        const [oResult] = await connection.query(
            'INSERT INTO purchase_orders (supplier_id, pharmacist_id, total_amount) VALUES (?, ?, ?)',
            [supplier_id, req.user.id, total]
        );
        const orderId = oResult.insertId;

        for (let med of medicines) {
            await connection.query(
                'INSERT INTO order_items (order_id, medicine_id, quantity, unit_cost) VALUES (?, ?, ?, ?)',
                [orderId, med.medicine_id, med.quantity, med.unit_cost]
            );
        }

        await connection.commit();
        res.json({ message: 'Order created' });
    } catch (err) {
        await connection.rollback();
        res.status(400).json({ message: err.message });
    } finally {
        connection.release();
    }
});

// Mark Delivered (Supplier or Pharmacist)
router.put('/:id/deliver', auth, async (req, res) => {
    try {
        // The trg_after_po_delivery will automatically update the medicine stock
        await pool.query("UPDATE purchase_orders SET status = 'Delivered' WHERE order_id = ?", [req.params.id]);
        res.json({ message: 'Order marked as delivered and stock updated' });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
