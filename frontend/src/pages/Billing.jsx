import React, { useState, useEffect } from 'react';
import axios from 'axios';
import jsPDF from 'jspdf';
import { useToast } from '../context/ToastContext';

const Billing = () => {
    const [patients, setPatients] = useState([]);
    const [medicines, setMedicines] = useState([]);
    const [patientId, setPatientId] = useState('');
    const [cart, setCart] = useState([]);
    const [paymentMode, setPaymentMode] = useState('Cash');
    const [selectedMed, setSelectedMed] = useState('');
    const [qty, setQty] = useState(1);
    
    const { showToast } = useToast();

    useEffect(() => {
        fetchDropdowns();
    }, []);

    const fetchDropdowns = async () => {
        try {
            const [patRes, medRes] = await Promise.all([
                axios.get('http://localhost:5000/api/patients'),
                axios.get('http://localhost:5000/api/medicines')
            ]);
            setPatients(patRes.data);
            setMedicines(medRes.data);
        } catch (err) {
            console.error('Error fetching dropdowns', err);
        }
    };

    const addToCart = () => {
        if (!selectedMed || qty <= 0) return;
        const med = medicines.find(m => m.medicine_id == selectedMed);
        if (!med) return;

        // Check if already in cart
        const existing = cart.find(c => c.medicine_id == selectedMed);
        if (existing) {
            setCart(cart.map(c => c.medicine_id == selectedMed ? { ...c, quantity: c.quantity + parseInt(qty) } : c));
        } else {
            setCart([...cart, { medicine_id: med.medicine_id, name: med.name, quantity: parseInt(qty), unit_price: med.price }]);
        }
        setSelectedMed('');
        setQty(1);
    };

    const removeFromCart = (id) => {
        setCart(cart.filter(c => c.medicine_id !== id));
    };

    const total = cart.reduce((acc, curr) => acc + (curr.quantity * curr.unit_price), 0);

    const handleCheckout = async () => {
        if (cart.length === 0) {
            showToast('Cart is empty', 'error');
            return;
        }
        try {
            await axios.post('http://localhost:5000/api/sales', {
                patient_id: patientId || null,
                items: cart,
                payment_mode: paymentMode
            });
            showToast('Sale completed successfully!', 'success');
            handlePrint(); // Auto print invoice
            setCart([]);
            setPatientId('');
        } catch (err) {
            showToast(err.response?.data?.message || 'Error processing sale', 'error');
        }
    };

    const handlePrint = () => {
        if (cart.length === 0) return;
        const doc = new jsPDF();
        doc.setFontSize(20);
        doc.text("PharmaCare Invoice", 20, 20);
        
        const patName = patients.find(p => p.patient_id == patientId)?.name || 'Walk-in';
        doc.setFontSize(12);
        doc.text(`Patient: ${patName}`, 20, 40);
        doc.text(`Payment Mode: ${paymentMode}`, 20, 50);
        doc.text(`Date: ${new Date().toLocaleDateString()}`, 20, 60);
        
        let y = 80;
        doc.text("Item", 20, y);
        doc.text("Qty", 100, y);
        doc.text("Price", 140, y);
        doc.text("Total", 170, y);
        y += 10;

        cart.forEach(m => {
            doc.text(m.name, 20, y);
            doc.text(m.quantity.toString(), 100, y);
            doc.text(`$${m.unit_price.toFixed(2)}`, 140, y);
            doc.text(`$${(m.quantity * m.unit_price).toFixed(2)}`, 170, y);
            y += 10;
        });

        y += 10;
        doc.setFontSize(14);
        doc.text(`Total Amount: $${total.toFixed(2)}`, 130, y);

        doc.save("invoice.pdf");
    };

    return (
        <div>
            <h2 style={{marginBottom: '1.5rem', color: 'var(--dark)'}}>Billing & Sales</h2>
            <div className="card" style={{maxWidth: '800px'}}>
                <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem'}}>
                    <div>
                        <h4 style={{marginBottom: '1rem'}}>Sale Details</h4>
                        <div className="input-group">
                            <label>Patient (Optional)</label>
                            <select className="form-control" value={patientId} onChange={e => setPatientId(e.target.value)}>
                                <option value="">Walk-in Customer</option>
                                {patients.map(p => (
                                    <option key={p.patient_id} value={p.patient_id}>{p.name} ({p.phone})</option>
                                ))}
                            </select>
                        </div>

                        <div className="input-group">
                            <label>Payment Mode</label>
                            <select className="form-control" value={paymentMode} onChange={e => setPaymentMode(e.target.value)}>
                                <option>Cash</option>
                                <option>Card</option>
                                <option>UPI</option>
                            </select>
                        </div>

                        <div style={{marginTop: '2rem', padding: '1rem', background: 'var(--light-gray)', borderRadius: '0.5rem'}}>
                            <h4 style={{marginBottom: '1rem'}}>Add to Cart</h4>
                            <div className="input-group">
                                <label>Medicine</label>
                                <select className="form-control" value={selectedMed} onChange={e => setSelectedMed(e.target.value)}>
                                    <option value="">Select Medicine...</option>
                                    {medicines.filter(m => m.stock > 0 && m.status_badge !== 'Expired').map(m => (
                                        <option key={m.medicine_id} value={m.medicine_id}>{m.name} - ${m.price} ({m.stock} in stock)</option>
                                    ))}
                                </select>
                            </div>
                            <div style={{display: 'flex', gap: '1rem', alignItems: 'flex-end'}}>
                                <div className="input-group" style={{marginBottom: 0, flex: 1}}>
                                    <label>Quantity</label>
                                    <input type="number" min="1" className="form-control" value={qty} onChange={e => setQty(e.target.value)} />
                                </div>
                                <button className="btn btn-primary" onClick={addToCart}>Add</button>
                            </div>
                        </div>
                    </div>

                    <div>
                        <h4 style={{marginBottom: '1rem'}}>Shopping Cart</h4>
                        {cart.length === 0 ? (
                            <p style={{color: 'var(--gray)', fontStyle: 'italic'}}>Cart is empty.</p>
                        ) : (
                            <>
                                <div style={{maxHeight: '300px', overflowY: 'auto', marginBottom: '1rem'}}>
                                    <table style={{fontSize: '0.875rem'}}>
                                        <thead>
                                            <tr>
                                                <th>Item</th>
                                                <th>Qty</th>
                                                <th>Total</th>
                                                <th></th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {cart.map((c, i) => (
                                                <tr key={i}>
                                                    <td>{c.name}</td>
                                                    <td>{c.quantity}</td>
                                                    <td>${(c.quantity * c.unit_price).toFixed(2)}</td>
                                                    <td>
                                                        <button style={{border: 'none', background: 'none', color: 'var(--danger)', cursor: 'pointer'}} onClick={() => removeFromCart(c.medicine_id)}>✕</button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                <div style={{textAlign: 'right', marginTop: '1rem', fontSize: '1.25rem', fontWeight: 'bold', borderTop: '1px solid var(--border)', paddingTop: '1rem'}}>
                                    Grand Total: ${total.toFixed(2)}
                                </div>
                                <div style={{display: 'flex', gap: '1rem', marginTop: '1.5rem'}}>
                                    <button className="btn" style={{backgroundColor: '#e5e7eb', flex: 1}} onClick={handlePrint} disabled={cart.length === 0}>Print Invoice</button>
                                    <button className="btn btn-primary" style={{flex: 1}} onClick={handleCheckout} disabled={cart.length === 0}>Confirm Sale</button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Billing;
