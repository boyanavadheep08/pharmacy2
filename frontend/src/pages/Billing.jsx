import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import jsPDF from 'jspdf';
import { useToast } from '../context/ToastContext';
import { AuthContext } from '../context/AuthContext';

const Billing = () => {
    const { user } = useContext(AuthContext);
    const [patients, setPatients] = useState([]);
    const [medicines, setMedicines] = useState([]);
    const [patientUserId, setPatientUserId] = useState('');
    const [cart, setCart] = useState([]);
    const [paymentMode, setPaymentMode] = useState('Cash');
    const [selectedMed, setSelectedMed] = useState('');
    const [qty, setQty] = useState(1);
    const [activeTab, setActiveTab] = useState('billing');
    const [salesHistory, setSalesHistory] = useState([]);
    const { showToast } = useToast();

    useEffect(() => { fetchDropdowns(); }, []);
    useEffect(() => { if (activeTab === 'history') fetchHistory(); }, [activeTab]);

    const fetchDropdowns = async () => {
        try {
            const [patRes, medRes] = await Promise.all([
                axios.get('http://localhost:5000/api/users'),
                axios.get('http://localhost:5000/api/medicines')
            ]);
            setPatients(patRes.data.filter(u => u.role === 'Patient'));
            setMedicines(medRes.data);
        } catch (err) { console.error(err); }
    };

    const fetchHistory = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/sales');
            setSalesHistory(res.data);
        } catch (err) { console.error(err); }
    };

    const addToCart = () => {
        if (!selectedMed || qty <= 0) return;
        const med = medicines.find(m => m.medicine_id == selectedMed);
        if (!med) return;
        const existing = cart.find(c => c.medicine_id == selectedMed);
        if (existing) {
            setCart(cart.map(c => c.medicine_id == selectedMed ? { ...c, quantity: c.quantity + parseInt(qty) } : c));
        } else {
            setCart([...cart, { medicine_id: med.medicine_id, name: med.name, quantity: parseInt(qty), unit_price: parseFloat(med.price) }]);
        }
        setSelectedMed(''); setQty(1);
    };

    const removeFromCart = (id) => setCart(cart.filter(c => c.medicine_id !== id));
    const total = cart.reduce((acc, curr) => acc + (curr.quantity * curr.unit_price), 0);

    const generateInvoicePDF = () => {
        const doc = new jsPDF();
        const patName = patients.find(p => p.user_id == patientUserId)?.name || 'Walk-in Customer';
        const now = new Date();
        doc.setFontSize(22); doc.setTextColor(16, 185, 129);
        doc.text('PharmaCare', 20, 25);
        doc.setFontSize(10); doc.setTextColor(100);
        doc.text('Pharmacy Management System', 20, 32);
        doc.line(20, 37, 190, 37);
        doc.setFontSize(11); doc.setTextColor(0);
        doc.text(`Date: ${now.toLocaleDateString()} ${now.toLocaleTimeString()}`, 20, 46);
        doc.text(`Patient: ${patName}`, 20, 54);
        doc.text(`Payment: ${paymentMode}`, 20, 62);
        doc.text(`Served By: ${user?.name || 'Admin'}`, 20, 70);
        doc.line(20, 75, 190, 75);
        doc.setFontSize(11); doc.setTextColor(80);
        doc.text('Medicine', 20, 83); doc.text('Qty', 110, 83); doc.text('Unit', 135, 83); doc.text('Total', 168, 83);
        doc.line(20, 87, 190, 87);
        let y = 95; doc.setTextColor(0);
        cart.forEach(m => {
            doc.text(m.name, 20, y);
            doc.text(String(m.quantity), 110, y);
            doc.text(`$${m.unit_price.toFixed(2)}`, 135, y);
            doc.text(`$${(m.quantity * m.unit_price).toFixed(2)}`, 168, y);
            y += 9;
        });
        doc.line(20, y + 2, 190, y + 2);
        doc.setFontSize(13); doc.setTextColor(16, 185, 129);
        doc.text(`Grand Total: $${total.toFixed(2)}`, 125, y + 12);
        doc.setFontSize(9); doc.setTextColor(150);
        doc.text('Thank you for choosing PharmaCare!', 65, y + 25);
        doc.save(`invoice_${now.getTime()}.pdf`);
    };

    const handleCheckout = async () => {
        if (cart.length === 0) { showToast('Cart is empty', 'error'); return; }
        try {
            await axios.post('http://localhost:5000/api/sales', {
                patient_user_id: patientUserId || null,
                items: cart,
                payment_mode: paymentMode
            });
            showToast('Sale recorded successfully!', 'success');
            generateInvoicePDF();
            setCart([]); setPatientUserId('');
        } catch (err) {
            showToast(err.response?.data?.message || 'Error processing sale', 'error');
        }
    };

    return (
        <div>
            <h2 style={{marginBottom: '1.5rem', color: 'var(--dark)'}}>Billing & Sales</h2>
            <div style={{display: 'flex', borderBottom: '2px solid var(--border)', marginBottom: '1.5rem'}}>
                {['billing', 'history'].map(tab => (
                    <button key={tab} onClick={() => setActiveTab(tab)} style={{padding: '0.6rem 1.5rem', border: 'none', background: 'none', fontWeight: 600, cursor: 'pointer', color: activeTab === tab ? 'var(--primary)' : 'var(--gray)', borderBottom: activeTab === tab ? '2px solid var(--primary)' : 'none', marginBottom: '-2px', textTransform: 'capitalize'}}>
                        {tab === 'billing' ? 'New Sale' : 'Payment History'}
                    </button>
                ))}
            </div>

            {activeTab === 'billing' && (
                <div className="card" style={{maxWidth: '900px'}}>
                    <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem'}}>
                        <div>
                            <h4 style={{marginBottom: '1rem'}}>Sale Details</h4>
                            <div className="input-group">
                                <label>Patient (Optional)</label>
                                <select className="form-control" value={patientUserId} onChange={e => setPatientUserId(e.target.value)}>
                                    <option value="">Walk-in Customer</option>
                                    {patients.map(p => <option key={p.user_id} value={p.user_id}>{p.name} — {p.email}</option>)}
                                </select>
                            </div>
                            <div className="input-group">
                                <label>Payment Mode</label>
                                <select className="form-control" value={paymentMode} onChange={e => setPaymentMode(e.target.value)}>
                                    <option>Cash</option><option>Card</option><option>UPI</option>
                                </select>
                            </div>
                            <div style={{marginTop: '1.5rem', padding: '1rem', background: '#f8fafc', borderRadius: '0.5rem', border: '1px solid var(--border)'}}>
                                <h4 style={{marginBottom: '1rem'}}>Add Medicine</h4>
                                <div className="input-group">
                                    <label>Medicine</label>
                                    <select className="form-control" value={selectedMed} onChange={e => setSelectedMed(e.target.value)}>
                                        <option value="">Select Medicine...</option>
                                        {medicines.filter(m => m.stock > 0 && m.status_badge !== 'Expired').map(m => (
                                            <option key={m.medicine_id} value={m.medicine_id}>{m.name} — ${parseFloat(m.price).toFixed(2)} ({m.stock} left)</option>
                                        ))}
                                    </select>
                                </div>
                                <div style={{display: 'flex', gap: '0.75rem', alignItems: 'flex-end'}}>
                                    <div className="input-group" style={{marginBottom: 0, flex: 1}}>
                                        <label>Qty</label>
                                        <input type="number" min="1" className="form-control" value={qty} onChange={e => setQty(e.target.value)} />
                                    </div>
                                    <button className="btn btn-primary" onClick={addToCart}>+ Add</button>
                                </div>
                            </div>
                        </div>
                        <div>
                            <h4 style={{marginBottom: '1rem'}}>Cart</h4>
                            {cart.length === 0 ? (
                                <div style={{textAlign: 'center', padding: '3rem 1rem', color: 'var(--gray)', background: '#f8fafc', borderRadius: '0.5rem', border: '1px dashed var(--border)'}}>
                                    <div style={{fontSize: '2rem'}}>🛒</div>
                                    <p>Cart is empty</p>
                                </div>
                            ) : (
                                <>
                                    <div style={{maxHeight: '280px', overflowY: 'auto'}}>
                                        <table style={{fontSize: '0.875rem'}}>
                                            <thead><tr><th>Medicine</th><th>Qty</th><th>Price</th><th>Total</th><th></th></tr></thead>
                                            <tbody>
                                                {cart.map((c, i) => (
                                                    <tr key={i}>
                                                        <td>{c.name}</td>
                                                        <td>{c.quantity}</td>
                                                        <td>${c.unit_price.toFixed(2)}</td>
                                                        <td style={{fontWeight: 600}}>${(c.quantity * c.unit_price).toFixed(2)}</td>
                                                        <td><button style={{border:'none',background:'none',color:'var(--danger)',cursor:'pointer'}} onClick={() => removeFromCart(c.medicine_id)}>✕</button></td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                    <div style={{textAlign:'right', margin:'1rem 0', fontSize:'1.3rem', fontWeight:'bold', color:'var(--primary)', borderTop:'2px solid var(--border)', paddingTop:'0.75rem'}}>
                                        Total: ${total.toFixed(2)}
                                    </div>
                                    <div style={{display:'flex', gap:'0.75rem'}}>
                                        <button className="btn" style={{flex:1, background:'#e5e7eb'}} onClick={generateInvoicePDF}>🖨 Print Invoice</button>
                                        <button className="btn btn-primary" style={{flex:1}} onClick={handleCheckout}>✔ Confirm Sale</button>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'history' && (
                <div className="card">
                    <h4 style={{marginBottom: '1rem'}}>All Payment Records</h4>
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr><th>#</th><th>Date & Time</th><th>Patient</th><th>Served By</th><th>Mode</th><th>Total</th></tr>
                            </thead>
                            <tbody>
                                {salesHistory.length > 0 ? salesHistory.map(s => (
                                    <tr key={s.sale_id}>
                                        <td>#{s.sale_id}</td>
                                        <td>{new Date(s.sale_date).toLocaleString()}</td>
                                        <td>{s.patient_name || <span style={{color:'var(--gray)',fontStyle:'italic'}}>Walk-in</span>}</td>
                                        <td>{s.cashier_name}</td>
                                        <td><span className="badge badge-success">{s.payment_mode}</span></td>
                                        <td style={{fontWeight:600, color:'var(--primary)'}}>${parseFloat(s.total_amount).toFixed(2)}</td>
                                    </tr>
                                )) : (
                                    <tr><td colSpan="6" style={{textAlign:'center', color:'var(--gray)', padding:'2rem'}}>No sales records found</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Billing;
