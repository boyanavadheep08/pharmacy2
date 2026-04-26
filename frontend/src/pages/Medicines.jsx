import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useToast } from '../context/ToastContext';

const Medicines = () => {
    const [medicines, setMedicines] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState({
        name: '', brand: '', category: '', price: '', stock: '', expiry_date: ''
    });

    const { showToast } = useToast();

    useEffect(() => {
        fetchMedicines();
    }, []);

    const fetchMedicines = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/medicines');
            setMedicines(res.data);
            setLoading(false);
        } catch (error) {
            console.error('Error fetching medicines', error);
            showToast('Failed to load inventory', 'error');
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingId) {
                await axios.put(`http://localhost:5000/api/medicines/${editingId}`, formData);
                showToast('Medicine updated successfully', 'success');
            } else {
                await axios.post('http://localhost:5000/api/medicines', formData);
                showToast('Medicine added successfully', 'success');
            }
            setShowModal(false);
            setEditingId(null);
            setFormData({ name: '', brand: '', category: '', price: '', stock: '', expiry_date: '' });
            fetchMedicines();
        } catch (err) {
            showToast(err.response?.data?.message || 'Error saving medicine', 'error');
        }
    };

    const handleEdit = (med) => {
        setEditingId(med.medicine_id);
        setFormData({
            name: med.name,
            brand: med.brand,
            category: med.category,
            price: med.price,
            stock: med.stock,
            expiry_date: med.expiry_date ? med.expiry_date.split('T')[0] : ''
        });
        setShowModal(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this medicine?')) {
            try {
                await axios.delete(`http://localhost:5000/api/medicines/${id}`);
                showToast('Medicine deleted', 'success');
                fetchMedicines();
            } catch (err) {
                showToast(err.response?.data?.message || 'Error deleting medicine', 'error');
            }
        }
    };

    const getBadgeClass = (status) => {
        switch(status) {
            case 'In Stock': return 'badge badge-success';
            case 'Low Stock': return 'badge badge-warning';
            case 'Expired': return 'badge badge-danger';
            default: return 'badge';
        }
    };

    const filteredMedicines = medicines.filter(m => 
        m.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        m.brand.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (loading) return <div>Loading inventory...</div>;

    return (
        <div>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem'}}>
                <h2 style={{color: 'var(--dark)'}}>Medicine Inventory</h2>
                <button className="btn btn-primary" onClick={() => {
                    setEditingId(null);
                    setFormData({ name: '', brand: '', category: '', price: '', stock: '', expiry_date: '' });
                    setShowModal(true);
                }}>+ Add Medicine</button>
            </div>

            <div className="card">
                <div style={{marginBottom: '1rem'}}>
                    <input 
                        type="text" 
                        placeholder="Search by name or brand..." 
                        className="form-control"
                        style={{maxWidth: '300px'}}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Brand</th>
                                <th>Category</th>
                                <th>Price</th>
                                <th>Stock</th>
                                <th>Expiry Date</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredMedicines.map(med => (
                                <tr key={med.medicine_id} style={{
                                    backgroundColor: med.status_badge === 'Expired' ? '#fef2f2' : med.status_badge === 'Low Stock' ? '#fffbeb' : 'inherit'
                                }}>
                                    <td style={{fontWeight: 500}}>{med.name}</td>
                                    <td>{med.brand}</td>
                                    <td>{med.category}</td>
                                    <td>${med.price}</td>
                                    <td>{med.stock}</td>
                                    <td>{med.expiry_date ? new Date(med.expiry_date).toLocaleDateString() : 'N/A'}</td>
                                    <td><span className={getBadgeClass(med.status_badge)}>{med.status_badge}</span></td>
                                    <td>
                                        <button className="btn" style={{padding: '0.25rem 0.5rem', marginRight: '0.5rem', background: '#e5e7eb'}} onClick={() => handleEdit(med)}>Edit</button>
                                        <button className="btn" style={{padding: '0.25rem 0.5rem', background: '#fee2e2', color: '#991b1b'}} onClick={() => handleDelete(med.medicine_id)}>Delete</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {showModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h3 className="modal-title">{editingId ? 'Edit' : 'Add'} Medicine</h3>
                            <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem'}}>
                                <div className="input-group">
                                    <label>Name</label>
                                    <input type="text" className="form-control" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                                </div>
                                <div className="input-group">
                                    <label>Brand</label>
                                    <input type="text" className="form-control" required value={formData.brand} onChange={e => setFormData({...formData, brand: e.target.value})} />
                                </div>
                            </div>
                            <div className="input-group">
                                <label>Category</label>
                                <input type="text" className="form-control" required value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} />
                            </div>
                            <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem'}}>
                                <div className="input-group">
                                    <label>Price</label>
                                    <input type="number" step="0.01" min="0" className="form-control" required value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} />
                                </div>
                                <div className="input-group">
                                    <label>Stock</label>
                                    <input type="number" min="0" className="form-control" required value={formData.stock} onChange={e => setFormData({...formData, stock: e.target.value})} />
                                </div>
                            </div>
                            <div className="input-group">
                                <label>Expiry Date</label>
                                <input type="date" className="form-control" required value={formData.expiry_date} onChange={e => setFormData({...formData, expiry_date: e.target.value})} />
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn" style={{background: '#e5e7eb'}} onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary">{editingId ? 'Save Changes' : 'Add Medicine'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Medicines;
