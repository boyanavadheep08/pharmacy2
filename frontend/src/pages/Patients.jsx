import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useToast } from '../context/ToastContext';

const Patients = () => {
    const [patients, setPatients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [formData, setFormData] = useState({
        name: '', age: '', gender: 'Male', phone: '', address: '', blood_group: 'A+'
    });
    
    const { showToast } = useToast();

    useEffect(() => {
        fetchPatients();
    }, []);

    const fetchPatients = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/patients');
            setPatients(res.data);
            setLoading(false);
        } catch (error) {
            console.error('Error fetching patients', error);
            showToast('Failed to load patients', 'error');
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await axios.post('http://localhost:5000/api/patients', formData);
            showToast('Patient registered successfully!', 'success');
            setShowModal(false);
            setFormData({ name: '', age: '', gender: 'Male', phone: '', address: '', blood_group: 'A+' });
            fetchPatients();
        } catch (err) {
            showToast(err.response?.data?.message || 'Error saving patient', 'error');
        }
    };

    const filteredPatients = patients.filter(p => 
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.phone && p.phone.includes(searchTerm))
    );

    if (loading) return <div>Loading patients...</div>;

    return (
        <div>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem'}}>
                <h2 style={{color: 'var(--dark)'}}>Patient Registration</h2>
                <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Register Patient</button>
            </div>

            <div className="card">
                <div style={{marginBottom: '1rem'}}>
                    <input 
                        type="text" 
                        placeholder="Search by name or phone..." 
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
                                <th>Age</th>
                                <th>Gender</th>
                                <th>Phone</th>
                                <th>Address</th>
                                <th>Blood Group</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredPatients.length > 0 ? filteredPatients.map(p => (
                                <tr key={p.patient_id}>
                                    <td style={{fontWeight: 500}}>{p.name}</td>
                                    <td>{p.age}</td>
                                    <td>{p.gender}</td>
                                    <td>{p.phone}</td>
                                    <td>{p.address}</td>
                                    <td>{p.blood_group}</td>
                                </tr>
                            )) : (
                                <tr><td colSpan="6" style={{textAlign: 'center'}}>No patients found</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {showModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h3 className="modal-title">Register Patient</h3>
                            <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="input-group">
                                <label>Name</label>
                                <input type="text" className="form-control" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                            </div>
                            <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem'}}>
                                <div className="input-group">
                                    <label>Age</label>
                                    <input type="number" min="1" className="form-control" required value={formData.age} onChange={e => setFormData({...formData, age: e.target.value})} />
                                </div>
                                <div className="input-group">
                                    <label>Gender</label>
                                    <select className="form-control" value={formData.gender} onChange={e => setFormData({...formData, gender: e.target.value})}>
                                        <option>Male</option>
                                        <option>Female</option>
                                        <option>Other</option>
                                    </select>
                                </div>
                            </div>
                            <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem'}}>
                                <div className="input-group">
                                    <label>Phone</label>
                                    <input type="text" className="form-control" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
                                </div>
                                <div className="input-group">
                                    <label>Blood Group</label>
                                    <select className="form-control" value={formData.blood_group} onChange={e => setFormData({...formData, blood_group: e.target.value})}>
                                        <option>A+</option><option>A-</option>
                                        <option>B+</option><option>B-</option>
                                        <option>AB+</option><option>AB-</option>
                                        <option>O+</option><option>O-</option>
                                    </select>
                                </div>
                            </div>
                            <div className="input-group">
                                <label>Address</label>
                                <input type="text" className="form-control" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} />
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn" style={{background: '#e5e7eb'}} onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary">Save Patient</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Patients;
