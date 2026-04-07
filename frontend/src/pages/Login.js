import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { login, verify2FA } from '../services/auth';

function Login({ setUser }) {
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [twoFactorStep, setTwoFactorStep] = useState(false);
    const [twoFactorCode, setTwoFactorCode] = useState('');
    const [tempUserId, setTempUserId] = useState(null);
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        
        try {
            const response = await login(phone, password);
            
            if (response.requires_2fa) {
                setTempUserId(response.user_id);
                setTwoFactorStep(true);
                toast.success('Please enter your 2FA code');
            } else {
                localStorage.setItem('access_token', response.access_token);
                const user = await (await fetch('http://localhost:8080/api/auth/me', {
                    headers: { Authorization: `Bearer ${response.access_token}` }
                })).json();
                localStorage.setItem('user', JSON.stringify(user));
                setUser(user);
                toast.success('Login successful!');
                navigate('/');
            }
        } catch (error) {
            toast.error(error.response?.data?.detail || 'Login failed');
        } finally {
            setLoading(false);
        }
    };

    const handle2FA = async (e) => {
        e.preventDefault();
        setLoading(true);
        
        try {
            const response = await verify2FA(tempUserId, twoFactorCode);
            localStorage.setItem('access_token', response.access_token);
            const user = await (await fetch('http://localhost:8080/api/auth/me', {
                headers: { Authorization: `Bearer ${response.access_token}` }
            })).json();
            localStorage.setItem('user', JSON.stringify(user));
            setUser(user);
            toast.success('2FA verified!');
            navigate('/');
        } catch (error) {
            toast.error('Invalid 2FA code');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="form-container">
            <h2 style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                🏥 Smart Hospital System
            </h2>
            
            {!twoFactorStep ? (
                <form onSubmit={handleLogin}>
                    <div className="form-group">
                        <label>Phone Number</label>
                        <input
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="254700000000"
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label>Password</label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>
                    <button type="submit" disabled={loading}>
                        {loading ? 'Logging in...' : 'Login'}
                    </button>
                </form>
            ) : (
                <form onSubmit={handle2FA}>
                    <div className="form-group">
                        <label>2FA Code</label>
                        <input
                            type="text"
                            value={twoFactorCode}
                            onChange={(e) => setTwoFactorCode(e.target.value)}
                            placeholder="Enter 6-digit code"
                            maxLength={6}
                            required
                        />
                    </div>
                    <button type="submit" disabled={loading}>
                        {loading ? 'Verifying...' : 'Verify 2FA'}
                    </button>
                </form>
            )}
        </div>
    );
}

export default Login;