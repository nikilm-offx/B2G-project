import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

// ── Demo users (no DB / no backend needed) ─────────────────────────────────
const DEMO_USERS = [
    {
        id: 'demo-admin-001',
        name: 'Demo Admin',
        email: 'demo-admin@smartcrop.app',
        password: 'Admin@1234',
        role: 'admin',
        region: 'all',
    },
    {
        id: 'demo-farmer-001',
        name: 'Demo Farmer',
        email: 'demo-farmer@smartcrop.app',
        password: 'Farmer@1234',
        role: 'user',
        region: 'upper_godavari',
    },
];

// Try real API first; if it fails or returns error, fall back to demo mode
const API = '/api';

const AuthContext = createContext(null);

function stripPassword(u) {
    const { password, ...rest } = u;
    return rest;
}

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(() => localStorage.getItem('auth_token'));
    const [loading, setLoading] = useState(true);
    const [demoMode, setDemoMode] = useState(false);

    // Restore session on mount
    useEffect(() => {
        const savedUser = localStorage.getItem('demo_user');
        if (savedUser) {
            try { setUser(JSON.parse(savedUser)); setDemoMode(true); setLoading(false); return; }
            catch { }
        }

        if (token) {
            fetch(`${API}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
                .then((r) => r.json())
                .then((data) => {
                    if (data.user) { setUser(data.user); }
                    else { localStorage.removeItem('auth_token'); setToken(null); }
                })
                .catch(() => { localStorage.removeItem('auth_token'); setToken(null); })
                .finally(() => setLoading(false));
        } else {
            setLoading(false);
        }
    }, []);

    const login = useCallback(async (email, password) => {
        // 1. Try demo credentials first (works offline / no DB)
        const demo = DEMO_USERS.find(
            (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
        );
        if (demo) {
            const u = stripPassword(demo);
            localStorage.setItem('demo_user', JSON.stringify(u));
            setUser(u);
            setDemoMode(true);
            return u;
        }

        // 2. Try real backend
        try {
            const res = await fetch(`${API}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Login failed');
            localStorage.setItem('auth_token', data.token);
            setToken(data.token);
            setUser(data.user);
            setDemoMode(false);
            return data.user;
        } catch (err) {
            throw new Error(err.message || 'Invalid email or password');
        }
    }, []);

    const register = useCallback(async (name, email, password, region) => {
        // In demo mode, create a local user
        const existing = DEMO_USERS.find((u) => u.email.toLowerCase() === email.toLowerCase());
        if (existing) throw new Error('Email already registered (demo mode)');

        const newUser = { id: `demo-${Date.now()}`, name, email, role: 'user', region: region || '' };
        localStorage.setItem('demo_user', JSON.stringify(newUser));
        setUser(newUser);
        setDemoMode(true);
        return newUser;
    }, []);

    const logout = useCallback(() => {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('demo_user');
        setToken(null);
        setUser(null);
        setDemoMode(false);
    }, []);

    const authFetch = useCallback((url, options = {}) => {
        return fetch(url, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token || 'demo'}`,
                ...(options.headers || {}),
            },
        });
    }, [token]);

    return (
        <AuthContext.Provider value={{
            user, token, loading, demoMode,
            login, register, logout, authFetch,
            isAdmin: user?.role === 'admin',
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
    return ctx;
}
