import React, { useContext } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const Layout = () => {
    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();
    const location = useLocation();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const navItems = {
        Admin: [
            { path: '/', label: 'Dashboard' },
            { path: '/appointments', label: 'Appointments' },
            { path: '/medicines', label: 'Medicine Inventory' },
            { path: '/users', label: 'User Management' },
            { path: '/reports', label: 'Reports' },
        ],
        Pharmacist: [
            { path: '/', label: 'Dashboard' },
            { path: '/medicines', label: 'Medicine Inventory' },
            { path: '/prescriptions', label: 'Prescriptions' },
            { path: '/orders', label: 'Purchase Orders' },
        ],
        Cashier: [
            { path: '/', label: 'Dashboard' },
            { path: '/patients', label: 'Patients' },
            { path: '/billing', label: 'Billing & Sales' },
        ],
        Doctor: [
            { path: '/', label: 'Dashboard' },
            { path: '/appointments', label: 'Appointments' },
            { path: '/prescriptions', label: 'Prescriptions' },
        ],
        Supplier: [
            { path: '/', label: 'Dashboard' },
            { path: '/orders', label: 'My Orders' },
        ],
        Patient: [
            { path: '/', label: 'Dashboard' },
            { path: '/appointments', label: 'Book Appointment' },
            { path: '/my-prescriptions', label: 'My Prescriptions' },
            { path: '/my-bills', label: 'My Bills' },
        ]
    };

    const links = user ? navItems[user.role] : [];

    return (
        <div className="app-layout">
            <aside className="sidebar">
                <div className="sidebar-header">
                    <div className="sidebar-logo">PharmaCare</div>
                </div>
                <nav className="nav-links">
                    {links.map(link => (
                        <Link 
                            key={link.path} 
                            to={link.path} 
                            className={`nav-item ${location.pathname === link.path ? 'active' : ''}`}
                        >
                            {link.label}
                        </Link>
                    ))}
                </nav>
            </aside>
            <main className="main-content">
                <header className="topbar">
                    <div style={{fontWeight: 600}}>Welcome, {user?.name} ({user?.role})</div>
                    <button onClick={handleLogout} className="btn" style={{backgroundColor: '#fee2e2', color: '#991b1b'}}>Logout</button>
                </header>
                <div className="page-content">
                    <Outlet />
                </div>
            </main>
        </div>
    );
};

export default Layout;
