import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';
import { logout } from '../services/auth';

function Dashboard({ user, language, setLanguage }) {
    const [stats, setStats] = useState({ emergency: 0, urgent: 0, normal: 0, total: 0 });
    const [queue, setQueue] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    const fetchData = async () => {
        try {
            const [queueRes, statsRes] = await Promise.all([
                api.get('/api/queue/'),
                api.get('/api/queue/stats')
            ]);
            setQueue(queueRes.data);
            setStats(statsRes.data);
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 5000);
        return () => clearInterval(interval);
    }, []);

    const handleLogout = async () => {
        await logout();
        navigate('/login');
        toast.success('Logged out');
    };

    const toggleLanguage = () => {
        setLanguage(language === 'en' ? 'sw' : 'en');
        toast.success(language === 'en' ? 'Swahili selected' : 'English selected');
    };

    const texts = {
        en: {
            title: 'Smart Hospital Dashboard',
            emergency: 'Emergency',
            urgent: 'Urgent',
            normal: 'Normal',
            total: 'Total Waiting',
            queue: 'Current Queue',
            register: 'Register Patient',
            viewQueue: 'View Queue',
            maternal: 'Maternal Health',
            vaccines: 'Vaccinations',
            position: 'Position',
            name: 'Patient Name',
            priority: 'Priority',
            time: 'Check-in Time'
        },
        sw: {
            title: 'Dashibodi ya Hospitali',
            emergency: 'Dharura',
            urgent: 'Haraka',
            normal: 'Kawaida',
            total: 'Jumla Inasubiri',
            queue: 'Foleni ya Sasa',
            register: 'Sajili Mgonjwa',
            viewQueue: 'Angalia Foleni',
            maternal: 'Afya ya Uzazi',
            vaccines: 'Chanjo',
            position: 'Nafasi',
            name: 'Jina la Mgonjwa',
            priority: 'Kipaumbele',
            time: 'Muda wa Kuingia'
        }
    };

    const t = texts[language];

    return (
        <div>
            <nav className="navbar">
                <h1>🏥 {t.title}</h1>
                <div className="nav-links">
                    <button onClick={toggleLanguage} className="language-btn">
                        {language === 'en' ? 'Kiswahili' : 'English'}
                    </button>
                    <Link to="/register">{t.register}</Link>
                    <Link to="/queue">{t.viewQueue}</Link>
                    <Link to="/maternal">{t.maternal}</Link>
                    <Link to="/vaccinations">{t.vaccines}</Link>
                    <button onClick={handleLogout} className="logout-btn">Logout</button>
                </div>
            </nav>

            <div className="dashboard">
                <div className="stats-grid">
                    <div className="stat-card">
                        <h3>🚨 {t.emergency}</h3>
                        <div className="stat-value" style={{ color: '#ef4444' }}>{stats.emergency}</div>
                    </div>
                    <div className="stat-card">
                        <h3>⚠️ {t.urgent}</h3>
                        <div className="stat-value" style={{ color: '#f59e0b' }}>{stats.urgent}</div>
                    </div>
                    <div className="stat-card">
                        <h3>✅ {t.normal}</h3>
                        <div className="stat-value" style={{ color: '#10b981' }}>{stats.normal}</div>
                    </div>
                    <div className="stat-card">
                        <h3>📊 {t.total}</h3>
                        <div className="stat-value">{stats.total}</div>
                    </div>
                </div>

                {stats.emergency > 0 && (
                    <div className="emergency-alert">
                        🚨 {language === 'en' ? 'EMERGENCY PATIENTS WAITING! Please attend immediately.' : 'WAGONJWA WA DHARURA WANASUBIRI! Tafadhali wahudumie haraka.'}
                    </div>
                )}

                <div className="queue-table">
                    <h3 style={{ padding: '1rem' }}>{t.queue}</h3>
                    <table>
                        <thead>
                            <tr><th>{t.position}</th><th>{t.name}</th><th>{t.priority}</th><th>{t.time}</th></tr>
                        </thead>
                        <tbody>
                            {queue.slice(0, 10).map((item) => (
                                <tr key={item.id}>
                                    <td>{item.position}</td>
                                    <td>{item.patient_name}</td>
                                    <td className={`priority-${item.priority}`}>
                                        {item.priority.toUpperCase()}
                                    </td>
                                    <td>{new Date(item.check_in_time).toLocaleTimeString()}</td>
                                </tr>
                            ))}
                            {queue.length === 0 && (
                                <tr><td colSpan="4" style={{ textAlign: 'center' }}>No patients in queue</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

export default Dashboard;