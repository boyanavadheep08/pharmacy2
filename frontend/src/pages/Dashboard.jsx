import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const Dashboard = () => {
    // In a real app, these would come from the backend.
    const [stats, setStats] = useState({
        totalMedicines: 124,
        todaySales: 1540.00,
        lowStock: 5,
        expired: 2
    });

    const [loading, setLoading] = useState(false);

    const chartData = {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        datasets: [
            {
                label: 'Weekly Sales ($)',
                data: [1200, 1900, 800, 1500, 2100, 2500, 1540],
                backgroundColor: 'rgba(16, 185, 129, 0.7)',
            },
        ],
    };

    const chartOptions = {
        responsive: true,
        plugins: {
            legend: { position: 'top' },
            title: { display: false }
        },
    };

    if (loading) return <div>Loading dashboard...</div>;

    return (
        <div>
            <h2 style={{marginBottom: '1.5rem', color: 'var(--dark)'}}>Dashboard Overview</h2>
            
            <div className="stats-grid">
                <div className="card stat-card">
                    <div className="stat-icon">💊</div>
                    <div className="stat-details">
                        <h3>{stats.totalMedicines}</h3>
                        <p>Total Medicines</p>
                    </div>
                </div>
                <div className="card stat-card">
                    <div className="stat-icon" style={{backgroundColor: '#e0e7ff', color: '#4f46e5'}}>💵</div>
                    <div className="stat-details">
                        <h3>${stats.todaySales.toFixed(2)}</h3>
                        <p>Today's Sales</p>
                    </div>
                </div>
                <div className="card stat-card">
                    <div className="stat-icon" style={{backgroundColor: 'var(--warning)', color: '#fff'}}>⚠️</div>
                    <div className="stat-details">
                        <h3>{stats.lowStock}</h3>
                        <p>Low Stock Items</p>
                    </div>
                </div>
                <div className="card stat-card">
                    <div className="stat-icon" style={{backgroundColor: 'var(--danger)', color: '#fff'}}>🚫</div>
                    <div className="stat-details">
                        <h3>{stats.expired}</h3>
                        <p>Expired Medicines</p>
                    </div>
                </div>
            </div>

            <div className="card" style={{marginTop: '2rem'}}>
                <h3 style={{marginBottom: '1rem'}}>Weekly Sales Revenue</h3>
                <div style={{height: '300px'}}>
                    <Bar options={chartOptions} data={chartData} />
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
