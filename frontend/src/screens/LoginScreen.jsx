import React, { useState } from 'react';
import { useAuth } from '../auth/AuthContext';

const DEMO_ACCOUNTS = [
    { label: '🔑 Admin Demo', email: 'demo-admin@smartcrop.app', password: 'Admin@1234', color: '#fbbf24', desc: 'Full admin dashboard (No DB)' },
    { label: '👨‍🌾 Farmer Demo', email: 'demo-farmer@smartcrop.app', password: 'Farmer@1234', color: '#4ade80', desc: 'Farmer app view (No DB)' },
];

export default function LoginScreen({ onGoRegister }) {
    const { login } = useAuth();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPass, setShowPass] = useState(false);

    const fillDemo = (acc) => {
        setEmail(acc.email);
        setPassword(acc.password);
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await login(email.trim(), password);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card">
                {/* Logo */}
                <div className="auth-logo">
                    <span className="auth-logo-icon">🌾</span>
                    <div>
                        <h1 className="auth-app-name">Smart Crop Advisor</h1>
                        <p className="auth-app-sub">SDG-15 · Sustainable Farming</p>
                    </div>
                </div>

                {/* Demo accounts */}
                <div className="demo-accounts-box">
                    <p className="demo-accounts-title">⚡ Quick Demo Login</p>
                    <div className="demo-accounts-row">
                        {DEMO_ACCOUNTS.map((acc) => (
                            <button
                                key={acc.email}
                                className="demo-account-btn"
                                style={{ borderColor: acc.color, color: acc.color }}
                                onClick={() => fillDemo(acc)}
                                type="button"
                            >
                                <span style={{ fontSize: '1.1rem' }}>{acc.label.split(' ')[0]}</span>
                                <span style={{ fontWeight: 700 }}>{acc.label.split(' ').slice(1).join(' ')}</span>
                                <span style={{ fontSize: '0.7rem', opacity: 0.8 }}>{acc.desc}</span>
                            </button>
                        ))}
                    </div>
                    <p className="demo-accounts-hint">Click a button above to fill credentials, then press Sign In</p>
                </div>

                <h2 className="auth-title">Sign In</h2>

                {error && (
                    <div className="auth-error">
                        <span>⚠️</span> {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="auth-form">
                    <div className="form-group">
                        <label className="form-label">📧 Email</label>
                        <input
                            className="form-input"
                            type="email"
                            placeholder="yourname@gmail.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            autoComplete="email"
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">🔒 Password</label>
                        <div style={{ position: 'relative' }}>
                            <input
                                className="form-input"
                                type={showPass ? 'text' : 'password'}
                                placeholder="Enter password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                autoComplete="current-password"
                                style={{ paddingRight: 52 }}
                            />
                            <button type="button" onClick={() => setShowPass(!showPass)}
                                style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.1rem' }}>
                                {showPass ? '🙈' : '👁️'}
                            </button>
                        </div>
                    </div>

                    <button className="btn btn-primary btn-full mt-3" type="submit" disabled={loading}>
                        {loading ? '⏳ Signing in...' : '🚀 Sign In'}
                    </button>
                </form>

                <div className="auth-divider"><span>or</span></div>

                <p className="auth-switch">
                    New farmer?{' '}
                    <button className="auth-link" onClick={onGoRegister}>Create Account</button>
                </p>
            </div>
        </div>
    );
}
