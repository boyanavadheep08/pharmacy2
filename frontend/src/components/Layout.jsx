import React, { useContext } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

// ── Inline SVG Icon Components ─────────────────────────────────────────────
const Icon = ({ path, ...props }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d={path} />
  </svg>
);

const Icons = {
  Dashboard:    "M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z M9 22V12h6v10",
  Appointments: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  Billing:      "M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z",
  Medicines:    "M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18",
  Patients:     "M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2 M9 11a4 4 0 100-8 4 4 0 000 8z M23 21v-2a4 4 0 00-3-3.87 M16 3.13a4 4 0 010 7.75",
  Orders:       "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4",
  Users:        "M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z",
  Reports:      "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z",
  Shop:         "M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z",
  Prescription: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
  Logout:       "M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1",
  Cross:        "M6 18L18 6M6 6l12 12",
};

const NavIcon = ({ name }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"
    strokeLinecap="round" strokeLinejoin="round" style={{width:16,height:16,flexShrink:0}}>
    {Icons[name]?.split(' M').map((part, i) => (
      <path key={i} d={i === 0 ? part : 'M' + part} />
    ))}
  </svg>
);

// ── Nav Config by Role ─────────────────────────────────────────────────────
const navItems = {
  Admin: [
    { path: '/',             label: 'Dashboard',       icon: 'Dashboard' },
    { path: '/appointments', label: 'Appointments',    icon: 'Appointments' },
    { path: '/billing',      label: 'Billing & Sales', icon: 'Billing' },
    { path: '/medicines',    label: 'Inventory',        icon: 'Medicines' },
    { path: '/patients',     label: 'Patient Registry', icon: 'Patients' },
    { path: '/orders',       label: 'Purchase Orders',  icon: 'Orders' },
    { path: '/users',        label: 'Users',            icon: 'Users' },
    { path: '/reports',      label: 'Reports',          icon: 'Reports' },
  ],
  Pharmacist: [
    { path: '/',             label: 'Dashboard',       icon: 'Dashboard' },
    { path: '/medicines',    label: 'Medicine Inventory', icon: 'Medicines' },
    { path: '/prescriptions',label: 'Prescriptions',   icon: 'Prescription' },
    { path: '/orders',       label: 'Purchase Orders',  icon: 'Orders' },
  ],
  Doctor: [
    { path: '/',              label: 'Dashboard',       icon: 'Dashboard' },
    { path: '/appointments',  label: 'My Schedule',     icon: 'Appointments' },
    { path: '/prescriptions', label: 'Prescriptions',   icon: 'Prescription' },
  ],
  Patient: [
    { path: '/',                label: 'Dashboard',        icon: 'Dashboard' },
    { path: '/appointments',    label: 'Appointments',     icon: 'Appointments' },
    { path: '/my-prescriptions',label: 'My Prescriptions', icon: 'Prescription' },
    { path: '/shop',            label: 'Buy Medicines',    icon: 'Shop' },
  ],
};

// ── Cross-mark Icon ────────────────────────────────────────────────────────
const CrossIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" style={{width:14,height:14}}>
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

// ── Pill Icon (brand) ─────────────────────────────────────────────────────
const PillIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" style={{width:18,height:18,color:'white'}}>
    <path d="M10.5 20H4a2 2 0 01-2-2V5c0-1.1.9-2 2-2h3.93a2 2 0 011.66.9l.82 1.2a2 2 0 001.66.9H20a2 2 0 012 2v3" />
    <circle cx="18" cy="18" r="3" />
    <path d="M18 15v6M15 18h6" />
  </svg>
);

// ── Layout Component ───────────────────────────────────────────────────────
const Layout = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => { logout(); navigate('/login'); };
  const links = user ? (navItems[user.role] || []) : [];
  const initials = user?.name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || 'U';

  return (
    <div className="app-layout">
      {/* ── Sidebar ── */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <div className="sidebar-brand-icon">
              <PillIcon />
            </div>
            <span className="sidebar-logo">PharmaCare</span>
          </div>
          <div className="sidebar-role">{user?.role} Portal</div>
        </div>

        <nav className="nav-links">
          {links.map(link => {
            const isActive = location.pathname === link.path;
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`nav-item ${isActive ? 'active' : ''}`}
              >
                <NavIcon name={link.icon} />
                {link.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* ── Main Content ── */}
      <main className="main-content">
        <header className="topbar">
          <div style={{display:'flex', alignItems:'center', gap:'0.5rem'}}>
            <span style={{fontSize:'0.8125rem', color:'var(--gray)'}}>
              {links.find(l => l.path === location.pathname)?.label || 'Dashboard'}
            </span>
          </div>
          <div className="topbar-user">
            <div className="user-avatar">{initials}</div>
            <div>
              <div className="user-name">{user?.name}</div>
            </div>
            <span className="role-badge">{user?.role}</span>
            <button onClick={handleLogout} className="btn btn-secondary"
              style={{padding:'0.4rem 0.875rem', display:'flex', alignItems:'center', gap:'0.375rem', marginLeft:'0.5rem'}}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round" style={{width:14, height:14}}>
                <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" />
              </svg>
              Logout
            </button>
          </div>
        </header>
        <div className="page-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default Layout;
