import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { t } from '../utils/translations';
import LoadingSpinner from '../components/Common/LoadingSpinner';

const API_URL = 'http://localhost:8080';

const TriageView = ({ token, showMessage }) => {
    const { language } = useLanguage();
    const [queue, setQueue] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [triageResult, setTriageResult] = useState(null);

    useEffect(() => {
        fetchQueue();
        const interval = setInterval(fetchQueue, 10000);
        return () => clearInterval(interval);
    }, []);

    const fetchQueue = async () => {
        try {
            const response = await fetch(`${API_URL}/queue/`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setQueue(data);
            }
        } catch (error) {
            console.error('Error fetching queue:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const performTriage = async (patientId, symptoms) => {
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/patients/${patientId}/triage`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ symptoms })
            });
            if (response.ok) {
                const data = await response.json();
                setTriageResult(data);
                showMessage(t(language, 'triage_completed') || 'Triage completed', 'success');
                fetchQueue();
            }
        } catch (error) {
            showMessage(t(language, 'triage_failed') || 'Triage failed', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const getPriorityColor = (priority) => {
        switch (priority) {
            case 'emergency': return '#ef4444';
            case 'urgent': return '#f59e0b';
            default: return '#10b981';
        }
    };

    const getPriorityBgColor = (priority) => {
        switch (priority) {
            case 'emergency': return '#fee2e2';
            case 'urgent': return '#fef3c7';
            default: return '#d1fae5';
        }
    };

    const styles = {
        container: {
            padding: '20px'
        },
        statsGrid: {
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '16px',
            marginBottom: '24px'
        },
        statCard: {
            background: 'var(--bg-secondary)',
            borderRadius: '12px',
            padding: '20px',
            textAlign: 'center'
        },
        statValue: {
            fontSize: '36px',
            fontWeight: 'bold',
            marginTop: '8px'
        },
        statLabel: {
            fontSize: '14px',
            color: 'var(--text-secondary)'
        },
        tableContainer: {
            background: 'var(--bg-secondary)',
            borderRadius: '12px',
            overflow: 'hidden'
        },
        table: {
            width: '100%',
            borderCollapse: 'collapse'
        },
        th: {
            padding: '16px',
            textAlign: 'left',
            background: 'var(--bg-tertiary)',
            fontWeight: '600'
        },
        td: {
            padding: '16px',
            borderBottom: '1px solid var(--border-light)'
        },
        priorityBadge: {
            display: 'inline-block',
            padding: '4px 12px',
            borderRadius: '20px',
            fontSize: '12px',
            fontWeight: '600'
        },
        triageButton: {
            padding: '6px 12px',
            background: 'var(--primary)',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer'
        },
        modalOverlay: {
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
        },
        modal: {
            background: 'var(--bg-secondary)',
            borderRadius: '16px',
            padding: '24px',
            maxWidth: '450px',
            width: '90%'
        },
        textarea: {
            width: '100%',
            padding: '12px',
            border: '1px solid var(--border-light)',
            borderRadius: '8px',
            marginBottom: '16px',
            minHeight: '100px',
            background: 'var(--bg-primary)',
            color: 'var(--text-primary)'
        },
        modalButton: {
            padding: '10px 20px',
            background: 'var(--primary)',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer'
        },
        cancelButton: {
            padding: '10px 20px',
            background: 'var(--gray-200)',
            color: 'var(--text-primary)',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            marginLeft: '12px'
        },
        resultCard: {
            background: getPriorityBgColor(triageResult?.priority),
            borderRadius: '12px',
            padding: '20px',
            marginTop: '20px'
        }
    };

    const emergencyCount = queue.filter(p => p.priority === 'emergency').length;
    const urgentCount = queue.filter(p => p.priority === 'urgent').length;
    const normalCount = queue.filter(p => p.priority === 'normal').length;

    if (isLoading) {
        return <LoadingSpinner />;
    }

    return (
        <div style={styles.container}>
            <div style={styles.statsGrid}>
                <div style={styles.statCard}>
                    <div style={styles.statLabel}>🚨 {t(language, 'emergency') || 'Emergency'}</div>
                    <div style={{ ...styles.statValue, color: '#ef4444' }}>{emergencyCount}</div>
                </div>
                <div style={styles.statCard}>
                    <div style={styles.statLabel}>⚠️ {t(language, 'urgent') || 'Urgent'}</div>
                    <div style={{ ...styles.statValue, color: '#f59e0b' }}>{urgentCount}</div>
                </div>
                <div style={styles.statCard}>
                    <div style={styles.statLabel}>✅ {t(language, 'normal') || 'Normal'}</div>
                    <div style={{ ...styles.statValue, color: '#10b981' }}>{normalCount}</div>
                </div>
            </div>

            <div style={styles.tableContainer}>
                <table style={styles.table}>
                    <thead>
                        <tr>
                            <th style={styles.th}>#</th>
                            <th style={styles.th}>{t(language, 'patient_name') || 'Patient Name'}</th>
                            <th style={styles.th}>{t(language, 'symptoms') || 'Symptoms'}</th>
                            <th style={styles.th}>{t(language, 'priority') || 'Priority'}</th>
                            <th style={styles.th}>{t(language, 'action') || 'Action'}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {queue.map((item, idx) => (
                            <tr key={item.id}>
                                <td style={styles.td}>{idx + 1}</td>
                                <td style={styles.td}>{item.patient_name}</td>
                                <td style={styles.td}>{item.symptoms || '—'}</td>
                                <td style={styles.td}>
                                    <span style={{
                                        ...styles.priorityBadge,
                                        background: getPriorityBgColor(item.priority),
                                        color: getPriorityColor(item.priority)
                                    }}>
                                        {item.priority.toUpperCase()}
                                    </span>
                                </td>
                                <td style={styles.td}>
                                    <button 
                                        style={styles.triageButton}
                                        onClick={() => {
                                            setSelectedPatient(item);
                                            setTriageResult(null);
                                        }}
                                    >
                                        {t(language, 're_triage') || 'Re-Triage'}
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {queue.length === 0 && (
                            <tr>
                                <td colSpan="5" style={{ textAlign: 'center', padding: '40px' }}>
                                    {t(language, 'no_patients_in_queue') || 'No patients in queue'}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {selectedPatient && (
                <div style={styles.modalOverlay} onClick={() => setSelectedPatient(null)}>
                    <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
                        <h3>{t(language, 'triage_patient') || 'Triage Patient'}</h3>
                        <p><strong>{selectedPatient.patient_name}</strong></p>
                        <textarea
                            style={styles.textarea}
                            placeholder={t(language, 'enter_symptoms') || 'Enter symptoms...'}
                            id="symptoms"
                        />
                        <div>
                            <button 
                                style={styles.modalButton}
                                onClick={() => {
                                    const symptoms = document.getElementById('symptoms').value;
                                    if (symptoms) {
                                        performTriage(selectedPatient.patient_id, symptoms);
                                        setSelectedPatient(null);
                                    } else {
                                        showMessage(t(language, 'enter_symptoms') || 'Please enter symptoms', 'error');
                                    }
                                }}
                            >
                                {t(language, 'submit_triage') || 'Submit Triage'}
                            </button>
                            <button 
                                style={styles.cancelButton}
                                onClick={() => setSelectedPatient(null)}
                            >
                                {t(language, 'cancel') || 'Cancel'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {triageResult && (
                <div style={styles.modalOverlay} onClick={() => setTriageResult(null)}>
                    <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
                        <h3>🤖 {t(language, 'ai_triage_results') || 'AI Triage Results'}</h3>
                        <div style={styles.resultCard}>
                            <p><strong>{t(language, 'priority') || 'Priority'}:</strong> {triageResult.priority?.toUpperCase()}</p>
                            <p><strong>{t(language, 'confidence') || 'Confidence'}:</strong> {(triageResult.confidence * 100).toFixed(0)}%</p>
                            <p><strong>{t(language, 'reasoning') || 'Reasoning'}:</strong> {triageResult.reasoning}</p>
                            <p><strong>{t(language, 'action') || 'Action'}:</strong> {triageResult.recommended_action}</p>
                        </div>
                        <button 
                            style={{ ...styles.modalButton, marginTop: '16px' }}
                            onClick={() => setTriageResult(null)}
                        >
                            {t(language, 'close') || 'Close'}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TriageView;