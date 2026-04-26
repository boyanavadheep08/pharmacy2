import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const Login = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        name: '',
        role: 'Admin'
    });
    const [error, setError] = useState('');
    const [successMsg, setSuccessMsg] = useState('');
    const { login } = useContext(AuthContext);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccessMsg('');

        if (isLogin) {
            const result = await login(formData.email, formData.password, formData.role);
            if (result.success) {
                navigate('/');
            } else {
                setError(result.message);
            }
        } else {
            try {
                const res = await axios.post('http://localhost:5000/api/auth/register', {
                    email: formData.email.trim(),
                    password: formData.password,
                    name: formData.name,
                    role: formData.role
                });
                setSuccessMsg(res.data.message);
                setIsLogin(true); // Switch to login view
            } catch (err) {
                setError(err.response?.data?.message || 'Registration failed');
            }
        }
    };

    return (
        <div className="login-container">
            <div className="login-card">
                <h2 style={{color: 'var(--primary)', textAlign: 'center', marginBottom: '1rem'}}>
                    PharmaCare
                </h2>
                
                <div style={{display: 'flex', marginBottom: '2rem', borderBottom: '2px solid var(--border)'}}>
                    <button 
                        style={{flex: 1, padding: '0.5rem', border: 'none', background: 'none', fontWeight: 600, color: isLogin ? 'var(--primary)' : 'var(--gray)', borderBottom: isLogin ? '2px solid var(--primary)' : 'none', cursor: 'pointer', marginBottom: '-2px'}}
                        onClick={() => { setIsLogin(true); setError(''); setSuccessMsg(''); }}
                    >
                        Sign In
                    </button>
                    <button 
                        style={{flex: 1, padding: '0.5rem', border: 'none', background: 'none', fontWeight: 600, color: !isLogin ? 'var(--primary)' : 'var(--gray)', borderBottom: !isLogin ? '2px solid var(--primary)' : 'none', cursor: 'pointer', marginBottom: '-2px'}}
                        onClick={() => { setIsLogin(false); setError(''); setSuccessMsg(''); }}
                    >
                        Register
                    </button>
                </div>

                {error && <div style={{color: '#991b1b', backgroundColor: '#fee2e2', padding: '0.75rem', borderRadius: '4px', marginBottom: '1rem', fontSize: '0.875rem'}}>{error}</div>}
                {successMsg && <div style={{color: '#065f46', backgroundColor: '#d1fae5', padding: '0.75rem', borderRadius: '4px', marginBottom: '1rem', fontSize: '0.875rem'}}>{successMsg}</div>}

                <form onSubmit={handleSubmit}>
                    {!isLogin && (
                        <div className="input-group">
                            <label>Full Name</label>
                            <input type="text" className="form-control" required
                                value={formData.name}
                                onChange={e => setFormData({...formData, name: e.target.value})} />
                        </div>
                    )}
                    <div className="input-group">
                        <label>Email</label>
                        <input type="email" className="form-control" required
                            value={formData.email}
                            onChange={e => setFormData({...formData, email: e.target.value})} />
                    </div>
                    <div className="input-group">
                        <label>Password</label>
                        <input type="password" className="form-control" required
                            value={formData.password}
                            onChange={e => setFormData({...formData, password: e.target.value})} />
                    </div>
                    <div className="input-group">
                        <label>Role</label>
                        <select className="form-control" value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})}>
                            <option>Admin</option>
                            <option>Pharmacist</option>
                            <option>Cashier</option>
                            <option>Doctor</option>
                            <option>Supplier</option>
                            <option>Patient</option>
                        </select>
                    </div>
                    <button type="submit" className="btn btn-primary" style={{width: '100%', marginTop: '1rem'}}>
                        {isLogin ? 'Sign In' : 'Create Account'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default Login;
