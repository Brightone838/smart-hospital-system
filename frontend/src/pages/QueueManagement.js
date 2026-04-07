import React, { useState, useEffect } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';

function QueueManagement({ user, language }) {
    const [queue, setQueue] = useState([]);
    const [stats, setStats] = useState({});
    const [loading, setLoading] = useState(true);

    const fetchQueue = async () => {
        try {
            const [queueRes, statsRes] = await Promise.all([
                api.get('/api/queue/'),
                api.get('/api/queue/stats')
            ]);
            setQueue(queueRes.data);
            setStats(statsRes.data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchQueue();
        const interval = setInterval(fetchQueue, 3000);
        return () => clearInterval(interval);
    }, []);

    const callNextPatient = async () => {
        try {
            const response = await api.post('/api/queue/call-next');
            toast.success(`Calling: ${response.data.patient_name}`);
            fetchQueue();
        } catch (error) {
            toast.error('No patients in queue');
        }
    };

    const completeAppointment = async (queueId) => {
        try {
            await api.post(`/api/queue/${queueId}/complete`);
            toast.success('Appointment completed');
            fetchQueue();
        } catch (error) {
            toast.error('Failed to complete');
        }
    };

    if (loading) return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading...</div>;

    return (
        <div>
            <nav className="navbar">
                <h1>🏥 Queue Management</h1>
                <div className="nav-links">
                    <a href="/">Dashboard</a>
                    <a href="/register">Register</a>
                </div>
            </nav>
            <div className="dashboard">
                <div className="stats-grid">
                    <div className="stat-card"><h3>Emergency</h3><div className="stat-value" style={{color:'#ef4444'}}>{stats.emergency || 0}</div></div>
                    <div className="stat-card"><h3>Urgent</h3><div className="stat-value" style={{color:'#f59e0b'}}>{stats.urgent || 0}</div></div>
                    <div className="stat-card"><h3>Normal</h3><div className="stat-value" style={{color:'#10b981'}}>{stats.normal || 0}</div></div>
                    <div className="stat-card"><h3>Total</h3><div className="stat-value">{stats.total || 0}</div></div>
                </div>
                
                <button onClick={callNextPatient} style={{ marginBottom: '1rem', background: '#0ea5e9' }}>📞 Call Next Patient</button>
                
                <div className="queue-table">
                    <table>
                        <thead><tr><th>#</th><th>Patient Name</th><th>Priority</th><th>Time</th><th>Action</th></tr></thead>
                        <tbody>
                            {queue.map((item) => (
                                <tr key={item.id}>
                                    <td>{item.position}</td>
                                    <td>{item.patient_name}</td>
                                    <td className={`priority-${item.priority}`}>{item.priority.toUpperCase()}</td>
                                    <td>{new Date(item.check_in_time).toLocaleTimeString()}</td>
                                    <td><button onClick={() => completeAppointment(item.id)} style={{ background: '#10b981' }}>Complete</button></td>
                                </tr>
                            ))}
                            {queue.length === 0 && <tr><td colSpan="5" style={{textAlign:'center'}}>No patients in queue</td></tr>}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

export default QueueManagement;