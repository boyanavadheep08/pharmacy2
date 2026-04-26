import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { useToast } from '../context/ToastContext';
import { AuthContext } from '../context/AuthContext';

const Appointments = () => {
    const { user } = useContext(AuthContext);
    const [appointments, setAppointments] = useState([]);
    const [doctors, setDoctors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    
    const [formData, setFormData] = useState({ doctor_user_id: '', appointment_date: '', notes: '' });
    const { showToast } = useToast();

    useEffect(() => {
        fetchAppointments();
        if (user?.role === 'Patient' || user?.role === 'Admin') {
            fetchDoctors();
        }
    }, [user]);

    const fetchAppointments = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/appointments');
            setAppointments(res.data);
            setLoading(false);
        } catch (error) {
            showToast('Error fetching appointments', 'error');
            setLoading(false);
        }
    };

    const fetchDoctors = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/users');
            setDoctors(res.data.filter(u => u.role === 'Doctor'));
        } catch (err) {
            console.error('Error fetching doctors', err);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await axios.post('http://localhost:5000/api/appointments', formData);
            showToast('Appointment booked successfully!', 'success');
            setShowModal(false);
            setFormData({ doctor_user_id: '', appointment_date: '', notes: '' });
            fetchAppointments();
        } catch (err) {
            showToast(err.response?.data?.message || 'Error booking appointment', 'error');
        }
    };

    const updateStatus = async (id, status) => {
        try {
            await axios.put(`http://localhost:5000/api/appointments/${id}/status`, { status });
            showToast(`Appointment marked as ${status}`, 'success');
            fetchAppointments();
        } catch (error) {
            showToast('Error updating status', 'error');
        }
    };

    if (loading) return <div>Loading appointments...</div>;

    const canBook = user?.role === 'Patient' || user?.role === 'Admin';
    const isDoctor = user?.role === 'Doctor';

    return (
        <div>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem'}}>
                <h2 style={{color: 'var(--dark)'}}>Appointments</h2>
                {canBook && (
                    <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Book Appointment</button>
                )}
            </div>

            <div className="card">
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Date & Time</th>
                                {!isDoctor && <th>Doctor</th>}
                                {isDoctor && <th>Patient</th>}
                                <th>Notes</th>
                                <th>Status</th>
                                {isDoctor && <th>Actions</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {appointments.length > 0 ? appointments.map(a => (
                                <tr key={a.appointment_id}>
                                    <td>{new Date(a.appointment_date).toLocaleString()}</td>
                                    {!isDoctor && <td style={{fontWeight: 500}}>Dr. {a.doctor_name}</td>}
                                    {isDoctor && <td style={{fontWeight: 500}}>{a.patient_name}</td>}
                                    <td>{a.notes || '-'}</td>
                                    <td>
                                        <span className={`badge ${a.status === 'Completed' ? 'badge-success' : a.status === 'Cancelled' ? 'badge-danger' : 'badge-warning'}`}>
                                            {a.status}
                                        </span>
                                    </td>
                                    {isDoctor && (
                                        <td>
                                            {a.status === 'Scheduled' && (
                                                <>
                                                    <button className="btn btn-primary" style={{padding: '0.25rem 0.5rem', marginRight: '0.5rem'}} onClick={() => updateStatus(a.appointment_id, 'Completed')}>Complete</button>
                                                    <button className="btn" style={{padding: '0.25rem 0.5rem', background: '#fee2e2', color: '#991b1b'}} onClick={() => updateStatus(a.appointment_id, 'Cancelled')}>Cancel</button>
                                                </>
                                            )}
                                        </td>
                                    )}
                                </tr>
                            )) : (
                                <tr><td colSpan={isDoctor ? "5" : "4"} style={{textAlign: 'center'}}>No appointments found</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {showModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h3 className="modal-title">Book Appointment</h3>
                            <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="input-group">
                                <label>Doctor</label>
                                <select className="form-control" required value={formData.doctor_user_id} onChange={e => setFormData({...formData, doctor_user_id: e.target.value})}>
                                    <option value="">Select Doctor...</option>
                                    {doctors.map(d => (
                                        <option key={d.user_id} value={d.user_id}>Dr. {d.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="input-group">
                                <label>Date & Time</label>
                                <input type="datetime-local" className="form-control" required value={formData.appointment_date} onChange={e => setFormData({...formData, appointment_date: e.target.value})} />
                            </div>
                            <div className="input-group">
                                <label>Reason / Notes</label>
                                <textarea className="form-control" rows="3" value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})}></textarea>
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn" style={{background: '#e5e7eb'}} onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary">Book Now</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Appointments;
