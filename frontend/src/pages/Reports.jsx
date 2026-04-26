import React, { useState, useEffect } from 'react';
import axios from 'axios';

const Reports = () => {
    const [revenue, setRevenue] = useState([]);
    const [topMeds, setTopMeds] = useState([]);
    const [topPatients, setTopPatients] = useState([]);

    useEffect(() => {
        axios.get('http://localhost:5000/api/reports/revenue/daily').then(res => setRevenue(res.data)).catch(console.error);
        axios.get('http://localhost:5000/api/reports/top-medicines').then(res => setTopMeds(res.data)).catch(console.error);
        axios.get('http://localhost:5000/api/reports/top-patients').then(res => setTopPatients(res.data)).catch(console.error);
    }, []);

    return (
        <div>
            <h2 style={{marginBottom: '1.5rem', color: 'var(--dark)'}}>Analytics & Reports</h2>
            
            <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem'}}>
                <div className="card">
                    <h3 style={{marginBottom: '1rem'}}>Top Selling Medicines</h3>
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Medicine</th>
                                    <th>Qty Sold</th>
                                    <th>Revenue</th>
                                </tr>
                            </thead>
                            <tbody>
                                {topMeds.map((m, i) => (
                                    <tr key={i}>
                                        <td>{m.name}</td>
                                        <td>{m.qty_sold}</td>
                                        <td>${m.revenue}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="card">
                    <h3 style={{marginBottom: '1rem'}}>Top Patients</h3>
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Patient</th>
                                    <th>Visits</th>
                                    <th>Total Spent</th>
                                </tr>
                            </thead>
                            <tbody>
                                {topPatients.map((p, i) => (
                                    <tr key={i}>
                                        <td>{p.name}</td>
                                        <td>{p.visits}</td>
                                        <td>${p.total_spent}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Reports;
