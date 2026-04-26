import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

// ─── Admin/Pharmacist/Doctor Dashboard ───────────────────────────────────────
const AdminDashboard = () => {
    const [stats, setStats] = useState({ totalMedicines: 0, todaySales: 0, lowStock: 0, totalUsers: 0 });
    const [recentSales, setRecentSales] = useState([]);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const [medRes, salesRes, userRes] = await Promise.all([
                    axios.get('http://localhost:5000/api/medicines'),
                    axios.get('http://localhost:5000/api/sales'),
                    axios.get('http://localhost:5000/api/users'),
                ]);
                const meds = medRes.data;
                const sales = salesRes.data;
                const today = new Date().toLocaleDateString();
                const todaySalesTotal = sales
                    .filter(s => new Date(s.sale_date).toLocaleDateString() === today)
                    .reduce((acc, s) => acc + parseFloat(s.total_amount || 0), 0);
                setStats({
                    totalMedicines: meds.length,
                    todaySales: todaySalesTotal,
                    lowStock: meds.filter(m => m.status_badge === 'Low Stock').length,
                    totalUsers: userRes.data.length,
                });
                setRecentSales(sales.slice(0, 5));
            } catch (err) { console.error(err); }
        };
        fetchStats();
    }, []);

    const chartData = {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        datasets: [{ label: 'Sales ($)', data: [320, 450, 280, 600, 890, 730, stats.todaySales], backgroundColor: 'rgba(16,185,129,0.7)' }],
    };

    const statIcons = [
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:20,height:20}}><path d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18"/></svg>,
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:20,height:20}}><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>,
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:20,height:20}}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>,
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:20,height:20}}><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>
    ];
    const statColors = [
        {},
        {backgroundColor:'#ede9fe', color:'#7c3aed'},
        {backgroundColor:'#fef3c7', color:'#d97706'},
        {backgroundColor:'#dbeafe', color:'#2563eb'},
    ];
    const statData = [
        {value: stats.totalMedicines, label: 'Total Medicines'},
        {value: `$${stats.todaySales.toFixed(2)}`, label: "Today's Revenue"},
        {value: stats.lowStock, label: 'Low Stock Items'},
        {value: stats.totalUsers, label: 'Registered Users'},
    ];
    return (
        <div>
            <div style={{marginBottom:'1.5rem'}}>
                <h2 style={{fontSize:'1.375rem', fontWeight:700, letterSpacing:'-0.02em'}}>Dashboard</h2>
                <p style={{color:'var(--gray)', fontSize:'0.8125rem', marginTop:'0.25rem'}}>Pharmacy operations overview</p>
            </div>
            <div className="stats-grid">
                {statData.map((s, i) => (
                    <div key={i} className="card stat-card">
                        <div className="stat-icon" style={statColors[i]}>{statIcons[i]}</div>
                        <div className="stat-details"><h3>{s.value}</h3><p>{s.label}</p></div>
                    </div>
                ))}
            </div>
            <div style={{display:'grid', gridTemplateColumns:'2fr 1fr', gap:'1.5rem', marginTop:'1.5rem'}}>
                <div className="card">
                    <h3 style={{marginBottom:'1rem'}}>Weekly Sales Chart</h3>
                    <Bar options={{responsive:true, plugins:{legend:{position:'top'}}}} data={chartData} />
                </div>
                <div className="card">
                    <h3 style={{marginBottom:'1rem'}}>Recent Transactions</h3>
                    {recentSales.length === 0 ? <p style={{color:'var(--gray)'}}>No sales yet.</p> : recentSales.map(s => (
                        <div key={s.sale_id} style={{display:'flex',justifyContent:'space-between',padding:'0.5rem 0',borderBottom:'1px solid var(--border)'}}>
                            <div>
                                <div style={{fontWeight:500}}>{s.patient_name}</div>
                                <div style={{fontSize:'0.75rem',color:'var(--gray)'}}>{new Date(s.sale_date).toLocaleString()}</div>
                            </div>
                            <div style={{fontWeight:700,color:'var(--primary)'}}>${parseFloat(s.total_amount).toFixed(2)}</div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

// ─── Doctor Dashboard ─────────────────────────────────────────────────────────
const DoctorDashboard = () => {
    const [appointments, setAppointments] = useState([]);
    const [prescriptions, setPrescriptions] = useState([]);

    useEffect(() => {
        Promise.all([
            axios.get('http://localhost:5000/api/appointments'),
            axios.get('http://localhost:5000/api/prescriptions'),
        ]).then(([apptRes, rxRes]) => {
            setAppointments(apptRes.data.filter(a => a.status === 'Scheduled').slice(0, 5));
            setPrescriptions(rxRes.data.slice(0, 5));
        }).catch(console.error);
    }, []);

    return (
        <div>
            <h2 style={{marginBottom:'1.5rem'}}>Doctor's Dashboard</h2>
            <div className="stats-grid">
                <div className="card stat-card">
                    <div className="stat-icon">📅</div>
                    <div className="stat-details"><h3>{appointments.length}</h3><p>Upcoming Appointments</p></div>
                </div>
                <div className="card stat-card">
                    <div className="stat-icon" style={{backgroundColor:'#dbeafe',color:'#2563eb'}}>📋</div>
                    <div className="stat-details"><h3>{prescriptions.length}</h3><p>Prescriptions Written</p></div>
                </div>
            </div>
            <div className="card" style={{marginTop:'1.5rem'}}>
                <h3 style={{marginBottom:'1rem'}}>Today's Scheduled Appointments</h3>
                {appointments.length === 0 ? <p style={{color:'var(--gray)'}}>No upcoming appointments.</p> : (
                    <table><thead><tr><th>Patient</th><th>Date & Time</th><th>Notes</th></tr></thead>
                    <tbody>{appointments.map(a => (
                        <tr key={a.appointment_id}>
                            <td style={{fontWeight:500}}>{a.patient_name}</td>
                            <td>{new Date(a.appointment_date).toLocaleString()}</td>
                            <td>{a.notes || '—'}</td>
                        </tr>
                    ))}</tbody></table>
                )}
            </div>
        </div>
    );
};

// ─── Patient Dashboard ────────────────────────────────────────────────────────
const PatientDashboard = ({ user }) => {
    const [appointments, setAppointments] = useState([]);
    const [prescriptions, setPrescriptions] = useState([]);
    const [bills, setBills] = useState([]);

    useEffect(() => {
        Promise.all([
            axios.get('http://localhost:5000/api/appointments'),
            axios.get('http://localhost:5000/api/prescriptions'),
            axios.get('http://localhost:5000/api/sales/my'),
        ]).then(([apptRes, rxRes, billRes]) => {
            setAppointments(apptRes.data.slice(0, 3));
            setPrescriptions(rxRes.data.slice(0, 3));
            setBills(billRes.data.slice(0, 3));
        }).catch(console.error);
    }, []);

    return (
        <div>
            <div style={{background:'linear-gradient(135deg,#10b981,#059669)', color:'#fff', borderRadius:'1rem', padding:'1.5rem 2rem', marginBottom:'1.5rem'}}>
                <h2 style={{margin:0}}>Welcome back, {user?.name}! 👋</h2>
                <p style={{margin:'0.5rem 0 0', opacity:0.85}}>Your personal health portal — manage appointments, prescriptions, and bills here.</p>
            </div>
            <div className="stats-grid">
                <div className="card stat-card">
                    <div className="stat-icon">📅</div>
                    <div className="stat-details"><h3>{appointments.length}</h3><p>My Appointments</p></div>
                </div>
                <div className="card stat-card">
                    <div className="stat-icon" style={{backgroundColor:'#dbeafe',color:'#2563eb'}}>📋</div>
                    <div className="stat-details"><h3>{prescriptions.length}</h3><p>My Prescriptions</p></div>
                </div>
                <div className="card stat-card">
                    <div className="stat-icon" style={{backgroundColor:'#fef3c7',color:'#d97706'}}>🧾</div>
                    <div className="stat-details"><h3>{bills.length}</h3><p>My Bills</p></div>
                </div>
            </div>

            <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1.5rem', marginTop:'1.5rem'}}>
                <div className="card">
                    <h3 style={{marginBottom:'1rem'}}>Recent Appointments</h3>
                    {appointments.length === 0 ? <p style={{color:'var(--gray)'}}>No appointments yet. Book one!</p> : appointments.map(a => (
                        <div key={a.appointment_id} style={{padding:'0.5rem 0', borderBottom:'1px solid var(--border)'}}>
                            <div style={{fontWeight:500}}>Dr. {a.doctor_name}</div>
                            <div style={{fontSize:'0.8rem', color:'var(--gray)'}}>{new Date(a.appointment_date).toLocaleString()}</div>
                            <span className={`badge ${a.status === 'Completed' ? 'badge-success' : 'badge-warning'}`} style={{marginTop:'0.25rem', display:'inline-block'}}>{a.status}</span>
                        </div>
                    ))}
                </div>
                <div className="card">
                    <h3 style={{marginBottom:'1rem'}}>Recent Bills</h3>
                    {bills.length === 0 ? <p style={{color:'var(--gray)'}}>No bills yet.</p> : bills.map(b => (
                        <div key={b.sale_id} style={{display:'flex',justifyContent:'space-between',padding:'0.5rem 0',borderBottom:'1px solid var(--border)'}}>
                            <div>
                                <div style={{fontWeight:500}}>Bill #{b.sale_id}</div>
                                <div style={{fontSize:'0.75rem',color:'var(--gray)'}}>{new Date(b.sale_date).toLocaleString()}</div>
                            </div>
                            <div style={{fontWeight:700,color:'var(--primary)'}}>${parseFloat(b.total_amount).toFixed(2)}</div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

// ─── Main Dashboard router ────────────────────────────────────────────────────
const Dashboard = () => {
    const { user } = useContext(AuthContext);
    if (!user) return null;
    if (user.role === 'Patient') return <PatientDashboard user={user} />;
    if (user.role === 'Doctor') return <DoctorDashboard />;
    return <AdminDashboard />;
};

export default Dashboard;
