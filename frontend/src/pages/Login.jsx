import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const PillIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" style={{width:24,height:24,color:'white'}}>
    <path d="M10.5 20H4a2 2 0 01-2-2V5c0-1.1.9-2 2-2h3.93a2 2 0 011.66.9l.82 1.2a2 2 0 001.66.9H20a2 2 0 012 2v3" />
    <circle cx="18" cy="18" r="3" />
    <path d="M18 15v6M15 18h6" />
  </svg>
);

const Login = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ email: '', password: '', name: '', role: 'Patient' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleChange = e => setFormData({ ...formData, [e.target.name]: e.target.value });
  const switchTab = (toLogin) => { setIsLogin(toLogin); setError(''); setSuccess(''); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess(''); setLoading(true);
    try {
      if (isLogin) {
        const result = await login(formData.email, formData.password, formData.role);
        if (result.success) navigate('/');
        else setError(result.message);
      } else {
        const res = await axios.post('http://localhost:5000/api/auth/register', {
          email: formData.email.trim(),
          password: formData.password,
          name: formData.name,
          role: formData.role
        });
        setSuccess(res.data.message);
        setIsLogin(true);
        setFormData({ ...formData, password: '', name: '' });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const publicRoles = ['Patient', 'Doctor', 'Pharmacist'];
  const loginRoles  = ['Admin', 'Doctor', 'Pharmacist', 'Patient'];

  const features = [
    'Role-based access for Admin, Doctor, Pharmacist & Patient',
    'Real-time inventory and stock management',
    'Digital prescriptions linked to patient records',
    'Appointment scheduling and billing in one place',
  ];

  return (
    <div className="login-container">
      {/* Left panel */}
      <div className="login-left">
        <div className="login-left-content">
          <div className="login-brand">
            <div className="login-brand-icon">
              <PillIcon />
            </div>
            <span className="login-brand-name">PharmaCare</span>
          </div>
          <h1 className="login-tagline">
            Modern pharmacy <span>management</span> for your clinic
          </h1>
          <p className="login-desc">
            A complete end-to-end platform for managing medicines, appointments, prescriptions, and billing — all in one system.
          </p>
          <div className="login-features">
            {features.map((f, i) => (
              <div key={i} className="login-feature">
                <div className="login-feature-dot" />
                <span>{f}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div className="login-right">
        <div className="login-card">
          <h2 className="login-card-title">{isLogin ? 'Sign in to your account' : 'Create an account'}</h2>
          <p className="login-card-sub">{isLogin ? 'Welcome back. Please enter your credentials.' : 'Fill in the details below to get started.'}</p>

          {/* Tab switcher */}
          <div className="tab-nav" style={{marginBottom:'1.5rem'}}>
            <button className={`tab-btn ${isLogin ? 'active' : ''}`} onClick={() => switchTab(true)}>Sign In</button>
            <button className={`tab-btn ${!isLogin ? 'active' : ''}`} onClick={() => switchTab(false)}>Register</button>
          </div>

          {error   && <div style={{background:'#fef2f2', border:'1px solid #fecaca', color:'#dc2626', padding:'0.75rem 1rem', borderRadius:'6px', fontSize:'0.875rem', marginBottom:'1rem'}}>{error}</div>}
          {success && <div style={{background:'#f0fdf4', border:'1px solid #bbf7d0', color:'#16a34a', padding:'0.75rem 1rem', borderRadius:'6px', fontSize:'0.875rem', marginBottom:'1rem'}}>{success}</div>}

          <form onSubmit={handleSubmit}>
            {!isLogin && (
              <div className="input-group">
                <label htmlFor="name">Full Name</label>
                <input id="name" name="name" type="text" className="form-control"
                  placeholder="e.g. Dr. John Smith" required
                  value={formData.name} onChange={handleChange} />
              </div>
            )}
            <div className="input-group">
              <label htmlFor="email">Email Address</label>
              <input id="email" name="email" type="email" className="form-control"
                placeholder="you@example.com" required
                value={formData.email} onChange={handleChange} />
            </div>
            <div className="input-group">
              <label htmlFor="password">Password</label>
              <input id="password" name="password" type="password" className="form-control"
                placeholder="Enter your password" required
                value={formData.password} onChange={handleChange} />
            </div>
            <div className="input-group">
              <label htmlFor="role">Role</label>
              <select id="role" name="role" className="form-control"
                value={formData.role} onChange={handleChange}>
                {(isLogin ? loginRoles : publicRoles).map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
              {!isLogin && (
                <p style={{fontSize:'0.75rem', color:'var(--gray)', marginTop:'0.375rem'}}>
                  Admin accounts are created only by system administrators.
                </p>
              )}
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}
              style={{width:'100%', padding:'0.75rem', marginTop:'0.5rem', justifyContent:'center', fontSize:'0.9375rem'}}>
              {loading ? 'Please wait...' : isLogin ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
