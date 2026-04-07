import React, { createContext, useState, useContext, useEffect } from 'react';

const AuthContext = createContext();

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const [token, setToken] = useState(null);
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    const API_URL = 'http://localhost:8080';

    // Check for existing token on mount
    useEffect(() => {
        const savedToken = localStorage.getItem('access_token');
        console.log('Saved token found:', savedToken ? 'Yes' : 'No');
        if (savedToken) {
            setToken(savedToken);
            verifyToken(savedToken);
        } else {
            setIsLoading(false);
        }
    }, []);

    const verifyToken = async (authToken) => {
        try {
            console.log('Verifying token...');
            const response = await fetch(`${API_URL}/auth/me`, {
                headers: { 'Authorization': `Bearer ${authToken}` }
            });
            if (response.ok) {
                const userData = await response.json();
                console.log('Token valid, user:', userData);
                setUser(userData);
                setIsAuthenticated(true);
                setToken(authToken);
            } else {
                console.log('Token invalid');
                localStorage.removeItem('access_token');
                setToken(null);
                setUser(null);
                setIsAuthenticated(false);
            }
        } catch (error) {
            console.error('Token verification error:', error);
            localStorage.removeItem('access_token');
            setToken(null);
            setUser(null);
            setIsAuthenticated(false);
        } finally {
            setIsLoading(false);
        }
    };

    const login = async (phone, password) => {
        console.log('Login attempt:', phone);
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone, password })
            });
            const data = await response.json();
            console.log('Login response status:', response.status);
            console.log('Login response data:', data);
            
            if (response.ok && data.access_token) {
                console.log('Login successful, saving token:', data.access_token.substring(0, 50) + '...');
                // Save token to localStorage
                localStorage.setItem('access_token', data.access_token);
                setToken(data.access_token);
                setIsAuthenticated(true);
                
                // Fetch user data
                const userResponse = await fetch(`${API_URL}/auth/me`, {
                    headers: { 'Authorization': `Bearer ${data.access_token}` }
                });
                if (userResponse.ok) {
                    const userData = await userResponse.json();
                    console.log('User data fetched:', userData);
                    setUser(userData);
                }
                
                return { success: true, data };
            } else {
                console.log('Login failed:', data.detail);
                return { success: false, error: data.detail || 'Login failed' };
            }
        } catch (error) {
            console.error('Login error:', error);
            return { success: false, error: error.message };
        } finally {
            setIsLoading(false);
        }
    };

    const logout = async () => {
        console.log('Logging out');
        try {
            if (token) {
                await fetch(`${API_URL}/auth/logout`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}` }
                });
            }
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            localStorage.removeItem('access_token');
            setToken(null);
            setUser(null);
            setIsAuthenticated(false);
        }
    };

    const value = {
        token,
        user,
        isAuthenticated,
        isLoading,
        login,
        logout,
        hasRole: (role) => user?.role === role || user?.role === 'admin',
        isAdmin: user?.role === 'admin',
        isDoctor: user?.role === 'doctor',
        isNurse: user?.role === 'nurse'
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};