import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { useToast } from '../context/ToastContext';
import { AuthContext } from '../context/AuthContext';

const Prescriptions = () => {
    const { user } = useContext(AuthContext);
    const [prescriptions, setPrescriptions] = useState([]);
    const [patients, setPatients] = useState([]);
    const [medicines, setMedicines] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [patientId, setPatientId] = useState('');
    const [notes, setNotes] = useState('');
    const [items, setItems] = useState([{ medicine_id: '', quantity: 1, dosage: '' }]);
    const { showToast } = useToast();

    const canWrite = user?.role === 'Admin' || user?.role === 'Doctor';
    const canFulfill = user?.role === 'Admin' || user?.role === 'Pharmacist';

    useEffect(() => { fetchPrescriptions(); fetchDropdowns(); }, []);

    const fetchPrescriptions = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/prescriptions');
            setPrescriptions(res.data);
        } catch (err) { showToast('Error fetching prescriptions', 'error'); }
        finally { setLoading(false); }
    };

    const fetchDropdowns = async () => {
        try {
            const [patRes, medRes] = await Promise.all([
                axios.get('http://localhost:5000/api/patients'),
                axios.get('http://localhost:5000/api/medicines')
            ]);
            setPatients(patRes.data);
            setMedicines(medRes.data);
        } catch (err) { console.error(err); }
    };

    const handleAddItem = () => setItems([...items, { medicine_id: '', quantity: 1, dosage: '' }]);
    const handleItemChange = (index, field, value) => {
        const newItems = [...items];
        newItems[index][field] = value;
        setItems(newItems);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!patientId) { showToast('Please select a patient', 'error'); return; }
        try {
            await axios.post('http://localhost:5000/api/prescriptions', { patient_id: patientId, notes, medicines: items });
            showToast('Prescription written successfully!', 'success');
            setShowModal(false);
            setItems([{ medicine_id: '', quantity: 1, dosage: '' }]);
            setNotes(''); setPatientId('');
            fetchPrescriptions();
        } catch (err) { showToast(err.response?.data?.message || 'Error writing prescription', 'error'); }
    };

    const handleFulfill = async (id) => {
        try {
            await axios.put(`http://localhost:5000/api/prescriptions/${id}/fulfill`);
            showToast('Prescription marked as fulfilled!', 'success');
            fetchPrescriptions();
        } catch (err) { showToast('Error updating prescription', 'error'); }
    };

    if (loading) return <div>Loading...</div>;

    return (
        <div>
            <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'1.5rem'}}>
                <h2 style={{color:'var(--dark)'}}>Prescriptions</h2>
                {canWrite && <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Write Prescription</button>}
            </div>

            <div className="card">
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Date & Time</th>
                                <th>Patient</th>
                                <th>Doctor</th>
                                <th>Medicine</th>
                                <th>Qty</th>
                                <th>Dosage</th>
                                <th>Notes</th>
                                <th>Status</th>
                                {canFulfill && <th>Action</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {prescriptions.length > 0 ? prescriptions.map((p, i) => (
                                <tr key={`${p.prescription_id}-${i}`}>
                                    <td style={{whiteSpace:'nowrap'}}>{new Date(p.prescription_date).toLocaleString()}</td>
                                    <td style={{fontWeight:500}}>{p.patient_name}</td>
                                    <td>Dr. {p.doctor_name}</td>
                                    <td>{p.medicine_name || '—'}</td>
                                    <td>{p.quantity || '—'}</td>
                                    <td>{p.dosage || '—'}</td>
                                    <td>{p.notes || '—'}</td>
                                    <td>
                                        <span className={`badge ${p.status === 'Fulfilled' ? 'badge-success' : 'badge-warning'}`}>
                                            {p.status}
                                        </span>
                                    </td>
                                    {canFulfill && (
                                        <td>
                                            {p.status !== 'Fulfilled' && (
                                                <button className="btn btn-primary" style={{padding:'0.2rem 0.6rem', fontSize:'0.8rem'}} onClick={() => handleFulfill(p.prescription_id)}>
                                                    Fulfill
                                                </button>
                                            )}
                                        </td>
                                    )}
                                </tr>
                            )) : (
                                <tr><td colSpan={canFulfill ? 9 : 8} style={{textAlign:'center', color:'var(--gray)', padding:'2rem'}}>No prescriptions found</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {showModal && (
                <div className="modal-overlay">
                    <div className="modal-content" style={{maxWidth:'620px'}}>
                        <div className="modal-header">
                            <h3 className="modal-title">Write Prescription</h3>
                            <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="input-group">
                                <label>Patient *</label>
                                <select className="form-control" required value={patientId} onChange={e => setPatientId(e.target.value)}>
                                    <option value="">Select Patient...</option>
                                    {patients.map(p => <option key={p.patient_id} value={p.patient_id}>{p.name} {p.phone ? `(${p.phone})` : ''}</option>)}
                                </select>
                            </div>
                            <div className="input-group">
                                <label>Clinical Notes</label>
                                <textarea className="form-control" rows="2" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Diagnosis, instructions..." />
                            </div>
                            <div style={{marginBottom:'1rem'}}>
                                <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'0.5rem'}}>
                                    <label style={{fontWeight:600}}>Medicines *</label>
                                    <button type="button" className="btn" style={{padding:'0.2rem 0.6rem', background:'#e0e7ff', fontSize:'0.8rem'}} onClick={handleAddItem}>+ Add Row</button>
                                </div>
                                {items.map((item, index) => (
                                    <div key={index} style={{display:'grid', gridTemplateColumns:'2fr 1fr 2fr', gap:'0.5rem', marginBottom:'0.5rem'}}>
                                        <select className="form-control" required value={item.medicine_id} onChange={e => handleItemChange(index, 'medicine_id', e.target.value)}>
                                            <option value="">Select Medicine...</option>
                                            {medicines.map(m => <option key={m.medicine_id} value={m.medicine_id}>{m.name}</option>)}
                                        </select>
                                        <input type="number" min="1" className="form-control" placeholder="Qty" required value={item.quantity} onChange={e => handleItemChange(index, 'quantity', e.target.value)} />
                                        <input type="text" className="form-control" placeholder="Dosage (e.g. 1 tab twice daily)" required value={item.dosage} onChange={e => handleItemChange(index, 'dosage', e.target.value)} />
                                    </div>
                                ))}
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn" style={{background:'#e5e7eb'}} onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary">Save Prescription</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Prescriptions;
