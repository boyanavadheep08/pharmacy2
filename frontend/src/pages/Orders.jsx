import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { useToast } from '../context/ToastContext';
import { AuthContext } from '../context/AuthContext';

const Orders = () => {
    const { user } = useContext(AuthContext);
    const [orders, setOrders] = useState([]);
    const [suppliers, setSuppliers] = useState([]);
    const [medicines, setMedicines] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    
    // Order Form State
    const [supplierId, setSupplierId] = useState('');
    const [orderItems, setOrderItems] = useState([{ medicine_id: '', quantity: 1, unit_cost: 0 }]);
    
    const { showToast } = useToast();

    useEffect(() => {
        fetchOrders();
        fetchDropdowns();
    }, []);

    const fetchOrders = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/orders');
            setOrders(res.data);
            setLoading(false);
        } catch (error) {
            showToast('Error fetching orders', 'error');
            setLoading(false);
        }
    };

    const fetchDropdowns = async () => {
        try {
            const [supRes, medRes] = await Promise.all([
                axios.get('http://localhost:5000/api/users'), 
                axios.get('http://localhost:5000/api/medicines')
            ]);
            setSuppliers(supRes.data.filter(u => u.role === 'Supplier'));
            setMedicines(medRes.data);
        } catch (err) {
            console.error('Error fetching dropdowns', err);
        }
    };

    const markDelivered = async (id) => {
        try {
            await axios.put(`http://localhost:5000/api/orders/${id}/deliver`);
            showToast('Order delivered & stock updated!', 'success');
            fetchOrders();
        } catch (error) {
            showToast('Error updating order', 'error');
        }
    };

    const handleAddItem = () => {
        setOrderItems([...orderItems, { medicine_id: '', quantity: 1, unit_cost: 0 }]);
    };

    const handleItemChange = (index, field, value) => {
        const newItems = [...orderItems];
        newItems[index][field] = value;
        setOrderItems(newItems);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await axios.post('http://localhost:5000/api/orders', {
                supplier_id: supplierId,
                medicines: orderItems
            });
            showToast('Purchase order created!', 'success');
            setShowModal(false);
            setOrderItems([{ medicine_id: '', quantity: 1, unit_cost: 0 }]);
            fetchOrders();
        } catch (err) {
            showToast(err.response?.data?.message || 'Error creating order', 'error');
        }
    };

    if (loading) return <div>Loading orders...</div>;

    const canOrder = user?.role === 'Admin' || user?.role === 'Pharmacist';

    return (
        <div>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem'}}>
                <h2 style={{color: 'var(--dark)'}}>Purchase Orders</h2>
                {canOrder && (
                    <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Order</button>
                )}
            </div>

            <div className="card">
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Order Date</th>
                                <th>Supplier</th>
                                <th>Pharmacist</th>
                                <th>Status</th>
                                {canOrder && <th>Actions</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {orders.length > 0 ? orders.map(o => (
                                <tr key={o.order_id}>
                                    <td>{new Date(o.order_date).toLocaleDateString()}</td>
                                    <td style={{fontWeight: 500}}>{o.supplier_name}</td>
                                    <td>{o.pharmacist_name}</td>
                                    <td>
                                        <span className={`badge ${o.status === 'Delivered' ? 'badge-success' : 'badge-warning'}`}>
                                            {o.status}
                                        </span>
                                    </td>
                                    {canOrder && (
                                        <td>
                                            {o.status === 'Pending' && (
                                                <button 
                                                    className="btn btn-primary" 
                                                    style={{padding: '0.25rem 0.5rem'}}
                                                    onClick={() => markDelivered(o.order_id)}
                                                >
                                                    Mark Delivered
                                                </button>
                                            )}
                                        </td>
                                    )}
                                </tr>
                            )) : (
                                <tr><td colSpan={canOrder ? "5" : "4"} style={{textAlign: 'center'}}>No purchase orders found</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {showModal && (
                <div className="modal-overlay">
                    <div className="modal-content" style={{maxWidth: '600px'}}>
                        <div className="modal-header">
                            <h3 className="modal-title">Create Purchase Order</h3>
                            <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="input-group">
                                <label>Supplier (User ID)</label>
                                <select className="form-control" required value={supplierId} onChange={e => setSupplierId(e.target.value)}>
                                    <option value="">Select Supplier...</option>
                                    {suppliers.map(s => (
                                        <option key={s.user_id} value={s.user_id}>{s.name} ({s.email})</option>
                                    ))}
                                </select>
                            </div>
                            
                            <div style={{marginBottom: '1rem'}}>
                                <label style={{fontWeight: 600}}>Order Items</label>
                                {orderItems.map((item, index) => (
                                    <div key={index} style={{display: 'flex', gap: '0.5rem', marginBottom: '0.5rem', alignItems: 'center'}}>
                                        <select className="form-control" required style={{flex: 2}} value={item.medicine_id} onChange={e => handleItemChange(index, 'medicine_id', e.target.value)}>
                                            <option value="">Select Medicine...</option>
                                            {medicines.map(m => (
                                                <option key={m.medicine_id} value={m.medicine_id}>{m.name}</option>
                                            ))}
                                        </select>
                                        <input type="number" min="1" className="form-control" placeholder="Qty" required style={{flex: 1}} value={item.quantity} onChange={e => handleItemChange(index, 'quantity', e.target.value)} />
                                        <input type="number" step="0.01" min="0" className="form-control" placeholder="Unit Cost" required style={{flex: 1}} value={item.unit_cost} onChange={e => handleItemChange(index, 'unit_cost', e.target.value)} />
                                    </div>
                                ))}
                                <button type="button" className="btn" style={{padding: '0.25rem 0.5rem', background: '#e5e7eb', fontSize: '0.875rem'}} onClick={handleAddItem}>+ Add Item</button>
                            </div>

                            <div className="modal-actions">
                                <button type="button" className="btn" style={{background: '#e5e7eb'}} onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary">Generate PO</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Orders;
