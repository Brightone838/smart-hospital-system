import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { t } from '../utils/translations';
import LoadingSpinner from '../components/Common/LoadingSpinner';

const API_URL = 'http://localhost:8080';

function Analytics({ token, showMessage }) {
    const { language } = useLanguage();
    const [isLoading, setIsLoading] = useState(true);
    const [summary, setSummary] = useState(null);
    const [patientTrends, setPatientTrends] = useState(null);
    const [queueAnalytics, setQueueAnalytics] = useState(null);
    const [activeReport, setActiveReport] = useState('summary');

    useEffect(() => {
        fetchAnalytics();
    }, []);

    const fetchAnalytics = async () => {
        setIsLoading(true);
        try {
            const [summaryRes, trendsRes, queueRes] = await Promise.all([
                fetch(`${API_URL}/analytics/dashboard/summary`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                }),
                fetch(`${API_URL}/analytics/patients/trends?days=30`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                }),
                fetch(`${API_URL}/analytics/queue/analytics?days=7`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                })
            ]);

            if (summaryRes.ok) {
                const summaryData = await summaryRes.json();
                setSummary(summaryData);
            }
            if (trendsRes.ok) {
                const trendsData = await trendsRes.json();
                setPatientTrends(trendsData);
            }
            if (queueRes.ok) {
                const queueData = await queueRes.json();
                setQueueAnalytics(queueData);
            }
        } catch (error) {
            showMessage('Error loading analytics', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const styles = {
        container: { padding: '20px' },
        reportNav: {
            display: 'flex',
            gap: '10px',
            marginBottom: '20px',
            borderBottom: '1px solid #e2e8f0',
            paddingBottom: '10px',
            flexWrap: 'wrap'
        },
        reportButton: {
            padding: '10px 20px',
            border: 'none',
            background: 'none',
            cursor: 'pointer',
            fontSize: '16px',
            borderRadius: '8px',
            transition: 'all 0.3s'
        },
        activeReport: {
            background: '#0ea5e9',
            color: 'white'
        },
        inactiveReport: {
            background: '#e2e8f0',
            color: '#1e293b'
        },
        card: {
            background: 'white',
            padding: '20px',
            borderRadius: '10px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            marginBottom: '20px'
        },
        statsGrid: {
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '20px',
            marginBottom: '20px'
        },
        statCard: {
            background: 'white',
            padding: '20px',
            borderRadius: '10px',
            textAlign: 'center',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            borderTop: '4px solid #0ea5e9'
        },
        statValue: {
            fontSize: '36px',
            fontWeight: 'bold',
            color: '#0ea5e9',
            marginTop: '10px'
        },
        statLabel: {
            fontSize: '14px',
            color: '#64748b'
        },
        table: {
            width: '100%',
            borderCollapse: 'collapse',
            marginTop: '15px'
        },
        th: {
            padding: '12px',
            textAlign: 'left',
            background: '#f8fafc',
            borderBottom: '1px solid #e2e8f0',
            fontWeight: '600'
        },
        td: {
            padding: '12px',
            borderBottom: '1px solid #e2e8f0'
        },
        priorityEmergency: { color: '#ef4444', fontWeight: 'bold' },
        priorityUrgent: { color: '#f59e0b', fontWeight: 'bold' },
        priorityNormal: { color: '#10b981' }
    };

    if (isLoading) {
        return <LoadingSpinner text={t(language, 'loading')} />;
    }

    return (
        <div style={styles.container}>
            <div style={styles.reportNav}>
                <button
                    style={{ ...styles.reportButton, ...(activeReport === 'summary' ? styles.activeReport : styles.inactiveReport) }}
                    onClick={() => setActiveReport('summary')}
                >
                    📊 Dashboard Summary
                </button>
                <button
                    style={{ ...styles.reportButton, ...(activeReport === 'patients' ? styles.activeReport : styles.inactiveReport) }}
                    onClick={() => setActiveReport('patients')}
                >
                    👥 Patient Trends
                </button>
                <button
                    style={{ ...styles.reportButton, ...(activeReport === 'queue' ? styles.activeReport : styles.inactiveReport) }}
                    onClick={() => setActiveReport('queue')}
                >
                    ⏳ Queue Analytics
                </button>
                <button
                    style={{ ...styles.reportButton, ...styles.inactiveReport }}
                    onClick={() => showMessage('Coming soon! More reports will be available.', 'info')}
                >
                    📈 Monthly Report
                </button>
            </div>

            {activeReport === 'summary' && summary && (
                <div>
                    <div style={styles.statsGrid}>
                        <div style={styles.statCard}>
                            <div style={styles.statLabel}>Total Patients</div>
                            <div style={styles.statValue}>{summary.patients?.total || 0}</div>
                            <div style={{ fontSize: '12px', color: '#10b981', marginTop: '5px' }}>
                                +{summary.patients?.today || 0} today
                            </div>
                        </div>
                        <div style={styles.statCard}>
                            <div style={styles.statLabel}>Waiting in Queue</div>
                            <div style={styles.statValue}>{summary.queue?.total_waiting || 0}</div>
                            <div style={{ fontSize: '12px', marginTop: '5px' }}>
                                <span style={{ color: '#ef4444' }}>E: {summary.queue?.emergency || 0}</span> | 
                                <span style={{ color: '#f59e0b' }}> U: {summary.queue?.urgent || 0}</span> | 
                                <span style={{ color: '#10b981' }}> N: {summary.queue?.normal || 0}</span>
                            </div>
                        </div>
                        <div style={styles.statCard}>
                            <div style={styles.statLabel}>Appointments</div>
                            <div style={styles.statValue}>{summary.appointments?.today || 0}</div>
                            <div style={{ fontSize: '12px', color: '#f59e0b', marginTop: '5px' }}>
                                Upcoming: {summary.appointments?.upcoming || 0}
                            </div>
                        </div>
                        <div style={styles.statCard}>
                            <div style={styles.statLabel}>Maternal Health</div>
                            <div style={styles.statValue}>{summary.maternal?.active_pregnancies || 0}</div>
                            <div style={{ fontSize: '12px', color: '#0ea5e9', marginTop: '5px' }}>
                                Children: {summary.maternal?.children_registered || 0}
                            </div>
                        </div>
                    </div>

                    <div style={styles.card}>
                        <h3>Queue Summary</h3>
                        <div style={{ display: 'flex', gap: '20px', marginTop: '15px' }}>
                            <div><strong>Emergency:</strong> <span style={{ color: '#ef4444' }}>{summary.queue?.emergency || 0}</span></div>
                            <div><strong>Urgent:</strong> <span style={{ color: '#f59e0b' }}>{summary.queue?.urgent || 0}</span></div>
                            <div><strong>Normal:</strong> <span style={{ color: '#10b981' }}>{summary.queue?.normal || 0}</span></div>
                            <div><strong>Avg Wait Time:</strong> {summary.queue?.average_wait_time || 0} min</div>
                        </div>
                    </div>

                    <div style={styles.card}>
                        <h3>Vaccinations</h3>
                        <p>Total Vaccines Administered: <strong>{summary.vaccinations?.total_administered || 0}</strong></p>
                    </div>

                    <div style={styles.card}>
                        <p style={{ fontSize: '12px', color: '#94a3b8' }}>
                            Last Updated: {new Date(summary.last_updated).toLocaleString()}
                        </p>
                    </div>
                </div>
            )}

            {activeReport === 'patients' && patientTrends && (
                <div style={styles.card}>
                    <h3>Patient Registration Trends (Last 30 Days)</h3>
                    <div style={{ overflowX: 'auto', marginTop: '20px' }}>
                        <table style={styles.table}>
                            <thead>
                                <tr>
                                    <th style={styles.th}>Date</th>
                                    <th style={styles.th}>New Patients</th>
                                </tr>
                            </thead>
                            <tbody>
                                {patientTrends.labels?.map((date, idx) => (
                                    <tr key={date}>
                                        <td style={styles.td}>{date}</td>
                                        <td style={styles.td}>{patientTrends.datasets[0]?.data[idx] || 0}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <div style={{ marginTop: '15px', padding: '10px', background: '#f0fdf4', borderRadius: '8px' }}>
                        <strong>Total Patients:</strong> {patientTrends.datasets[0]?.data.reduce((a, b) => a + b, 0) || 0}
                    </div>
                </div>
            )}

            {activeReport === 'queue' && queueAnalytics && (
                <div>
                    <div style={styles.statsGrid}>
                        <div style={styles.statCard}>
                            <div style={styles.statLabel}>Total Queue Entries (7 days)</div>
                            <div style={styles.statValue}>{queueAnalytics.total_patients || 0}</div>
                        </div>
                        <div style={styles.statCard}>
                            <div style={styles.statLabel}>By Priority</div>
                            <div style={{ marginTop: '10px' }}>
                                <div style={{ color: '#ef4444' }}>Emergency: {queueAnalytics.by_priority?.emergency || 0}</div>
                                <div style={{ color: '#f59e0b' }}>Urgent: {queueAnalytics.by_priority?.urgent || 0}</div>
                                <div style={{ color: '#10b981' }}>Normal: {queueAnalytics.by_priority?.normal || 0}</div>
                            </div>
                        </div>
                    </div>

                    <div style={styles.card}>
                        <h3>Peak Hours</h3>
                        <table style={styles.table}>
                            <thead>
                                <tr>
                                    <th style={styles.th}>Hour</th>
                                    <th style={styles.th}>Patient Count</th>
                                </tr>
                            </thead>
                            <tbody>
                                {queueAnalytics.peak_hours?.map((hour) => (
                                    <tr key={hour.hour}>
                                        <td style={styles.td}>{hour.hour}:00 - {hour.hour + 1}:00</td>
                                        <td style={styles.td}>{hour.count}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Analytics;