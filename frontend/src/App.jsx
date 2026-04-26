import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useContext } from 'react';
import { AuthProvider, AuthContext } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Medicines from './pages/Medicines';
import Billing from './pages/Billing';
import Patients from './pages/Patients';
import Prescriptions from './pages/Prescriptions';
import Orders from './pages/Orders';
import Reports from './pages/Reports';
import Users from './pages/Users';
import Appointments from './pages/Appointments';
import PatientShop from './pages/PatientShop';

const ProtectedRoute = ({ children, allowedRoles }) => {
    const { user, loading } = useContext(AuthContext);
    if (loading) return <div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'100vh'}}>Loading...</div>;
    if (!user) return <Navigate to="/login" />;
    if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/" />;
    return children;
};

const AppRoutes = () => (
    <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route index element={<Dashboard />} />

            {/* ── Patient Portal ─────────────────────────────── */}
            <Route path="appointments" element={<ProtectedRoute allowedRoles={['Admin','Doctor','Patient']}><Appointments /></ProtectedRoute>} />
            <Route path="my-prescriptions" element={<ProtectedRoute allowedRoles={['Patient']}><Prescriptions /></ProtectedRoute>} />
            <Route path="shop" element={<ProtectedRoute allowedRoles={['Patient']}><PatientShop /></ProtectedRoute>} />

            {/* ── Doctor Portal ──────────────────────────────── */}
            <Route path="prescriptions" element={<ProtectedRoute allowedRoles={['Admin','Doctor','Pharmacist']}><Prescriptions /></ProtectedRoute>} />

            {/* ── Pharmacist Portal ──────────────────────────── */}
            <Route path="medicines" element={<ProtectedRoute allowedRoles={['Admin','Pharmacist']}><Medicines /></ProtectedRoute>} />
            <Route path="orders" element={<ProtectedRoute allowedRoles={['Admin','Pharmacist']}><Orders /></ProtectedRoute>} />

            {/* ── Admin Portal ───────────────────────────────── */}
            <Route path="billing" element={<ProtectedRoute allowedRoles={['Admin']}><Billing /></ProtectedRoute>} />
            <Route path="patients" element={<ProtectedRoute allowedRoles={['Admin']}><Patients /></ProtectedRoute>} />
            <Route path="users" element={<ProtectedRoute allowedRoles={['Admin']}><Users /></ProtectedRoute>} />
            <Route path="reports" element={<ProtectedRoute allowedRoles={['Admin']}><Reports /></ProtectedRoute>} />

            <Route path="*" element={<Navigate to="/" />} />
        </Route>
    </Routes>
);

function App() {
    return (
        <AuthProvider>
            <ToastProvider>
                <Router>
                    <AppRoutes />
                </Router>
            </ToastProvider>
        </AuthProvider>
    );
}

export default App;
