import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import jsPDF from 'jspdf';
import { useToast } from '../context/ToastContext';
import { AuthContext } from '../context/AuthContext';

const PatientShop = () => {
    const { user } = useContext(AuthContext);
    const [medicines, setMedicines] = useState([]);
    const [cart, setCart] = useState([]);
    const [paymentMode, setPaymentMode] = useState('Cash');
    const [activeTab, setActiveTab] = useState('shop');
    const [myBills, setMyBills] = useState([]);
    const [loading, setLoading] = useState(true);
    const { showToast } = useToast();

    useEffect(() => { fetchMedicines(); }, []);
    useEffect(() => { if (activeTab === 'bills') fetchMyBills(); }, [activeTab]);

    const fetchMedicines = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/medicines');
            setMedicines(res.data.filter(m => m.stock > 0 && m.status_badge !== 'Expired'));
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    const fetchMyBills = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/sales/my');
            setMyBills(res.data);
        } catch (err) { console.error(err); }
    };

    const addToCart = (med) => {
        const existing = cart.find(c => c.medicine_id === med.medicine_id);
        if (existing) {
            if (existing.quantity >= med.stock) { showToast('No more stock available', 'error'); return; }
            setCart(cart.map(c => c.medicine_id === med.medicine_id ? { ...c, quantity: c.quantity + 1 } : c));
        } else {
            setCart([...cart, { ...med, quantity: 1, unit_price: parseFloat(med.price) }]);
        }
    };

    const removeFromCart = (id) => setCart(cart.filter(c => c.medicine_id !== id));
    const updateQty = (id, qty) => {
        if (qty < 1) { removeFromCart(id); return; }
        setCart(cart.map(c => c.medicine_id === id ? { ...c, quantity: parseInt(qty) } : c));
    };

    const total = cart.reduce((acc, c) => acc + c.quantity * c.unit_price, 0);

    const generateReceipt = (saleId) => {
        const doc = new jsPDF();
        const now = new Date();
        doc.setFontSize(20); doc.setTextColor(16, 185, 129);
        doc.text('PharmaCare', 20, 25);
        doc.setFontSize(10); doc.setTextColor(100);
        doc.text('Patient Purchase Receipt', 20, 32);
        doc.line(20, 37, 190, 37);
        doc.setFontSize(11); doc.setTextColor(0);
        doc.text(`Patient: ${user?.name}`, 20, 46);
        doc.text(`Date: ${now.toLocaleDateString()} ${now.toLocaleTimeString()}`, 20, 54);
        doc.text(`Payment: ${paymentMode}`, 20, 62);
        if (saleId) doc.text(`Receipt #${saleId}`, 20, 70);
        doc.line(20, 75, 190, 75);
        doc.setTextColor(80);
        doc.text('Medicine', 20, 83); doc.text('Qty', 110, 83); doc.text('Price', 135, 83); doc.text('Total', 168, 83);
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
        doc.text(`Total Paid: $${total.toFixed(2)}`, 125, y + 12);
        doc.save(`receipt_${now.getTime()}.pdf`);
    };

    const handleCheckout = async () => {
        if (cart.length === 0) { showToast('Your cart is empty', 'error'); return; }
        try {
            const res = await axios.post('http://localhost:5000/api/sales', {
                patient_user_id: user?.id,
                items: cart.map(c => ({ medicine_id: c.medicine_id, quantity: c.quantity, name: c.name })),
                payment_mode: paymentMode
            });
            showToast('Purchase successful! Downloading receipt...', 'success');
            generateReceipt(res.data?.saleId);
            setCart([]);
            fetchMedicines();
        } catch (err) {
            showToast(err.response?.data?.message || 'Payment failed', 'error');
        }
    };

    if (loading) return <div>Loading medicines...</div>;

    return (
        <div>
            <h2 style={{marginBottom: '1.5rem'}}>My Medicine Store</h2>

            {/* Tabs */}
            <div style={{display:'flex', borderBottom:'2px solid var(--border)', marginBottom:'1.5rem'}}>
                {[{key:'shop', label:'🛍 Shop Medicines'}, {key:'bills', label:'🧾 My Bills'}].map(tab => (
                    <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{padding:'0.6rem 1.5rem', border:'none', background:'none', fontWeight:600, cursor:'pointer', color: activeTab === tab.key ? 'var(--primary)' : 'var(--gray)', borderBottom: activeTab === tab.key ? '2px solid var(--primary)' : 'none', marginBottom:'-2px'}}>
                        {tab.label}
                    </button>
                ))}
            </div>

            {activeTab === 'shop' && (
                <div style={{display:'grid', gridTemplateColumns:'1fr 350px', gap:'1.5rem', alignItems:'start'}}>
                    {/* Medicine Grid */}
                    <div>
                        <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(200px,1fr))', gap:'1rem'}}>
                            {medicines.map(med => (
                                <div key={med.medicine_id} className="card" style={{padding:'1rem', display:'flex', flexDirection:'column', justifyContent:'space-between'}}>
                                    <div>
                                        <div style={{background:'#d1fae5', width:'3rem', height:'3rem', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1.5rem', marginBottom:'0.75rem'}}>💊</div>
                                        <div style={{fontWeight:600, marginBottom:'0.25rem'}}>{med.name}</div>
                                        <div style={{fontSize:'0.8rem', color:'var(--gray)', marginBottom:'0.25rem'}}>{med.brand} · {med.category}</div>
                                        <div style={{fontSize:'0.8rem', color:'var(--gray)'}}>Stock: {med.stock}</div>
                                    </div>
                                    <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginTop:'1rem'}}>
                                        <span style={{fontWeight:700, fontSize:'1.1rem', color:'var(--primary)'}}>${parseFloat(med.price).toFixed(2)}</span>
                                        <button className="btn btn-primary" style={{padding:'0.3rem 0.75rem'}} onClick={() => addToCart(med)}>+ Add</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Cart Sidebar */}
                    <div className="card" style={{position:'sticky', top:'1rem'}}>
                        <h4 style={{marginBottom:'1rem', borderBottom:'1px solid var(--border)', paddingBottom:'0.75rem'}}>🛒 Your Cart</h4>
                        {cart.length === 0 ? (
                            <div style={{textAlign:'center', color:'var(--gray)', padding:'2rem 0'}}>
                                <div style={{fontSize:'2.5rem', marginBottom:'0.5rem'}}>🛒</div>
                                <p>Cart is empty</p>
                            </div>
                        ) : (
                            <>
                                {cart.map(c => (
                                    <div key={c.medicine_id} style={{display:'flex', justifyContent:'space-between', alignItems:'center', padding:'0.5rem 0', borderBottom:'1px solid var(--border)'}}>
                                        <div style={{flex:1}}>
                                            <div style={{fontWeight:500, fontSize:'0.875rem'}}>{c.name}</div>
                                            <div style={{fontSize:'0.75rem', color:'var(--gray)'}}>@${c.unit_price.toFixed(2)}</div>
                                        </div>
                                        <div style={{display:'flex', alignItems:'center', gap:'0.5rem'}}>
                                            <button style={{border:'1px solid var(--border)', background:'#f3f4f6', width:'1.5rem', height:'1.5rem', borderRadius:'4px', cursor:'pointer'}} onClick={() => updateQty(c.medicine_id, c.quantity - 1)}>−</button>
                                            <span style={{minWidth:'1.5rem', textAlign:'center'}}>{c.quantity}</span>
                                            <button style={{border:'1px solid var(--border)', background:'#f3f4f6', width:'1.5rem', height:'1.5rem', borderRadius:'4px', cursor:'pointer'}} onClick={() => updateQty(c.medicine_id, c.quantity + 1)}>+</button>
                                            <button style={{border:'none', background:'none', color:'var(--danger)', cursor:'pointer'}} onClick={() => removeFromCart(c.medicine_id)}>✕</button>
                                        </div>
                                    </div>
                                ))}
                                <div style={{marginTop:'1rem'}}>
                                    <div className="input-group" style={{marginBottom:'0.75rem'}}>
                                        <label style={{fontSize:'0.875rem'}}>Payment Mode</label>
                                        <select className="form-control" value={paymentMode} onChange={e => setPaymentMode(e.target.value)}>
                                            <option>Cash</option><option>Card</option><option>UPI</option>
                                        </select>
                                    </div>
                                    <div style={{display:'flex', justifyContent:'space-between', fontWeight:700, fontSize:'1.1rem', color:'var(--primary)', marginBottom:'1rem'}}>
                                        <span>Total:</span><span>${total.toFixed(2)}</span>
                                    </div>
                                    <button className="btn btn-primary" style={{width:'100%', padding:'0.75rem'}} onClick={handleCheckout}>
                                        ✔ Pay & Checkout
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}

            {activeTab === 'bills' && (
                <div className="card">
                    <h4 style={{marginBottom:'1rem'}}>My Purchase History</h4>
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr><th>#</th><th>Date & Time</th><th>Payment Mode</th><th>Total Amount</th></tr>
                            </thead>
                            <tbody>
                                {myBills.length > 0 ? myBills.map(b => (
                                    <tr key={b.sale_id}>
                                        <td>#{b.sale_id}</td>
                                        <td>{new Date(b.sale_date).toLocaleString()}</td>
                                        <td><span className="badge badge-success">{b.payment_mode}</span></td>
                                        <td style={{fontWeight:600, color:'var(--primary)'}}>${parseFloat(b.total_amount).toFixed(2)}</td>
                                    </tr>
                                )) : (
                                    <tr><td colSpan="4" style={{textAlign:'center', color:'var(--gray)', padding:'2rem'}}>No purchases yet</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PatientShop;
