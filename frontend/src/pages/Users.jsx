import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useToast } from '../context/ToastContext';

const Users = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [formData, setFormData] = useState({ name: '', email: '', password: '', role: 'Pharmacist' });
    const { showToast } = useToast();

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/users');
            setUsers(res.data);
            setLoading(false);
        } catch (error) {
            console.error('Error fetching users', error);
            showToast('Failed to fetch users', 'error');
            setLoading(false);
        }
    };

    const toggleStatus = async (id, currentStatus) => {
        try {
            await axios.put(`http://localhost:5000/api/users/${id}/toggle-active`, { is_active: !currentStatus });
            fetchUsers();
            showToast(`User ${!currentStatus ? 'activated' : 'deactivated'}`, 'success');
        } catch (error) {
            showToast('Error updating status', 'error');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await axios.post('http://localhost:5000/api/auth/register', formData);
            showToast('User created successfully!', 'success');
            setShowModal(false);
            setFormData({ name: '', email: '', password: '', role: 'Pharmacist' });
            fetchUsers();
        } catch (err) {
            showToast(err.response?.data?.message || 'Error creating user', 'error');
        }
    };

    if (loading) return <div>Loading users...</div>;

    return (
        <div>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem'}}>
                <h2 style={{color: 'var(--dark)'}}>User Management</h2>
                <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add User</button>
            </div>

            <div className="card">
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Role</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.length > 0 ? users.map(u => (
                                <tr key={u.user_id}>
                                    <td style={{fontWeight: 500}}>{u.name}</td>
                                    <td>{u.email}</td>
                                    <td>{u.role}</td>
                                    <td>
                                        <span className={`badge ${u.is_active ? 'badge-success' : 'badge-danger'}`}>
                                            {u.is_active ? 'Active' : 'Deactivated'}
                                        </span>
                                    </td>
                                    <td>
                                        <button 
                                            className="btn" 
                                            style={{padding: '0.25rem 0.5rem', background: '#e5e7eb'}}
                                            onClick={() => toggleStatus(u.user_id, u.is_active)}
                                        >
                                            {u.is_active ? 'Deactivate' : 'Activate'}
                                        </button>
                                    </td>
                                </tr>
                            )) : (
                                <tr><td colSpan="5" style={{textAlign: 'center'}}>No users found</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {showModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h3 className="modal-title">Create User</h3>
                            <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="input-group">
                                <label>Name</label>
                                <input type="text" className="form-control" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                            </div>
                            <div className="input-group">
                                <label>Email</label>
                                <input type="email" className="form-control" required value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                            </div>
                            <div className="input-group">
                                <label>Temporary Password</label>
                                <input type="password" className="form-control" required value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} />
                            </div>
                            <div className="input-group">
                                <label>Role</label>
                                <select className="form-control" value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})}>
                                    <option>Pharmacist</option>
                                    <option>Cashier</option>
                                    <option>Doctor</option>
                                    <option>Supplier</option>
                                    <option>Admin</option>
                                </select>
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn" style={{background: '#e5e7eb'}} onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary">Create User</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Users;
