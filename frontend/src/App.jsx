import React, { useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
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

const ProtectedRoute = ({ children, allowedRoles }) => {
    const { user, loading } = useContext(AuthContext);
    
    if (loading) return <div>Loading...</div>;
    if (!user) return <Navigate to="/login" />;
    if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/" />;
    
    return children;
};

const AppRoutes = () => {
    return (
        <Routes>
            <Route path="/login" element={<Login />} />
            
            <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
                <Route index element={<Dashboard />} />
                
                {/* Appointments for Doctor, Patient, Admin */}
                <Route path="appointments" element={<ProtectedRoute allowedRoles={['Admin', 'Doctor', 'Patient']}><Appointments /></ProtectedRoute>} />
                
                {/* Admin / Pharmacist */}
                <Route path="medicines" element={<ProtectedRoute allowedRoles={['Admin', 'Pharmacist']}><Medicines /></ProtectedRoute>} />
                <Route path="orders" element={<ProtectedRoute allowedRoles={['Admin', 'Pharmacist', 'Supplier']}><Orders /></ProtectedRoute>} />
                
                {/* Admin Only */}
                <Route path="users" element={<ProtectedRoute allowedRoles={['Admin']}><Users /></ProtectedRoute>} />
                <Route path="reports" element={<ProtectedRoute allowedRoles={['Admin']}><Reports /></ProtectedRoute>} />
                
                {/* Cashier / Admin */}
                <Route path="billing" element={<ProtectedRoute allowedRoles={['Admin', 'Cashier']}><Billing /></ProtectedRoute>} />
                <Route path="patients" element={<ProtectedRoute allowedRoles={['Admin', 'Cashier']}><Patients /></ProtectedRoute>} />
                
                {/* Doctor / Pharmacist / Patient */}
                <Route path="prescriptions" element={<ProtectedRoute allowedRoles={['Admin', 'Doctor', 'Pharmacist']}><Prescriptions /></ProtectedRoute>} />
                <Route path="my-prescriptions" element={<ProtectedRoute allowedRoles={['Patient']}><Prescriptions /></ProtectedRoute>} />
                <Route path="my-bills" element={<ProtectedRoute allowedRoles={['Patient']}><Billing /></ProtectedRoute>} />
                
                {/* Catch-all */}
                <Route path="*" element={<div>Page Not Found</div>} />
            </Route>
        </Routes>
    );
};

const App = () => {
    return (
        <ToastProvider>
            <AuthProvider>
                <Router>
                    <AppRoutes />
                </Router>
            </AuthProvider>
        </ToastProvider>
    );
};

export default App;
