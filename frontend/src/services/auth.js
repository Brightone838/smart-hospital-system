import api from './api';

export const login = async (phone, password) => {
    const response = await api.post('/api/auth/login', { phone, password });
    return response.data;
};

export const verify2FA = async (userId, code) => {
    const response = await api.post('/api/auth/verify-2fa', { user_id: userId, code });
    return response.data;
};

export const getCurrentUser = async () => {
    const response = await api.get('/api/auth/me');
    return response.data;
};

export const logout = async () => {
    try {
        await api.post('/api/auth/logout');
    } catch (error) {
        console.error('Logout error:', error);
    } finally {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
    }
};

export const isAuthenticated = () => {
    return !!localStorage.getItem('access_token');
};