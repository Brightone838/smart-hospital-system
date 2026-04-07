import React, { useState, useEffect } from 'react';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider, useNotification } from './context/NotificationContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { SocketProvider } from './context/SocketContext';
import LanguageSelector from './components/Common/LanguageSelector';
import ErrorBoundary from './components/Common/ErrorBoundary';
import LoadingSpinner from './components/Common/LoadingSpinner';
import ConfirmDialog from './components/Common/ConfirmDialog';
import OfflineIndicator from './components/Common/OfflineIndicator';
import NotificationBell from './components/Common/NotificationBell';
import { t } from './utils/translations';
import MaternalHealth from './pages/MaternalHealth';
import Vaccinations from './pages/Vaccinations';
import AppointmentBooking from './pages/AppointmentBooking';
import Analytics from './pages/Analytics';
import LabResults from './pages/LabResults';
import Pharmacy from './pages/Pharmacy';

const API_URL = 'http://localhost:8080';

// Inner component that uses all contexts
function AppContent() {
    const { language } = useLanguage();
    const { token, user, login, logout, isAuthenticated, isLoading: authLoading } = useAuth();
    const { showSuccess, showError, showInfo } = useNotification();
    const { theme, toggleTheme, colors } = useTheme();
    
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [message, setMessage] = useState('');
    const [messageType, setMessageType] = useState('info');
    const [activeTab, setActiveTab] = useState('login');
    const [stats, setStats] = useState({ emergency: 0, urgent: 0, normal: 0, total: 0 });
    const [queue, setQueue] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, title: '', message: '', onConfirm: null });
    const [formData, setFormData] = useState({
        first_name: '',
        last_name: '',
        date_of_birth: '',
        gender: 'Male',
        phone: '',
        symptoms: ''
    });

    const showConfirm = (title, message, onConfirm) => {
        setConfirmDialog({
            isOpen: true,
            title,
            message,
            onConfirm: () => {
                onConfirm();
                setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null });
            }
        });
    };

    // Check authentication on mount and when isAuthenticated changes
    useEffect(() => {
        console.log('isAuthenticated changed:', isAuthenticated);
        if (isAuthenticated && token) {
            console.log('Setting active tab to dashboard');
            setActiveTab('dashboard');
            fetchQueueData(token);
        }
    }, [isAuthenticated, token]);

    const fetchQueueData = async (authToken) => {
        if (!authToken) return;

        try {
            const statsResponse = await fetch(`${API_URL}/queue/stats`, {
                headers: { 'Authorization': `Bearer ${authToken}` }
            });
            if (statsResponse.ok) {
                const statsData = await statsResponse.json();
                setStats(statsData);
            }

            const queueResponse = await fetch(`${API_URL}/queue/`, {
                headers: { 'Authorization': `Bearer ${authToken}` }
            });
            if (queueResponse.ok) {
                const queueData = await queueResponse.json();
                setQueue(queueData);
            }
        } catch (error) {
            console.error('Fetch error:', error);
        }
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setMessage('');

        console.log('Attempting login...');
        const result = await login(phone, password);
        console.log('Login result:', result);
        
        if (result.success) {
            setMessage(t(language, 'login_success'));
            setMessageType('success');
            showSuccess(t(language, 'login_success'));
            // The useEffect above will handle switching to dashboard
        } else {
            setMessage(t(language, 'login_failed') + ': ' + (result.error || t(language, 'invalid_credentials')));
            setMessageType('error');
            showError(result.error || t(language, 'login_failed'));
        }
        
        setIsLoading(false);
    };

    const handleLogout = () => {
        showConfirm(
            t(language, 'confirm_logout') || 'Confirm Logout',
            t(language, 'logout_confirm') || 'Are you sure you want to logout?',
            () => {
                logout();
                setActiveTab('login');
                setMessage(t(language, 'logout_success') || 'Logged out successfully.');
                setMessageType('success');
                setStats({ emergency: 0, urgent: 0, normal: 0, total: 0 });
                setQueue([]);
                showInfo(t(language, 'logout_success') || 'Logged out successfully.');
            }
        );
    };

    const registerPatient = async (e) => {
        e.preventDefault();
        const currentToken = token;

        if (!currentToken) {
            setMessage(t(language, 'session_expired'));
            setMessageType('error');
            setActiveTab('login');
            return;
        }

        setIsLoading(true);
        setMessage('');

        try {
            const response = await fetch(`${API_URL}/patients/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${currentToken}`
                },
                body: JSON.stringify(formData)
            });

            const data = await response.json();

            if (response.ok) {
                setMessage(t(language, 'patient_registered') + data.mrn);
                setMessageType('success');
                showSuccess(t(language, 'patient_registered') + data.mrn);
                setFormData({
                    first_name: '',
                    last_name: '',
                    date_of_birth: '',
                    gender: 'Male',
                    phone: '',
                    symptoms: ''
                });
                await fetchQueueData(currentToken);
            } else if (response.status === 401) {
                logout();
                setActiveTab('login');
                setMessage(t(language, 'session_expired'));
                setMessageType('error');
                showError(t(language, 'session_expired'));
            } else {
                setMessage(t(language, 'registration_failed'));
                setMessageType('error');
                showError(t(language, 'registration_failed'));
            }
        } catch (error) {
            setMessage(t(language, 'error_occurred'));
            setMessageType('error');
            showError(t(language, 'error_occurred'));
        } finally {
            setIsLoading(false);
        }
    };

    const callNextPatient = async () => {
        const currentToken = token;
        if (!currentToken) return;

        setIsLoading(true);
        setMessage('');

        try {
            const response = await fetch(`${API_URL}/queue/call-next`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${currentToken}` }
            });

            const data = await response.json();

            if (response.ok) {
                setMessage(t(language, 'called_patient') + data.patient_name);
                setMessageType('success');
                showSuccess(t(language, 'called_patient') + data.patient_name);
                await fetchQueueData(currentToken);
            } else if (response.status === 401) {
                logout();
                setActiveTab('login');
                setMessage(t(language, 'session_expired'));
                setMessageType('error');
                showError(t(language, 'session_expired'));
            } else {
                setMessage(t(language, 'no_patients_queue'));
                setMessageType('error');
                showError(t(language, 'no_patients_queue'));
            }
        } catch (error) {
            setMessage(t(language, 'error_occurred'));
            setMessageType('error');
            showError(t(language, 'error_occurred'));
        } finally {
            setIsLoading(false);
        }
    };

    // Auto-refresh queue every 10 seconds
    useEffect(() => {
        let interval;
        if (token && activeTab === 'dashboard') {
            interval = setInterval(() => {
                fetchQueueData(token);
            }, 10000);
        }
        return () => {
            if (interval) clearInterval(interval);
        };
    }, [token, activeTab]);

    const showMessage = (msg, type) => {
        setMessage(msg);
        setMessageType(type);
        setTimeout(() => {
            setMessage('');
        }, 5000);
    };

    const styles = {
        container: { 
            fontFamily: 'Arial, sans-serif', 
            maxWidth: '1200px', 
            margin: '0 auto', 
            padding: '20px',
            background: colors.background,
            color: colors.text,
            minHeight: '100vh'
        },
        header: { 
            background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`, 
            color: 'white', 
            padding: '20px', 
            borderRadius: '10px', 
            marginBottom: '20px', 
            position: 'relative' 
        },
        nav: { display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' },
        navButton: { 
            padding: '10px 20px', 
            border: 'none', 
            borderRadius: '8px', 
            cursor: 'pointer', 
            fontSize: '16px', 
            transition: 'all 0.3s',
            background: colors.surface,
            color: colors.text
        },
        activeNav: { background: colors.primary, color: 'white' },
        inactiveNav: { background: colors.surface, color: colors.text },
        card: { 
            background: colors.surface, 
            padding: '20px', 
            borderRadius: '10px', 
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)', 
            marginBottom: '20px' 
        },
        statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px', marginBottom: '20px' },
        statCard: { 
            background: colors.surface, 
            padding: '15px', 
            borderRadius: '10px', 
            textAlign: 'center', 
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)' 
        },
        statValue: { fontSize: '32px', fontWeight: 'bold' },
        formGroup: { marginBottom: '15px' },
        input: { 
            width: '100%', 
            padding: '10px', 
            borderRadius: '5px', 
            border: `1px solid ${colors.border}`, 
            fontSize: '16px',
            background: colors.surface,
            color: colors.text
        },
        button: { 
            background: colors.primary, 
            color: 'white', 
            padding: '10px 20px', 
            border: 'none', 
            borderRadius: '8px', 
            cursor: 'pointer', 
            fontSize: '16px', 
            transition: 'background 0.3s' 
        },
        buttonDisabled: { background: '#94a3b8', cursor: 'not-allowed' },
        table: { width: '100%', borderCollapse: 'collapse', background: colors.surface, borderRadius: '10px', overflow: 'hidden' },
        th: { padding: '12px', textAlign: 'left', background: colors.background, borderBottom: `1px solid ${colors.border}` },
        td: { padding: '12px', borderBottom: `1px solid ${colors.border}` },
        emergency: { color: '#ef4444', fontWeight: 'bold' },
        urgent: { color: '#f59e0b', fontWeight: 'bold' },
        normal: { color: '#10b981' },
        messageBox: { padding: '10px', borderRadius: '8px', marginTop: '10px', marginBottom: '10px' },
        messageSuccess: { background: '#d1fae5', color: '#065f46' },
        messageError: { background: '#fee2e2', color: '#991b1b' },
        messageInfo: { background: '#e0f2fe', color: '#075985' }
    };

    // Login Screen - Show when NOT authenticated
    if (!isAuthenticated) {
        return (
            <ErrorBoundary>
                <div style={styles.container}>
                    <div style={styles.header}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <h1>🏥 {t(language, 'app_title')}</h1>
                                <p>AI-Powered Queue + Triage | {t(language, 'maternal_health')} | {t(language, 'vaccinations')} | {t(language, 'appointments')}</p>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <button onClick={toggleTheme} style={{ background: 'rgba(255,255,255,0.2)', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '5px', cursor: 'pointer' }}>
                                    {theme === 'light' ? '🌙' : '☀️'}
                                </button>
                                <LanguageSelector />
                            </div>
                        </div>
                    </div>
                    <div style={styles.card}>
                        <h2>{t(language, 'login')}</h2>
                        <form onSubmit={handleLogin}>
                            <div style={styles.formGroup}>
                                <label>{t(language, 'phone_number')}:</label>
                                <input type="tel" style={styles.input} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="254700000000" required disabled={isLoading || authLoading} />
                            </div>
                            <div style={styles.formGroup}>
                                <label>{t(language, 'password')}:</label>
                                <input type="password" style={styles.input} value={password} onChange={(e) => setPassword(e.target.value)} required disabled={isLoading || authLoading} />
                            </div>
                            <button type="submit" style={{ ...styles.button, ...(isLoading || authLoading ? styles.buttonDisabled : {}) }} disabled={isLoading || authLoading}>
                                {isLoading || authLoading ? <LoadingSpinner size="small" /> : t(language, 'login')}
                            </button>
                        </form>
                        {message && (
                            <div style={{ ...styles.messageBox, ...(messageType === 'success' ? styles.messageSuccess : messageType === 'error' ? styles.messageError : styles.messageInfo) }}>
                                {message}
                            </div>
                        )}
                        <hr />
                        <div>
                            <h3>{t(language, 'demo_credentials')}:</h3>
                            <p><strong>{t(language, 'phone_number')}:</strong> 254700000000</p>
                            <p><strong>{t(language, 'password')}:</strong> Admin@Secure123!</p>
                            <p><a href={`${API_URL}/docs`} target="_blank" rel="noreferrer">{t(language, 'api_docs')}</a></p>
                        </div>
                    </div>
                    <OfflineIndicator />
                </div>
            </ErrorBoundary>
        );
    }

    // Loading state
    if (isLoading || authLoading) {
        return <LoadingSpinner fullPage text={t(language, 'loading')} />;
    }

    // Dashboard
    return (
        <ErrorBoundary>
            <div style={styles.container}>
                <div style={styles.header}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <h1>🏥 {t(language, 'app_title')}</h1>
                            <p>{t(language, 'welcome') || 'Welcome! AI-Powered Healthcare Management'}</p>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                            <button onClick={toggleTheme} style={{ background: 'rgba(255,255,255,0.2)', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '5px', cursor: 'pointer' }}>
                                {theme === 'light' ? '🌙' : '☀️'}
                            </button>
                            <NotificationBell />
                            <LanguageSelector />
                            <button onClick={handleLogout} style={{ background: 'white', color: colors.primary, border: 'none', padding: '5px 15px', borderRadius: '5px', cursor: 'pointer' }}>{t(language, 'logout')}</button>
                        </div>
                    </div>
                </div>

                <div style={styles.nav}>
                    <button style={{ ...styles.navButton, ...(activeTab === 'dashboard' ? styles.activeNav : styles.inactiveNav) }} onClick={() => { setActiveTab('dashboard'); fetchQueueData(token); }}>📊 {t(language, 'dashboard')}</button>
                    <button style={{ ...styles.navButton, ...(activeTab === 'register' ? styles.activeNav : styles.inactiveNav) }} onClick={() => setActiveTab('register')}>📝 {t(language, 'register_patient')}</button>
                    <button style={{ ...styles.navButton, ...(activeTab === 'queue' ? styles.activeNav : styles.inactiveNav) }} onClick={() => { setActiveTab('queue'); fetchQueueData(token); }}>⏳ {t(language, 'queue_management')}</button>
                    <button style={{ ...styles.navButton, ...(activeTab === 'maternal' ? styles.activeNav : styles.inactiveNav) }} onClick={() => setActiveTab('maternal')}>👶 {t(language, 'maternal_health')}</button>
                    <button style={{ ...styles.navButton, ...(activeTab === 'vaccinations' ? styles.activeNav : styles.inactiveNav) }} onClick={() => setActiveTab('vaccinations')}>💉 {t(language, 'vaccinations')}</button>
                    <button style={{ ...styles.navButton, ...(activeTab === 'appointments' ? styles.activeNav : styles.inactiveNav) }} onClick={() => setActiveTab('appointments')}>📅 {t(language, 'appointments')}</button>
                    <button style={{ ...styles.navButton, ...(activeTab === 'analytics' ? styles.activeNav : styles.inactiveNav) }} onClick={() => setActiveTab('analytics')}>📊 {t(language, 'analytics')}</button>
                    <button style={{ ...styles.navButton, ...(activeTab === 'lab' ? styles.activeNav : styles.inactiveNav) }} onClick={() => setActiveTab('lab')}>🔬 {t(language, 'lab_results') || 'Lab Results'}</button>
                    <button style={{ ...styles.navButton, ...(activeTab === 'pharmacy' ? styles.activeNav : styles.inactiveNav) }} onClick={() => setActiveTab('pharmacy')}>💊 {t(language, 'pharmacy') || 'Pharmacy'}</button>
                    <button style={{ ...styles.navButton, ...styles.inactiveNav }} onClick={() => showMessage(t(language, 'coming_soon') || 'SMS module coming soon!', 'info')}>📱 {t(language, 'sms')}</button>
                </div>

                {message && (
                    <div style={{ ...styles.messageBox, ...(messageType === 'success' ? styles.messageSuccess : messageType === 'error' ? styles.messageError : styles.messageInfo) }}>
                        {message}
                    </div>
                )}

                {activeTab === 'dashboard' && (
                    <div>
                        <div style={styles.statsGrid}>
                            <div style={styles.statCard}><h3>🚨 {t(language, 'emergency')}</h3><div style={{ ...styles.statValue, color: '#ef4444' }}>{stats.emergency}</div></div>
                            <div style={styles.statCard}><h3>⚠️ {t(language, 'urgent')}</h3><div style={{ ...styles.statValue, color: '#f59e0b' }}>{stats.urgent}</div></div>
                            <div style={styles.statCard}><h3>✅ {t(language, 'normal')}</h3><div style={{ ...styles.statValue, color: '#10b981' }}>{stats.normal}</div></div>
                            <div style={styles.statCard}><h3>📊 {t(language, 'total_waiting')}</h3><div style={styles.statValue}>{stats.total}</div></div>
                        </div>

                        {stats.emergency > 0 && (
                            <div style={{ background: '#fee2e2', padding: '15px', borderRadius: '10px', marginBottom: '20px', borderLeft: '4px solid #ef4444' }}>
                                🚨 {t(language, 'emergency_alert')}
                            </div>
                        )}

                        <div style={styles.card}>
                            <h3>{t(language, 'current_queue')}</h3>
                            <table style={styles.table}>
                                <thead>
                                    <tr>
                                        <th style={styles.th}>#</th>
                                        <th style={styles.th}>{t(language, 'patient_name')}</th>
                                        <th style={styles.th}>{t(language, 'priority')}</th>
                                        <th style={styles.th}>{t(language, 'time')}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {queue.map((item, idx) => (
                                        <tr key={item.id}>
                                            <td style={styles.td}>{idx + 1}</td>
                                            <td style={styles.td}>{item.patient_name}</td>
                                            <td style={{ ...styles.td, ...(item.priority === 'emergency' ? styles.emergency : item.priority === 'urgent' ? styles.urgent : styles.normal) }}>{item.priority.toUpperCase()}</td>
                                            <td style={styles.td}>{new Date(item.check_in_time).toLocaleTimeString()}</td>
                                        </tr>
                                    ))}
                                    {queue.length === 0 && (
                                        <tr>
                                            <td colSpan="4" style={{ textAlign: 'center', padding: '20px' }}>{t(language, 'no_patients')}</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {activeTab === 'register' && (
                    <div style={styles.card}>
                        <h2>{t(language, 'register_new_patient')}</h2>
                        <form onSubmit={registerPatient}>
                            <div style={styles.formGroup}><label>{t(language, 'first_name')}:</label><input type="text" style={styles.input} value={formData.first_name} onChange={(e) => setFormData({ ...formData, first_name: e.target.value })} required disabled={isLoading} /></div>
                            <div style={styles.formGroup}><label>{t(language, 'last_name')}:</label><input type="text" style={styles.input} value={formData.last_name} onChange={(e) => setFormData({ ...formData, last_name: e.target.value })} required disabled={isLoading} /></div>
                            <div style={styles.formGroup}><label>{t(language, 'date_of_birth')}:</label><input type="date" style={styles.input} value={formData.date_of_birth} onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })} required disabled={isLoading} /></div>
                            <div style={styles.formGroup}><label>{t(language, 'gender')}:</label><select style={styles.input} value={formData.gender} onChange={(e) => setFormData({ ...formData, gender: e.target.value })} disabled={isLoading}><option>{t(language, 'male')}</option><option>{t(language, 'female')}</option></select></div>
                            <div style={styles.formGroup}><label>{t(language, 'phone')}:</label><input type="tel" style={styles.input} value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} required disabled={isLoading} /></div>
                            <div style={styles.formGroup}><label>{t(language, 'symptoms')}:</label><textarea style={styles.input} rows="3" value={formData.symptoms} onChange={(e) => setFormData({ ...formData, symptoms: e.target.value })} placeholder={t(language, 'symptoms_placeholder')} disabled={isLoading} /></div>
                            <button type="submit" style={{ ...styles.button, ...(isLoading ? styles.buttonDisabled : {}) }} disabled={isLoading}>{isLoading ? <LoadingSpinner size="small" /> : t(language, 'register_button')}</button>
                        </form>
                    </div>
                )}

                {activeTab === 'queue' && (
                    <div style={styles.card}>
                        <button onClick={callNextPatient} style={{ ...styles.button, marginBottom: '20px', ...(isLoading ? styles.buttonDisabled : {}) }} disabled={isLoading}>{isLoading ? <LoadingSpinner size="small" /> : `📞 ${t(language, 'call_next_patient')}`}</button>
                        <table style={styles.table}>
                            <thead>
                                <tr>
                                    <th style={styles.th}>{t(language, 'position')}</th>
                                    <th style={styles.th}>{t(language, 'patient_name')}</th>
                                    <th style={styles.th}>{t(language, 'priority')}</th>
                                    <th style={styles.th}>{t(language, 'symptoms')}</th>
                                    <th style={styles.th}>{t(language, 'time')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {queue.map((item) => (
                                    <tr key={item.id}>
                                        <td style={styles.td}>{item.position}</td>
                                        <td style={styles.td}>{item.patient_name}</td>
                                        <td style={{ ...styles.td, ...(item.priority === 'emergency' ? styles.emergency : item.priority === 'urgent' ? styles.urgent : styles.normal) }}>{item.priority.toUpperCase()}</td>
                                        <td style={styles.td}>{item.symptoms || '—'}</td>
                                        <td style={styles.td}>{new Date(item.check_in_time).toLocaleTimeString()}</td>
                                    </tr>
                                ))}
                                {queue.length === 0 && (
                                    <tr>
                                        <td colSpan="5" style={{ textAlign: 'center', padding: '20px' }}>{t(language, 'no_patients')}</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}

                {activeTab === 'maternal' && (
                    <MaternalHealth 
                        token={token} 
                        showMessage={(msg, type) => {
                            setMessage(msg);
                            setMessageType(type);
                            setTimeout(() => setMessage(''), 5000);
                        }} 
                    />
                )}

                {activeTab === 'vaccinations' && (
                    <Vaccinations 
                        token={token} 
                        showMessage={(msg, type) => {
                            setMessage(msg);
                            setMessageType(type);
                            setTimeout(() => setMessage(''), 5000);
                        }} 
                    />
                )}

                {activeTab === 'appointments' && (
                    <AppointmentBooking 
                        token={token} 
                        showMessage={(msg, type) => {
                            setMessage(msg);
                            setMessageType(type);
                            setTimeout(() => setMessage(''), 5000);
                        }} 
                    />
                )}

                {activeTab === 'analytics' && (
                    <Analytics 
                        token={token} 
                        showMessage={(msg, type) => {
                            setMessage(msg);
                            setMessageType(type);
                            setTimeout(() => setMessage(''), 5000);
                        }} 
                    />
                )}

                {activeTab === 'lab' && (
                    <LabResults 
                        token={token} 
                        showMessage={(msg, type) => {
                            setMessage(msg);
                            setMessageType(type);
                            setTimeout(() => setMessage(''), 5000);
                        }} 
                    />
                )}

                {activeTab === 'pharmacy' && (
                    <Pharmacy 
                        token={token} 
                        showMessage={(msg, type) => {
                            setMessage(msg);
                            setMessageType(type);
                            setTimeout(() => setMessage(''), 5000);
                        }} 
                    />
                )}

                <OfflineIndicator />
                <ConfirmDialog 
                    isOpen={confirmDialog.isOpen}
                    title={confirmDialog.title}
                    message={confirmDialog.message}
                    onConfirm={confirmDialog.onConfirm}
                    onCancel={() => setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null })}
                />
            </div>
        </ErrorBoundary>
    );
}

// Main App component with all providers wrapped
function App() {
    const [token, setToken] = useState(null);
    
    useEffect(() => {
        const savedToken = localStorage.getItem('access_token');
        setToken(savedToken);
        
        const handleStorageChange = () => {
            setToken(localStorage.getItem('access_token'));
        };
        
        window.addEventListener('storage', handleStorageChange);
        return () => window.removeEventListener('storage', handleStorageChange);
    }, []);
    
    return (
        <ThemeProvider>
            <NotificationProvider>
                <AuthProvider>
                    <SocketProvider token={token}>
                        <LanguageProvider>
                            <AppContent />
                        </LanguageProvider>
                    </SocketProvider>
                </AuthProvider>
            </NotificationProvider>
        </ThemeProvider>
    );
}

export default App;